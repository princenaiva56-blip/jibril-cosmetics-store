const pool = require("../config/db");

//retrieve products
const getProducts = async (req, res) => {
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
                c.name AS category_name
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
            WHERE p.is_active = TRUE
            ORDER BY p.created_at DESC
        `);

        res.status(200).json(result.rows);

    } catch (error) {
        console.error("Error fetching products:", error.message);
        res.status(500).json({
            message: "Failed to fetch products"
        });
    }
}

//Create Products
const createProduct = async (req, res) => {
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

        //validate name and price
        if(!name || price === undefined){
            return res.status(400).json({
                message: "Name and price are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO products
             (name, brand, description, price, image_url, stock_quantity, category_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                name,
                brand,
                description,
                price,
                image_url,
                stock_quantity ?? 0,
                category_id ?? null
            ]
        );

        res.status(201).json({
            message: "Product created successfully",
            product: result.rows[0]
        });
    } catch (error) {
        console.error("Error creating product", error.message);
        res.status(500).json({
            message: "Failed to create product"
        });
    }
}

//Updating Product
const updateProduct = async (req, res) => {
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

        const result = await pool.query(
            `UPDATE products
             SET name = $1,
                 brand = $2,
                 description = $3,
                 price = $4,
                 image_url = $5,
                 stock_quantity = $6,
                 category_id = $7
             WHERE id = $8
             RETURNING *`,
            [
                name,
                brand,
                description,
                price,
                image_url,
                stock_quantity,
                category_id,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product updated successfully",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error updating product:", error.message);
        res.status(500).json({
            message: "Failed to update product"
        });
    }
};

//Delete Product
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE products
             SET is_active = FALSE
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product deactivated successfully",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error deactivating product:", error.message);
        res.status(500).json({
            message: "Failed to deactivate product"
        });
    }
};

// Restore Product
const restoreProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE products
             SET is_active = TRUE
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product restored successfully",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error restoring product:", error.message);
        res.status(500).json({
            message: "Failed to restore product"
        });
    }
};


module.exports = { getProducts, createProduct, updateProduct, deleteProduct, restoreProduct };