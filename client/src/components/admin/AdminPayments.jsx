
import { useEffect, useMemo, useState } from "react";
import API_BASE_URL from "../../config";
import "./AdminPayments.css";

function AdminPayments() {
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [currentPage, setCurrentPage] = useState(1);
    const [selectedPayment, setSelectedPayment] = useState(null);

    const recordsPerPage = 10;

    useEffect(() => {
        const fetchPayments = async () => {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/admin/payments`,
                    { credentials: "include" }
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch payments.");
                }

                const data = await response.json();
                setPayments(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchPayments();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    useEffect(() => {
        if (!selectedPayment) return;

        const handleKeyDown = event => {
            if (event.key === "Escape") {
                setSelectedPayment(null);
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [selectedPayment]);

    const stats = useMemo(() => ({
        total: payments.length,
        successful: payments.filter(
            p => p.payment_status === "successful"
        ).length,
        pending: payments.filter(
            p => p.payment_status === "pending"
        ).length,
        failed: payments.filter(
            p => p.payment_status === "failed"
        ).length
    }), [payments]);

    const filteredPayments = useMemo(() => {
        return payments.filter(payment => {
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                String(payment.payment_id).includes(search) ||
                String(payment.order_id).includes(search) ||
                payment.customer_name.toLowerCase().includes(search) ||
                payment.phone_number.includes(search) ||
                (payment.transaction_reference || "")
                    .toLowerCase().includes(search);

            const matchesStatus =
                statusFilter === "all" ||
                payment.payment_status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [payments, searchTerm, statusFilter]);

    const totalPages = Math.ceil(
        filteredPayments.length / recordsPerPage
    );

    const startIndex = (currentPage - 1) * recordsPerPage;

    const paginatedPayments = filteredPayments.slice(
        startIndex,
        startIndex + recordsPerPage
    );

    const formatAmount = amount =>
        Number(amount).toLocaleString("en-KE", {
            style: "currency",
            currency: "KES"
        });

    const formatDate = date =>
        new Date(date).toLocaleString("en-KE", {
            dateStyle: "medium",
            timeStyle: "short"
        });

    const getStatusClass = status => {
        switch (status) {
            case "successful":
                return "payment-successful";
            case "pending":
                return "payment-pending";
            case "failed":
                return "payment-failed";
            default:
                return "";
        }
    };

    if (loading) {
        return <div className="payments-message">Loading payments...</div>;
    }

    if (error) {
        return <div className="payments-error">{error}</div>;
    }

    return (
        <div className="admin-payments">

            <div className="payments-header">
                <div>
                    <h2>Payments</h2>
                    <p>Monitor customer payment transactions.</p>
                </div>
            </div>

            <div className="payments-stats">
                <div className="payment-stat-card">
                    <span>Total Payments</span>
                    <h3>{stats.total}</h3>
                </div>

                <div className="payment-stat-card successful">
                    <span>Successful</span>
                    <h3>{stats.successful}</h3>
                </div>

                <div className="payment-stat-card pending">
                    <span>Pending</span>
                    <h3>{stats.pending}</h3>
                </div>

                <div className="payment-stat-card failed">
                    <span>Failed</span>
                    <h3>{stats.failed}</h3>
                </div>
            </div>

            <div className="payments-toolbar">
                <input
                    type="text"
                    placeholder="Search payment, customer, phone, order..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />

                <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Payments</option>
                    <option value="successful">Successful</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                </select>

                <span className="payments-count">
                    {filteredPayments.length} records
                </span>
            </div>

            <div className="payments-table-container">
                <table className="payments-table">
                    <thead>
                        <tr>
                            <th>Payment ID</th>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Phone</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>Transaction Ref</th>
                            <th>Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredPayments.length === 0 ? (
                            <tr>
                                <td colSpan="9" className="payments-empty">
                                    No payments found.
                                </td>
                            </tr>
                        ) : (
                            paginatedPayments.map(payment => (
                                <tr
                                    key={payment.payment_id}
                                    className="payment-clickable-row"
                                    onClick={() => setSelectedPayment(payment)}
                                >
                                    <td>#{payment.payment_id}</td>
                                    <td>#{payment.order_id}</td>
                                    <td>{payment.customer_name}</td>
                                    <td>{payment.phone_number}</td>

                                    <td className="payment-amount">
                                        {formatAmount(payment.amount)}
                                    </td>

                                    <td>
                                        {payment.payment_method.toUpperCase()}
                                    </td>

                                    <td>
                                        {payment.transaction_reference || "—"}
                                    </td>

                                    <td>
                                        <span className={`payment-status ${getStatusClass(
                                            payment.payment_status
                                        )}`}>
                                            {payment.payment_status}
                                        </span>
                                    </td>

                                    <td>{formatDate(payment.created_at)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {filteredPayments.length > 0 && (
                <div className="history-pagination">
                    <span>
                        Showing {startIndex + 1}–
                        {Math.min(
                            startIndex + recordsPerPage,
                            filteredPayments.length
                        )} of {filteredPayments.length} payments
                    </span>

                    <div className="pagination-controls">
                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(prev => prev - 1)}
                        >
                            Previous
                        </button>

                        <span>
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(prev => prev + 1)}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {selectedPayment && (
                <div
                    className="payment-modal-overlay"
                    onClick={() => setSelectedPayment(null)}
                >
                    <div
                        className="payment-details-modal"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="payment-modal-header">
                            <div>
                                <h2>Payment Details</h2>
                                <p>
                                    Payment #{selectedPayment.payment_id}
                                </p>
                            </div>

                            <button
                                className="payment-modal-close"
                                onClick={() => setSelectedPayment(null)}
                                aria-label="Close payment details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="payment-modal-body">

                            <div className="payment-detail-highlight">
                                <span>Payment Amount</span>
                                <h2>
                                    {formatAmount(selectedPayment.amount)}
                                </h2>

                                <span className={`payment-status ${getStatusClass(
                                    selectedPayment.payment_status
                                )}`}>
                                    {selectedPayment.payment_status}
                                </span>
                            </div>

                            <div className="payment-detail-section">
                                <h3>Transaction Information</h3>

                                <div className="payment-detail-grid">
                                    <div>
                                        <span>Payment ID</span>
                                        <strong>
                                            #{selectedPayment.payment_id}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Order ID</span>
                                        <strong>
                                            #{selectedPayment.order_id}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Payment Method</span>
                                        <strong>
                                            {selectedPayment.payment_method.toUpperCase()}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Transaction Reference</span>
                                        <strong>
                                            {selectedPayment.transaction_reference || "Not available"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Date</span>
                                        <strong>
                                            {formatDate(selectedPayment.created_at)}
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            <div className="payment-detail-section">
                                <h3>Customer Information</h3>

                                <div className="payment-detail-grid">
                                    <div>
                                        <span>Customer Name</span>
                                        <strong>
                                            {selectedPayment.customer_name}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Phone Number</span>
                                        <strong>
                                            {selectedPayment.phone_number}
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            <div className="payment-detail-section">
                                <h3>Payment Result</h3>

                                <p className="payment-result-description">
                                    {selectedPayment.result_description ||
                                        "No payment result description available."}
                                </p>
                            </div>

                        </div>

                        <div className="payment-modal-footer">
                            <button
                                onClick={() => setSelectedPayment(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminPayments;
