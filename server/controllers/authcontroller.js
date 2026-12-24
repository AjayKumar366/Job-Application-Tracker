const Job = require('../models/job');
const Resume = require('../models/Resume');
const { extractSkills } = require('../utils/atsAnalyzer');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const Jwt = require('jsonwebtoken');
const {setAuthCookie, clearAuthCookie } = require("../utils/authCookie");

exports.signup = async (req, res) => {
    try {
        const name = req.body.name?.trim();
        const email = req.body.email?.trim().toLowerCase();
        const password = req.body.password;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" });
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await User.create({ name, email, password: hashedPassword });
        res.status(201).json({ message: "User created successfully" });
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
};

exports.login = async (req, res) => {
    try {
        const email = req.body.email?.trim().toLowerCase();
        const password = req.body.password;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email }).select("+password");
        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }
        if (!user.password) {
            return res.status(400).json({ message: "This account uses Google Sign-In. Please click Continue with Google." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        const token = Jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
        setAuthCookie(res, token);
        res.json({ 
            user: { id: user._id, name: user.name, email: user.email}
         });
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
};

exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
};

exports.demoLogin = async (req, res) => {
    try {
        const demoEmail = "demo@jobtracker.app";
        let demoUser = await User.findOne({ email: demoEmail });

        if (!demoUser) {
            const hashedPassword = await bcrypt.hash("DemoUser#2026!", 10);
            demoUser = await User.create({
                name: "Demo User",
                email: demoEmail,
                password: hashedPassword
            });
        }

        const now = Date.now();
        const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);
        const daysFromNow = (d) => new Date(now + d * 24 * 60 * 60 * 1000);

        const existingResumes = await Resume.countDocuments({ userId: demoUser._id });
        if (existingResumes === 0) {
            const sampleText = [
                "DEMO USER | Full-Stack Software Engineer",
                "demo@jobtracker.app | Hyderabad, India | GitHub | LinkedIn",
                "",
                "SUMMARY",
                "Full-Stack Engineer with 2+ years building Node.js APIs, React applications, and containerized cloud deployments on AWS.",
                "",
                "SKILLS",
                "JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, Redis, PostgreSQL, Docker, AWS, GitHub Actions, CI/CD, REST APIs, Vitest, Linux",
                "",
                "EXPERIENCE",
                "- Engineered automated deployment scripts across 10+ servers, reducing manual release effort by 70%.",
                "- Led root-cause analysis (RCA) and zero-downtime production rollouts across Dev, Stage, and Prod environments.",
                "",
                "PROJECTS",
                "- Online Code Editor IDE: Built with React, Node.js, Redis/BullMQ, Docker, and AWS EC2 with Prometheus and Grafana monitoring.",
                "- Job Application Tracker: Built MERN pipeline with Kanban board, Gmail OAuth sync, and ATS keyword matcher."
            ].join("\n");

            await Resume.create({
                userId: demoUser._id,
                title: "FullStack_2026_v1",
                targetRole: "Full-Stack Engineer",
                fileName: "FullStack_2026_v1.pdf",
                rawText: sampleText,
                skills: extractSkills(sampleText)
            });
        }

        const existingJobs = await Job.countDocuments({ userId: demoUser._id });
        if (existingJobs === 0) {
            await Job.insertMany([
                {
                    userId: demoUser._id,
                    company: "Stripe",
                    role: "Full-Stack Software Engineer",
                    status: "Interview",
                    workMode: "Remote",
                    location: "Remote (India)",
                    salary: "24–30 LPA",
                    resumeVersion: "FullStack_2026_v1",
                    appliedDate: daysAgo(9),
                    interviewDate: daysFromNow(3),
                    jobDescription: "Build reliable React and Node.js payment dashboards, REST APIs, Redis caching, Docker services, and automated unit tests.",
                    notes: "Technical round scheduled — review system design and Redis queue trade-offs."
                },
                {
                    userId: demoUser._id,
                    company: "Atlassian",
                    role: "Backend Engineer (Node.js / AWS)",
                    status: "OA",
                    workMode: "Hybrid",
                    location: "Bengaluru, IN",
                    salary: "20–26 LPA",
                    resumeVersion: "FullStack_2026_v1",
                    appliedDate: daysAgo(5),
                    followUpDate: daysFromNow(2),
                    jobDescription: "Strong experience in Node.js, TypeScript, PostgreSQL, AWS, Docker, CI/CD, and distributed microservices.",
                    notes: "HackerRank assessment link received (90 mins)."
                },
                {
                    userId: demoUser._id,
                    company: "Razorpay",
                    role: "SDE II - Full Stack",
                    status: "Applied",
                    workMode: "Hybrid",
                    location: "Hyderabad, IN",
                    salary: "18–22 LPA",
                    resumeVersion: "FullStack_2026_v1",
                    referral: "Ananya R.",
                    appliedDate: daysAgo(11),
                    jobDescription: "React, Node.js, MongoDB, Redis, REST APIs, observability with Prometheus and Grafana.",
                    notes: "Applied via employee referral — send a polite follow-up note."
                },
                {
                    userId: demoUser._id,
                    company: "Linear",
                    role: "Product Engineer",
                    status: "Wishlist",
                    workMode: "Remote",
                    location: "Remote",
                    salary: "$90k–$115k",
                    appliedDate: daysAgo(1),
                    jobDescription: "TypeScript, React, GraphQL, performance optimization, clean UI engineering.",
                    notes: "Tailor resume to highlight UI polish and Kanban drag-and-drop architecture."
                },
                {
                    userId: demoUser._id,
                    company: "Freshworks",
                    role: "Software Engineer - Cloud & DevOps",
                    status: "Offer",
                    workMode: "Hybrid",
                    location: "Hyderabad, IN",
                    salary: "16 LPA",
                    resumeVersion: "FullStack_2026_v1",
                    appliedDate: daysAgo(21),
                    notes: "Verbal offer received; reviewing breakdown before signing."
                },
                {
                    userId: demoUser._id,
                    company: "Vercel",
                    role: "Frontend Infrastructure Engineer",
                    status: "Rejected",
                    workMode: "Remote",
                    location: "Remote",
                    resumeVersion: "FullStack_2026_v1",
                    appliedDate: daysAgo(16),
                    notes: "Role filled internally; recruiter invited to reapply next quarter."
                }
            ]);
        }

        const token = Jwt.sign({ id: demoUser._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
        setAuthCookie(res, token);
        res.json({
          user: {
            id: demoUser._id,
            name: demoUser.name,
            email: demoUser.email,
          },
        });
    } catch (err) {
        console.error("Demo login error:", err);
        res.status(500).json({ message: "Failed to start demo session" });
    }
};

exports.logout = (req, res) => {
    clearAuthCookie(res);
    res.json({ message: "Logged out" });
};