const { GoogleGenAI } = require("@google/genai");
const { cleanCompanyName } = require("../utils/emailJobParser");

const VALID_STATUSES = new Set(["Applied", "OA", "Interview", "Offer", "Rejected"]);
const VALID_WORK_MODES = new Set(["Remote", "Hybrid", "Onsite"]);
const LLM_TIMEOUT_MS = 10000;

let cachedClient = null;
const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    if (!cachedClient) {
        cachedClient = new GoogleGenAI({ apiKey });
    }
    return cachedClient;
};

const EMAIL_EXTRACTION_SCHEMA = {
    type: "object",
    properties: {
        is_job_application: {
            type: "boolean",
            description: "True only if this email confirms a submitted job application, online assessment, interview, job offer, or application rejection. False for job alerts, newsletters, marketing, recruiter cold outreach, or unrelated emails."
        },
        company_name: {
            type: ["string", "null"],
            description: "Clean employer/company name only (e.g., 'Sanofi', 'Amazon', 'Deliveroo'). Strip ATS names like Workday/Greenhouse/Lever and personal sender names. Null if unknown or not a job email."
        },
        role_title: {
            type: ["string", "null"],
            description: "Clean job title mentioned in the email (e.g., 'Software Engineer', 'Full Stack Developer'). Null if not stated."
        },
        status: {
            type: "string",
            enum: ["Applied", "OA", "Interview", "Offer", "Rejected", "Unknown"],
            description: "Application stage communicated by this email. Use 'OA' for coding tests or online assessments."
        },
        work_mode: {
            type: "string",
            enum: ["Remote", "Hybrid", "Onsite", "Unknown"],
            description: "Work arrangement if explicitly mentioned, otherwise 'Unknown'."
        },
        location: {
            type: ["string", "null"],
            description: "City/country or 'Remote' if mentioned in the email, otherwise null."
        },
        action_required: {
            type: ["string", "null"],
            description: "Short next step or deadline if any (e.g., 'Complete HackerRank by Dec 30'), otherwise null."
        }
    },
    required: [
        "is_job_application",
        "company_name",
        "role_title",
        "status",
        "work_mode",
        "location",
        "action_required"
    ],
    additionalProperties: false
};

const normalizeGeminiResult = (extracted, envelope) => {
    if (!extracted || typeof extracted !== "object") return null;
    if (!extracted.is_job_application) {
        return { skip: true };
    }

    const company = cleanCompanyName(extracted.company_name || "");
    if (!company || company.length < 2) return null;

    const status = VALID_STATUSES.has(extracted.status)
        ? extracted.status
        : envelope.heuristicStatus;

    const workMode = VALID_WORK_MODES.has(extracted.work_mode)
        ? extracted.work_mode
        : "Hybrid";

    const role = extracted.role_title?.trim() || "Software Engineer";
    const location = extracted.location?.trim() || "";
    const action = extracted.action_required?.trim();

    const noteLines = [
        `Auto-imported from Gmail (${envelope.sourceEmailId}).`,
        `Subject: ${envelope.subject}`,
        `From: ${envelope.from}`
    ];
    if (action) {
        noteLines.push(`Next step: ${action}`);
    }

    return {
        skip: false,
        sourceEmailId: envelope.sourceEmailId,
        company: company.slice(0, 120),
        role: role.slice(0, 120),
        status,
        workMode,
        location: location.slice(0, 120),
        appliedDate: envelope.appliedDate,
        notes: noteLines.join("\n").slice(0, 3000)
    };
};

const parseEmailWithGemini = async (envelope) => {
    const ai = getGeminiClient();
    if (!ai) return null;

    const prompt = [
        "Extract structured job-application tracking metadata from this email.",
        "If it is a job alert digest, newsletter, marketing email, LinkedIn notification, or unrelated message, set is_job_application to false.",
        "For company_name, return the actual hiring company (not the ATS like Workday/Greenhouse/Gr8People and not an individual recruiter's personal name).",
        "",
        `From: ${envelope.from}`,
        `Subject: ${envelope.subject}`,
        `Body:\n${envelope.cleanBody.slice(0, 2200)}`
    ].join("\n");

    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const response = await Promise.race([
        ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseJsonSchema: EMAIL_EXTRACTION_SCHEMA
            }
        }),
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Gemini parse timeout")), LLM_TIMEOUT_MS)
        )
    ]);

    const rawJson = response.text?.trim();
    if (!rawJson) return null;

    return normalizeGeminiResult(JSON.parse(rawJson), envelope);
};

module.exports = {
    parseEmailWithGemini,
    normalizeGeminiResult,
    EMAIL_EXTRACTION_SCHEMA
};