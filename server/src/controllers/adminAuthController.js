const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const createAdmin = async (req, res) => {

const suppliedKey = req.headers["x-admin-setup-key"];
const actualKey = process.env.ADMIN_SETUP_KEY;

if (
    !suppliedKey ||
    !actualKey ||
    suppliedKey.length !== actualKey.length ||
    !crypto.timingSafeEqual(
        Buffer.from(suppliedKey),
        Buffer.from(actualKey)
    )
) {
    return res.status(403).json({
        message: "Admin setup not authorized."
    });
}

    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required."
            });
        }

        const existingAdmin = await pool.query(
            "SELECT id FROM admins LIMIT 1"
        );

        if (existingAdmin.rowCount > 0) {
            return res.status(403).json({
                message: "An admin account already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO admins (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, created_at`,
            [name.trim(), email.trim().toLowerCase(), passwordHash]
        );

        return res.status(201).json({
            message: "Admin account created successfully.",
            admin: result.rows[0]
        });

    } catch (error) {
        console.error("Create admin error:", error.message);

        return res.status(500).json({
            message: "Unable to create admin account."
        });
    }
};

const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const result = await pool.query(
            "SELECT * FROM admins WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        if (result.rowCount === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const admin = result.rows[0];

        const passwordMatches = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { id: admin.id },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.cookie("adminToken", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 8 * 60 * 60 * 1000
        });

        return res.status(200).json({
            message: "Login successful.",
            admin: {
                id: admin.id,
                name: admin.name,
                email: admin.email
            }
        });

    } catch (error) {
        console.error("Admin login error:", error.message);

        return res.status(500).json({
            message: "Unable to log in."
        });
    }
};

const logoutAdmin = (req, res) => {
    res.clearCookie("adminToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        message: "Logged out successfully."
    });
};


const getAdminSession = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email FROM admins WHERE id = $1`,
            [req.admin.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Admin account not found."
            });
        }

        res.json({
            admin: result.rows[0]
        });

    } catch (error) {
        console.error("Admin session error:", error);

        res.status(500).json({
            message: "Failed to verify admin session."
        });
    }
};

module.exports = {
    createAdmin,
    loginAdmin,
    logoutAdmin,
    getAdminSession
};
