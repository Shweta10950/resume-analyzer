const mongoose = require('mongoose');

const ResumeSchema = new mongoose.Schema({
    fileName: String,
    fileSize: Number,
    text: String,
    skills: [String],
    education: [String],
    experience: [String],
    projects: [String],
    uploadedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Resume', ResumeSchema);