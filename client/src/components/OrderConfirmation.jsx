
import { useEffect, useState } from "react";
import "./OrderConfirmation.css";
import API_BASE_URL from "../config";

function OrderConfirmation({ order, items, onContinueShopping }) {
  const [paymentStatus, setPaymentStatus] = useState(
    order.paymentStatus || order.payment_status || "pending"
  );

  const [paymentMessage, setPaymentMessage] = useState(
    order.paymentMessage || ""
  );

  const isPaid =
    paymentStatus === "paid" || paymentStatus === "successful";

  const isFailed = paymentStatus === "failed";

  useEffect(() => {
    if (isPaid || isFailed) return;

    let active = true;

    const checkPaymentStatus = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/payments/${order.id}/status`
        );

        if (!response.ok) return;

        const data = await response.json();

        if (!active) return;

        setPaymentStatus(data.paymentStatus || "pending");
        setPaymentMessage(data.message || "");
      } catch (error) {
        console.error("Payment status check failed:", error.message);
      }
    };

    checkPaymentStatus();

    const interval = setInterval(checkPaymentStatus, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [order.id, isPaid, isFailed]);

  return (
    <section className="order-confirmation">
      <div className="confirmation-header">
        <h1>
          {isPaid
            ? "Thank you for your order!"
            : "Order received!"}
        </h1>

        <p>
          {isPaid
            ? "Your payment has been confirmed."
            : isFailed
            ? "Payment was unsuccessful. Please contact the shop."
            : "Your order has been received. Payment confirmation is pending."}
        </p>

        <h2>Order #{order.id}</h2>
      </div>

      <div className="confirmation-status">
        <p>Payment Status</p>
        <span>
          {isPaid ? "Paid" : isFailed ? "Failed" : "Pending"}
        </span>
      </div>

      {!isPaid && paymentMessage && (
        <p className="payment-message">{paymentMessage}</p>
      )}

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
