const express = require("express");
const router = express.Router();

const { getAdminPayments } = require("../controllers/adminPaymentController");
const requireAdmin = require("../middleware/adminAuth");

router.get("/", requireAdmin, getAdminPayments);

module.exports = router;