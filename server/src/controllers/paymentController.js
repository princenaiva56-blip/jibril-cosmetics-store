
const pool = require("../config/db");
const { initiateStkPush } = require("../services/darajaPaymentService");

const initiatePayment = async (req, res) => {
    let client;
    let payment;

    try {
        const orderId = Number(req.params.orderId);

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");

        // Lock the order to prevent simultaneous payment attempts.
        const orderResult = await client.query(
            `SELECT
                id,
                total_amount,
                phone_number,
                order_status,
                payment_status,
                stock_reserved,
                stock_restored
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [orderId]
        );

        if (orderResult.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Order not found."
            });
        }

        const order = orderResult.rows[0];

        if (order.order_status === "cancelled") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "This order has been cancelled."
            });
        }

        if (order.payment_status === "paid") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "This order has already been paid."
            });
        }

        if (order.payment_status !== "pending" || !order.stock_reserved || order.stock_restored) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "This order is not available for payment."
            });
        }

        // Prevent another pending or successful attempt.
        const existingPayment = await client.query(
            `SELECT id, status
             FROM payments
             WHERE order_id = $1
             AND status IN ('pending', 'successful')
             LIMIT 1`,
            [order.id]
        );

        if (existingPayment.rowCount > 0) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "A payment attempt already exists for this order.",
                paymentStatus: existingPayment.rows[0].status
            });
        }

        // Create a pending payment record.
        const paymentResult = await client.query(
            `INSERT INTO payments (
                order_id,
                payment_method,
                amount,
                phone_number,
                status
            )
            VALUES ($1, $2, $3, $4, 'pending')
            RETURNING *`,
            [
                order.id,
                "mpesa",
                order.total_amount,
                order.phone_number
            ]
        );

        payment = paymentResult.rows[0];

        await client.query("COMMIT");

        // Release the database connection before calling Safaricom.
        client.release();
        client = null;

        // Initiate STK Push outside the database transaction.
        const stkResponse = await initiateStkPush(
            order,
            order.phone_number
        );

        // Save Safaricom's request identifiers.
        await pool.query(
            `UPDATE payments
             SET checkout_request_id = $1,
                 merchant_request_id = $2
             WHERE id = $3`,
            [
                stkResponse.checkoutRequestId,
                stkResponse.merchantRequestId,
                payment.id
            ]
        );

        return res.status(202).json({
            message: "Payment request sent. Check your phone for the M-Pesa prompt.",
            orderId: order.id,
            paymentId: payment.id,
            paymentStatus: "pending",
            customerMessage: stkResponse.customerMessage
        });

    } catch (error) {
        console.error("Payment initiation error:", error.message);

        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Payment rollback failed:", rollbackError.message);
            }
        }

        return res.status(502).json({
            message: "We could not confirm the payment request. Your order remains pending. Please do not place another order.",
            paymentStatus: "pending"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

//normalize phone number
const normalizeKenyanPhone = (phone) => {
    let value = String(phone || "").replace(/\D/g, "");

    if (value.startsWith("0")) {
        value = `254${value.slice(1)}`;
    } else if (value.length === 9) {
        value = `254${value}`;
    }

    return value;
};


const { restoreOrderStock } = require("../services/orderStockService");

const handlePaymentCallback = async (req, res) => {
    let client;
    let orderIdToRestore = null;

    try {
        const callback = req.body?.Body?.stkCallback;

        if (!callback) {
            return res.status(400).json({
                message: "Invalid callback payload."
            });
        }

        const {
            MerchantRequestID,
            CheckoutRequestID,
            ResultCode,
            ResultDesc
        } = callback;

        if (
            !CheckoutRequestID ||
            !MerchantRequestID ||
            ResultCode === undefined
        ) {
            return res.status(400).json({
                message: "Incomplete callback information."
            });
        }

        client = await pool.connect();
        await client.query("BEGIN");

        // Find and lock the payment and its order.
        const paymentResult = await client.query(
            `SELECT
                p.id AS payment_id,
                p.order_id,
                p.amount AS payment_amount,
                p.phone_number,
                p.status AS payment_status,
                p.merchant_request_id,
                o.total_amount,
                o.payment_status AS order_payment_status,
                o.stock_reserved
             FROM payments p
             JOIN orders o ON o.id = p.order_id
             WHERE p.checkout_request_id = $1
             FOR UPDATE OF p, o`,
            [CheckoutRequestID]
        );

        if (paymentResult.rowCount === 0) {
            await client.query("ROLLBACK");

            console.error(
                "Unmatched Daraja callback:",
                CheckoutRequestID
            );

            return res.status(200).json({
                ResultCode: 0,
                ResultDesc: "Accepted"
            });
        }

        const payment = paymentResult.rows[0];

        // Verify the merchant request identifier.
        if (payment.merchant_request_id !== MerchantRequestID) {
            throw new Error("Merchant request ID mismatch.");
        }

        // Ignore duplicate or already processed callbacks.
        if (payment.payment_status !== "pending") {
            await client.query("COMMIT");

            return res.status(200).json({
                ResultCode: 0,
                ResultDesc: "Already processed"
            });
        }

        if (Number(ResultCode) === 0) {
            // Extract successful payment metadata.
            const metadataItems =
                callback.CallbackMetadata?.Item || [];

            const metadata = Object.fromEntries(
                metadataItems
                    .filter(item =>
                        item.Name && item.Value !== undefined
                    )
                    .map(item => [item.Name, item.Value])
            );

            const receipt = metadata.MpesaReceiptNumber;
            const paidAmount = Number(metadata.Amount);
            const paidPhone = String(metadata.PhoneNumber || "");

const expectedPhone = normalizeKenyanPhone(payment.phone_number);
const actualPhone = normalizeKenyanPhone(paidPhone);

            // Verify transaction details before marking as paid.
            if (
                !receipt ||
                !Number.isFinite(paidAmount) ||
                paidAmount !== Number(payment.payment_amount) ||
                paidAmount !== Number(payment.total_amount) ||
                actualPhone !== expectedPhone
            ) {
                throw new Error(
                    "Payment callback details failed verification."
                );
            }

            await client.query(
                `UPDATE payments
                 SET status = 'successful',
                     transaction_reference = $1,
                     result_code = $2,
                     result_description = $3
                 WHERE id = $4`,
                [
                    receipt,
                    String(ResultCode),
                    ResultDesc,
                    payment.payment_id
                ]
            );

            await client.query(
                `UPDATE orders
                 SET payment_status = 'paid'
                 WHERE id = $1`,
                [payment.order_id]
            );

        } else {
            // Record failed payment.
            await client.query(
                `UPDATE payments
                 SET status = 'failed',
                     result_code = $1,
                     result_description = $2
                 WHERE id = $3`,
                [
                    String(ResultCode),
                    ResultDesc,
                    payment.payment_id
                ]
            );

            await client.query(
                `UPDATE orders
                 SET payment_status = 'failed',
                     order_status = 'cancelled'
                 WHERE id = $1`,
                [payment.order_id]
            );

            orderIdToRestore = payment.order_id;
        }

        await client.query("COMMIT");

        // Restore reserved stock after the database transaction.
        if (orderIdToRestore !== null) {
            try {
                await restoreOrderStock(orderIdToRestore);
            } catch (restoreError) {
                console.error(
                    "Stock restoration needs attention:",
                    restoreError.message
                );
            }
        }

        return res.status(200).json({
            ResultCode: 0,
            ResultDesc: "Accepted"
        });

    } catch (error) {
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Callback rollback failed:", rollbackError.message);
            }
        }

        console.error("Daraja callback error:", error.message);

        return res.status(200).json({
            ResultCode: 0,
            ResultDesc: "Accepted"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


const getPaymentStatus = async (req, res) => {
    try {
        const orderId = Number(req.params.orderId);

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const result = await pool.query(
            `SELECT
                o.id AS order_id,
                o.payment_status AS order_payment_status,
                p.status AS payment_status,
                p.result_description
             FROM orders o
             LEFT JOIN payments p ON p.order_id = o.id
             WHERE o.id = $1
             ORDER BY p.created_at DESC
             LIMIT 1`,
            [orderId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const record = result.rows[0];

        return res.status(200).json({
            orderId: record.order_id,
            paymentStatus:
                record.order_payment_status === "paid"
                    ? "successful"
                    : record.payment_status || "pending",
            message: record.result_description
        });

    } catch (error) {
        console.error("Get payment status error:", error.message);

        return res.status(500).json({
            message: "Unable to retrieve payment status."
        });
    }
};


module.exports = { initiatePayment, handlePaymentCallback, getPaymentStatus };
