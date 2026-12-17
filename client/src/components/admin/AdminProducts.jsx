
import { useEffect, useState } from "react";
import API_BASE_URL from "../../config";

function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    const initialFormData = {
        name: "",
        brand: "",
        description: "",
        price: "",
        image_url: "",
        stock_quantity: "",
        category_id: "1"
    };

    const [formData, setFormData] = useState(initialFormData);

    const closeForm = () => {
        setShowForm(false);
        setEditingProduct(null);
        setFormData(initialFormData);
    };

    // Fetch all products
    const fetchProducts = async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/admin/products`,
                { credentials: "include" }
            );

            if (!response.ok) {
                throw new Error("Failed to load products.");
            }

            const data = await response.json();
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

    // Handle form inputs
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // Open form for a new product
    const handleAddNew = () => {
        setEditingProduct(null);
        setFormData(initialFormData);
        setError("");
        setShowForm(true);
    };

    // Create or update product
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");

        try {
            const url = editingProduct
                ? `${API_BASE_URL}/api/admin/products/${editingProduct.id}`
                : `${API_BASE_URL}/api/admin/products`;

            const response = await fetch(url, {
                method: editingProduct ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    ...formData,
                    price: Number(formData.price),
                    stock_quantity: Number(formData.stock_quantity),
                    category_id: Number(formData.category_id)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to save product.");
            }

            closeForm();
            await fetchProducts();
        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    };

    // Open form with existing product details
    const handleEdit = (product) => {
        setEditingProduct(product);

        setFormData({
            name: product.name,
            brand: product.brand || "",
            description: product.description || "",
            price: product.price,
            image_url: product.image_url || "",
            stock_quantity: product.stock_quantity,
            category_id: String(product.category_id)
        });

        setError("");
        setShowForm(true);
    };

    // Deactivate or restore product
    const handleStatusChange = async (product) => {
        const action = product.is_active ? "deactivate" : "restore";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} ${product.name}?`
        );

        if (!confirmed) return;

        try {
            setError("");

            const response = await fetch(
                `${API_BASE_URL}/api/admin/products/${product.id}/${action}`,
                {
                    method: "PATCH",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Status update failed.");
            }

            await fetchProducts();
        } catch (error) {
            setError(error.message);
        }
    };

    //Get Stock Status
    const getStockStatus = (quantity) => {
    if (quantity === 0) {
        return { label: "Out of Stock", className: "out-of-stock" };
    }

    if (quantity <= 5) {
        return { label: "Low Stock", className: "low-stock" };
    }

    return { label: "In Stock", className: "in-stock" };
};

    if (loading) {
        return <p>Loading products...</p>;
    }

    return (
        <section className="admin-products">

            <div className="products-header">
                <div>
                    <h1>Product Management</h1>
                    <p>Manage your store products and inventory.</p>
                </div>

                <button onClick={handleAddNew}>
                    + Add Product
                </button>
            </div>

            {error && (
                <p className="error-message">{error}</p>
            )}

            {/* Product Form Modal */}
            {showForm && (
                <div
                    className="product-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !saving) {
                            closeForm();
                        }
                    }}
                >
                    <form
                        className="product-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="product-form-header">
                            <div>
                                <h2>
                                    {editingProduct
                                        ? "Edit Product"
                                        : "Add New Product"}
                                </h2>
                                <p>Enter the product details below.</p>
                            </div>

                            <button
                                type="button"
                                className="modal-close"
                                onClick={closeForm}
                                disabled={saving}
                            >
                                ×
                            </button>
                        </div>

                        <label>Product Name</label>
                        <input
                            name="name"
                            placeholder="e.g. Daily Glow Moisturiser"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                        <label>Brand</label>
                        <input
                            name="brand"
                            placeholder="Brand name"
                            value={formData.brand}
                            onChange={handleChange}
                        />

                        <label>Description</label>
                        <textarea
                            name="description"
                            placeholder="Describe the product..."
                            value={formData.description}
                            onChange={handleChange}
                        />

                        <div className="product-form-row">
                            <div>
                                <label>Price (KSh)</label>
                                <input
                                    type="number"
                                    name="price"
                                    min="0.01"
                                    step="0.01"
                                    value={formData.price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label>Stock Quantity</label>
                                <input
                                    type="number"
                                    name="stock_quantity"
                                    min="0"
                                    value={formData.stock_quantity}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <label>Image URL</label>
                        <input
                            name="image_url"
                            placeholder="https://..."
                            value={formData.image_url}
                            onChange={handleChange}
                        />

                        <label>Category</label>
                        <select
                            name="category_id"
                            value={formData.category_id}
                            onChange={handleChange}
                            required
                        >
                            <option value="1">Skincare</option>
                            <option value="2">Haircare</option>
                        </select>

                        <div className="product-form-actions">
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={closeForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button type="submit" disabled={saving}>
                                {saving
                                    ? "Saving..."
                                    : editingProduct
                                        ? "Update Product"
                                        : "Save Product"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <p>{products.length} products found</p>

            <div className="products-table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Brand</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Stock</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {products.map((product) => (
                            <tr key={product.id}>
                                <td>{product.name}</td>
                                <td>{product.brand || "—"}</td>
                                <td>{product.category_name || "—"}</td>
                                <td>
                                    KSh {Number(product.price).toLocaleString()}
                                </td>

 <td>
    <div className="stock-info">
        <strong>{product.stock_quantity} units</strong>

        <span className={`stock-badge ${getStockStatus(
            Number(product.stock_quantity)
        ).className}`}>
            {getStockStatus(Number(product.stock_quantity)).label}
        </span>
    </div>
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

                                <td className="product-actions">
                                    <button
                                        onClick={() => handleEdit(product)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        onClick={() => handleStatusChange(product)}
                                    >
                                        {product.is_active
                                            ? "Deactivate"
                                            : "Restore"}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </section>
    );
}

export default AdminProducts;
