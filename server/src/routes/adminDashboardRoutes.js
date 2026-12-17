const express = require("express");
const router = express.Router();

const requireAdmin = require("../middleware/adminAuth");

const {
    getDashboardOverview
} = require("../controllers/adminDashboardController");

router.get("/overview", requireAdmin, getDashboardOverview);

module.exports = router;