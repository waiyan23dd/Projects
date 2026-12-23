import { useTranslation } from "react-i18next";import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axiosClient from "../../api/axioClient";
import "../../assets/css/login.css";

export default function Login() {const { t } = useTranslation();

  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    setLoginError("");
  };

  // Handle login
  const handleSubmit = async (event) => {

    event.preventDefault();

    setLoginError("");

    if (!formData.email.trim() || !formData.password) {
      setLoginError("Please enter your email and password.");
      return;
    }

    try {

      setLoading(true);

      const response = await axiosClient.post("/auth/login", {
        email: formData.email.trim(),
        password: formData.password
      });

      const result = response.data;

      console.log("Login response:", result);

      // Check login status
      if (result.status !== "SUCCESS" || !result.token) {
        setLoginError(
          result.msg || t("Unable to sign in. Please try again.")
        );
        return;
      }

      // Only CUSTOMER can access this frontend
      if (result.role !== "CUSTOMER") {
        setLoginError(
          t("Access denied. This login page is for customers only. Please use your designated login application.")
        );
        return;
      }

      // Select storage based on Remember Me
      const storage = rememberMe ?
      localStorage :
      sessionStorage;

      const otherStorage = rememberMe ?
      sessionStorage :
      localStorage;

      // Save authentication information
        storage.setItem("accessToken", result.token);
        storage.setItem("userId", result.userId);
        storage.setItem("role", result.role);
        storage.setItem("username", result.username);
        storage.setItem("email", result.email);
        storage.setItem("profileImage", result.profileImage || "");
        storage.setItem("phoneNumber",result.phoneNumber)
      // Remove old authentication information
        
        otherStorage.removeItem("accessToken");
        otherStorage.removeItem("refreshToken");
        otherStorage.removeItem("userId");
        otherStorage.removeItem("role");
        otherStorage.removeItem("username");
        otherStorage.removeItem("email");
        otherStorage.removeItem("profileImage");
        otherStorage.removeItem("phoneNumber")

      toast.success(result.msg || t("Login successful!"));

      // Redirect to previous page or home
      const redirectPath =
      location.state?.from?.pathname || "/";

      navigate(redirectPath, {
        replace: true,
        state: location.state?.bookingData || null
      });

    } catch (error) {

      const result = error.response?.data;

      console.log("Login error response:", result);

      // Email is not verified
      if (result?.status === "EMAIL_NOT_VERIFIED") {

        toast.info(t("Please verify your email address."));

        navigate("/verify-otp", {
          replace: true,
          state: {
            email: result.email || formData.email.trim(),
            from: location.state?.from,
            bookingData: location.state?.bookingData
          }
        });

        return;
      }

      // Invalid email or password
      if (result?.status === "INVALID_CREDENTIALS") {

        setLoginError(
          t("Invalid email or password. Please try again.")
        );

        return;
      }

      // Account inactive
      if (result?.status === "ACCOUNT_INACTIVE") {

        setLoginError(
          result.msg || t("Your account is inactive.")
        );

        return;
      }

      // Other errors
      setLoginError(
        result?.msg || t("Login failed. Please try again.")
      );

    } finally {

      setLoading(false);

    }
  };

  return (

    <main className="login-page">

            <div className="login-background-orb login-orb-one" />
            <div className="login-background-orb login-orb-two" />

            <div className="container login-container">

                <div className="login-glass-container">

                    {/* LEFT INFORMATION SECTION */}

                    <section className="login-info-section">

                        <Link to="/" className="login-brand">

                            <span className="login-brand-icon">
                                <i className="bi bi-car-front-fill" />
                            </span>

                            <span>{t("PrivateRide")}</span>

                        </Link>

                        <div className="login-info-content">

                            <span className="login-eyebrow">
                                <i className="bi bi-stars" />
                                {t("WELCOME BACK")}
                            </span>

                            <h1>
                                {t("Your journey")}
                                <br />
                                {t("starts")} <span>{t("here.")}</span>
                            </h1>

                            <p>
                                {t("Sign in to manage your bookings, review your travel details and enjoy a more convenient private-car experience.")}
                            

              </p>

                            <div className="login-feature-list">

                                <div>
                                    <span>
                                        <i className="bi bi-calendar-check" />
                                    </span>

                                    <div>
                                        <strong>{t("Manage your bookings")}</strong>
                                        <small>
                                            {t("View and manage your reservations.")}
                                        </small>
                                    </div>
                                </div>

                                <div>
                                    <span>
                                        <i className="bi bi-receipt" />
                                    </span>

                                    <div>
                                        <strong>{t("Track your payments")}</strong>
                                        <small>
                                            {t("Keep your payment details organized.")}
                                        </small>
                                    </div>
                                </div>

                                <div>
                                    <span>
                                        <i className="bi bi-car-front" />
                                    </span>

                                    <div>
                                        <strong>{t("Travel comfortably")}</strong>
                                        <small>
                                            {t("Enjoy your own private-car journey.")}
                                        </small>
                                    </div>
                                </div>

                            </div>

                        </div>

                        <div className="login-info-footer">
                            {t("Private-car journeys made simple.")}
                        </div>

                    </section>


                    {/* RIGHT LOGIN FORM */}

                    <section className="login-form-section">

                        <div className="login-form-heading">

                            <div className="login-mobile-brand">

                                <span>
                                    <i className="bi bi-car-front-fill" />
                                </span>

                                {t("PrivateRide")}

                            </div>

                            <span className="login-form-kicker">
                                {t("CUSTOMER ACCOUNT")}
                            </span>

                            <h2>{t("Welcome back!")}</h2>

                            <p>
                                {t("Enter your details to access your account.")}
                            </p>

                        </div>


                        <form onSubmit={handleSubmit}>

                            {/* ERROR MESSAGE */}

                            {loginError &&
              <div
                className="alert alert-danger d-flex align-items-center gap-2 mb-4"
                role="alert"
              >
                                    <i className="bi bi-exclamation-circle-fill"></i>
                                    <span>{loginError}</span>
                                </div>
              }


                            {/* EMAIL */}

                            <div className="login-form-group">

                                <label htmlFor="email">
                                    {t("Email address")}
                                </label>

                                <div className="login-input-wrapper">

                                    <i className="bi bi-envelope" />

                                    <input
                    type="email"
                    id="email"
                    name="email"
                    className={`form-control ${
                    loginError ? "is-invalid" : ""}`
                    }
                    placeholder={t("Enter your email address")}
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />

                                </div>

                            </div>


                            {/* PASSWORD */}

                            <div className="login-form-group">

                                <label htmlFor="password">
                                    {t("Password")}
                                </label>

                                <div className="login-input-wrapper">

                                    <i className="bi bi-lock" />

                                    <input
                    type={
                    showPassword ?
                    "text" :
                    "password"
                    }
                    id="password"
                    name="password"
                    className={`form-control ${
                    loginError ? "is-invalid" : ""}`
                    }
                    placeholder={t("Enter your password")}
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />

                                    <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() =>
                    setShowPassword(
                      (previous) => !previous
                    )
                    }
                    aria-label={
                    showPassword ?
                    t("Hide password") :
                    t("Show password")
                    }
                  >
                                        <i
                      className={`bi ${
                      showPassword ?
                      "bi-eye-slash" :
                      "bi-eye"}`
                      }
                    />
                                    </button>

                                </div>

                            </div>


                            {/* REMEMBER + FORGOT PASSWORD */}

                            <div className="login-options">

                                <label className="login-remember">

                                    <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                    setRememberMe(
                      event.target.checked
                    )
                    }
                  />

                                    <span>{t("Remember me")}</span>

                                </label>

                                <Link to="/forgot-password">
                                    {t("Forgot password?")}
                                </Link>

                            </div>


                            {/* LOGIN BUTTON */}

                            <button
                type="submit"
                className="login-submit-btn"
                disabled={loading}
              >

                                {loading ?
                <>
                                        <span className="spinner-border spinner-border-sm" />
                                        {t("Signing in...")}
                                    </> :

                <>
                                        {t("Sign In")}
                                        <i className="bi bi-arrow-right" />
                                    </>
                }

                            </button>

                        </form>


                        {/* REGISTER LINK */}

                        <div className="login-register-link">

                            {t("Don't have an account?")}

                            <Link to="/register">
                                {t("Create an account")}
                            </Link>

                        </div>


                        {/* SECURITY NOTE */}

                        <div className="login-security-note">

                            <i className="bi bi-shield-check" />

                            {t("Your account information is securely protected.")}

                        </div>

                    </section>

                </div>

            </div>

        </main>);

}
