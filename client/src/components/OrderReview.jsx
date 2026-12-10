
import "./OrderReview.css";

function OrderReview({ cartItems, cartTotal, onBack, onContinue }) {
    return (
        <section className="order-review">
            <button type="button" onClick={onBack}>
                ← Back to bag
            </button>

            <h2>Review Your Order</h2>
            <p>Check your items before proceeding.</p>

            <div className="review-items">
                {cartItems.map(item => (
                    <div className="review-item" key={item.id}>
                        <img
                    src={item.image_url || "/placeholder-product.png"}
                    alt={item.name}
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder-product.png";
                    }}
                />

                        <div>
                            <h3>{item.name}</h3>
                            <p>Quantity: {item.quantity}</p>
                            <p>
                                KSh {Number(item.price).toLocaleString()} each
                            </p>
                        </div>

                        <strong>
                            KSh {(Number(item.price) * item.quantity).toLocaleString()}
                        </strong>
                    </div>
                ))}
            </div>

            <div className="review-total">
                <span>Total</span>
                <strong>KSh {cartTotal.toLocaleString()}</strong>
            </div>

            <button
                type="button"
                className="continue-button"
                onClick={onContinue}
            >
                CONTINUE TO DELIVERY
            </button>
        </section>
    );
}

export default OrderReview;
