const pool = require("../config/db");

const getAdminPayments = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.id AS payment_id,
                p.order_id,
                o.customer_name,
                o.phone_number,
                p.amount,
                p.payment_method,
                p.transaction_reference,
                p.status AS payment_status,
                p.result_description,
                p.created_at
            FROM payments p
            JOIN orders o ON o.id = p.order_id
            ORDER BY p.created_at DESC
        `);

        res.status(200).json(result.rows);

    } catch (error) {
        console.error("Get admin payments error:", error);

        res.status(500).json({
            message: "Failed to fetch payment records."
        });
    }
};

module.exports = {
    getAdminPayments
};