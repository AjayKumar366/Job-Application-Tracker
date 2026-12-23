const express = require("express");
const multer = require('multer');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    createResume,
    getResumes,
    updateResume, 
    deleteResume, 
    analyzeResume
} = require('../controllers/resumeController');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {fileSize: 8 * 1024 * 1024},
    fileFilter: (req, file, cb) => {
        const allowed = ["application/pdf", "text/plain"];
        if(allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only PDF and TEXT files are supported"));
        }
    }
});

const handleUpload = (req, res, next) => {
    upload.single("file")(req, res, (err) =>{
        if(err) {
            return res.status(400).json({ message: err.message});
        }
        next();
    });
};

router.get("/", auth, getResumes);
router.post("/", auth, handleUpload, createResume);
router.post("/analyze", auth, analyzeResume);
router.post("/:id", auth, updateResume);
router.delete("/:id", auth, deleteResume);

module.exports = router;