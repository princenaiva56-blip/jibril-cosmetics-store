
import { useEffect, useState } from "react";
import API_BASE_URL from "../../config";

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [updatingOrder, setUpdatingOrder] = useState(null);

    // Search and filters
    const [searchTerm, setSearchTerm] = useState("");
    const [paymentFilter, setPaymentFilter] = useState("all");
    const [orderFilter, setOrderFilter] = useState("all");

    const fetchOrders = async () => {
        try {
            setError("");

            const response = await fetch(
                `${API_BASE_URL}/api/admin/orders`,
                { credentials: "include" }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch orders.");
            }

            const data = await response.json();
            setOrders(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    // Filter orders
    const filteredOrders = orders.filter((order) => {
        const search = searchTerm.toLowerCase().trim();

        const matchesSearch =
            String(order.id).includes(search) ||
            order.customer_name?.toLowerCase().includes(search) ||
            order.phone_number?.toLowerCase().includes(search);

        const matchesPayment =
            paymentFilter === "all" ||
            order.payment_status === paymentFilter;

        const matchesStatus =
            orderFilter === "all" ||
            order.order_status === orderFilter;

        return matchesSearch && matchesPayment && matchesStatus;
    });

    const clearFilters = () => {
        setSearchTerm("");
        setPaymentFilter("all");
        setOrderFilter("all");
    };

    // Handle order status changes
    const handleStatusChange = async (orderId, status) => {
        const confirmed = window.confirm(
            `Are you sure you want to change this order to ${status}?`
        );

        if (!confirmed) return;

        try {
            setUpdatingOrder(orderId);

            const response = await fetch(
                `${API_BASE_URL}/api/admin/orders/${orderId}/status`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update order."
                );
            }

            await fetchOrders();

            setSelectedOrder((current) =>
                current?.id === orderId
                    ? { ...current, order_status: status }
                    : current
            );

        } catch (err) {
            alert(err.message);
        } finally {
            setUpdatingOrder(null);
        }
    };

    if (loading) return <p>Loading orders...</p>;
    if (error) return <p>{error}</p>;

    return (
        <div className="admin-orders">
            <h1>Orders</h1>
            <p>Manage and track customer orders.</p>

            {/* Search and Filters */}
            <div className="orders-filters">

                <input
                    type="text"
                    placeholder="Search order ID, customer or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />

                <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                >
                    <option value="all">All Payments</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                </select>

                <select
                    value={orderFilter}
                    onChange={(e) => setOrderFilter(e.target.value)}
                >
                    <option value="all">All Order Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                </select>

                <button
                    type="button"
                    onClick={clearFilters}
                >
                    Clear Filters
                </button>
            </div>

            <p className="orders-result-count">
                Showing {filteredOrders.length} of {orders.length} orders
            </p>

            {/* Orders Table */}
            <div className="orders-table-wrapper">
                <table className="orders-table">
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Date</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredOrders.map((order) => (
                            <tr key={order.id}>
                                <td>#{order.id}</td>

                                <td>
                                    <strong>{order.customer_name}</strong>
                                    <small>{order.phone_number}</small>
                                </td>

                                <td>
                                    {new Date(
                                        order.created_at
                                    ).toLocaleDateString()}
                                </td>

                                <td>
                                    KSh{" "}
                                    {Number(
                                        order.total_amount
                                    ).toLocaleString()}
                                </td>

                                <td>
                                    <span className={`status-badge ${order.payment_status}`}>
                                        {order.payment_status}
                                    </span>
                                </td>

                                <td>
                                    <span className={`status-badge ${order.order_status}`}>
                                        {order.order_status}
                                    </span>
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedOrder(order)}
                                    >
                                        View Details
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {filteredOrders.length === 0 && (
                    <p className="orders-empty">
                        No orders match your search or filters.
                    </p>
                )}
            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div className="order-modal-overlay">
                    <div className="order-modal">

                        <div className="order-modal-header">
                            <div>
                                <h2>Order #{selectedOrder.id}</h2>
                                <p>
                                    {new Date(
                                        selectedOrder.created_at
                                    ).toLocaleString()}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedOrder(null)}
                            >
                                ×
                            </button>
                        </div>

                        <h3>Customer Details</h3>

                        <p><strong>Name:</strong> {selectedOrder.customer_name}</p>
                        <p><strong>Phone:</strong> {selectedOrder.phone_number}</p>
                        <p><strong>Address:</strong> {selectedOrder.delivery_address}</p>
                        <p>
                            <strong>Instructions:</strong>{" "}
                            {selectedOrder.delivery_instructions || "None"}
                        </p>

                        <h3>Ordered Products</h3>

                        {selectedOrder.items.map((item) => (
                            <div className="order-item" key={item.id}>
                                <div>
                                    <strong>{item.product_name}</strong>
                                    <p>Qty: {item.quantity}</p>
                                </div>

                                <span>
                                    KSh{" "}
                                    {Number(item.subtotal).toLocaleString()}
                                </span>
                            </div>
                        ))}

                        <div className="order-total">
                            Total: KSh{" "}
                            {Number(
                                selectedOrder.total_amount
                            ).toLocaleString()}
                        </div>

                        <h3>Payment Details</h3>

                        {selectedOrder.payment ? (
                            <>
                                <p>
                                    <strong>Method:</strong>{" "}
                                    {selectedOrder.payment.payment_method}
                                </p>

                                <p>
                                    <strong>Status:</strong>{" "}
                                    {selectedOrder.payment.status}
                                </p>

                                <p>
                                    <strong>Reference:</strong>{" "}
                                    {selectedOrder.payment.transaction_reference || "Not available"}
                                </p>
                            </>
                        ) : (
                            <p>No payment record found.</p>
                        )}

                        {/* Order Status Management */}
                        <h3>Manage Order Status</h3>

                        <p>
                            Current status:{" "}
                            <strong>{selectedOrder.order_status}</strong>
                        </p>

                        <div className="order-status-actions">

                            {selectedOrder.order_status === "pending" &&
                             selectedOrder.payment_status === "paid" && (
                                <button
                                    disabled={updatingOrder === selectedOrder.id}
                                    onClick={() => handleStatusChange(
                                        selectedOrder.id,
                                        "processing"
                                    )}
                                >
                                    {updatingOrder === selectedOrder.id
                                        ? "Updating..."
                                        : "Mark Processing"}
                                </button>
                            )}

                            {selectedOrder.order_status === "processing" && (
                                <button
                                    disabled={updatingOrder === selectedOrder.id}
                                    onClick={() => handleStatusChange(
                                        selectedOrder.id,
                                        "shipped"
                                    )}
                                >
                                    {updatingOrder === selectedOrder.id
                                        ? "Updating..."
                                        : "Mark Shipped"}
                                </button>
                            )}

                            {selectedOrder.order_status === "shipped" && (
                                <button
                                    disabled={updatingOrder === selectedOrder.id}
                                    onClick={() => handleStatusChange(
                                        selectedOrder.id,
                                        "delivered"
                                    )}
                                >
                                    {updatingOrder === selectedOrder.id
                                        ? "Updating..."
                                        : "Mark Delivered"}
                                </button>
                            )}

                            {selectedOrder.order_status === "pending" &&
                             selectedOrder.payment_status !== "paid" && (
                                <button
                                    className="cancel-order-button"
                                    disabled={updatingOrder === selectedOrder.id}
                                    onClick={() => handleStatusChange(
                                        selectedOrder.id,
                                        "cancelled"
                                    )}
                                >
                                    {updatingOrder === selectedOrder.id
                                        ? "Updating..."
                                        : "Cancel Order"}
                                </button>
                            )}

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminOrders;
