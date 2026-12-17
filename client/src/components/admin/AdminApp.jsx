import { useEffect, useState } from "react";
import API_BASE_URL from "../../config";

import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";

import AdminProducts from "./AdminProducts";

function AdminApp() {
    const [admin, setAdmin] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkSession = async () => {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/admin/auth/session`,
                    {
                        credentials: "include"
                    }
                );

                if (!response.ok) {
                    setAdmin(null);
                    return;
                }

                const data = await response.json();
                setAdmin(data.admin);

            } catch (error) {
                console.error("Session check failed:", error);
                setAdmin(null);
            } finally {
                setLoading(false);
            }
        };

        checkSession();
    }, []);

    const handleLogout = async () => {
        try {
            await fetch(
                `${API_BASE_URL}/api/admin/auth/logout`,
                {
                    method: "POST",
                    credentials: "include"
                }
            );
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            setAdmin(null);
        }
    };

    if (loading) {
        return <p>Checking admin session...</p>;
    }

    if (!admin) {
        return <AdminLogin onLogin={setAdmin} />;
    }

    return (
        <AdminDashboard
            admin={admin}
            onLogout={handleLogout}
        />
    );
}

export default AdminApp;