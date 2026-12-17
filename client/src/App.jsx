import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ProductCollection from "./components/ProductCollection";
import CartDrawer from "./components/CartDrawer";
import CheckoutForm from "./components/CheckoutForm";
import OrderReview from "./components/OrderReview";
import OrderConfirmation from "./components/OrderConfirmation";

import ProductDetails from "./components/ProductDetails";
import API_BASE_URL from "./config";

import { Routes, Route, Navigate } from "react-router-dom";
import AdminApp from "./components/admin/AdminApp";

function App(){
  const [ products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState([]);
  const [cartItems, setCartItems] = useState(() => {
    try {
        const savedCart = localStorage.getItem("beauty-cart");
        return savedCart ? JSON.parse(savedCart) : [];
    } catch {
        return [];
    }
});
const [isCartOpen, setIsCartOpen] = useState(false);
const [checkoutStep, setCheckoutStep] = useState("cart");
const [createdOrder, setCreatedOrder] = useState(null);
const [searchTerm, setSearchTerm] = useState("");
const [submittedSearch, setSubmittedSearch] = useState("");


  useEffect(() => {
    localStorage.setItem("beauty-cart", JSON.stringify(cartItems));
}, [cartItems]);

  useEffect(() => {
    const fetchProducts = async () =>{
      try {
        const response = await fetch(`${API_BASE_URL}/api/products`);

        if(!response.ok){
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();
        setProducts(data);

      } catch (error) {
        setError(error.message)
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/categories`);

        if(!response.ok){
          throw new Error("Failed to fetch categories");
        }

        const data = await response.json();
        setCategories(data);
      } catch (error) {
        console.error(error.message);
      }
    };

    fetchCategories();
  }, [])

  if (window.location.pathname.startsWith("/admin")) {
    return <AdminApp />;
}

  if (loading) return <p>Loading products...</p>
  if (error) return <p>{error}</p>

  //Add products to cart

const addToCart = (product, quantity = 1) => {
    const requestedQuantity = Math.max(
        1,
        Math.floor(Number(quantity) || 1)
    );

    setCartItems((currentItems) => {
        const existingItem = currentItems.find(
            item => item.id === product.id
        );

        const currentQuantity = existingItem
            ? existingItem.quantity
            : 0;

        if (
            currentQuantity + requestedQuantity >
            Number(product.stock_quantity)
        ) {
            alert("Sorry, there isn't enough stock available.");
            return currentItems;
        }

        if (existingItem) {
            return currentItems.map(item =>
                item.id === product.id
                    ? {
                        ...item,
                        quantity: item.quantity + requestedQuantity
                    }
                    : item
            );
        }

        return [
            ...currentItems,
            { ...product, quantity: requestedQuantity }
        ];
    });
};


//Cart count
const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
);

//Cart Controls
const increaseQuantity = (productId) => {
    setCartItems(items =>
        items.map(item => {
            if (item.id !== productId) return item;

            if (item.quantity >= Number(item.stock_quantity)) {
                alert("Maximum available stock reached.");
                return item;
            }

            return {
                ...item,
                quantity: item.quantity + 1
            };
        })
    );
};

const decreaseQuantity = (productId) => {
    setCartItems(items =>
        items
            .map(item =>
                item.id === productId
                    ? { ...item, quantity: item.quantity - 1 }
                    : item
            )
            .filter(item => item.quantity > 0)
    );
};

const removeFromCart = (productId) => {
    setCartItems(items =>
        items.filter(item => item.id !== productId)
    );
};

const cartTotal = cartItems.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
);

//Handle Order Created
const handleOrderCreated = (order) => {
  setCreatedOrder({
    order,
    items: cartItems.map(item => ({ ...item }))
  });

  setCartItems([]);
  setCheckoutStep("confirmation");
};

//Handle Search
const handleSearch = (query) => {
    setSearchTerm(query);
    setSubmittedSearch(query.trim());
};

const clearSearch = () => {
    setSearchTerm("");
    setSubmittedSearch("");
};
  

return (
    <>
        {checkoutStep === "review" ? (
            <main className="checkout-page">
                <OrderReview
                    cartItems={cartItems}
                    cartTotal={cartTotal}
                    onBack={() => {
                        setCheckoutStep("cart");
                        setIsCartOpen(true);
                    }}
                    onContinue={() => setCheckoutStep("details")}
                />
            </main>
        ) : checkoutStep === "details" ? (
            <main className="checkout-page">
                <CheckoutForm
                    cartItems={cartItems}
                    onBack={() => setCheckoutStep("review")}
                    onOrderCreated={handleOrderCreated}
                />
            </main>
        ) : checkoutStep === "confirmation" && createdOrder ? (
            <main className="checkout-page">
                <OrderConfirmation
                    order={createdOrder.order}
                    items={createdOrder.items}
                    onContinueShopping={() => setCheckoutStep("cart")}
                />
            </main>
        ) : (
            <>
                <Navbar
                    cartCount={cartCount}
                    onCartClick={() => setIsCartOpen(true)}
                />

                <Routes>
                    <Route
                        path="/"
                        element={
                            <>
                                <Hero
                                    searchTerm={searchTerm}
                                    setSearchTerm={setSearchTerm}
                                    products={products}
                                    onSearch={handleSearch}
                                    isSearchSubmitted={Boolean(submittedSearch)}
                                    onClearSearch={clearSearch}
                                />

                                <ProductCollection
                                    products={products}
                                    categories={categories}
                                    addToCart={addToCart}
                                    searchTerm={submittedSearch}
                                    onClearSearch={clearSearch}
                                />
                            </>
                        }
                    />

                    <Route
                        path="/products/:productId"
                        element={
                            <ProductDetails
                                products={products}
                                addToCart={addToCart}
                            />
                        }
                    />

                    <Route
                        path="*"
                        element={<Navigate to="/" replace />}
                    />
                </Routes>

                <CartDrawer
                    isOpen={isCartOpen}
                    onClose={() => setIsCartOpen(false)}
                    cartItems={cartItems}
                    increaseQuantity={increaseQuantity}
                    decreaseQuantity={decreaseQuantity}
                    removeFromCart={removeFromCart}
                    cartTotal={cartTotal}
                    onCheckout={() => {
                        setIsCartOpen(false);
                        setCheckoutStep("review");
                    }}
                />
            </>
        )}
    </>
);

}

export default App;