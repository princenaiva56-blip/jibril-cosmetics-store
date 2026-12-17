
const express = require("express");
const router = express.Router();

const {
    createAdmin,
    loginAdmin,
    logoutAdmin,
    getAdminSession
} = require("../controllers/adminAuthController");

const requireAdmin = require("../middleware/adminAuth");

// Temporary first-admin setup route
router.post("/setup", createAdmin);

router.post("/login", loginAdmin);
router.post("/logout", requireAdmin, logoutAdmin);
router.get("/session", requireAdmin, getAdminSession);

module.exports = router;
