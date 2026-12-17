
import { useEffect, useRef, useState } from "react";
import API_BASE_URL from "../../config";

function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadingProductId, setUploadingProductId] = useState(null);
    const [editingProduct, setEditingProduct] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    const imageInputRef = useRef(null);
    const imageTargetProductId = useRef(null);

    const initialFormData = {
        name: "",
        brand: "",
        description: "",
        price: "",
        image_url: "",
        stock_quantity: "",
        category_id: ""
    };

    const [formData, setFormData] = useState(initialFormData);

    // Clean up temporary image preview URLs
    useEffect(() => {
        return () => {
            if (imagePreview.startsWith("blob:")) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    const closeForm = () => {
        setShowForm(false);
        setEditingProduct(null);
        setFormData(initialFormData);
        setSelectedImage(null);
        setImagePreview("");
    };

    // Fetch products and categories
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

    const fetchCategories = async () => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/categories`
            );

            if (!response.ok) {
                throw new Error("Failed to load categories.");
            }

            const data = await response.json();
            setCategories(data);
        } catch (error) {
            setError(error.message);
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    // Handle form inputs
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // Validate selected image
    const validateImage = (file) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            throw new Error(
                "Only JPEG, PNG and WebP images are allowed."
            );
        }

        if (file.size > 5 * 1024 * 1024) {
            throw new Error("Image size must not exceed 5MB.");
        }
    };

    // Handle image selection in product form
    const handleImageChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        try {
            validateImage(file);

            setError("");
            setSelectedImage(file);
            setImagePreview(URL.createObjectURL(file));
        } catch (error) {
            setError(error.message);
            e.target.value = "";
        }
    };

    // Upload image through backend
    const uploadProductImage = async (productId, file) => {
        const imageData = new FormData();
        imageData.append("image", file);

        const response = await fetch(
            `${API_BASE_URL}/api/admin/products/${productId}/image`,
            {
                method: "POST",
                credentials: "include",
                body: imageData
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Image upload failed.");
        }

        return data.product;
    };

    // Independent image upload for existing products
    const handleStandaloneImageUpload = async (e) => {
        const file = e.target.files[0];
        const productId = imageTargetProductId.current;

        if (!file || !productId) return;

        try {
            validateImage(file);

            setError("");
            setUploadingProductId(productId);

            await uploadProductImage(productId, file);

            await fetchProducts();
        } catch (error) {
            setError(error.message);
        } finally {
            setUploadingProductId(null);
            imageTargetProductId.current = null;
            e.target.value = "";
        }
    };

    const handleChooseProductImage = (productId) => {
        imageTargetProductId.current = productId;
        imageInputRef.current?.click();
    };

    // Open form for new product
    const handleAddNew = () => {
        setEditingProduct(null);
        setFormData({
            ...initialFormData,
            category_id: categories.length
                ? String(categories[0].id)
                : ""
        });
        setSelectedImage(null);
        setImagePreview("");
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

            const savedProduct = data.product || editingProduct || data;
            const productId = savedProduct.id;

            if (!productId) {
                throw new Error("Product saved, but its ID was not returned.");
            }

            if (selectedImage) {
                setUploadingImage(true);
                await uploadProductImage(productId, selectedImage);
            }

            closeForm();
            await fetchProducts();

        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
            setUploadingImage(false);
        }
    };

    // Edit existing product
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

        setSelectedImage(null);
        setImagePreview(product.image_url || "");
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

    // Get stock status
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

            <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleStandaloneImageUpload}
                style={{ display: "none" }}
            />

            <div className="products-header">
                <div>
                    <h1>Product Management</h1>
                    <p>Manage your store products and inventory.</p>
                </div>

                <button
                    onClick={handleAddNew}
                    disabled={categories.length === 0}
                >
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

                        <label>Product Image</label>
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageChange}
                        />

                        {imagePreview && (
                            <div className="product-image-preview">
                                <img
                                    src={imagePreview}
                                    alt="Product preview"
                                    style={{
                                        width: "150px",
                                        height: "150px",
                                        objectFit: "contain",
                                        marginTop: "10px"
                                    }}
                                />
                            </div>
                        )}

                        <label>Category</label>
                        <select
                            name="category_id"
                            value={formData.category_id}
                            onChange={handleChange}
                            required
                        >
                            <option value="" disabled>
                                Select a category
                            </option>

                            {categories.map((category) => (
                                <option
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </option>
                            ))}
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
                                {uploadingImage
                                    ? "Uploading Image..."
                                    : saving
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
                                        <strong>
                                            {product.stock_quantity} units
                                        </strong>

                                        <span className={`stock-badge ${
                                            getStockStatus(
                                                Number(product.stock_quantity)
                                            ).className
                                        }`}>
                                            {getStockStatus(
                                                Number(product.stock_quantity)
                                            ).label}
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
                                        type="button"
                                        onClick={() => handleChooseProductImage(product.id)}
                                        disabled={uploadingProductId !== null}
                                    >
                                        {uploadingProductId === product.id
                                            ? "Uploading..."
                                            : "Upload Image"}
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
