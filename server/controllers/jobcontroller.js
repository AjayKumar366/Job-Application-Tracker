const mongoose = require('mongoose');
const Job = require('../models/job');

const ALLOWED_FIELDS = [
    "company",
    "role",
    "status",
    "workMode",
    "location",
    "salary",
    "jobUrl",
    "resumeVersion",
    "referral",
    "appliedDate",
    "interviewDate",
    "followUpDate",
    "jobDescription",
    "notes"
];

const pickAllowedFields = (body) => {
    const data = {};
    for (const field of ALLOWED_FIELDS) {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    }
    return data;
};

exports.createjobs = async (req, res) => {
    try {
        const data = pickAllowedFields(req.body);
        if (!data.company || !data.role) {
            return res.status(400).json({ message: "Company and role are required" });
        }

        const job = await Job.create({
            ...data,
            userId: req.user.id
        });
        res.status(201).json(job);
    } catch (err) {
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).json({ message: "Invalid job data", details: err.message });
        }
        console.error("Create job error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.getjobs = async (req, res) => {
    try {
        const { q, status, workMode, sort = "newest" } = req.query;
        const filter = { userId: req.user.id };

        if (status && status !== "All") {
            filter.status = status;
        }
        if (workMode && workMode !== "All") {
            filter.workMode = workMode;
        }
        if (q && q.trim()) {
            const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [
                { company: regex },
                { role: regex },
                { location: regex },
                { notes: regex }
            ];
        }

        const sortMap = {
            newest: { appliedDate: -1, createdAt: -1 },
            oldest: { appliedDate: 1 },
            company: { company: 1 },
            interview: { interviewDate: 1 }
        };

        const jobs = await Job.find(filter).sort(sortMap[sort] || sortMap.newest);
        res.json(jobs);
    } catch (err) {
        console.error("Get jobs error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.getJobStats = async (req, res) => {
    try {
        const jobs = await Job.find({ userId: req.user.id });
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const byStatus = {
            Wishlist: 0,
            Applied: 0,
            OA: 0,
            Interview: 0,
            Offer: 0,
            Rejected: 0
        };

        let upcomingInterviews = 0;
        let overdueFollowUps = 0;

        for (const job of jobs) {
            if (byStatus[job.status] !== undefined) {
                byStatus[job.status] += 1;
            }
            if (job.interviewDate && new Date(job.interviewDate) >= now) {
                upcomingInterviews += 1;
            }
            if (
                (job.followUpDate && new Date(job.followUpDate) < now && job.status !== "Rejected" && job.status !== "Offer") ||
                (job.status === "Applied" && !job.followUpDate && new Date(job.appliedDate) < sevenDaysAgo)
            ) {
                overdueFollowUps += 1;
            }
        }

        const totalApplied = jobs.filter((j) => j.status !== "Wishlist").length;
        const responses = byStatus.OA + byStatus.Interview + byStatus.Offer + byStatus.Rejected;
        const interviews = byStatus.Interview + byStatus.Offer;

        res.json({
            total: jobs.length,
            byStatus,
            responseRate: totalApplied ? Math.round((responses / totalApplied) * 100) : 0,
            interviewRate: totalApplied ? Math.round((interviews / totalApplied) * 100) : 0,
            upcomingInterviews,
            overdueFollowUps
        });
    } catch (err) {
        console.error("Stats error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.exportJobsCsv = async (req, res) => {
    try {
        const jobs = await Job.find({ userId: req.user.id }).sort({ appliedDate: -1 });
        const headers = [
            "Company", "Role", "Status", "Work Mode", "Location",
            "Salary", "Applied Date", "Interview Date", "Follow-Up Date",
            "Resume Version", "Referral", "Job URL", "Notes"
        ];

        const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
        const formatDate = (d) => (d ? new Date(d).toISOString().split("T")[0] : "");

        const rows = jobs.map((j) => [
            j.company, j.role, j.status, j.workMode, j.location,
            j.salary, formatDate(j.appliedDate), formatDate(j.interviewDate),
            formatDate(j.followUpDate), j.resumeVersion, j.referral, j.jobUrl, j.notes
        ].map(escapeCsv).join(","));

        const csv = [headers.join(","), ...rows].join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", 'attachment; filename="job-applications.csv"');
        res.send(csv);
    } catch (err) {
        console.error("CSV export error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.updatejobs = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid job ID" });
        }

        const updates = pickAllowedFields(req.body);
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "No valid fields provided for update" });
        }

        const job = await Job.findOneAndUpdate(
            { _id: id, userId: req.user.id },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!job) {
            return res.status(404).json({ message: "Job not found" });
        }
        res.status(200).json(job);
    } catch (err) {
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).json({ message: "Invalid job data", details: err.message });
        }
        console.error("Update job error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.deletejobs = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid job ID" });
        }

        const job = await Job.findOneAndDelete({ _id: id, userId: req.user.id });
        if (!job) {
            return res.status(404).json({ message: "Job not found" });
        }
        res.status(200).json({ message: "Job deleted successfully" });
    } catch (err) {
        console.error("Delete job error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.bulkDeleteJobs = async (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: "Select at least one application to delete." });
        }

        const validIds = [...new Set(ids)]
            .slice(0, 100)
            .filter((id) => mongoose.Types.ObjectId.isValid(id));

        if (validIds.length === 0) {
            return res.status(400).json({ message: "No valid application IDs provided." });
        }

        const result = await Job.deleteMany({
            _id: { $in: validIds },
            userId: req.user.id
        });

        res.json({
            deletedCount: result.deletedCount,
            deletedIds: validIds
        });
    } catch (err) {
        console.error("Bulk delete jobs error:", err);
        res.status(500).json({ message: "Failed to delete selected applications" });
    }
};