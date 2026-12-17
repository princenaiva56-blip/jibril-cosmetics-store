
import { useEffect, useMemo, useState } from "react";
import API_BASE_URL from "../../config";
import "./StockHistory.css";

function StockHistory() {
    const [movements, setMovements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [movementFilter, setMovementFilter] = useState("all");
    const [adminFilter, setAdminFilter] = useState("all");

    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 10;

    useEffect(() => {
        const fetchMovements = async () => {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/admin/products/stock-movements`,
                    { credentials: "include" }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to load stock history.");
                }

                setMovements(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchMovements();
    }, []);

    const admins = useMemo(
        () => [...new Set(movements.map((m) => m.admin_name || "Unknown"))],
        [movements]
    );

    const filteredMovements = useMemo(() => {
        return movements.filter((movement) => {
            const matchesSearch =
                movement.product_name
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                movement.reason
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase());

            const matchesType =
                movementFilter === "all" ||
                (movementFilter === "added" && movement.quantity_change > 0) ||
                (movementFilter === "removed" && movement.quantity_change < 0);

            const matchesAdmin =
                adminFilter === "all" ||
                (movement.admin_name || "Unknown") === adminFilter;

            return matchesSearch && matchesType && matchesAdmin;
        });
    }, [movements, searchTerm, movementFilter, adminFilter]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredMovements.length / recordsPerPage);

    const paginatedMovements = useMemo(() => {
        const startIndex = (currentPage - 1) * recordsPerPage;

        return filteredMovements.slice(
            startIndex,
            startIndex + recordsPerPage
        );
    }, [filteredMovements, currentPage]);

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, movementFilter, adminFilter]);

    const formatDate = (date) =>
        new Date(date).toLocaleString("en-KE", {
            dateStyle: "medium",
            timeStyle: "short"
        });

    if (loading) return <p>Loading stock history...</p>;
    if (error) return <p className="history-error">{error}</p>;

    return (
        <div className="stock-history">
            <div className="history-heading">
                <div>
                    <h2>Stock Movement History</h2>
                    <p>Track every stock addition and reduction.</p>
                </div>

                <span>
                    {filteredMovements.length} of {movements.length} movements
                </span>
            </div>

            <div className="history-filters">
                <input
                    type="text"
                    placeholder="Search product or reason..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />

                <select
                    value={movementFilter}
                    onChange={(e) => setMovementFilter(e.target.value)}
                >
                    <option value="all">All movements</option>
                    <option value="added">Stock added</option>
                    <option value="removed">Stock removed</option>
                </select>

                <select
                    value={adminFilter}
                    onChange={(e) => setAdminFilter(e.target.value)}
                >
                    <option value="all">All admins</option>
                    {admins.map((admin) => (
                        <option key={admin} value={admin}>
                            {admin}
                        </option>
                    ))}
                </select>

                <button
                    type="button"
                    onClick={() => {
                        setSearchTerm("");
                        setMovementFilter("all");
                        setAdminFilter("all");
                    }}
                >
                    Clear
                </button>
            </div>

            {filteredMovements.length === 0 ? (
                <p>No matching stock movements found.</p>
            ) : (
                <>
                    <div className="history-table-wrapper">
                        <table className="history-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Admin</th>
                                    <th>Change</th>
                                    <th>Previous</th>
                                    <th>New Stock</th>
                                    <th>Reason</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paginatedMovements.map((movement) => (
                                    <tr key={movement.id}>
                                        <td>{movement.product_name}</td>
                                        <td>{movement.admin_name || "Unknown"}</td>

                                        <td className={
                                            movement.quantity_change > 0
                                                ? "stock-added"
                                                : "stock-removed"
                                        }>
                                            {movement.quantity_change > 0 ? "+" : ""}
                                            {movement.quantity_change}
                                        </td>

                                        <td>{movement.previous_quantity}</td>
                                        <td>{movement.new_quantity}</td>
                                        <td>{movement.reason}</td>
                                        <td>{formatDate(movement.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="history-pagination">
                        <span>
                            Showing {(currentPage - 1) * recordsPerPage + 1}
                            {" - "}
                            {Math.min(
                                currentPage * recordsPerPage,
                                filteredMovements.length
                            )}
                            {" of "}
                            {filteredMovements.length}
                        </span>

                        <div className="pagination-controls">
                            <button
                                type="button"
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage((page) => page - 1)}
                            >
                                Previous
                            </button>

                            <span>
                                Page {currentPage} of {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage((page) => page + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default StockHistory;
