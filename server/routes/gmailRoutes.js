const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    getAuthUrl,
    handleCallback,
    getStatus,
    syncEmails,
    disconnectGmail,
    googleLogin
} = require('../controllers/gmailController');

router.get("/auth-url", auth, getAuthUrl);
router.get("/callback", handleCallback); // Public OAuth callback verified via signed JWT state
router.get("/status", auth, getStatus);
router.post("/sync", auth, syncEmails);
router.delete("/disconnect", auth, disconnectGmail);
router.get("/google-login", googleLogin);

module.exports = router;