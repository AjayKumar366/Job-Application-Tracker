const mongoose = require('mongoose');
const pdfParseModule = require('pdf-parse');
const Resume = require('../models/Resume');
const Job = require('../models/job');
const { extractSkills, analyzeAtsMatch } = require('../utils/atsAnalyzer');

const extractPdfText = async (buffer) => {
    // pdf-parse v2 API
    if (typeof pdfParseModule.PDFParse === "function") {
        const parser = new pdfParseModule.PDFParse({ data: buffer });
        try {
            const parsed = await parser.getText();
            return parsed.text?.trim() || "";
        } finally {
            await parser.destroy();
        }
    }

    // pdf-parse v1 fallback
    const fn = typeof pdfParseModule === "function" ? pdfParseModule : pdfParseModule.default;
    const parsed = await fn(buffer);
    return parsed.text?.trim() || "";
};

exports.createResume = async (req, res) => {
    try {
        let rawText = req.body.rawText?.trim() || "";
        let fileName = "";

        if (req.file) {
            fileName = req.file.originalname;
            if (req.file.mimetype === "application/pdf") {
                rawText = await extractPdfText(req.file.buffer);
            } else {
                rawText = req.file.buffer.toString("utf-8").trim();
            }
        }

        if (!rawText) {
            return res.status(400).json({ message: "Resume text could not be extracted. Paste text or upload a text-based PDF/TXT." });
        }

        const title = req.body.title?.trim() || (fileName ? fileName.replace(/\.[^/.]+$/, "") : "Untitled Resume");
        const targetRole = req.body.targetRole?.trim() || "";
        const skills = extractSkills(rawText);

        const resume = await Resume.create({
            userId: req.user.id,
            title,
            targetRole,
            fileName,
            rawText,
            skills
        });

        res.status(201).json(resume);
    } catch (err) {
        console.error("Create resume error:", err);
        res.status(500).json({ message: "Failed to parse or save resume" });
    }
};

exports.getResumes = async (req, res) => {
    try {
        const resumes = await Resume.find({ userId: req.user.id }).sort({ updatedAt: -1 });
        res.json(resumes);
    } catch (err) {
        console.error("Get resumes error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.updateResume = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid resume ID" });
        }

        const updates = {};
        if (req.body.title !== undefined) updates.title = req.body.title.trim();
        if (req.body.targetRole !== undefined) updates.targetRole = req.body.targetRole.trim();
        if (req.body.rawText !== undefined) {
            updates.rawText = req.body.rawText;
            updates.skills = extractSkills(req.body.rawText);
        }

        const resume = await Resume.findOneAndUpdate(
            { _id: id, userId: req.user.id },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!resume) {
            return res.status(404).json({ message: "Resume not found" });
        }
        res.json(resume);
    } catch (err) {
        console.error("Update resume error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.deleteResume = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid resume ID" });
        }

        const resume = await Resume.findOneAndDelete({ _id: id, userId: req.user.id });
        if (!resume) {
            return res.status(404).json({ message: "Resume not found" });
        }
        res.json({ message: "Resume deleted" });
    } catch (err) {
        console.error("Delete resume error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.analyzeResume = async (req, res) => {
    try {
        const { resumeId, resumeText, jobId, jobDescription } = req.body;

        let finalResumeText = resumeText || "";
        if (!finalResumeText && resumeId) {
            if (!mongoose.Types.ObjectId.isValid(resumeId)) {
                return res.status(400).json({ message: "Invalid resume ID" });
            }
            const resume = await Resume.findOne({ _id: resumeId, userId: req.user.id });
            if (!resume) return res.status(404).json({ message: "Resume not found" });
            finalResumeText = resume.rawText;
        }

        let finalJd = jobDescription || "";
        if (!finalJd && jobId && mongoose.Types.ObjectId.isValid(jobId)) {
            const job = await Job.findOne({ _id: jobId, userId: req.user.id });
            if (job) {
                finalJd = [job.role, job.jobDescription, job.notes].filter(Boolean).join("\n");
            }
        }

        if (!finalResumeText.trim() || !finalJd.trim()) {
            return res.status(400).json({ message: "Both resume content and a job description are required." });
        }

        const analysis = analyzeAtsMatch(finalResumeText, finalJd);
        res.json(analysis);
    } catch (err) {
        console.error("ATS analyze error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};