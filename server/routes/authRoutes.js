const express = require('express');
const router = express.Router();
const { signup, login, getMe } = require('../controllers/authcontroller');
const auth = require('../middleware/auth');

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", auth, getMe);

module.exports = router;