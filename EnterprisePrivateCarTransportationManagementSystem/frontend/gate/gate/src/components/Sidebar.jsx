import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    LayoutDashboard, ClipboardList, Users, Route, UserRound, CarFront,UserCog,
    ListOrdered, Wallet, CreditCard, Bell, BarChart3, X, ShieldCheck
} from "lucide-react";

const links = [
    ["/dashboard", "Dashboard", LayoutDashboard],
    ["/bookings", "Bookings", ClipboardList],
    ["/customers", "Customers", Users],
    ["/trips", "Trips", Route],
    ["/users", "Users", UserCog],
    ["/drivers", "Drivers", UserRound],
    ["/vehicles", "Vehicles", CarFront],
    ["/vehicle-queue", "Vehicle Queue", ListOrdered],
    ["/fares", "Fares", Wallet],
    ["/payments", "Payments", CreditCard],
    ["/notifications", "Notifications", Bell],
    ["/reports", "Reports", BarChart3]
];

export default function Sidebar({ open, onClose }) {
    const { t } = useTranslation();
    return (
        <aside className={`gate-sidebar ${open ? "open" : ""}`}>
            <div className="brand-row">
                <div className="brand-icon"><ShieldCheck size={22} /></div>
                <div><strong>PrivateRide</strong><small>GATE OPERATIONS</small></div>
                <button className="icon-btn sidebar-close" onClick={onClose}><X size={18} /></button>
            </div>
            <div className="sidebar-label">{t("Overview")}</div>
            <nav>
                {links.map(([to, label, Icon]) => (
                    <NavLink key={to} to={to} onClick={onClose} className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
                        <Icon size={18} /><span>{t(label)}</span>
                    </NavLink>
                ))}
            </nav>
            <div className="sidebar-bottom">PrivateRide · Gate Staff</div>
        </aside>
    );
}
