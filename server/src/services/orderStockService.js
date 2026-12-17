
const pool = require("../config/db");

const restoreOrderStock = async (orderId) => {
    if (!Number.isInteger(Number(orderId)) || Number(orderId) <= 0) {
        throw new Error("Invalid order ID.");
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        // 1. Find and lock the order
        const orderResult = await client.query(
            `SELECT id, order_status, payment_status,
                    stock_reserved, stock_restored
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [Number(orderId)]
        );

        if (orderResult.rowCount === 0) {
            const error = new Error("Order not found.");
            error.statusCode = 404;
            throw error;
        }

        const order = orderResult.rows[0];

        // 2. Check restoration eligibility
        const canRestore =
            order.payment_status === "failed" ||
            (
                order.order_status === "cancelled" &&
                order.payment_status === "pending"
            );

        if (!canRestore) {
            const error = new Error(
                "This order is not eligible for stock restoration."
            );
            error.statusCode = 409;
            throw error;
        }

        // 3. Confirm that stock was reserved
        if (!order.stock_reserved) {
            const error = new Error(
                "No stock reservation exists for this order."
            );
            error.statusCode = 409;
            throw error;
        }

        // 4. Prevent duplicate restoration
        if (order.stock_restored) {
            await client.query("COMMIT");

            return {
                message: "Stock was already restored.",
                orderId: order.id,
                alreadyRestored: true
            };
        }

        // 5. Retrieve the order items
        const itemsResult = await client.query(
            `SELECT product_id, quantity
             FROM order_items
             WHERE order_id = $1`,
            [order.id]
        );

        if (itemsResult.rows.length === 0) {
            throw new Error("Order has no items to restore.");
        }

        // 6. Restore product stock
        for (const item of itemsResult.rows) {
            const stockUpdate = await client.query(
                `UPDATE products
                 SET stock_quantity = stock_quantity + $1
                 WHERE id = $2`,
                [item.quantity, item.product_id]
            );

            if (stockUpdate.rowCount !== 1) {
                throw new Error(
                    `Could not restore stock for product ${item.product_id}.`
                );
            }
        }

        // 7. Mark stock as restored
        await client.query(
            `UPDATE orders
             SET stock_restored = TRUE
             WHERE id = $1`,
            [order.id]
        );

        await client.query("COMMIT");

        return {
            message: "Stock successfully restored.",
            orderId: order.id,
            alreadyRestored: false
        };

    } catch (error) {
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback failed:", rollbackError.message);
            }
        }

        throw error;

    } finally {
        if (client) {
            client.release();
        }
    }
};


const updateOrderStatus = async (orderId, newStatus) => {
    const allowedStatuses = [
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ];

    if (!allowedStatuses.includes(newStatus)) {
        throw new Error("Invalid order status.");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `SELECT id, order_status, payment_status,
                    stock_reserved, stock_restored
             FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [orderId]
        );

        if (result.rowCount === 0) {
            const error = new Error("Order not found.");
            error.statusCode = 404;
            throw error;
        }

        const order = result.rows[0];

        if (order.order_status === "cancelled") {
            throw new Error("Cancelled orders cannot be changed.");
        }

        const validTransitions = {
            pending: ["processing", "cancelled"],
            processing: ["shipped"],
            shipped: ["delivered"],
            delivered: []
        };

        if (!validTransitions[order.order_status]?.includes(newStatus)) {
            throw new Error(
                `Cannot change order from ${order.order_status} to ${newStatus}.`
            );
        }

        if (newStatus === "cancelled") {
            if (order.payment_status === "paid") {
                throw new Error(
                    "Paid orders cannot be cancelled through this action."
                );
            }

            if (
                order.payment_status === "pending" &&
                order.stock_reserved &&
                !order.stock_restored
            ) {
                const items = await client.query(
                    `SELECT product_id, quantity
                     FROM order_items
                     WHERE order_id = $1`,
                    [orderId]
                );

                for (const item of items.rows) {
                    await client.query(
                        `UPDATE products
                         SET stock_quantity = stock_quantity + $1
                         WHERE id = $2`,
                        [item.quantity, item.product_id]
                    );
                }

                await client.query(
                    `UPDATE orders
                     SET stock_restored = TRUE
                     WHERE id = $1`,
                    [orderId]
                );
            }
        } else if (order.payment_status !== "paid") {
            throw new Error(
                "Only paid orders can be processed, shipped or delivered."
            );
        }

        await client.query(
            `UPDATE orders
             SET order_status = $1
             WHERE id = $2`,
            [newStatus, orderId]
        );

        await client.query("COMMIT");

        return { message: "Order status updated successfully." };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


module.exports = { restoreOrderStock, updateOrderStatus };
