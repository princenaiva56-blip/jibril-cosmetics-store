const pool = require("../config/db");
const { updateOrderStatus } = require("../services/orderStockService");

const getAdminOrders = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                o.id,
                o.customer_name,
                o.phone_number,
                o.delivery_address,
                o.delivery_instructions,
                o.total_amount,
                o.order_status,
                o.payment_status,
                o.created_at,

                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id', oi.id,
                                'product_id', oi.product_id,
                                'product_name', p.name,
                                'quantity', oi.quantity,
                                'unit_price', oi.unit_price,
                                'subtotal', oi.quantity * oi.unit_price
                            )
                        )
                        FROM order_items oi
                        LEFT JOIN products p ON p.id = oi.product_id
                        WHERE oi.order_id = o.id
                    ),
                    '[]'::json
                ) AS items,

                (
                    SELECT json_build_object(
                        'payment_method', pay.payment_method,
                        'amount', pay.amount,
                        'phone_number', pay.phone_number,
                        'transaction_reference', pay.transaction_reference,
                        'status', pay.status,
                        'created_at', pay.created_at
                    )
                    FROM payments pay
                    WHERE pay.order_id = o.id
                    ORDER BY pay.created_at DESC
                    LIMIT 1
                ) AS payment

            FROM orders o
            ORDER BY o.created_at DESC;
        `);

        res.status(200).json(result.rows);

    } catch (error) {
        console.error("Get admin orders error:", error);
        res.status(500).json({
            message: "Failed to fetch orders."
        });
    }
};

//Change Order Status
const changeOrderStatus = async (req, res) => {
    try {
        const orderId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const result = await updateOrderStatus(orderId, status);

        res.status(200).json(result);

    } catch (error) {
        console.error("Change order status error:", error);

        res.status(error.statusCode || (
            error.message.startsWith("Only ") ||
            error.message.startsWith("Cancelled ") ||
            error.message.startsWith("Paid ") ||
            error.message.startsWith("Invalid ")
                ? 409
                : 500
        )).json({
            message: error.message || "Failed to update order status."
        });
    }
};


module.exports = {
    getAdminOrders,
    changeOrderStatus
};