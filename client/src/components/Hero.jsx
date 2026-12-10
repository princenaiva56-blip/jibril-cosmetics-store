
import "./Hero.css";

function Hero({ searchTerm, setSearchTerm, products, onSearch, isSearchSubmitted, onClearSearch }) {
    const query = searchTerm.trim().toLowerCase();

    const suggestions = query
        ? products
            .filter((product) =>
                [product.name, product.brand]
                    .filter(Boolean)
                    .some((value) =>
                        value.toLowerCase().includes(query)
                    )
            )
            .slice(0, 5)
        : [];

    const showSuggestions = query.length > 0;

    const handleSubmit = (e) => {
        e.preventDefault();

        if (query) {
            onSearch(searchTerm.trim());
        }
    };

    const handleSuggestionClick = (product) => {
        setSearchTerm(product.name);
        onSearch(product.name);
    };

    return (
        <section className="hero">

            <div className="hero-search-row">
                <div className="hero-search-container">

                    <form
                        className="hero-search"
                        onSubmit={handleSubmit}
                    >
                        <span className="search-icon">⌕</span>

                        <input
                            type="search"
                            placeholder="Search products, brands..."
                            aria-label="Search products and brands"
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />

                        {searchTerm && (
                            <button
                                type="button"
                                onClick={onClearSearch}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </form>

                    {showSuggestions && !isSearchSubmitted && (
                        <div className="search-suggestions">

                            {suggestions.length > 0 ? (
                                suggestions.map((product) => (
                                    <button
                                        type="button"
                                        className="search-suggestion"
                                        key={product.id}
                                        onClick={() =>
                                            handleSuggestionClick(product)
                                        }
                                    >
                                        <img
                                            className="suggestion-image"
                                            src={product.image_url}
                                            alt=""
                                        />

                                        <span className="suggestion-info">
                                            <span className="suggestion-name">
                                                {product.name}
                                            </span>

                                            <span className="suggestion-brand">
                                                {product.brand}
                                            </span>
                                        </span>

                                        <span className="suggestion-price">
                                            KSh {Number(product.price).toLocaleString()}
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <div className="search-suggestion">
                                    <span className="suggestion-info">
                                        <span className="suggestion-name">
                                            No matching products
                                        </span>
                                        <span className="suggestion-brand">
                                            Try another product or brand.
                                        </span>
                                    </span>
                                </div>
                            )}

                            <button
                                type="button"
                                className="search-suggestion-footer"
                                onClick={handleSubmit}
                            >
                                See all results for "{searchTerm}"
                            </button>

                        </div>
                    )}

                </div>
            </div>

            {!isSearchSubmitted && (
            <div className="hero-main">

                <div className="hero-content">

                    <span className="hero-eyebrow">
                        WELCOME TO JIBRIL COSMETICS
                    </span>

                    <h1 className="hero-slogan">
                        Look Good. <span>Feel Good.</span> Be You.
                    </h1>

                    <div className="hero-brand-promise">
                        <span className="promise-line"></span>
                        <p>QUALITY BEAUTY PRODUCTS</p>
                        <span className="promise-line"></span>
                    </div>

                    <p className="hero-description">
                        Discover beauty essentials, skincare, makeup
                        and fragrances to express your unique style.
                    </p>

                    <a href="#shop" className="hero-button">
                        SHOP COLLECTION
                        <span>→</span>
                    </a>

                </div>

                <div className="hero-visual">
                    <div className="hero-image">
                        <img
                            src="https://v0-beauty-drop-inventory-managemen.vercel.app/elegant-pink-beauty-products-flat-lay-with-flowers.jpg"
                            alt="Pink beauty collection featuring lipstick, perfume and makeup products"
                            loading="eager"
                            decoding="async"
                        />
                    </div>
                </div>

            </div>
            )}
        </section>
    );
}

export default Hero;
