const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    targetRole: {
        type: String,
        trim: true,
        maxlength: 120,
        default: "",
    },
    fileName: {
        type: String,
        trim: true,
        maxlength: 200,
        default: "",
    },
    rawText: {
       type: String,
       required: true,
       maxlength: 40000 
    },
    skills: {
        type: [String],
        default: []
    }
}, {timestamps: true});

resumeSchema.index({ userId: 1, updatedAt: -1});
module.exports = mongoose.model('Resume', resumeSchema);