const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    createjobs,
    getjobs,
    getJobStats,
    exportJobsCsv,
    updatejobs,
    deletejobs,
    bulkDeleteJobs
} = require('../controllers/jobcontroller');

router.post("/", auth, createjobs);
router.get("/", auth, getjobs);
router.get("/stats", auth, getJobStats);
router.get("/export", auth, exportJobsCsv);
router.put("/:id", auth, updatejobs);
router.delete("/:id", auth, deletejobs);
router.post("/bulk/delete", auth, bulkDeleteJobs);

module.exports = router;