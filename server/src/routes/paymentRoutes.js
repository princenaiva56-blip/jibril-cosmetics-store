
const express = require("express");
const router = express.Router();

const {
    initiatePayment,
    handlePaymentCallback,
    getPaymentStatus
} = require("../controllers/paymentController");

router.post("/callback", handlePaymentCallback);

router.post("/:orderId/initiate", initiatePayment);

router.get("/:orderId/status", getPaymentStatus);

module.exports = router;
