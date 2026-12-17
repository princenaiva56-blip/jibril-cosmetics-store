const pool = require("../config/db");

const getDashboardOverview = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                COUNT(*) AS total_orders,

                COUNT(*) FILTER (
                    WHERE payment_status = 'paid'
                ) AS paid_orders,

                COALESCE(
                    SUM(total_amount) FILTER (
                        WHERE payment_status = 'paid'
                    ), 0
                ) AS total_revenue,

                COUNT(*) FILTER (
                    WHERE payment_status = 'pending'
                ) AS pending_orders

            FROM orders;
        `);

        res.status(200).json({
            overview: result.rows[0]
        });

    } catch (error) {
        console.error("Dashboard overview error:", error);

        res.status(500).json({
            message: "Failed to load dashboard overview."
        });
    }
};

module.exports = { getDashboardOverview };