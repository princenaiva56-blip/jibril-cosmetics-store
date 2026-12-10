import "./OrderConfirmation.css";

function OrderConfirmation({ order, items, onContinueShopping }) {
  return (
    <section className="order-confirmation">
      <div className="confirmation-header">
        <h1>Thank you for your order!</h1>
        <p>Your order has been received successfully.</p>
        <h2>Order #{order.id}</h2>
      </div>

      <div className="confirmation-status">
        <p>Payment Status</p>
        <span>{order.payment_status}</span>
      </div>

      <div className="confirmation-items">
        <h3>Order Summary</h3>

        {items.map(item => (
          <div key={item.id}>
            <p>{item.name}</p>
            <p>Quantity: {item.quantity}</p>
            <p>
              KSh {(Number(item.price) * item.quantity).toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="confirmation-total">
        <h3>Total</h3>
        <h2>
          KSh {Number(order.total_amount).toLocaleString()}
        </h2>
      </div>

      <div className="confirmation-customer">
        <h3>Delivery Details</h3>
        <p>{order.customer_name}</p>
        <p>{order.phone_number}</p>
        <p>{order.delivery_address}</p>
        {order.delivery_instructions && (
          <p>{order.delivery_instructions}</p>
        )}
      </div>

      <button onClick={onContinueShopping}>
        CONTINUE SHOPPING
      </button>
    </section>
  );
}

export default OrderConfirmation;