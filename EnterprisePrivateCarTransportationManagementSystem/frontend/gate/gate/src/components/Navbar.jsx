import { Menu, LogOut, Bell, Moon, Sun } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { logout } from "../reducers/authReducer";
import { selectUnreadNotificationCount } from "../selectors";
import i18n from "../localization/i18n";
import { useTheme } from "../context/ThemeContext";

export default function Navbar({ title, onMenuClick }) {
    const { t } = useTranslation();
    const { theme, toggleTheme } = useTheme();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector((s) => s.auth.user);
    const unread = useSelector(selectUnreadNotificationCount);
    const changeLanguage = (e) => {
        localStorage.setItem("gateLanguage", e.target.value);
        i18n.changeLanguage(e.target.value);
    };
    const signOut = () => { dispatch(logout()); navigate("/login", { replace: true }); };
    return (
        <header className="topbar">
            <button className="icon-btn menu-toggle" onClick={onMenuClick}><Menu size={21} /></button>
            <div className="topbar-title">{t(title)}</div>
            <div className="topbar-actions">
                <button
                    type="button"
                    className="theme-toggle-btn"
                    onClick={toggleTheme}
                    aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
                    title={theme === "light" ? "Dark mode" : "Light mode"}
                >
                    {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                </button>
                <Link className="notification-shortcut" to="/notifications" aria-label={t("Notifications")}><Bell size={19} />{unread > 0 && <b>{unread}</b>}</Link>
                <select className="language-select" value={i18n.language} onChange={changeLanguage} aria-label="Language">
                    <option value="en">EN</option><option value="my">မြန်မာ</option>
                </select>
                <div className="user-chip"><span className="avatar">{(user?.username || "G").slice(0, 1).toUpperCase()}</span><span>{user?.username || "Gate Staff"}</span></div>
                <button className="icon-btn" onClick={signOut} title={t("Logout")}><LogOut size={18} /></button>
            </div>
        </header>
    );
}
