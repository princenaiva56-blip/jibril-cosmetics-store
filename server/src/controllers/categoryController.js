const pool = require("../config/db");

//Retrieve Category
const getCategories = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM categories ORDER BY name ASC"
        );

        res.status(200).json(result.rows);

    } catch (error) {
        console.error("Error fetching categories:", error.message);
        res.status(500).json({
            message: "Failed to fetch categories"
        });
    }
};

//Create category
const createCategory = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Category name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO categories (name)
             VALUES ($1)
             RETURNING *`,
            [name.trim()]
        );

        res.status(201).json({
            message: "Category created successfully",
            category: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "This category already exists"
            });
        }

        console.error("Error creating category:", error.message);
        res.status(500).json({
            message: "Failed to create category"
        });
    }
};

module.exports = { getCategories, createCategory };