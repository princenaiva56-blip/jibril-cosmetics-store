const express = require("express");
const router = express.Router();

const requireAdmin = require("../middleware/adminAuth");
const {
    getAdminOrders,
    changeOrderStatus
} = require("../controllers/adminOrderController");

router.get("/", requireAdmin, getAdminOrders);
router.patch("/:id/status", requireAdmin, changeOrderStatus);

module.exports = router;