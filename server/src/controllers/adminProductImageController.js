const cloudinary = require("../config/cloudinary");
const pool = require("../config/db");

const uploadProductImage = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image."
            });
        }

        const productResult = await pool.query(
            "SELECT id, name FROM products WHERE id = $1",
            [productId]
        );

        if (productResult.rows.length === 0) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        const uploadResult = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: "jibril-cosmetics/products",
                    public_id: `product-${productId}-${Date.now()}`,
                    resource_type: "image"
                },
                (error, result) => {
                    if (error) {
                        return reject(error);
                    }

                    resolve(result);
                }
            );

            uploadStream.end(req.file.buffer);
        });

        const imageUrl = uploadResult.secure_url;

        const updatedProduct = await pool.query(
            `UPDATE products
             SET image_url = $1
             WHERE id = $2
             RETURNING id, name, image_url`,
            [imageUrl, productId]
        );

        return res.status(200).json({
            message: "Product image uploaded successfully.",
            product: updatedProduct.rows[0]
        });

    } catch (error) {
        console.error("Product image upload error:", error);

        return res.status(500).json({
            message: "Failed to upload product image."
        });
    }
};

module.exports = {
    uploadProductImage
};