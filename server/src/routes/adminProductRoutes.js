const express = require("express");
const router = express.Router();

const requireAdmin = require("../middleware/adminAuth");
const upload = require("../middleware/imageUpload");

const {
    getAdminProducts,
    createAdminProduct,
    updateAdminProduct,
    adjustProductStock,
    deactivateAdminProduct,
    restoreAdminProduct,
    getStockMovements
} = require("../controllers/adminProductController");

const {
    uploadProductImage
} = require("../controllers/adminProductImageController");

router.get("/", requireAdmin, getAdminProducts);

router.post("/", requireAdmin, createAdminProduct);

router.get("/stock-movements", requireAdmin, getStockMovements);

// Product image upload
router.post(
    "/:id/image",
    requireAdmin,
    (req, res, next) => {
        upload.single("image")(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    message: error.message
                });
            }

            next();
        });
    },
    uploadProductImage
);

router.put("/:id", requireAdmin, updateAdminProduct);
router.patch("/:id/deactivate", requireAdmin, deactivateAdminProduct);
router.patch("/:id/restore", requireAdmin, restoreAdminProduct);
router.patch("/:id/stock", requireAdmin, adjustProductStock);

module.exports = router;