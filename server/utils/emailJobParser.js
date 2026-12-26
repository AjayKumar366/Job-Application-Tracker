const ATS_DOMAINS = new Set([
    "greenhouse", "lever", "workday", "myworkday", "myworkdayjobs", "ashbyhq",
    "smartrecruiters", "icims", "jobvite", "bamboohr", "breezy", "recruitee",
    "linkedin", "indeed", "indeedemail", "naukri", "wellfound", "angel", "instahyre",
    "hirist", "internshala", "unstop", "superset", "hackerrank", "codility", "gmail", "google"
]);

// Senders that exclusively send application confirmations / updates (never job alert digests)
const TRUSTED_APPLICATION_SENDERS = [
    /jobs-noreply@linkedin\.com/i,
    /indeedapply@indeed\.com/i
];

const ALERT_SENDER_PATTERNS = [
    /jobalerts-noreply@linkedin\.com/i,
    /messages-noreply@linkedin\.com/i,
    /invitations@linkedin\.com/i,
    /notifications-noreply@linkedin\.com/i,
    /alert@indeed\.com/i,
    /donotreply@jobalert/i,
    /jobmail@/i,
    /jobalert@/i,
    /alerts@/i,
    /newsletter@/i,
    /marketing@/i,
    /digest@/i
];

const ALERT_SUBJECT_PATTERNS = [
    /\bjob alerts?\b/i,
    /\bnew jobs?\b/i,
    /\bjobs? for you\b/i,
    /\brecommended jobs?\b/i,
    /\bsimilar jobs?\b/i,
    /\bjobs? matching\b/i,
    /\btop jobs?\b/i,
    /\bis hiring\b/i,
    /\bare hiring\b/i,
    /\bhiring now\b/i,
    /\bapply now\b/i,
    /\bweekly digest\b/i,
    /\bdaily digest\b/i,
    /\bcareer tips?\b/i,
    /\bprofile views?\b/i,
    /\bwho viewed\b/i,
    /\bappeared in\b/i,
    /\bwebinar\b/i,
    /\b\d+\+?\s+(?:new\s+)?jobs?\b/i
];

const decodeBase64Url = (data = "") => {
    const normalized = data.replace(/-/g, "+").replace(/_/g, "/");
    return Buffer.from(normalized, "base64").toString("utf-8");
};

const htmlToText = (html = "") =>
    html
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&quot;/gi, '"')
        .replace(/[ \t]+/g, " ")
        .replace(/\n{2,}/g, "\n")
        .trim();

const extractBodyText = (payload) => {
    if (!payload) return "";
    if (payload.mimeType === "text/plain" && payload.body?.data) {
        return decodeBase64Url(payload.body.data);
    }
    if (payload.parts && payload.parts.length) {
        const plainPart = payload.parts.find((p) => p.mimeType === "text/plain" && p.body?.data);
        if (plainPart) return decodeBase64Url(plainPart.body.data);

        for (const part of payload.parts) {
            const nested = extractBodyText(part);
            if (nested) return nested;
        }
    }
    if (payload.body?.data) {
        return htmlToText(decodeBase64Url(payload.body.data));
    }
    return "";
};

const stripFooter = (body = "") => {
    const cutoff = body.search(
        /(top jobs looking for your skills|now, take these next steps|view similar jobs|jobs you may be interested in|never share financial info|unsubscribe|manage your (?:email|notification) preferences|update your job alert|this email was intended for)/i
    );
    const trimmed = cutoff > 40 ? body.slice(0, cutoff) : body;
    return trimmed.slice(0, 2200).trim();
};

const isJobAlertOrNoise = (from = "", subject = "", cleanBody = "") => {
    if (TRUSTED_APPLICATION_SENDERS.some((p) => p.test(from))) {
        return false;
    }
    if (ALERT_SENDER_PATTERNS.some((p) => p.test(from))) return true;
    if (ALERT_SUBJECT_PATTERNS.some((p) => p.test(subject))) return true;

    const applyNowCount = (cleanBody.match(/\b(apply now|view job|see more jobs)\b/gi) || []).length;
    if (applyNowCount >= 2) return true;

    return false;
};

const detectStatus = (subject = "", cleanBody = "") => {
    const subj = subject.trim();
    const combined = `${subj}\n${cleanBody}`;

    // 1. Explicit Application Confirmation in Subject
    if (/(your application was sent|thank you for applying|thanks for applying|application received|application submitted|successfully applied|indeed application:|application confirmation|we received your application|received your application)/i.test(subj)) {
        return "Applied";
    }

    // 2. Strict Offer detection
    if (/(formal offer|offer of employment|offer letter|pleased to offer you|delighted to offer you|excited to extend an offer|extending an offer for)/i.test(combined)) {
        return "Offer";
    }

    // 3. Rejection detection
    if (/(unfortunately|not moving forward|not be moving forward|won't be moving forward|will not be moving forward|decided not to proceed|not to move forward|move forward with other candidates|pursue other candidates|other candidates whose|more closely match|position has been filled|regret to inform|will not be advancing|application was not selected|application was unsuccessful|unable to move forward)/i.test(combined)) {
        return "Rejected";
    }

    // 4. Interview detection
    if (/(interview invitation|invite you to (?:an? )?interview|schedule (?:your|an?) interview|technical interview|hiring manager interview|phone screen|interview with our|book a time for your interview)/i.test(combined)) {
        return "Interview";
    }

    // 5. Online Assessment / Coding Test detection
    if (/(online assessment|coding assessment|coding test|technical assessment|take-home assignment|complete your assessment|invitation to.*(?:hackerrank|codility|codesignal|mettl|shl))/i.test(combined)) {
        return "OA";
    }

    // 6. Application Confirmation in Body
    if (/(thank you for applying|thanks for applying|we have received your application|we received your application|your application has been received|your application has been submitted|your application was sent|you have successfully applied|successfully submitted your application|following items were sent to)/i.test(cleanBody)) {
        return "Applied";
    }

    return null;
};

const cleanCompanyName = (raw = "") =>
    raw
        .replace(
            /\b(careers|recruiting|recruitment|talent acquisition|talent|hiring|team|jobs|hr|noreply|no-reply|notifications?|updates?|workday|myworkday|greenhouse|lever|ashby|icims|smartrecruiters|taleo|bamboohr|jobvite|gr8people|brassring|successfactors)\b/gi,
            ""
        )
        .replace(/["'<>|•–—]/g, "")
        .replace(/[.,:;!?]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();

const INVALID_COMPANY_WORDS = new Set([
    "our", "your", "my", "their", "this", "that", "these", "those", "the", "a", "an",
    "we", "us", "you", "it", "here", "there", "role", "position", "job", "opportunity",
    "opening", "vacancy", "application", "candidate", "interview", "working", "joining",
    "becoming", "applying", "career", "careers", "team", "company", "organization"
]);

const isGenericBoardName = (name = "") => {
    const lower = name.toLowerCase().trim();
    if (!lower || lower.length < 2) return true;
    if (ATS_DOMAINS.has(lower)) return true;
    if (/\b(linkedin|indeed|naukri|wellfound|glassdoor|via )\b/i.test(lower)) return true;

    // Reject pronouns, filler phrases, and role wording like "our", "the role of", "a position"
    const words = lower.split(/\s+/);
    if (words.every((w) => INVALID_COMPANY_WORDS.has(w))) return true;
    if (/^(the|a|an|our|your|this|that)\s+(role|position|job|opportunity|opening|application|team)\b/i.test(lower)) {
        return true;
    }
    if (/^(role|position|job|opportunity|opening)\s+(of|for|at|in)\b/i.test(lower)) {
        return true;
    }
    if (words.length > 6) return true;

    return false;
};

const GENERIC_SUBDOMAINS = new Set([
    "mail", "email", "em", "e", "m", "careers", "jobs", "hr", "apply", "hire",
    "talent", "recruiting", "recruitment", "notify", "notifications", "updates",
    "noreply", "no-reply", "info", "mg", "send", "us", "eu", "in", "uk", "www"
]);

const GENERIC_LOCAL_PARTS = new Set([
    "noreply", "no-reply", "donotreply", "do-not-reply", "careers", "jobs", "hr",
    "recruiting", "recruitment", "talent", "hiring", "apply", "info", "hello",
    "support", "team", "notifications", "updates", "alerts", "indeedapply"
]);

const extractDomainCompany = (fromHeader = "") => {
    const emailMatch = fromHeader.match(/([a-z0-9._%+-]+)@([a-z0-9.-]+)/i);
    if (!emailMatch) return null;

    const localPart = emailMatch[1].toLowerCase();
    const hostParts = emailMatch[2].toLowerCase().split(".");

    // Workday / ATS pattern: company@myworkday.com -> use local part
    if (hostParts.some((p) => ATS_DOMAINS.has(p))) {
        const cleanLocal = localPart.replace(/[._-]+/g, " ").trim();
        if (cleanLocal.length >= 2 && !GENERIC_LOCAL_PARTS.has(localPart) && !isGenericBoardName(cleanLocal)) {
            return cleanLocal.replace(/\b\w/g, (c) => c.toUpperCase());
        }
        return null;
    }

    // Strip TLD (.com, .co.in, .io, etc.) and generic subdomains (mail., careers., us.)
    const withoutTld = hostParts.length > 2 && hostParts[hostParts.length - 1].length === 2 && hostParts[hostParts.length - 2].length <= 3
        ? hostParts.slice(0, -2)
        : hostParts.slice(0, -1);

    const meaningful = withoutTld.filter((p) => !GENERIC_SUBDOMAINS.has(p) && !ATS_DOMAINS.has(p));
    const chosen = meaningful[meaningful.length - 1];
    if (chosen && chosen.length >= 2) {
        return chosen.charAt(0).toUpperCase() + chosen.slice(1);
    }
    return null;
};

const extractCompany = (fromHeader = "", subject = "", cleanBody = "") => {
    // 1. Exact LinkedIn subject templates
    const linkedinSubjPatterns = [
        /your application was sent to\s+([^\n|–—]+)$/i,
        /your application to .+?\s+at\s+([^\n|–—]+)$/i,
        /your update from\s+([^\n|–—]+)$/i,
        /update on your application (?:at|with|to)\s+([^\n|–—]+)$/i
    ];
    for (const pattern of linkedinSubjPatterns) {
        const m = subject.match(pattern);
        if (m && m[1]) {
            const candidate = cleanCompanyName(m[1]);
            if (!isGenericBoardName(candidate)) return candidate;
        }
    }

    // 2. Exact Indeed & LinkedIn body templates
    const exactBodyPatterns = [
        /(?:following items were sent to|application was sent to|application was submitted to|submitted your application to)\s+(.+?)(?:\.\s+good luck|\.\s*$|\r|\n|$)/i,
        /your update from\s+([^\r\n]+)/i,
        /([A-Z][A-Za-z0-9&.,'()\- ]{1,45})\s+has received your application/
    ];
    for (const pattern of exactBodyPatterns) {
        const m = cleanBody.match(pattern);
        if (m && m[1]) {
            const candidate = cleanCompanyName(m[1].split(/\s+[-–]\s+|\s+in\s+[A-Z]/)[0]);
            if (!isGenericBoardName(candidate)) return candidate;
        }
    }

    // 3. Sender display name (most reliable for direct company & ATS emails)
    const displayMatch = fromHeader.match(/^"?([^"<]+)"?\s*</);
    if (displayMatch) {
        const withoutVia = displayMatch[1].replace(/\s+via\s+.+$/i, "");
        const candidate = cleanCompanyName(withoutVia);
        if (!isGenericBoardName(candidate)) return candidate;
    }

    // 4. Sender email domain / Workday local-part (e.g. company@myworkday.com)
    const domainCompany = extractDomainCompany(fromHeader);
    if (domainCompany && !isGenericBoardName(domainCompany)) {
        return domainCompany;
    }

    // 5. Strict proper-noun fallback in subject/body (case-sensitive on company name)
    const strictPatterns = [
        /(?:[Tt]hank you for applying to|[Tt]hanks for applying to|[Aa]pplication to|[Tt]eam at|[Cc]areers at)\s+([A-Z][A-Za-z0-9&.'\-]*(?:\s+[A-Z][A-Za-z0-9&.'\-]*){0,3})/
    ];
    for (const text of [subject, cleanBody.slice(0, 700)]) {
        for (const pattern of strictPatterns) {
            const m = text.match(pattern);
            if (m && m[1]) {
                const candidate = cleanCompanyName(m[1]);
                if (!isGenericBoardName(candidate)) return candidate;
            }
        }
    }

    return "Unknown Company";
};

const extractRole = (subject = "", cleanBody = "", company = "") => {
    // 1. Exact subject formats (Indeed & LinkedIn rejection)
    const subjPatterns = [
        /indeed application:\s*([^\n|]+)$/i,
        /your application to\s+([^\n]+?)\s+at\s+/i
    ];
    for (const pattern of subjPatterns) {
        const m = subject.match(pattern);
        if (m && m[1]) {
            const cleaned = m[1].replace(/\s+/g, " ").trim();
            if (cleaned.length >= 3) return cleaned;
        }
    }

    // 2. LinkedIn confirmation body: role sits on the line between "Your application was sent to X" and "<Company> ..."
    const lines = cleanBody.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const sentIdx = lines.findIndex((l) => /your application was sent to/i.test(l));
    if (sentIdx !== -1) {
        for (let i = sentIdx + 1; i < Math.min(lines.length, sentIdx + 5); i++) {
            const line = lines[i];
            if (
                line.length >= 3 &&
                !/^applied on/i.test(line) &&
                (!company || !line.toLowerCase().startsWith(company.toLowerCase()))
            ) {
                return line;
            }
        }
    }

    // 3. General patterns
    const generalPatterns = [
        /(?:application for|applied (?:for|to)|position of|role of|for the)\s+(?:the\s+)?([A-Za-z0-9/+#().\- ]{3,65}?)(?:\s+(?:position|role|at|with|in\s+[A-Z]|[-–|!.,])|$)/i,
        /^(?:re:\s*)?([A-Za-z0-9/+#().\- ]{3,60}?)\s*[-–|]\s*(?:application|interview|assessment)/i
    ];

    for (const text of [subject, cleanBody.slice(0, 900)]) {
        for (const pattern of generalPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const cleaned = match[1].replace(/\s+/g, " ").trim();
                if (cleaned.length >= 3 && !/^(your|our|this|the|a|an)$/i.test(cleaned)) {
                    return cleaned;
                }
            }
        }
    }
    return "Software Engineer";
};

const extractWorkMode = (role = "", cleanBody = "") => {
    const sample = `${role} ${cleanBody.slice(0, 400)}`;
    if (/\bremote\b/i.test(sample)) return "Remote";
    if (/\b(on-?site|onsite)\b/i.test(sample)) return "Onsite";
    return "Hybrid";
};

const extractEmailEnvelope = (message) => {
    const headers = message.payload?.headers || [];
    const getHeader = (name) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";

    const subject = getHeader("Subject");
    const from = getHeader("From");
    const dateStr = getHeader("Date");
    const rawBody = extractBodyText(message.payload) || message.snippet || "";
    const cleanBody = stripFooter(rawBody);

    if (isJobAlertOrNoise(from, subject, cleanBody)) {
        return null;
    }

    const heuristicStatus = detectStatus(subject, cleanBody);
    if (!heuristicStatus) return null;

    const appliedDate = dateStr && !isNaN(Date.parse(dateStr)) ? new Date(dateStr) : new Date();

    return {
        sourceEmailId: message.id,
        subject,
        from,
        cleanBody,
        appliedDate,
        heuristicStatus
    };
};

const parseJobEmail = (message, preExtracted = null) => {
    const env = preExtracted || extractEmailEnvelope(message);
    if (!env) return null;

    const company = extractCompany(env.from, env.subject, env.cleanBody);
    const role = extractRole(env.subject, env.cleanBody, company);
    const workMode = extractWorkMode(role, env.cleanBody);

    return {
        sourceEmailId: env.sourceEmailId,
        company: company.slice(0, 120),
        role: role.slice(0, 120),
        status: env.heuristicStatus,
        workMode,
        location: "",
        appliedDate: env.appliedDate,
        notes: `Auto-imported from Gmail (${env.sourceEmailId}).\nSubject: ${env.subject}\nFrom: ${env.from}`.slice(0, 3000)
    };
};

module.exports = { parseJobEmail, extractEmailEnvelope, cleanCompanyName };