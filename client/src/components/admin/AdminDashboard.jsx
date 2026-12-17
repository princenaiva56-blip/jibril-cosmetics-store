
import { useEffect, useState } from "react";
import API_BASE_URL from "../../config";
import { useNavigate, useLocation } from "react-router-dom";

import AdminProducts from "./AdminProducts";
import AdminOrders from "./AdminOrders";
import AdminInventory from "./AdminInventory";
import StockHistory from "./StockHistory";
import AdminPayments from "./AdminPayments";

function AdminDashboard({ admin, onLogout }) {
    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;

    useEffect(() => {
        if (currentPath !== "/admin" && currentPath !== "/admin/") return;

        const fetchOverview = async () => {
            try {
                setLoading(true);

                const response = await fetch(
                    `${API_BASE_URL}/api/admin/overview`,
                    { credentials: "include" }
                );

                if (!response.ok) {
                    throw new Error("Failed to load dashboard data.");
                }

                const data = await response.json();
                setOverview(data.overview);
                setError("");
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchOverview();
    }, [currentPath]);

    const metrics = [
        {
            title: "Total Orders",
            value: overview?.total_orders ?? 0,
            icon: "📦"
        },
        {
            title: "Paid Orders",
            value: overview?.paid_orders ?? 0,
            icon: "✓"
        },
        {
            title: "Total Revenue",
            value: `KES ${Number(overview?.total_revenue ?? 0).toLocaleString()}`,
            icon: "KSh"
        },
        {
            title: "Pending Orders",
            value: overview?.pending_orders ?? 0,
            icon: "◷"
        }
    ];

    const navigation = [
        { label: "Overview", path: "/admin" },
        { label: "Products", path: "/admin/products" },
        { label: "Orders", path: "/admin/orders" },
        { label: "Inventory", path: "/admin/inventory" },
        { label: "Stock History", path: "/admin/stock-history" },
        { label: "Payments", path: "/admin/payments" }
    ];

    const renderPage = () => {
        switch (currentPath) {
            case "/admin/products":
                return <AdminProducts />;

            case "/admin/orders":
                return <AdminOrders />;

            case "/admin/inventory":
                return <AdminInventory />;

            case "/admin/stock-history":
                return <StockHistory />;

            case "/admin/payments":
                return <AdminPayments />;

            default:
                return (
                    <section className="admin-content">
                        <div className="overview-heading">
                            <div>
                                <h2>Store Performance</h2>
                                <p>Here's what's happening with your store.</p>
                            </div>
                        </div>

                        {loading ? (
                            <p>Loading overview...</p>
                        ) : error ? (
                            <p className="error-message">{error}</p>
                        ) : (
                            <div className="metrics-grid">
                                {metrics.map((metric) => (
                                    <article
                                        className="metric-card"
                                        key={metric.title}
                                    >
                                        <div className="metric-top">
                                            <span>{metric.title}</span>
                                            <span className="metric-icon">
                                                {metric.icon}
                                            </span>
                                        </div>
                                        <h3>{metric.value}</h3>
                                    </article>
                                ))}
                            </div>
                        )}

                        <section className="dashboard-placeholder">
                            <h2>Store Activity</h2>
                            <p>
                                Recent orders and sales analytics will appear here.
                            </p>
                        </section>
                    </section>
                );
        }
    };

    const pageTitles = {
        "/admin": "Overview",
        "/admin/products": "Products",
        "/admin/orders": "Orders",
        "/admin/inventory": "Inventory",
        "/admin/stock-history": "Stock Movement History",
        "/admin/payments": "Payments"
    };

    return (
        <div className="admin-layout">
            <aside className="admin-sidebar">
                <div className="admin-brand">
                    <h2>Jibril.</h2>
                    <span>COSMETICS ADMIN</span>
                </div>

                <nav>
                    {navigation.map((item) => (
                        <a
                            key={item.path}
                            href={item.path}
                            className={currentPath === item.path ? "active" : ""}
                            onClick={(e) => {
                                e.preventDefault();
                                navigate(item.path);
                            }}
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                <button className="sidebar-logout" onClick={onLogout}>
                    Logout
                </button>
            </aside>

            <main className="admin-main">
                <header className="admin-topbar">
                    <div>
                        <h1>{pageTitles[currentPath] || "Admin"}</h1>
                        <p>Welcome back, {admin.name}</p>
                    </div>

                    <div className="admin-profile">
                        <div className="admin-avatar">
                            {admin.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{admin.name}</span>
                    </div>
                </header>

                {renderPage()}
            </main>
        </div>
    );
}

export default AdminDashboard;
