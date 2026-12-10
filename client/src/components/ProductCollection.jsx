
import { useMemo } from "react";
import ProductCard from "./ProductCard";
import "./ProductCollection.css";

function ProductCollection({
    products,
    categories,
    addToCart,
    searchTerm,
    onClearSearch
}) {

    const filteredProducts = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();

        if (!query) return products;

        return products.filter((product) => {
            const category = categories.find(
                (item) => String(item.id) === String(product.category_id)
            );

            return [
                product.name,
                product.brand,
                category?.name,
            ]
                .filter(Boolean)
                .some((value) =>
                    String(value).toLowerCase().includes(query)
                );
        });
    }, [products, categories, searchTerm]);

    const isSearching = searchTerm.trim().length > 0;

    return (
        <section className="collection" id="shop">

            {/* Categories */}
            {!isSearching && (
                <div className="category-showcase" id="categories">
                    <div className="section-heading">
                        <span className="eyebrow">EXPLORE THE STORE</span>
                        <h2>Shop by Category</h2>
                    </div>

                    <div className="category-grid">
                        {categories.map((category) => (
                            <a
                                href={`#category-${category.id}`}
                                className="category-card"
                                key={category.id}
                            >
                                <span>{category.name}</span>
                                <span className="category-arrow">↗</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {/* Products */}
            {isSearching ? (
                <div className="search-results">

                    <button
                        type="button"
                        className="search-back-button"
                        onClick={onClearSearch}
                    >
                        ← Back to shopping
                    </button>

                    <div className="section-heading">
                        <span className="eyebrow">SEARCH RESULTS</span>
                        <h2>Results for "{searchTerm}"</h2>
                        <p className="result-count">
                            {filteredProducts.length} products found
                        </p>
                    </div>

                    {filteredProducts.length > 0 ? (
                        <div className="product-grid">
                            {filteredProducts.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    addToCart={addToCart}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="empty-search">
                            <h3>No products found</h3>
                            <p>Try another product name or brand.</p>

                            <button
                                type="button"
                                onClick={onClearSearch}
                            >
                                Clear search
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                categories.map((category) => {
                    const categoryProducts = filteredProducts.filter(
                        (product) =>
                            String(product.category_id) === String(category.id)
                    );

                    if (categoryProducts.length === 0) return null;

                    return (
                        <div
                            className="category-section"
                            id={`category-${category.id}`}
                            key={category.id}
                        >
                            <div className="section-heading category-heading">
                                <div>
                                    <span className="eyebrow">
                                        JIBRIL COSMETICS
                                    </span>
                                    <h2>{category.name}</h2>
                                </div>

                                <span className="product-count">
                                    {categoryProducts.length} products
                                </span>
                            </div>

                            <div className="product-grid">
                                {categoryProducts.map((product) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        addToCart={addToCart}
                                    />
                                ))}
                            </div>
                        </div>
                    );
                })
            )}

        </section>
    );
}

export default ProductCollection;
