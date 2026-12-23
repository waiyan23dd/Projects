import { useState ,useEffect} from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n/i18n";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import axiosClient from "../api/axioClient";

function Navbar() {
    const { t } = useTranslation();
    const changeLanguage = (event) => i18n.changeLanguage(event.target.value);
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const [showProfileMenu, setShowProfileMenu] = useState(false);
    // =========================================


    // Check login status
    const token =
        localStorage.getItem("accessToken") ||
        sessionStorage.getItem("accessToken");

    const isLoggedIn = Boolean(token);
    // NOTIFICATION UNREAD COUNT
// =========================================

    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {

        if (!isLoggedIn) {
            setUnreadCount(0);
            return;
        }
 
        const fetchUnreadCount = async () => {
            try {
                const response = await axiosClient.get(
                    "/notifications/unread-count"
                );

                setUnreadCount(Number(response.data) || 0);

            } catch (error) {
                console.error("Failed to fetch notification count:", error);
            }
        };

        // Initial unread count
        fetchUnreadCount();

        // Listen for notification updates
        window.addEventListener(
            "notifications-updated",
            fetchUnreadCount
        );

        // Refresh every 30 seconds
        const interval = setInterval(fetchUnreadCount, 30000);

        return () => {
            window.removeEventListener(
                "notifications-updated",
                fetchUnreadCount
            );

            clearInterval(interval);
        };

    }, [isLoggedIn]);
    // =========================================
    // LOGOUT
    // =========================================

    const handleLogout = () => {
        const storageKeys = [
            "accessToken",
            "refreshToken",
            "userId",
            "role",
            "username",
            "email",
            "profileImage"
        ];

        storageKeys.forEach((key) => {
            localStorage.removeItem(key);
            sessionStorage.removeItem(key);
        });

        navigate("/login", { replace: true });
    };

    // =========================================
    // USER INFORMATION
    // =========================================

    const userId =
        localStorage.getItem("userId") ||
        sessionStorage.getItem("userId");

    const username =
        localStorage.getItem("username") ||
        sessionStorage.getItem("username");

    const email =
        localStorage.getItem("email") ||
        sessionStorage.getItem("email");

    const [profileImage, setProfileImage] = useState(
        localStorage.getItem("profileImage") ||
        sessionStorage.getItem("profileImage") ||
        null
    );

    const [previewImage, setPreviewImage] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);

    // =========================================
    // CHANGE PROFILE IMAGE
    // =========================================

    const handleImageChange = (event) => {
        const file = event.target.files[0];

        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            alert("Please select JPG, PNG or WEBP image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Image size must not exceed 5 MB.");
            return;
        }

        setSelectedImage(file);
        setPreviewImage(URL.createObjectURL(file));
    };

    const uploadProfileImage = async () => {
        if (!selectedImage || !userId) return;

        const formData = new FormData();
        formData.append("file", selectedImage);

        try {
            const response = await axiosClient.post(
                `/users/${userId}/profile-image`,
                formData
            );

            const imagePath = response.data.profileImage;

            setProfileImage(imagePath);

            const storage = localStorage.getItem("accessToken")
                ? localStorage
                : sessionStorage;

            storage.setItem("profileImage", imagePath);

            setSelectedImage(null);

            if (previewImage) {
                URL.revokeObjectURL(previewImage);
            }

            setPreviewImage(null);

            alert("Profile image updated successfully!");

        } catch (error) {
            console.error("Profile image upload failed:", error);
            alert("Failed to upload profile image.");
        }
    };

    // =========================================
    // THEME BUTTON
    // =========================================

    const ThemeButton = (
        <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={t("Toggle dark mode")}
            title={theme === "light" ? t("Dark Mode") : t("Light Mode")}
        >
            <i className={`bi ${
                theme === "light"
                    ? "bi-moon-stars-fill"
                    : "bi-sun-fill"
            }`}></i>
        </button>
    );
    // =========================================
    // NOTIFICATION BUTTON
    // =========================================

    const NotificationButton = (
        <Link
            to="/notifications"
            className="notification-btn"
            title={t("Notifications")}
            aria-label={t("Notifications")}
        >
            <i className="bi bi-bell"></i>

            {unreadCount > 0 && (
                <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                </span>
            )}
        </Link>
    );

    // =========================================
    // PROFILE DROPDOWN
    // =========================================

    const ProfileDropdown = (
        <div className="profile-dropdown">

            <div className="profile-dropdown-header">

                <div className="profile-avatar">
                    {previewImage || profileImage ? (
                        <img
                            src={
                                previewImage ||
                                `http://localhost:8080${profileImage}`
                            }
                            alt="Profile"
                        />
                    ) : (
                        <i className="bi bi-person-fill"></i>
                    )}
                </div>

                <label
                    htmlFor="navbarProfileImage"
                    className="change-profile-image"
                >
                    <i className="bi bi-camera-fill"></i>
                    {t("Change Photo")}
                </label>

                <input
                    type="file"
                    id="navbarProfileImage"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={handleImageChange}
                />

                {selectedImage && (
                    <button
                        type="button"
                        className="save-profile-image"
                        onClick={uploadProfileImage}
                    >
                        {t("Save Photo")}
                    </button>
                )}

                <div className="profile-user-info">
                    <h6>
                        {username || t("My Account")}
                    </h6>

                    <span>
                        {email || ""}
                    </span>
                </div>

            </div>

            <div className="profile-dropdown-divider"></div>

            <Link
                to="/payment-history"
                className="profile-dropdown-item"
                onClick={() => setShowProfileMenu(false)}
            >
                <i className="bi bi-receipt"></i>
                <span>{t("Payment History")}</span>
            </Link>

            <Link
                to="/change-password"
                className="profile-dropdown-item"
                onClick={() => setShowProfileMenu(false)}
            >
                <i className="bi bi-shield-lock"></i>
                <span>{t("Change Password")}</span>
            </Link>

            <Link
                to="/profile"
                className="profile-dropdown-item"
                onClick={() => setShowProfileMenu(false)}
            >
                <i className="bi bi-person"></i>
                <span>{t("Edit Profile")}</span>
            </Link>

            <div className="profile-dropdown-divider"></div>

            <button
                type="button"
                className="profile-dropdown-item logout-item"
                onClick={() => {
                    setShowProfileMenu(false);
                    handleLogout();
                }}
            >
                <i className="bi bi-box-arrow-right"></i>
                <span>{t("Logout")}</span>
            </button>

        </div>
    );

    return (
        <>
            {/* ================= DESKTOP NAVBAR ================= */}

            <nav className="customer-navbar desktop-navbar">

                <div className="container">

                    <Link to="/" className="navbar-brand d-flex align-items-center gap-2">

                        <div className="brand-icon">
                            <i className="bi bi-car-front-fill"></i>
                        </div>

                        <div className="brand-text">
                            <span className="brand-name">{t("PrivateCar")}</span>
                            <small>{t("Travel with comfort")}</small>
                        </div>

                    </Link>

                    <ul className="navbar-nav desktop-nav-links">

                        <li>
                            <NavLink
                                to="/"
                                end
                                className={({ isActive }) =>
                                    `nav-link ${isActive ? "active" : ""}`
                                }
                            >
                                {t("Home")}
                            </NavLink>
                        </li>

                        <li>
                            <NavLink
                                to="/booking"
                                className={({ isActive }) =>
                                    `nav-link ${isActive ? "active" : ""}`
                                }
                            >
                                {t("Book a Car")}
                            </NavLink>
                        </li>
                        {isLoggedIn &&(
                             <li>
                            <NavLink
                                to="/my-bookings"
                                className={({ isActive }) =>
                                    `nav-link ${isActive ? "active" : ""}`
                                }
                            >
                                {t("My Bookings")}
                            </NavLink>
                        </li>
                        )}
                       

                       {isLoggedIn && (
                            <li>
                                <NavLink
                                    to="/payment-history"
                                    className={({ isActive }) =>
                                        `nav-link ${isActive ? "active" : ""}`
                                    }
                                >
                                    {t("Payment History")}
                                </NavLink>
                            </li>
                        )}

                        <li>
                            <NavLink
                                to="/about"
                                className={({ isActive }) =>
                                    `nav-link ${isActive ? "active" : ""}`
                                }
                            >
                                {t("About Us")}
                            </NavLink>
                        </li>

                    </ul>

                    <div className="navbar-actions">

                        <select
                            className="form-select form-select-sm language-select"
                            aria-label={t("Language")}
                            value={i18n.language}
                            onChange={changeLanguage}
                        >
                            <option value="my">မြန်မာ</option>
                            <option value="en">English</option>
                        </select>

                        {ThemeButton}
                        {isLoggedIn && NotificationButton}
                        {isLoggedIn ? (
                            <div className="profile-menu-wrapper">

                                <button
                                    type="button"
                                    className={`profile-trigger ${showProfileMenu ? "active" : ""}`}
                                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                                >
                                    {profileImage ? (
                                        <img
                                            src={`http://localhost:8080${profileImage}`}
                                            alt="Profile"
                                            className="profile-trigger-image"
                                        />
                                    ) : (
                                        <i className="bi bi-person-circle"></i>
                                    )}
                                </button>

                                {showProfileMenu && ProfileDropdown}

                            </div>
                        ) : (
                            <>
                                <Link to="/login" className="login-btn">
                                    {t("Login")}
                                </Link>

                                <Link to="/register" className="register-btn">
                                    {t("Get Started")}
                                    <i className="bi bi-arrow-up-right ms-2"></i>
                                </Link>
                            </>
                        )}

                    </div>

                </div>

            </nav>

            {/* ================= MOBILE TOP NAVBAR ================= */}

            <nav className="mobile-top-navbar">

                <Link to="/" className="navbar-brand d-flex align-items-center gap-2">

                    <div className="brand-icon">
                        <i className="bi bi-car-front-fill"></i>
                    </div>

                    <div className="brand-text">
                        <span className="brand-name">{t("PrivateCar")}</span>
                        <small>{t("Travel with comfort")}</small>
                    </div>

                </Link>

                <div className="mobile-top-actions">

                    <select
                        className="form-select form-select-sm language-select"
                        aria-label={t("Language")}
                        value={i18n.language}
                        onChange={changeLanguage}
                    >
                        <option value="my">မြန်မာ</option>
                        <option value="en">EN</option>
                    </select>

                    {ThemeButton}
                    {isLoggedIn && NotificationButton}
                    {isLoggedIn ? (
                        <div className="profile-menu-wrapper mobile-profile-wrapper">

                            <button
                                type="button"
                                className="mobile-profile-btn"
                                onClick={() => setShowProfileMenu(!showProfileMenu)}
                            >
                                {profileImage ? (
                                    <img
                                        src={`http://localhost:8080${profileImage}`}
                                        alt="Profile"
                                        className="mobile-profile-image"
                                    />
                                ) : (
                                    <i className="bi bi-person-circle"></i>
                                )}
                            </button>

                            {showProfileMenu && ProfileDropdown}

                        </div>
                    ) : (
                        <Link to="/login" className="mobile-profile-btn">
                            <i className="bi bi-person-circle"></i>
                        </Link>
                    )}

                </div>

            </nav>

            {/* ================= MOBILE BOTTOM NAVBAR ================= */}

            <nav className="mobile-bottom-navbar">

                <NavLink
                    to="/"
                    end
                    className={({ isActive }) =>
                        `mobile-nav-item ${isActive ? "active" : ""}`
                    }
                >
                    <i className="bi bi-house-door"></i>
                    <span>{t("Home")}</span>
                </NavLink>

                <NavLink
                    to="/booking"
                    className={({ isActive }) =>
                        `mobile-nav-item ${isActive ? "active" : ""}`
                    }
                >
                    <i className="bi bi-car-front"></i>
                    <span>{t("Book")}</span>
                </NavLink>

                <NavLink
                    to="/my-bookings"
                    className={({ isActive }) =>
                        `mobile-nav-item ${isActive ? "active" : ""}`
                    }
                >
                    <i className="bi bi-calendar-check"></i>
                    <span>{t("Bookings")}</span>
                </NavLink>

                <NavLink
                    to="/payment-history"
                    className={({ isActive }) =>
                        `mobile-nav-item ${isActive ? "active" : ""}`
                    }
                >
                    <i className="bi bi-receipt"></i>
                    <span>{t("Payments")}</span>
                </NavLink>

                <NavLink
                    to="/about"
                    className={({ isActive }) =>
                        `mobile-nav-item ${isActive ? "active" : ""}`
                    }
                >
                    <i className="bi bi-info-circle"></i>
                    <span>{t("About")}</span>
                </NavLink>

            </nav>
        </>
    );
}

export default Navbar;