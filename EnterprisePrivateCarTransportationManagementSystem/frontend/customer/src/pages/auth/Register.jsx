import { useTranslation } from "react-i18next";import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { registerUser } from "../../reducers/AuthSlice";
import {
  selectAuthLoading,
  selectAuthError } from
"../../selectors/AuthSelector";

function Register() {const { t } = useTranslation();

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const loading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  const [validationError, setValidationError] = useState("");

  // Handle input changes
  const handleChange = (e) => {

    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    setValidationError("");
  };


  // Handle registration
  const handleSubmit = async (e) => {

    e.preventDefault();

    setValidationError("");

    if (
    !formData.name.trim() ||
    !formData.email.trim() ||
    !formData.phone.trim() ||
    !formData.password ||
    !formData.confirmPassword)
    {
      setValidationError(t("Please fill in all fields."));
      return;
    }

    if (formData.password.length < 6) {
      setValidationError(
        t("Password must be at least 6 characters.")
      );
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setValidationError(t("Passwords do not match."));
      return;
    }

    const registerData = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      password: formData.password
    };

    try {

      const result = await dispatch(
        registerUser(registerData)
      ).unwrap();

      // Registration successful: redirect to OTP page
      navigate("/verify-otp", {
        replace: true,
        state: {
          email: registerData.email
        }
      });

    } catch (err) {

      console.error("Registration failed:", err);

    }
  };


  return (

    <div className="register-page">

            <div className="container">

                {/* ONE GLASS CONTAINER */}

                <div className="register-glass-container">

                    <div className="row align-items-center g-5">


                        {/* LEFT INFORMATION */}

                        <div className="col-lg-6">

                            <div className="register-info">

                                <span className="register-badge">

                                    <i className="bi bi-car-front-fill me-2"></i>

                                    {t("Private Car Transportation")}

                                </span>


                                <h1 className="register-heading">

                                    {t("Travel comfortably.")}

                                    <span> {t("Travel safely.")}</span>

                                </h1>


                                <p className="register-description">

                                    {t("Create your account and enjoy convenient private-car booking for your next journey. Experience comfortable and reliable transportation with us.")}

                                


                </p>


                                <div className="register-features">

                                    <div className="register-feature">

                                        <i className="bi bi-car-front-fill"></i>

                                        <span>
                                            {t("Comfortable private-car service")}
                                        </span>

                                    </div>


                                    <div className="register-feature">

                                        <i className="bi bi-shield-check"></i>

                                        <span>
                                            {t("Reliable and secure booking")}
                                        </span>

                                    </div>


                                    <div className="register-feature">

                                        <i className="bi bi-clock-history"></i>

                                        <span>
                                            {t("Convenient trip scheduling")}
                                        </span>

                                    </div>

                                </div>

                            </div>

                        </div>


                        {/* RIGHT REGISTER FORM */}

                        <div className="col-lg-6">

                            <div className="register-form-section">


                                <div className="text-center mb-4">

                                    <div className="register-form-icon">

                                        <i className="bi bi-person-plus-fill"></i>

                                    </div>


                                    <h2 className="register-form-title">

                                        {t("Create Account")}

                                    </h2>


                                    <p className="register-form-description">

                                        {t("Register to start booking your trips.")}

                                    </p>

                                </div>


                                <form onSubmit={handleSubmit}>

                                    {/* FULL NAME */}

                                    <div className="mb-3">

                                        <label
                      htmlFor="name"
                      className="form-label fw-semibold"
                    >
                                            {t("Full Name")}
                                        </label>

                                        <input
                      type="text"
                      id="name"
                      name="name"
                      className="form-control register-input"
                      placeholder={t("Enter your full name")}
                      value={formData.name}
                      onChange={handleChange}
                      autoComplete="name"
                      required
                    />

                                    </div>


                                    {/* EMAIL */}

                                    <div className="mb-3">

                                        <label
                      htmlFor="email"
                      className="form-label fw-semibold"
                    >
                                            {t("Email Address")}
                                        </label>

                                        <input
                      type="email"
                      id="email"
                      name="email"
                      className="form-control register-input"
                      placeholder={t("Enter your email")}
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                    />

                                    </div>


                                    {/* PHONE */}

                                    <div className="mb-3">

                                        <label
                      htmlFor="phone"
                      className="form-label fw-semibold"
                    >
                                            {t("Phone Number")}
                                        </label>

                                        <input
                      type="tel"
                      id="phone"
                      name="phone"
                      className="form-control register-input"
                      placeholder={t("Enter your phone number")}
                      value={formData.phone}
                      onChange={handleChange}
                      autoComplete="tel"
                      required
                    />

                                    </div>


                                    {/* PASSWORD */}

                                    <div className="mb-3">

                                        <label
                      htmlFor="password"
                      className="form-label fw-semibold"
                    >
                                            {t("Password")}
                                        </label>

                                        <input
                      type="password"
                      id="password"
                      name="password"
                      className="form-control register-input"
                      placeholder={t("Enter your password")}
                      value={formData.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      required
                    />

                                    </div>


                                    {/* CONFIRM PASSWORD */}

                                    <div className="mb-3">

                                        <label
                      htmlFor="confirmPassword"
                      className="form-label fw-semibold"
                    >
                                            {t("Confirm Password")}
                                        </label>

                                        <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      className="form-control register-input"
                      placeholder={t("Confirm your password")}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                      required
                    />

                                    </div>


                                    {/* VALIDATION ERROR */}

                                    {validationError &&

                  <div className="alert alert-danger py-2">

                                            {validationError}

                                        </div>

                  }


                                    {/* BACKEND ERROR */}

                                    {error &&

                  <div className="alert alert-danger py-2">

                                            {typeof error === "string" ?
                    error :
                    error.message || t("Registration failed.")
                    }

                                        </div>

                  }


                                    {/* SUBMIT BUTTON */}

                                    <button
                    type="submit"
                    className="register-submit-btn w-100"
                    disabled={loading}
                  >

                                        {loading ?

                    <>

                                                <span className="spinner-border spinner-border-sm me-2"></span>

                                                {t("Creating Account...")}

                                            </> :



                    <>

                                                {t("Create Account")}

                                                <i className="bi bi-arrow-right ms-2"></i>

                                            </>

                    }

                                    </button>


                                    {/* LOGIN LINK */}

                                    <div className="text-center mt-4">

                                        <span className="register-login-text">

                                            {t("Already have an account?")}

                                        </span>{" "}


                                        <Link
                      to="/login"
                      className="register-login-link"
                    >

                                            {t("Login")}

                                        </Link>

                                    </div>

                                </form>

                            </div>

                        </div>

                    </div>

                </div>


                {/* TERMS */}

                <p className="register-terms">

                    {t("By registering, you agree to our Terms and Privacy Policy.")}

                </p>

            </div>

        </div>);

}

export default Register;
