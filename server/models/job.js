const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    company: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    role: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    status: {
        type: String,
        enum: ["Wishlist", "Applied", "OA", "Interview", "Offer", "Rejected"],
        default: "Applied"
    },
    workMode: {
        type: String,
        enum: ["Remote", "Hybrid", "Onsite"],
        default: "Hybrid"
    },
    location: {
        type: String,
        trim: true,
        maxlength: 120,
        default: ""
    },
    salary: {
        type: String,
        trim: true,
        maxlength: 80,
        default: ""
    },
    jobUrl: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ""
    },
    resumeVersion: {
        type: String,
        trim: true,
        maxlength: 100,
        default: ""
    },
    referral: {
        type: String,
        trim: true,
        maxlength: 120,
        default: ""
    },
    appliedDate: {
        type: Date,
        default: Date.now
    },
    interviewDate: {
        type: Date,
        default: null
    },
    followUpDate: {
        type: Date,
        default: null
    },
    jobDescription: {
        type: String,
        trim: true,
        maxlength: 5000,
        default: ""
    },
    notes: {
        type: String,
        trim: true,
        maxlength: 3000,
        default: ""
    },
    source: {
        type: String,
        enum: ["manual", "gmail"],
        default: "manual"
    },
    sourcceEmailId: {
        type: String,
        default: undefined
    }
}, { timestamps: true });

jobSchema.index({ userId: 1, appliedDate: -1 }, {unique: true, sparse: true});

module.exports = mongoose.model('Job', jobSchema);