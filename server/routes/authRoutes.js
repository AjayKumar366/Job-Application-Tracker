const express = require('express');
const router = express.Router();
const { signup, login, getMe, demoLogin, logout } = require('../controllers/authcontroller');
const auth = require('../middleware/auth');

router.post("/signup", signup);
router.post("/login", login);
router.post("/demo", demoLogin);
router.get("/me", auth, getMe);
router.post("/logout", logout);

module.exports = router;