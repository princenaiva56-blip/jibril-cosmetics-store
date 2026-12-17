const express = require("express");
const router = express.Router();

const requireAdmin = require("../middleware/adminAuth");
const {
    getAdminProducts,
    createAdminProduct,
    updateAdminProduct,
    adjustProductStock,
    deactivateAdminProduct,
    restoreAdminProduct,
    getStockMovements
} = require("../controllers/adminProductController");

router.get("/", requireAdmin, getAdminProducts);
router.post("/", requireAdmin, createAdminProduct);
router.get("/stock-movements", requireAdmin, getStockMovements);
router.put("/:id", requireAdmin, updateAdminProduct);
router.patch("/:id/deactivate", requireAdmin, deactivateAdminProduct);
router.patch("/:id/restore", requireAdmin, restoreAdminProduct);
router.patch("/:id/stock", requireAdmin, adjustProductStock);


module.exports = router;