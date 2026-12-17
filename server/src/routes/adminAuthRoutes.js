
const express = require("express");
const router = express.Router();

const {
    loginAdmin,
    logoutAdmin,
    getAdminSession
} = require("../controllers/adminAuthController");

const requireAdmin = require("../middleware/adminAuth");

router.post("/login", loginAdmin);
router.post("/logout", requireAdmin, logoutAdmin);
router.get("/session", requireAdmin, getAdminSession);

module.exports = router;
