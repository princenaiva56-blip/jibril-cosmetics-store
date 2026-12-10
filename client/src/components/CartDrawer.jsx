
import "./CartDrawer.css";

function CartDrawer({
    isOpen,
    onClose,
    cartItems,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    cartTotal,
    onCheckout
}) {
    if (!isOpen) return null;

    return (
        <div className="cart-overlay" onClick={onClose}>
            <aside
                className="cart-drawer"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="cart-header">
                    <h2>Your Bag</h2>
                    <button onClick={onClose}>×</button>
                </div>

                {cartItems.length === 0 ? (
                    <p className="empty-cart">
                        Your bag is currently empty.
                    </p>
                ) : (
                    <>
                        <div className="cart-items">
                            {cartItems.map(item => (
                                <div className="cart-item" key={item.id}>
                                    <div className="cart-item-image">
                                        {item.image_url ? (
                                            <img src={item.image_url} alt={item.name} />
                                        ) : (
                                            <span>No image</span>
                                        )}
                                    </div>

                                    <div className="cart-item-info">
                                        <h3>{item.name}</h3>
                                        <p>
                                            KSh {Number(item.price).toLocaleString()}
                                        </p>

                                        <div className="quantity-controls">
                                            <button onClick={() => decreaseQuantity(item.id)}>
                                                −
                                            </button>

                                            <span>{item.quantity}</span>

                                            <button onClick={() => increaseQuantity(item.id)}>
                                                +
                                            </button>
                                        </div>

                                        <button
                                            className="remove-item"
                                            onClick={() => removeFromCart(item.id)}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="cart-footer">
                            <div className="cart-subtotal">
                                <span>Subtotal</span>
                                <strong>
                                    KSh {cartTotal.toLocaleString()}
                                </strong>
                            </div>

                            <button className="checkout-button" onClick={onCheckout}>
                                PROCEED TO CHECKOUT
                            </button>
                        </div>
                    </>
                )}
            </aside>
        </div>
    );
}

export default CartDrawer;
