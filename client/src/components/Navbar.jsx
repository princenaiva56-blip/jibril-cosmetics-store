
import "./Navbar.css";

function Navbar({ cartCount, onCartClick }) {
    return (
        <header className="navbar">
            <a href="/" className="navbar-logo">
                <span className="logo-name">Jibril</span>
                <span className="logo-subtitle">COSMETICS</span>
            </a>

            <nav className="navbar-links">
                <a href="/">Home</a>
                <a href="#shop">Shop</a>
                <a href="#categories">Categories</a>
                <a href="#about">About</a>
            </nav>

            <div className="navbar-actions">
                <button
                    className="nav-cart"
                    onClick={onCartClick}
                    aria-label={`Shopping bag, ${cartCount} items`}
                >
                    <span className="bag-symbol">♧</span>
                    <span className="bag-label">Bag</span>
                    <span className="bag-count">{cartCount}</span>
                </button>
            </div>
        </header>
    );
}

export default Navbar;
