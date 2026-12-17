const pool = require("../config/db");
const { restoreOrderStock } = require("../services/orderStockService");

const createOrder = async (req, res) => {
    let client;

    try {
        const { customer, items } = req.body;

// Validate incoming order data
if (
    !customer ||
    !customer.name ||
    !customer.phone ||
    !customer.deliveryLocation
) {
    return res.status(400).json({
        message: "Please provide all required delivery details."
    });
}

if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
        message: "Your cart is empty."
    });
}

//Validate Cart Items using for...of loop
for (const item of items) {
    if (!item || typeof item !== "object") {
        return res.status(400).json({
            message: "Invalid product or quantity in your cart."
        });
    }

    if (
        !Number.isInteger(Number(item.productId)) ||
        Number(item.productId) <= 0 ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0
    ) {
        return res.status(400).json({
            message: "Invalid product or quantity in your cart."
        });
    }
}

//Extract productIds
const productIds = items.map(item => Number(item.productId));

//Prevent duplicate products in the request
const uniqueProductIds = new Set(productIds);

if (uniqueProductIds.size !== productIds.length) {
    return res.status(400).json({
        message: "Your cart contains duplicate products."
    });
}

//Begin transaction
client = await pool.connect();
await client.query("BEGIN");

//Fetch products from postgreSQL
const result = await client.query(
    `SELECT id, name, price, stock_quantity
     FROM products
     WHERE id = ANY($1::int[])
     AND is_active = TRUE
     FOR UPDATE`,
    [productIds]
);
const products = result.rows;

//Verify every product exists
if (products.length !== items.length) {
    await client.query("ROLLBACK");

    return res.status(400).json({
        message: "One or more products are unavailable."
    });
}

//Check stock availability
for (const item of items) {
    const product = products.find(
        product => product.id === Number(item.productId)
    );

if (Number(item.quantity) > Number(product.stock_quantity)) {
    await client.query("ROLLBACK");

    return res.status(409).json({
        message: `${product.name} does not have enough stock available.`
    });
}
}

//Calculate the order total
let totalAmountCents = 0;

for (const item of items) {
    const product = products.find(
        product => product.id === Number(item.productId)
    );

    const priceInCents = Math.round(Number(product.price) * 100);

    totalAmountCents += priceInCents * Number(item.quantity);
}

const totalAmount = (totalAmountCents / 100).toFixed(2);

//Insert order into PostgreSQL
const orderResult = await client.query(
    `INSERT INTO orders (
        customer_name,
        phone_number,
        delivery_address,
        delivery_instructions,
        total_amount,
        stock_reserved
    )
    VALUES ($1, $2, $3, $4, $5, TRUE)
    RETURNING *`,
    [
        customer.name,
        customer.phone,
        customer.deliveryLocation,
        customer.instructions || null,
        totalAmount
    ]
);

const order = orderResult.rows[0];

//Insert Order Items
for (const item of items) {
    const product = products.find(
        product => product.id === Number(item.productId)
    );

    await client.query(
        `INSERT INTO order_items (
            order_id,
            product_id,
            quantity,
            unit_price
        )
        VALUES ($1, $2, $3, $4)`,
        [
            order.id,
            product.id,
            Number(item.quantity),
            product.price
        ]
    );

 const stockUpdate = await client.query(
  `UPDATE products
   SET stock_quantity = stock_quantity - $1
   WHERE id = $2
   AND stock_quantity >= $1`,
  [Number(item.quantity), product.id]
);

if (stockUpdate.rowCount !== 1) {
  throw new Error("Stock reservation failed.");
}
}



//Commit transaction
await client.query("COMMIT");

//Send a response
return res.status(201).json({
    message: "Order created successfully.",
    order
});

    } catch (error) {
    console.error("Error creating order:", error.message);

if (client) {
    try {
        await client.query("ROLLBACK");
    } catch (rollbackError) {
        console.error("Rollback failed:", rollbackError.message);
    }
}

    res.status(500).json({
        message: "Something went wrong while creating your order."
    });
} finally {
    if (client) {
        client.release();
    }
}
};

//Order cancellation
const cancelOrder = async (req, res) => {
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            message: "Invalid order ID."
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const orderResult = await client.query(
            `SELECT id, order_status, payment_status,
                    stock_reserved, stock_restored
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

        if (
            order.payment_status !== "pending" ||
            order.order_status !== "pending"
        ) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "Only pending unpaid orders can be cancelled."
            });
        }

        await client.query(
            `UPDATE orders
             SET order_status = 'cancelled'
             WHERE id = $1`,
            [orderId]
        );

        await client.query("COMMIT");

        const restoration = order.stock_reserved
            ? await restoreOrderStock(orderId)
            : null;

        return res.status(200).json({
            message: "Order cancelled successfully.",
            orderId,
            stockRestoration: restoration
        });

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});

        console.error("Cancel order error:", error);

        return res.status(500).json({
            message: "Could not cancel order."
        });

    } finally {
        client.release();
    }
};


module.exports = { createOrder, cancelOrder };