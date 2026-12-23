const SKILL_GROUPS = [
    //  Programming Languages
    { name: "JavaScript", aliases: ["javascript", "js", "es6", "es6+"] },
    { name: "TypeScript", aliases: ["typescript", "ts"] },
    { name: "Python", aliases: ["python"] },
    { name: "Java", aliases: ["java"] },
    { name: "C++", aliases: ["c++", "cpp"] },
    { name: "C#", aliases: ["c#", "csharp", ".net", "dotnet"] },
    { name: "Go", aliases: ["golang", "go lang"] },
    { name: "Rust", aliases: ["rust"] },
    { name: "PHP", aliases: ["php"] },
    { name: "Ruby", aliases: ["ruby", "rails", "ruby on rails"] },
    { name: "SQL", aliases: ["sql", "oracle sql", "t-sql", "pl/sql"] },

    // Skills for Frontend
    { name: "HTML", aliases: ["html", "html5"] },
    { name: "CSS", aliases: ["css", "css3"] },
    { name: "Sass", aliases: ["sass", "scss"] },
    { name: "Tailwind CSS", aliases: ["tailwind", "tailwind css", "tailwindcss"] },
    { name: "React", aliases: ["react", "react.js", "reactjs"] },
    { name: "Next.js", aliases: ["next.js", "nextjs"] },
    { name: "Angular", aliases: ["angular", "angularjs"] },
    { name: "Vue.js", aliases: ["vue", "vue.js", "vuejs"] },
    { name: "Redux", aliases: ["redux", "redux toolkit"] },
    { name: "Vite", aliases: ["vite"] },

    // Skills for Backend & APIs
    { name: "Node.js", aliases: ["node.js", "nodejs", "node"] },
    { name: "Express.js", aliases: ["express", "express.js", "expressjs"] },
    { name: "NestJS", aliases: ["nestjs", "nest.js"] },
    { name: "Django", aliases: ["django"] },
    { name: "Flask", aliases: ["flask"] },
    { name: "FastAPI", aliases: ["fastapi"] },
    { name: "Spring Boot", aliases: ["spring boot", "springboot", "spring"] },
    { name: "GraphQL", aliases: ["graphql"] },
    { name: "REST APIs", aliases: ["rest api", "rest apis", "restful", "restful api", "restful apis"] },
    { name: "WebSockets / Real-time", aliases: ["websocket", "websockets", "socket.io", "real-time", "realtime", "webrtc"] },

    // Skills for Databases & Messaging
    { name: "MongoDB", aliases: ["mongodb", "mongoose"] },
    { name: "PostgreSQL", aliases: ["postgresql", "postgres"] },
    { name: "MySQL", aliases: ["mysql"] },
    { name: "Redis", aliases: ["redis", "bullmq"] },
    { name: "Firebase", aliases: ["firebase"] },
    { name: "Prisma", aliases: ["prisma"] },
    { name: "Elasticsearch", aliases: ["elasticsearch"] },
    { name: "Kafka / Queues", aliases: ["kafka", "rabbitmq", "sqs", "message queue", "bullmq"] },

    // Skills for Cloud, DevOps & Tooling
    { name: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda"] },
    { name: "Azure", aliases: ["azure"] },
    { name: "GCP", aliases: ["gcp", "google cloud"] },
    { name: "Docker", aliases: ["docker", "docker compose", "containerization", "containers"] },
    { name: "Kubernetes", aliases: ["kubernetes", "k8s"] },
    { name: "Terraform", aliases: ["terraform", "iac"] },
    { name: "Ansible", aliases: ["ansible"] },
    { name: "CI/CD", aliases: ["ci/cd", "cicd", "github actions", "jenkins", "gitlab ci"] },
    { name: "Linux", aliases: ["linux", "ubuntu", "alpine"] },
    { name: "Nginx / Caddy", aliases: ["nginx", "caddy", "reverse proxy"] },
    { name: "Monitoring / Observability", aliases: ["prometheus", "grafana", "datadog", "observability", "monitoring"] },
    { name: "Git", aliases: ["git", "github", "gitlab", "bitbucket"] },
    { name: "PowerShell / Bash", aliases: ["powershell", "bash", "shell scripting"] },

    // Skilld for Testing & QA
    { name: "Jest", aliases: ["jest"] },
    { name: "Vitest", aliases: ["vitest"] },
    { name: "Cypress", aliases: ["cypress"] },
    { name: "Playwright", aliases: ["playwright"] },
    { name: "Selenium", aliases: ["selenium"] },
    { name: "JUnit", aliases: ["junit"] },
    { name: "Unit Testing", aliases: ["unit test", "unit tests", "unit testing", "vitest", "jest", "junit"] },
    { name: "E2E Testing", aliases: ["end-to-end test", "end-to-end tests", "end-to-end testing", "e2e test", "e2e tests", "e2e testing", "cypress", "playwright"] },
    { name: "Automated Testing", aliases: ["automated testing", "fully tested", "add tests", "test automation", "integration test", "integration tests"] },

    // Skills for Role & Core Engineering Competencies
    { name: "Full-Stack", aliases: ["full-stack", "fullstack", "full stack", "whole stack"] },
    { name: "Frontend", aliases: ["frontend", "front-end", "front end"] },
    { name: "Backend", aliases: ["backend", "back-end", "back end"] },
    { name: "Debugging / RCA", aliases: ["debugging", "debug", "cause of bugs", "bugs", "root-cause analysis", "root cause analysis", "rca", "troubleshooting", "incident resolution"] },
    { name: "Code Quality / PRs", aliases: ["pull request", "pull requests", "code review", "style guide", "maintainable code", "clean code"] },
    { name: "Microservices", aliases: ["microservices", "microservice"] },
    { name: "System Design", aliases: ["system design", "architecture", "distributed systems"] },
    { name: "DSA / OOP", aliases: ["data structures", "algorithms", "oop", "object-oriented"] },
    { name: "Agile / SDLC", aliases: ["agile", "scrum", "sdlc"] },

    // Skills for AI / ML
    { name: "Machine Learning", aliases: ["machine learning", "ml", "deep learning", "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy"] },
    { name: "LLMs / GenAI", aliases: ["llm", "llms", "rag", "langchain", "openai", "generative ai"] }
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeText = (text = "") =>
    text
        .toLowerCase()
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\s+/g, " ");

const hasAlias = (normalizedText, alias) => {
    const pattern = new RegExp(`(^|[^a-z0-9+#])${escapeRegex(alias)}(?=$|[^a-z0-9+#])`, 'i');
    return pattern.test(normalizedText);
};

const extractSkills = (text = "") => {
    const normalized = normalizeText(text);
    const found = [];

    for (const group of SKILL_GROUPS) {
        if (group.aliases.some((alias) => hasAlias(normalized, alias))) {
            found.push(group.name);
        }
    }
    return found;
};

const STOP_WORDS = new Set([
    "the", "and", "for", "with", "that", "this", "from", "your", "will", "have", "are", "you",
    "our", "their", "about", "into", "using", "work", "team", "experience", "years", "strong",
    "ability", "skills", "role", "position", "company", "looking", "candidate", "requirements",
    "responsibilities", "including", "such", "more", "than", "other", "must", "should", "plus",
    "preferred", "required", "knowledge", "working", "build", "building", "develop", "developing",
    "what", "who", "when", "where", "why", "how", "they", "them", "these", "those", "every",
    "people", "person", "use", "used", "using", "built", "write", "good", "great", "right",
    "helps", "help", "enjoy", "enjoys", "seeing", "make", "making", "keep", "take", "give",
    "receive", "early", "small", "day", "days", "year", "remote", "hands", "room", "grow",
    "relationship", "fit", "turn", "own", "owning", "find", "follow", "ask", "raise", "add",
    "catch", "tricky", "matters", "across", "reach", "include", "customers", "customer",
    "issues", "questions", "feedback", "learning", "thoughtfully", "independently", "useful"
]);

const extractFallbackTerms = (text = "") => {
    const cleaned = normalizeText(text).replace(/[^a-z0-9+#\s-]/g, " ");
    const words = cleaned.match(/\b[a-z][a-z0-9+#-]{3,}\b/g) || [];
    const freq = {};

    for (const w of words) {
        if (!STOP_WORDS.has(w)) {
            freq[w] = (freq[w] || 0) + 1;
        }
    }

    return Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([word]) => word);
};

const stripEmailMetadata = (text = "") =>
    text
        .replace(/^auto-imported from gmail.*$/gim, "")
        .replace(/^(subject|from|to|date):.*$/gim, "")
        .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "")
        .trim();

const analyzeAtsMatch = (resumeText = "", jobDescription = "") => {
    const cleanedJd = stripEmailMetadata(jobDescription);
    if (cleanedJd.length < 15) {
        return {
            score: 0,
            mode: "skills",
            totalKeywords: 0,
            matched: [],
            missing: [],
            resumeSkills: extractSkills(resumeText),
            wordCount: (resumeText.trim().match(/\S+/g) || []).length,
            checks: []
        };
    }

    const normalizedResume = normalizeText(resumeText);
    const resumeSkills = extractSkills(resumeText);
    const jdSkills = extractSkills(jobDescription);

    const matched = [];
    const missing = [];
    let mode = "skills";

    if (jdSkills.length > 0) {
        const resumeSkillSet = new Set(resumeSkills);
        for (const skill of jdSkills) {
            if (resumeSkillSet.has(skill)) {
                matched.push(skill);
            } else {
                missing.push(skill);
            }
        }
    } else {
        // fall back to raw keywords if zero skills/competencies were detected in the JD
        mode = "keywords";
        const fallbackTerms = extractFallbackTerms(jobDescription);
        for (const term of fallbackTerms) {
            if (hasAlias(normalizedResume, term)) {
                matched.push(term);
            } else {
                missing.push(term);
            }
        }
    }

    const totalKeywords = matched.length + missing.length;
    const score = totalKeywords
        ? Math.round((matched.length / totalKeywords) * 100)
        : 0;

    // Resume health checks (fixed regex for %, +, and metric units)
    const wordCount = (resumeText.trim().match(/\S+/g) || []).length;
    const hasMetrics = /(?:^|[\s(])\d+(?:\.\d+)?(?:%|\+|x(?=\s|$|[.,])|\s*(?:k|m|lpa|ms|sec|seconds|hours|days|years|users|servers|clusters|clients)\b)/i.test(resumeText);
    const hasContact = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resumeText);
    const hasSections = /(experience|projects|education|skills)/i.test(resumeText);

    const checks = [
        {
            label: "Quantified impact (numbers, %, metrics)",
            passed: hasMetrics,
            tip: "Add measurable outcomes (e.g., 'Reduced deployment effort by 70%')."
        },
        {
            label: "Word count in ATS sweet spot (250–900 words)",
            passed: wordCount >= 250 && wordCount <= 900,
            tip: `Current length is ${wordCount} words.`
        },
        {
            label: "Core sections detected (Experience / Projects / Skills)",
            passed: hasSections,
            tip: "Use standard headings like Experience, Projects, Skills, and Education."
        },
        {
            label: "Contact email present",
            passed: hasContact,
            tip: "Include a clear email address at the top of your resume."
        }
    ];

    return {
        score,
        mode,
        totalKeywords,
        matched,
        missing,
        resumeSkills,
        wordCount,
        checks
    };
};

module.exports = { extractSkills, analyzeAtsMatch };