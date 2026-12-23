import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import axiosClient from "../../api/axioClient";
import "../../assets/css/change-password.css";

export default function ChangePassword() {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [step, setStep] = useState(1);

    const [formData, setFormData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
        otp: "",
    });

    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });

    const [loading, setLoading] = useState(false);
    const [currentPasswordError, setCurrentPasswordError] = useState("");
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const togglePassword = (field) => {
        setShowPasswords((prev) => ({
            ...prev,
            [field]: !prev[field],
        }));
    };

    // Validate password and send OTP
    const handleSendOtp = async (e) => {
        e.preventDefault();

        setCurrentPasswordError("");

        if (!formData.currentPassword.trim()) {
            setCurrentPasswordError(t("Please enter your current password."));
            return;
        }

        if (!formData.newPassword) {
            return;
        }

        if (formData.newPassword.length < 8) {
            return;
        }

        if (formData.newPassword !== formData.confirmPassword) {
            return;
        }

        if (formData.currentPassword === formData.newPassword) {
            return;
        }

        try {
            setLoading(true);

            const response = await axiosClient.post(
                "/users/change-password/send-otp",
                {
                    currentPassword: formData.currentPassword,
                    newPassword: formData.newPassword,
                }
            );

            setStep(2);

        } catch (error) {
            const message = error.response?.data?.message;

            if (message === "Current password is incorrect.") {
                setCurrentPasswordError(t(message));
            } else {
                console.error("Send OTP failed:", error.response?.data);
            }
        } finally {
            setLoading(false);
        }
    };

   

    // Verify OTP and change password
    const handleVerifyOtp = async (e) => {
        e.preventDefault();

        if (!formData.otp.trim()) {
            toast.error(t("Please enter the OTP."));
            return;
        }

        if (!/^\d{6}$/.test(formData.otp)) {
            toast.error(t("Please enter a valid 6-digit OTP."));
            return;
        }

        try {
            setLoading(true);

            const response = await axiosClient.post(
                "/users/change-password/verify-otp",
                {
                    otp: formData.otp,
                    currentPassword: formData.currentPassword,
                    newPassword: formData.newPassword,
                }
            );

            toast.success(
                response.data.message || t("Password changed successfully.")
            );

            // Clear authentication data
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
            localStorage.removeItem("userId");
            localStorage.removeItem("role");

            sessionStorage.removeItem("accessToken");
            sessionStorage.removeItem("refreshToken");
            sessionStorage.removeItem("userId");
            sessionStorage.removeItem("role");

            // Redirect to login page
            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 1000);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("OTP verification failed. Please try again.")
            );
        } finally {
            setLoading(false);
        }
    };

    // Resend OTP
    const handleResendOtp = async () => {
        try {
            setLoading(true);

            const response = await axiosClient.post(
                "/users/change-password/send-otp",
                {
                    currentPassword: formData.currentPassword,
                    newPassword: formData.newPassword,
                }
            );

            setFormData((prev) => ({
                ...prev,
                otp: "",
            }));

            toast.success(
                response.data.message || t("A new OTP has been sent.")
            );
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("Unable to resend OTP.")
            );
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        setStep(1);

        setFormData((prev) => ({
            ...prev,
            otp: "",
        }));
    };

    return (
        <div className="change-password-page">
            <div className="change-password-container">

                {/* HEADER */}
                <div className="change-password-header">
                    <div className="change-password-header-icon">
                        <i className="bi bi-shield-lock-fill"></i>
                    </div>

                    <div>
                        <span className="change-password-eyebrow">
                            {t("ACCOUNT SECURITY")}
                        </span>

                        <h2>{t("Change Password")}</h2>

                        <p>
                            {t(
                                "Keep your account secure by updating your password regularly."
                            )}
                        </p>
                    </div>
                </div>

                {/* STEP INDICATOR */}
                <div className="change-password-steps">
                    <div className={`change-password-step ${step >= 1 ? "active" : ""}`}>
                        <span className="step-number">
                            {step > 1 ? (
                                <i className="bi bi-check-lg"></i>
                            ) : (
                                "1"
                            )}
                        </span>

                        <span>{t("New Password")}</span>
                    </div>

                    <div className={`step-line ${step >= 2 ? "active" : ""}`}></div>

                    <div className={`change-password-step ${step >= 2 ? "active" : ""}`}>
                        <span className="step-number">2</span>
                        <span>{t("Verify OTP")}</span>
                    </div>
                </div>

                {/* FORM CARD */}
                <div className="change-password-card">

                    {step === 1 ? (
                        <>
                            <div className="change-password-card-heading">
                                <h4>{t("Create a New Password")}</h4>

                                <p>
                                    {t(
                                        "Enter your current password and choose a new password."
                                    )}
                                </p>
                            </div>

                            <form onSubmit={handleSendOtp}>

                                {/* CURRENT PASSWORD */}
                                <div className="change-password-field">
                                    <label htmlFor="currentPassword">
                                        {t("Current Password")}
                                    </label>

                                    <div className="password-input-wrapper">
                                        <i className="bi bi-lock input-leading-icon"></i>

                                        <input
                                            type={showPasswords.current ? "text" : "password"}
                                            id="currentPassword"
                                            name="currentPassword"
                                            value={formData.currentPassword}
                                            onChange={(e) => {
                                                handleChange(e);
                                                setCurrentPasswordError("");
                                            }}
                                            placeholder={t("Enter current password")}
                                            autoComplete="current-password"
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-visibility-btn"
                                            onClick={() => togglePassword("current")}
                                            aria-label={t("Toggle password visibility")}
                                        >
                                            <i className={`bi ${showPasswords.current
                                                ? "bi-eye-slash"
                                                : "bi-eye"
                                                }`}></i>
                                        </button>
                                    </div>
                                    {currentPasswordError && (
                                        <div className="password-error-badge">
                                            <i className="bi bi-exclamation-circle-fill"></i>
                                            <span>{currentPasswordError}</span>
                                        </div>
                                    )}

                                </div>

                                {/* NEW PASSWORD */}
                                <div className="change-password-field">
                                    <label htmlFor="newPassword">
                                        {t("New Password")}
                                    </label>

                                    <div className="password-input-wrapper">
                                        <i className="bi bi-key input-leading-icon"></i>

                                        <input
                                            type={showPasswords.new ? "text" : "password"}
                                            id="newPassword"
                                            name="newPassword"
                                            value={formData.newPassword}
                                            onChange={handleChange}
                                            placeholder={t("Enter new password")}
                                            autoComplete="new-password"
                                            minLength={8}
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-visibility-btn"
                                            onClick={() => togglePassword("new")}
                                            aria-label={t("Toggle password visibility")}
                                        >
                                            <i className={`bi ${showPasswords.new
                                                ? "bi-eye-slash"
                                                : "bi-eye"
                                                }`}></i>
                                        </button>
                                    </div>

                                    <small className="password-hint">
                                        <i className="bi bi-info-circle"></i>
                                        {t("Password must contain at least 8 characters.")}
                                    </small>
                                </div>

                                {/* CONFIRM PASSWORD */}
                                <div className="change-password-field">
                                    <label htmlFor="confirmPassword">
                                        {t("Confirm New Password")}
                                    </label>

                                    <div className="password-input-wrapper">
                                        <i className="bi bi-shield-check input-leading-icon"></i>

                                        <input
                                            type={showPasswords.confirm ? "text" : "password"}
                                            id="confirmPassword"
                                            name="confirmPassword"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            placeholder={t("Confirm new password")}
                                            autoComplete="new-password"
                                            required
                                        />

                                        <button
                                            type="button"
                                            className="password-visibility-btn"
                                            onClick={() => togglePassword("confirm")}
                                            aria-label={t("Toggle password visibility")}
                                        >
                                            <i className={`bi ${showPasswords.confirm
                                                ? "bi-eye-slash"
                                                : "bi-eye"
                                                }`}></i>
                                        </button>
                                    </div>
                                </div>

                                {/* SECURITY NOTICE */}
                                <div className="change-password-notice">
                                    <i className="bi bi-envelope-check-fill"></i>

                                    <p>
                                        {t(
                                            "We will send a verification code to your registered email after confirming your current password."
                                        )}
                                    </p>
                                </div>

                                <button
                                    type="submit"
                                    className="change-password-submit"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm"></span>
                                            {t("Sending OTP...")}
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-send"></i>
                                            {t("Continue & Send OTP")}
                                        </>
                                    )}
                                </button>

                            </form>
                        </>
                    ) : (
                        <>
                            <div className="change-password-card-heading">
                                <div className="otp-success-icon">
                                    <i className="bi bi-envelope-check-fill"></i>
                                </div>

                                <h4>{t("Verify Your Email")}</h4>

                                <p>
                                    {t(
                                        "We have sent a 6-digit verification code to your registered email address."
                                    )}
                                </p>
                            </div>

                            <form onSubmit={handleVerifyOtp}>

                                <div className="change-password-field">
                                    <label htmlFor="otp">
                                        {t("Verification Code")}
                                    </label>

                                    <input
                                        type="text"
                                        id="otp"
                                        name="otp"
                                        className="otp-input"
                                        value={formData.otp}
                                        onChange={(e) => {
                                            const value = e.target.value
                                                .replace(/\D/g, "")
                                                .slice(0, 6);

                                            setFormData((prev) => ({
                                                ...prev,
                                                otp: value,
                                            }));
                                        }}
                                        placeholder="000000"
                                        maxLength={6}
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        required
                                    />

                                    <small className="password-hint">
                                        <i className="bi bi-clock"></i>
                                        {t("Your OTP will expire in 5 minutes.")}
                                    </small>
                                </div>

                                <div className="change-password-notice">
                                    <i className="bi bi-shield-check"></i>

                                    <p>
                                        {t(
                                            "Your password will only be updated after successful OTP verification."
                                        )}
                                    </p>
                                </div>

                                <button
                                    type="submit"
                                    className="change-password-submit"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm"></span>
                                            {t("Verifying...")}
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-circle"></i>
                                            {t("Verify & Change Password")}
                                        </>
                                    )}
                                </button>

                                <div className="otp-actions">
                                    <button
                                        type="button"
                                        onClick={handleResendOtp}
                                        disabled={loading}
                                    >
                                        <i className="bi bi-arrow-clockwise"></i>
                                        {t("Resend OTP")}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleBack}
                                        disabled={loading}
                                    >
                                        <i className="bi bi-arrow-left"></i>
                                        {t("Back")}
                                    </button>
                                </div>

                            </form>
                        </>
                    )}
                </div>

                {/* FOOTER */}
                <div className="change-password-footer">
                    <i className="bi bi-shield-lock-fill"></i>
                    <span>
                        {t("Your account security is our priority.")}
                    </span>
                </div>

                <button
                    type="button"
                    className="change-password-cancel"
                    onClick={() => navigate(-1)}
                >
                    <i className="bi bi-arrow-left"></i>
                    {t("Go Back")}
                </button>

            </div>
        </div>
    );
}