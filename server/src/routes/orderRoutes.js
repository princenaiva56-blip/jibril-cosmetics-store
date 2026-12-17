const express = require("express");
const router = express.Router();

const {
    createOrder,
    cancelOrder
} = require("../controllers/OrderController");

router.post("/", createOrder);
router.patch("/:orderId/cancel", cancelOrder);

module.exports = router;