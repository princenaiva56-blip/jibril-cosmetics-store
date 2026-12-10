const express = require("express");
const router = express.Router();

//product routes
const { getProducts, createProduct, updateProduct, deleteProduct, restoreProduct } = require("../controllers/productController");

router.get("/", getProducts);
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);
router.patch("/:id/restore", restoreProduct)

module.exports = router;