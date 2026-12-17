
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_BASE_URL from "../../config";

function AdminInventory() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [stockFilter, setStockFilter] = useState("all");

    const [selectedProduct, setSelectedProduct] = useState(null);
    const [adjustment, setAdjustment] = useState("");
    const [reason, setReason] = useState("");
    const [saving, setSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [modalError, setModalError] = useState("");

    const navigate = useNavigate();

    const fetchProducts = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_BASE_URL}/api/admin/products`,
                { credentials: "include" }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load inventory.");
            }

            setProducts(data);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const getStockStatus = (quantity) => {
        const stock = Number(quantity);

        if (stock === 0) {
            return { label: "Out of Stock", className: "out-of-stock" };
        }

        if (stock <= 5) {
            return { label: "Low Stock", className: "low-stock" };
        }

        return { label: "In Stock", className: "in-stock" };
    };

    const stockSummary = useMemo(() => ({
        total: products.length,
        inStock: products.filter(
            product => Number(product.stock_quantity) > 5
        ).length,
        lowStock: products.filter(
            product =>
                Number(product.stock_quantity) > 0 &&
                Number(product.stock_quantity) <= 5
        ).length,
        outOfStock: products.filter(
            product => Number(product.stock_quantity) === 0
        ).length
    }), [products]);

    const filteredProducts = products.filter(product => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            product.name?.toLowerCase().includes(search) ||
            product.brand?.toLowerCase().includes(search) ||
            product.category_name?.toLowerCase().includes(search);

        const quantity = Number(product.stock_quantity);

        const matchesStock =
            stockFilter === "all" ||
            (stockFilter === "in-stock" && quantity > 5) ||
            (stockFilter === "low-stock" && quantity > 0 && quantity <= 5) ||
            (stockFilter === "out-of-stock" && quantity === 0);

        return matchesSearch && matchesStock;
    });

    const openAdjustmentModal = (product) => {
        setSelectedProduct(product);
        setAdjustment("");
        setReason("");
        setModalError("");
        setSuccessMessage("");
    };

    const closeAdjustmentModal = () => {
        if (saving) return;

        setSelectedProduct(null);
        setAdjustment("");
        setReason("");
        setModalError("");
    };

    const handleStockAdjustment = async (e) => {
        e.preventDefault();

        const quantity = Number(adjustment);

        if (!Number.isInteger(quantity) || quantity === 0) {
            setModalError("Enter a non-zero whole number.");
            return;
        }

        const newStock = Number(selectedProduct.stock_quantity) + quantity;

        if (newStock < 0) {
            setModalError("Stock cannot be reduced below zero.");
            return;
        }

        if (!reason.trim()) {
            setModalError("Please provide a reason for this adjustment.");
            return;
        }

        try {
            setSaving(true);
            setModalError("");

            const response = await fetch(
                `${API_BASE_URL}/api/admin/products/${selectedProduct.id}/stock`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        adjustment: quantity,
                        reason: reason.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Stock adjustment failed.");
            }

            setProducts(previous =>
                previous.map(product =>
                    product.id === data.product.id
                        ? {
                            ...product,
                            stock_quantity: data.product.stock_quantity
                        }
                        : product
                )
            );

            setSuccessMessage(
                `${data.product.name}: stock updated to ${data.product.stock_quantity} units.`
            );

            setSelectedProduct(null);
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="admin-inventory">

            <div className="inventory-header">
                <div>
                    <h1>Inventory Management</h1>
                    <p>Monitor product quantities and stock availability.</p>
                </div>

                <button onClick={fetchProducts} disabled={loading}>
                    {loading ? "Refreshing..." : "↻ Refresh"}
                </button>
            </div>

            <div className="inventory-breadcrumb">
                <button onClick={() => navigate("/admin")}>
                    ← Back to Dashboard
                </button>
            </div>

            {error && <p className="error-message">{error}</p>}

            {successMessage && (
                <p className="success-message">{successMessage}</p>
            )}

            <div className="inventory-summary">
                <article className="inventory-card">
                    <span>Total Products</span>
                    <h2>{stockSummary.total}</h2>
                </article>

                <article className="inventory-card in-stock-card">
                    <span>In Stock</span>
                    <h2>{stockSummary.inStock}</h2>
                </article>

                <article className="inventory-card low-stock-card">
                    <span>Low Stock</span>
                    <h2>{stockSummary.lowStock}</h2>
                </article>

                <article className="inventory-card out-stock-card">
                    <span>Out of Stock</span>
                    <h2>{stockSummary.outOfStock}</h2>
                </article>
            </div>

            <div className="inventory-section">
                <div className="inventory-section-header">
                    <div>
                        <h2>Stock Overview</h2>
                        <p>Track the available quantity of every product.</p>
                    </div>
                </div>

                <div className="inventory-filters">
                    <input
                        type="search"
                        placeholder="Search product, brand or category..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />

                    <select
                        value={stockFilter}
                        onChange={e => setStockFilter(e.target.value)}
                    >
                        <option value="all">All Stock Levels</option>
                        <option value="in-stock">In Stock</option>
                        <option value="low-stock">Low Stock</option>
                        <option value="out-of-stock">Out of Stock</option>
                    </select>
                </div>

                <p className="inventory-result-count">
                    Showing {filteredProducts.length} of {products.length} products
                </p>

                {loading ? (
                    <p>Loading inventory...</p>
                ) : (
                    <div className="inventory-table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Brand</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>Available Stock</th>
                                    <th>Stock Status</th>
                                    <th>Product Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="inventory-empty">
                                            No products match your search.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredProducts.map(product => {
                                        const status = getStockStatus(
                                            product.stock_quantity
                                        );

                                        return (
                                            <tr key={product.id}>
                                                <td><strong>{product.name}</strong></td>
                                                <td>{product.brand || "—"}</td>
                                                <td>{product.category_name || "—"}</td>
                                                <td>
                                                    KSh {Number(product.price).toLocaleString()}
                                                </td>
                                                <td>
                                                    <strong>
                                                        {Number(product.stock_quantity)} units
                                                    </strong>
                                                </td>
                                                <td>
                                                    <span className={`stock-badge ${status.className}`}>
                                                        {status.label}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={
                                                        product.is_active
                                                            ? "product-status active"
                                                            : "product-status inactive"
                                                    }>
                                                        {product.is_active ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className="adjust-stock-btn"
                                                        onClick={() => openAdjustmentModal(product)}
                                                    >
                                                        Adjust Stock
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {selectedProduct && (
                <div className="stock-modal-overlay">
                    <div className="stock-modal">
                        <div className="stock-modal-header">
                            <div>
                                <h2>Adjust Stock</h2>
                                <p>{selectedProduct.name}</p>
                            </div>

                            <button
                                type="button"
                                onClick={closeAdjustmentModal}
                                disabled={saving}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="current-stock">
                            <span>Current Stock</span>
                            <strong>
                                {selectedProduct.stock_quantity} units
                            </strong>
                        </div>

                        <form onSubmit={handleStockAdjustment}>
                            <label htmlFor="stock-adjustment">
                                Quantity Adjustment
                            </label>

                            <input
                                id="stock-adjustment"
                                type="number"
                                step="1"
                                required
                                value={adjustment}
                                onChange={e => setAdjustment(e.target.value)}
                                placeholder="Example: 20 or -5"
                            />

                            <small>
                                Use a positive number to add stock and a negative
                                number to remove stock.
                            </small>

                            <label htmlFor="stock-reason">
                                Reason for Adjustment
                            </label>

                            <textarea
                                id="stock-reason"
                                required
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                placeholder="e.g. New stock received from supplier"
                                rows="3"
                            />

                            {modalError && (
                                <p className="error-message">{modalError}</p>
                            )}

                            <div className="stock-modal-actions">
                                <button
                                    type="button"
                                    onClick={closeAdjustmentModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button type="submit" disabled={saving}>
                                    {saving ? "Saving..." : "Save Adjustment"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </section>
    );
}

export default AdminInventory;
