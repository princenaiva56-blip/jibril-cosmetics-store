const jwt = require("jsonwebtoken");

const requireAdmin = (req, res, next) => {
    const token = req.cookies?.adminToken;

    if (!token) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.admin = {
            id: decoded.id
        };

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired session."
        });
    }
};

module.exports = requireAdmin;
