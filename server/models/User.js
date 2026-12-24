const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254
    },
    password: {
        type: String,
        required: false,
        default: "",
        select: false
    },
    googleId : {
        type:String,
        default: undefined
    },
    gmail: {
        connected: { type: Boolean, default: false },
        email: { type: String, default: "" },
        accessToken: { type: String, default: "", select: false },
        refreshToken: { type: String, default: "", select: false },
        expiryDate: { type: Number, default: 0 },
        lastSyncedAt: { type: Date, default: null }
    }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
