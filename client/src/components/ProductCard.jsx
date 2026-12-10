
import { Link } from "react-router-dom";
import "./ProductCard.css";

function ProductCard({ product, addToCart }) {
  return (
    <article className="product-card">
      <Link
        to={`/products/${product.id}`}
        className="product-card-link"
      >
        <div className="product-image">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
            />
          ) : (
            <div className="image-placeholder">
              IMAGE COMING SOON
            </div>
          )}
        </div>

        <div className="product-info">
          <span className="product-category">
            {product.category_name || "Beauty"}
          </span>

          <h3>{product.name}</h3>

          <p className="product-brand">{product.brand}</p>

          <p className="product-price">
            KSh {Number(product.price).toLocaleString()}
          </p>
        </div>
      </Link>

      <button
        type="button"
        className="quick-add"
        onClick={() => addToCart(product)}
      >
        ADD TO BAG +
      </button>
    </article>
  );
}

export default ProductCard;
