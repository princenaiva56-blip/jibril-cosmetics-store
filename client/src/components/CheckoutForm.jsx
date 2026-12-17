
import { useState } from "react";
import "./CheckoutForm.css";
import API_BASE_URL from "../config";

function CheckoutForm({ onBack, cartItems, onOrderCreated }) {
    const [customer, setCustomer] = useState({
        name: "",
        phone: "",
        deliveryLocation: "",
        instructions: ""
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setCustomer(current => ({
            ...current,
            [name]: value
        }));
    };

    const isValidKenyanPhone = (phone) => {
        const cleanedPhone = phone.replace(/\s+/g, "");

        return /^(07|01)\d{8}$/.test(cleanedPhone) ||
               /^254(7|1)\d{8}$/.test(cleanedPhone);
    };

    // Safely handles JSON and non-JSON server responses.
    const getResponseData = async (response) => {
        const contentType = response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            return await response.json();
        }

        const text = await response.text();

        return {
            message: response.ok
                ? "The server returned an unexpected response."
                : `Server error (${response.status}). Please try again.`
        };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isSubmitting) return;

        setErrorMessage("");

        if (!isValidKenyanPhone(customer.phone)) {
            setErrorMessage("Please enter a valid Kenyan phone number.");
            return;
        }

        try {
            setIsSubmitting(true);

            // Create order
            const response = await fetch(`${API_BASE_URL}/api/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    customer,
                    items: cartItems.map(item => ({
                        productId: item.id,
                        quantity: item.quantity
                    }))
                })
            });

            const data = await getResponseData(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to create order."
                );
            }

            if (!data.order?.id) {
                throw new Error("Order was created, but the server returned incomplete order details. Please contact support before trying again.");
            }

            // Initiate M-Pesa payment
            const paymentResponse = await fetch(
                `${API_BASE_URL}/api/payments/${data.order.id}/initiate`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            const paymentData = await getResponseData(paymentResponse);

            if (!paymentResponse.ok) {
                throw new Error(
                    paymentData.message ||
                    "Failed to initiate M-PESA payment."
                );
            }

            onOrderCreated({
                ...data.order,
                payment: paymentData
            });

        } catch (error) {
            console.error("Checkout error:", error);
            setErrorMessage(
                error.message || "Something went wrong. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="checkout-form">
            <button type="button" onClick={onBack}>
                ← Back to bag
            </button>

            <h2>Delivery Details</h2>
            <p>Where should we deliver your order?</p>

            <form onSubmit={handleSubmit}>
                <label>Full Name</label>
                <input
                    name="name"
                    value={customer.name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    required
                />

                <label>Phone Number</label>
                <input
                    name="phone"
                    type="tel"
                    value={customer.phone}
                    onChange={handleChange}
                    placeholder="07XXXXXXXX"
                    required
                />

                <label>Delivery Location</label>
                <input
                    name="deliveryLocation"
                    value={customer.deliveryLocation}
                    onChange={handleChange}
                    placeholder="Estate, building, room..."
                    required
                />

                <label>Delivery Instructions (Optional)</label>
                <textarea
                    name="instructions"
                    value={customer.instructions}
                    onChange={handleChange}
                    placeholder="Any additional directions..."
                />

                {errorMessage && (
                    <p className="checkout-error" role="alert">
                        {errorMessage}
                    </p>
                )}

                <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "PLACING ORDER..." : "CONTINUE"}
                </button>
            </form>
        </section>
    );
}

export default CheckoutForm;
