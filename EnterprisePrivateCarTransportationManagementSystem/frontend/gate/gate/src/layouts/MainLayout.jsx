import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const titles = {
    "/dashboard": "Dashboard", "/bookings": "Booking Management", "/customers": "Customer Management",
    "/trips": "Trip Management", "/drivers": "Driver Management", "/vehicles": "Vehicle Management","/users":"User Management",
    "/vehicle-queue": "Vehicle Queue", "/fares": "Fare Management", "/payments": "Payment Management",
    "/notifications": "Notifications", "/reports": "Reports"
};

export default function MainLayout() {
    const [open, setOpen] = useState(false);
    const location = useLocation();
    return (
        <div className="gate-layout">
            <Sidebar open={open} onClose={() => setOpen(false)} />
            {open && <button className="sidebar-backdrop" onClick={() => setOpen(false)} aria-label="Close menu" />}
            <div className="gate-main">
                <Navbar title={titles[location.pathname] || "Dashboard"} onMenuClick={() => setOpen(v => !v)} />
                <main className="gate-content"><Outlet /></main>
                <footer className="gate-footer">© {new Date().getFullYear()} PrivateRide · Gate Operations</footer>
            </div>
        </div>
    );
}
