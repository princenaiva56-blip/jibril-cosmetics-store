
const pool = require("../config/db");

// Get ALL products, including inactive ones
const getAdminProducts = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.id,
                p.name,
                p.brand,
                p.description,
                p.price,
                p.image_url,
                p.stock_quantity,
                p.category_id,
                p.is_active,
                c.name AS category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.created_at DESC
        `);

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Admin products error:", error.message);
        res.status(500).json({
            message: "Failed to fetch products."
        });
    }
};


// Create Product + Record Initial Stock
const createAdminProduct = async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const {
            name,
            brand,
            description,
            price,
            image_url,
            stock_quantity,
            category_id
        } = req.body;

        const initialStock = Number(stock_quantity ?? 0);

        if (
            !name?.trim() ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0 ||
            !Number.isInteger(initialStock) ||
            initialStock < 0
        ) {
            return res.status(400).json({
                message: "Valid product name, price and non-negative whole-number stock are required."
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const result = await client.query(
            `INSERT INTO products
                (name, brand, description, price, image_url,
                 stock_quantity, category_id, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
             RETURNING *`,
            [
                name.trim(),
                brand || null,
                description || null,
                Number(price),
                image_url || null,
                initialStock,
                category_id || null
            ]
        );

        const product = result.rows[0];

        if (initialStock > 0) {
            await client.query(
                `INSERT INTO stock_movements
                    (product_id, admin_id, quantity_change,
                     previous_quantity, new_quantity, reason)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    product.id,
                    req.admin.id,
                    initialStock,
                    0,
                    initialStock,
                    "Initial stock on product creation"
                ]
            );
        }

        await client.query("COMMIT");
        transactionStarted = false;

        res.status(201).json({
            message: "Product created successfully.",
            product
        });

    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        console.error("Create admin product error:", error.message);
        res.status(500).json({
            message: "Failed to create product."
        });
    } finally {
        client.release();
    }
};


// Update Product + Record Stock Changes
const updateAdminProduct = async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const { id } = req.params;

        const {
            name,
            brand,
            description,
            price,
            image_url,
            stock_quantity,
            category_id
        } = req.body;

        if (
            !name?.trim() ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0
        ) {
            return res.status(400).json({
                message: "Valid product name and price are required."
            });
        }

        const requestedStock = Number(stock_quantity);

        if (
            stock_quantity !== undefined &&
            (!Number.isInteger(requestedStock) || requestedStock < 0)
        ) {
            return res.status(400).json({
                message: "Stock quantity must be a non-negative whole number."
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const existingResult = await client.query(
            `SELECT id, stock_quantity
             FROM products
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (existingResult.rowCount === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                message: "Product not found."
            });
        }

        const previousStock = Number(existingResult.rows[0].stock_quantity);

        // If stock_quantity isn't supplied, preserve existing stock.
        const newStock =
            stock_quantity === undefined
                ? previousStock
                : requestedStock;

        const result = await client.query(
            `UPDATE products
             SET name = $1,
                 brand = $2,
                 description = $3,
                 price = $4,
                 image_url = COALESCE($5, image_url),
                 stock_quantity = $6,
                 category_id = $7
             WHERE id = $8
             RETURNING *`,
            [
                name.trim(),
                brand || null,
                description || null,
                Number(price),
                image_url || null,
                newStock,
                category_id || null,
                id
            ]
        );

        const stockChange = newStock - previousStock;

        if (stockChange !== 0) {
            await client.query(
                `INSERT INTO stock_movements
                    (product_id, admin_id, quantity_change,
                     previous_quantity, new_quantity, reason)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    id,
                    req.admin.id,
                    stockChange,
                    previousStock,
                    newStock,
                    "Stock changed through product editing"
                ]
            );
        }

        await client.query("COMMIT");
        transactionStarted = false;

        res.json({
            message: "Product updated successfully.",
            product: result.rows[0]
        });

    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        console.error("Update admin product error:", error.message);
        res.status(500).json({
            message: "Failed to update product."
        });
    } finally {
        client.release();
    }
};


// Adjust Product Stock + Record History
const adjustProductStock = async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const { id } = req.params;
        const { adjustment, reason } = req.body;

        const quantity = Number(adjustment);

        if (
            !Number.isInteger(quantity) ||
            quantity === 0 ||
            typeof reason !== "string" ||
            !reason.trim()
        ) {
            return res.status(400).json({
                message: "A non-zero whole-number adjustment and reason are required."
            });
        }

        await client.query("BEGIN");
        transactionStarted = true;

        const productResult = await client.query(
            `SELECT id, name, stock_quantity
             FROM products
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (productResult.rowCount === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                message: "Product not found."
            });
        }

        const product = productResult.rows[0];
        const previousQuantity = Number(product.stock_quantity);
        const newQuantity = previousQuantity + quantity;

        if (newQuantity < 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                message: "Adjustment would result in negative stock."
            });
        }

        const updatedProduct = await client.query(
            `UPDATE products
             SET stock_quantity = $1
             WHERE id = $2
             RETURNING id, name, stock_quantity`,
            [newQuantity, id]
        );

        await client.query(
            `INSERT INTO stock_movements
                (product_id, admin_id, quantity_change,
                 previous_quantity, new_quantity, reason)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                id,
                req.admin.id,
                quantity,
                previousQuantity,
                newQuantity,
                reason.trim()
            ]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        res.json({
            message: "Stock adjusted successfully.",
            product: updatedProduct.rows[0],
            adjustment: quantity,
            reason: reason.trim()
        });

    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        console.error("Stock adjustment error:", error.message);
        res.status(500).json({
            message: "Failed to adjust stock."
        });
    } finally {
        client.release();
    }
};


// Deactivate Product
const deactivateAdminProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE products
             SET is_active = FALSE
             WHERE id = $1
             RETURNING id, name, is_active`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        res.json({
            message: "Product deactivated successfully.",
            product: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to deactivate product."
        });
    }
};


// Restore Product
const restoreAdminProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE products
             SET is_active = TRUE
             WHERE id = $1
             RETURNING id, name, is_active`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        res.json({
            message: "Product restored successfully.",
            product: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to restore product."
        });
    }
};


// Get Stock Movement History
const getStockMovements = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                sm.id,
                sm.product_id,
                p.name AS product_name,
                sm.admin_id,
                a.name AS admin_name,
                sm.quantity_change,
                sm.previous_quantity,
                sm.new_quantity,
                sm.reason,
                sm.created_at
            FROM stock_movements sm
            JOIN products p ON p.id = sm.product_id
            LEFT JOIN admins a ON a.id = sm.admin_id
            ORDER BY sm.created_at DESC
        `);

        res.status(200).json(result.rows);
    } catch (error) {
        console.error("Get stock movements error:", error);
        res.status(500).json({
            message: "Failed to fetch stock movement history."
        });
    }
};


module.exports = {
    getAdminProducts,
    createAdminProduct,
    updateAdminProduct,
    adjustProductStock,
    deactivateAdminProduct,
    restoreAdminProduct,
    getStockMovements
};
