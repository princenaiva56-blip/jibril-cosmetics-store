import { useState } from "react";
import "./CheckoutForm.css";
import API_BASE_URL from "../config";

function CheckoutForm({ onBack, cartItems, onOrderCreated }){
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

const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    setErrorMessage("");

    if (!isValidKenyanPhone(customer.phone)) {
    setErrorMessage("Please enter a valid Kenyan phone number.");
    return;
    }

    try {
        setIsSubmitting(true)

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

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to create order.");
        }

        onOrderCreated(data.order);

    } catch (error) {
        console.error("Checkout error:", error.message);
        setErrorMessage(error.message)
    } finally{
        setIsSubmitting(false)
    }
};

    return(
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
                    <p className="checkout-error">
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