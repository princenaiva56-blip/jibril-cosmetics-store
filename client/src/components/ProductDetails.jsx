
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ProductDetails.css";

function ProductDetails({ products, addToCart }) {
    const { productId } = useParams();
    const navigate = useNavigate();
    const [quantity, setQuantity] = useState(1);

    const product = products.find(
        item => String(item.id) === productId
    );

    if (!product) {
        return (
            <main className="product-details-page">
                <div className="product-not-found">
                    <h2>Product not found</h2>
                    <p>This product may no longer be available.</p>
                    <button onClick={() => navigate("/")}>
                        Back to shopping
                    </button>
                </div>
            </main>
        );
    }

    const stock = Number(product.stock_quantity ?? 0);
    const isOutOfStock = stock <= 0;

    const handleAddToCart = () => {
        addToCart(product, quantity);
    };

    return (
        <main className="product-details-page">
            <button
                className="details-back-button"
                onClick={() => navigate(-1)}
            >
                ← Back
            </button>

            <div className="product-details-layout">
                <div className="details-image">
                    {product.image_url ? (
                        <img
                            src={product.image_url}
                            alt={product.name}
                        />
                    ) : (
                        <div className="image-placeholder">
                            IMAGE COMING SOON
                        </div>
                    )}
                </div>

                <div className="details-info">
                    <span className="details-category">
                        {product.category_name || "Beauty"}
                    </span>

                    <p className="details-brand">
                        {product.brand}
                    </p>

                    <h1>{product.name}</h1>

                    <p className="details-price">
                        KSh {Number(product.price).toLocaleString()}
                    </p>

                    <div className="details-stock">
                        {isOutOfStock
                            ? "Out of stock"
                            : `${stock} available`}
                    </div>

                    <div className="details-divider" />

                    <h3>Product Description</h3>

                    <p className="details-description">
                        {product.description ||
                            "Discover this quality beauty product from Jibril Cosmetics."}
                    </p>

                    <div className="quantity-control">
                        <span>Quantity</span>

                        <div className="quantity-buttons">
                            <button
                                onClick={() =>
                                    setQuantity(current =>
                                        Math.max(1, current - 1)
                                    )
                                }
                                disabled={quantity <= 1}
                                aria-label="Decrease quantity"
                            >
                                −
                            </button>

                            <span>{quantity}</span>

                            <button
                                onClick={() =>
                                    setQuantity(current =>
                                        Math.min(stock, current + 1)
                                    )
                                }
                                disabled={quantity >= stock}
                                aria-label="Increase quantity"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    <button
                        className="details-add-button"
                        onClick={handleAddToCart}
                        disabled={isOutOfStock}
                    >
                        {isOutOfStock ? "OUT OF STOCK" : "ADD TO BAG"}
                    </button>
                </div>
            </div>
        </main>
    );
}

export default ProductDetails;
