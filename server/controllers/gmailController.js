const { google } = require('googleapis');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Job = require('../models/job');
const { parseJobEmail, extractEmailEnvelope } = require('../utils/emailJobParser');
const { encryptToken, decryptToken } = require("../utils/tokenCrypto");
const { setAuthCookie } = require("../utils/authCookie");
const { parseEmailWithGemini} = require("../services/llmEmailParser");

const createOAuthClient = () =>
    new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
    );

exports.getAuthUrl = async (req, res) => {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_REDIRECT_URI) {
        return res.status(500).json({ message: "Google OAuth environment variables are not configured" });
    }

    const oauth2Client = createOAuthClient();
    const state = jwt.sign({ userId: req.user.id }, process.env.JWT_SECRET, { expiresIn: "15m" });

    const url = oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: ["https://www.googleapis.com/auth/gmail.readonly"],
        state
    });

    res.json({ url });
};

exports.googleLogin = (req, res) => {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_REDIRECT_URI) {
        return res.status(500).json({ message: "Google OAuth environment variables are not configured" });
    }

    const oauth2Client = createOAuthClient();
    const state = jwt.sign({ mode: "login" }, process.env.JWT_SECRET, { expiresIn: "15m" });

    const url = oauth2Client.generateAuthUrl({
        access_type: "offline",
        prompt: "consent",
        scope: [
            "openid",
            "https://www.googleapis.com/auth/userinfo.email",
            "https://www.googleapis.com/auth/userinfo.profile",
            "https://www.googleapis.com/auth/gmail.readonly"
        ],
        state
    });

    res.redirect(url);
};

exports.handleCallback = async (req, res) => {
    const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:3000";
    try {
        const { code, state } = req.query;
        if (!code || !state) {
            return res.redirect(`${clientOrigin}/Login?gmail=error`);
        }

        const decoded = jwt.verify(state, process.env.JWT_SECRET);
        const oauth2Client = createOAuthClient();
        const { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

        // Mode 1: Unified "Continue with Google" login/signup + Gmail connect
        if (decoded.mode === "login") {
            const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
            const { data: googleUser } = await oauth2.userinfo.get();
            const email = googleUser.email?.toLowerCase();

            if (!email) {
                return res.redirect(`${clientOrigin}/Login?gmail=error`);
            }

            let user = await User.findOne({ email }).select("+gmail.refreshToken");
            if (!user) {
                user = await User.create({
                    name: googleUser.name || email.split("@")[0],
                    email,
                    googleId: googleUser.id
                });
            } else if (!user.googleId) {
                user.googleId = googleUser.id;
            }

            user.gmail = {
                connected: true,
                email,
                accessToken: tokens.access_token ? encryptToken(tokens.access_token) : "",
                refreshToken: tokens.refresh_token
                    ? encryptToken(tokens.refresh_token)
                    : (user.gmail?.refreshToken || ""),
                expiryDate: tokens.expiry_date || 0,
                lastSyncedAt: user.gmail?.lastSyncedAt || null
            };
            await user.save();

            const appToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
            setAuthCookie(res, appToken);
            return res.redirect(`${clientOrigin}/Dashboard?gmail=connected`);        }

        // Mode 2: Existing logged-in user connecting Gmail from Dashboard
        const gmail = google.gmail({ version: "v1", auth: oauth2Client });
        const profile = await gmail.users.getProfile({ userId: "me" });

        const user = await User.findById(decoded.userId).select("+gmail.refreshToken");
        if (!user) {
            return res.redirect(`${clientOrigin}/Dashboard?gmail=error`);
        }

        user.gmail = {
            connected: true,
            email: profile.data.emailAddress || "",
            accessToken: tokens.access_token ? encryptToken(tokens.access_token) : "",
            refreshToken: tokens.refresh_token
                ? encryptToken(tokens.refresh_token)
                : (user.gmail?.refreshToken || ""),
            expiryDate: tokens.expiry_date || 0,
            lastSyncedAt: user.gmail?.lastSyncedAt || null
        };
        await user.save();

        res.redirect(`${clientOrigin}/Dashboard?gmail=connected`);
    } catch (err) {
        console.error("Gmail OAuth callback error:", err);
        res.redirect(`${clientOrigin}/Login?gmail=error`);
    }
};

exports.getStatus = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("gmail.connected gmail.email gmail.lastSyncedAt");
        res.json({
            connected: Boolean(user?.gmail?.connected),
            email: user?.gmail?.email || "",
            lastSyncedAt: user?.gmail?.lastSyncedAt || null
        });
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
};

exports.syncEmails = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("+gmail.accessToken +gmail.refreshToken");
        if (!user || !user.gmail?.connected) {
            return res.status(400).json({ message: "Gmail is not connected" });
        }

        let accessToken = "";
        let refreshToken = "";
        try {
            accessToken = decryptToken(user.gmail.accessToken);
            refreshToken = decryptToken(user.gmail.refreshToken);
        } catch (cryptoErr) {
            return res.status(401).json({
                message: "Stored Gmail credentials need to be refreshed. Please disconnect and reconnect Gmail."
            });
        }

        const oauth2Client = createOAuthClient();
        oauth2Client.setCredentials({
            access_token: accessToken,
            refresh_token: refreshToken,
            expiry_date: user.gmail.expiryDate
        });

        // Re-encrypt whenever googleapis refreshes an expired access token
        oauth2Client.on("tokens", async (refreshed) => {
            try {
                const updates = {};
                if (refreshed.access_token) {
                    updates["gmail.accessToken"] = encryptToken(refreshed.access_token);
                }
                if (refreshed.refresh_token) {
                    updates["gmail.refreshToken"] = encryptToken(refreshed.refresh_token);
                }
                if (refreshed.expiry_date) {
                    updates["gmail.expiryDate"] = refreshed.expiry_date;
                }
                if (Object.keys(updates).length > 0) {
                    await User.updateOne({ _id: user._id }, { $set: updates });
                }
            } catch (err) {
                console.error("Failed to persist refreshed encrypted Gmail token:", err);
            }
        });

        const gmail = google.gmail({ version: "v1", auth: oauth2Client });

        // Search last 30 days of job application, OA, interview, and rejection emails
        const days = Number(req.body?.days) || 30;
        const query = [
            `newer_than:${days}d`,
            `-category:promotions`,
            `-from:jobalerts-noreply@linkedin.com`,
            `-from:notifications-noreply@linkedin.com`,
            `-from:alert@indeed.com`,
            `(from:jobs-noreply@linkedin.com OR from:indeedapply@indeed.com OR "your application was sent" OR "your application to" OR "your update from" OR "thank you for applying" OR "thanks for applying" OR "application received" OR "received your application" OR "application submitted" OR "successfully applied" OR "interview invitation" OR "online assessment" OR "coding assessment" OR "not moving forward" OR "unfortunately" OR "other candidates" OR "regret to inform" OR "offer letter" OR "pleased to offer")`
        ].join(" ");

        const listRes = await gmail.users.messages.list({
            userId: "me",
            q: query,
            maxResults: 100
        });

        // Process oldest -> newest so rejections/interviews update earlier "Applied" cards
        const messageRefs = (listRes.data.messages || []).reverse();
        const maxLlmCalls = Number(process.env.GMAIL_LLM_MAX_PER_SYNC) || 15;
        let llmCalls = 0;
        let aiParsed = 0;
        let created = 0;
        let updated = 0;
        let skipped = 0;

        for (const ref of messageRefs) {
            const alreadyImported = await Job.exists({
                userId: req.user.id,
                $or: [
                    { sourceEmailId: ref.id },
                    { notes: new RegExp(ref.id) }
                ]
            });
            if (alreadyImported) {
                skipped += 1;
                continue;
            }

            const msgRes = await gmail.users.messages.get({
                userId: "me",
                id: ref.id,
                format: "full"
            });

            // Stage 1: Cheap deterministic pre-filter (blocks alerts/newsletters before calling LLM)
            const envelope = extractEmailEnvelope(msgRes.data);
            if (!envelope) {
                skipped += 1;
                continue;
            }

            // Stage 2: Gemini Structured Outputs with automatic regex fallback
            let parsed = null;
            if (process.env.GEMINI_API_KEY && llmCalls < maxLlmCalls) {
                llmCalls += 1;
                try {
                    const aiResult = await parseEmailWithGemini(envelope);
                    if (aiResult?.skip) {
                        skipped += 1;
                        continue;
                    }
                    if (aiResult) {
                        parsed = aiResult;
                        aiParsed += 1;
                    }
                } catch (llmErr) {
                    console.warn(`Gemini parse fallback for email ${ref.id}:`, llmErr.message);
                }
            }

            if (!parsed) {
                parsed = parseJobEmail(msgRes.data, envelope);
            }
            if (!parsed) {
                skipped += 1;
                continue;
            }

            if (parsed.status !== "Applied" && parsed.company !== "Unknown Company") {
                const escapedCompany = parsed.company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const existingJob = await Job.findOne({
                    userId: req.user.id,
                    company: new RegExp(`^${escapedCompany}$`, "i")
                }).sort({ appliedDate: -1 });

                if (existingJob) {
                    existingJob.status = parsed.status;
                    if (!existingJob.location && parsed.location) {
                        existingJob.location = parsed.location;
                    }
                    existingJob.notes = [existingJob.notes, parsed.notes].filter(Boolean).join("\n\n").slice(0, 3000);
                    await existingJob.save();
                    updated += 1;
                    continue;
                }
            }

            await Job.create({
                userId: req.user.id,
                company: parsed.company,
                role: parsed.role,
                status: parsed.status,
                workMode: parsed.workMode,
                location: parsed.location || "",
                appliedDate: parsed.appliedDate,
                notes: parsed.notes,
                source: "gmail",
                sourceEmailId: parsed.sourceEmailId
            });
            created += 1;
        }

        user.gmail.lastSyncedAt = new Date();
        await user.save();

        res.json({
            scanned: messageRefs.length,
            created,
            updated,
            skipped,
            aiParsed,
            lastSyncedAt: user.gmail.lastSyncedAt
        });
    } catch (err) {
        console.error("Gmail sync error:", err);
        res.status(500).json({ message: "Failed to sync Gmail: " + err.message });
    }
};

exports.disconnectGmail = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("+gmail.accessToken +gmail.refreshToken");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Best-effort revocation with Google so the token is invalidated immediately
        try {
            const tokenToRevoke =
                (user.gmail?.refreshToken && decryptToken(user.gmail.refreshToken)) ||
                (user.gmail?.accessToken && decryptToken(user.gmail.accessToken));

            if (tokenToRevoke) {
                const oauth2Client = createOAuthClient();
                await oauth2Client.revokeToken(tokenToRevoke);
            }
        } catch (revokeErr) {
            // Proceed even if token was already expired/revoked or in legacy plaintext format
            console.warn("Gmail token revocation skipped:", revokeErr.message);
        }

        user.gmail = {
            connected: false,
            email: "",
            accessToken: "",
            refreshToken: "",
            expiryDate: 0,
            lastSyncedAt: null
        };
        await user.save();

        res.json({ message: "Gmail disconnected and access revoked" });
    } catch (err) {
        console.error("Disconnect Gmail error:", err);
        res.status(500).json({ message: "Failed to disconnect Gmail" });
    }
};