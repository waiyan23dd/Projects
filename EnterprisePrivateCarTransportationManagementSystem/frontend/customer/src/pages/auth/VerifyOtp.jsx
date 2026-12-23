import { useTranslation } from "react-i18next";import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import axiosClient from "../../api/axioClient";
import "../../assets/css/login.css";

export default function VerifyOtp() {const { t } = useTranslation();

  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);

  // Handle OTP input
  const handleOtpChange = (event) => {

    const value = event.target.value.replace(/\D/g, "");

    if (value.length <= 6) {
      setOtp(value);
    }
  };

  // Verify OTPa
  const handleVerify = async (event) => {

    event.preventDefault();

    if (!email) {
      toast.error(t("Email address is missing. Please register again."));
      return;
    }

    if (otp.length !== 6) {
      toast.error(t("Please enter the complete 6-digit OTP."));
      return;
    }

    try {

      setLoading(true);

      const response = await axiosClient.post("/otp/verify", {
        email: email.trim().toLowerCase(),
        otp: otp
      });

      setVerified(true);

      toast.success(
        response.data.msg ||
        response.data.message ||
        t("Email verified successfully!")
      );

      // Automatically redirect to login after 2 seconds
      setTimeout(() => {

        navigate("/login", {
          replace: true,
          state: {
            email: email,
            verified: true,
            from: location.state?.from,
            bookingData: location.state?.bookingData
          }
        });

      }, 2000);

    } catch (error) {

      console.error("OTP verification error:", error);
      console.error("Backend response:", error.response?.data);

      toast.error(
        error.response?.data?.msg ||
        error.response?.data?.message ||
        t("Invalid or expired OTP. Please try again!")
      );

    } finally {

      setLoading(false);

    }
  };

  // Resend OTP
  const handleResendOtp = async () => {

    if (!email || verified) {
      return;
    }

    try {

      setResending(true);

      const response = await axiosClient.post("/otp/resend", {
        email: email.trim().toLowerCase()
      });

      setOtp("");

      toast.success(
        response.data.msg ||
        response.data.message ||
        "A new OTP has been sent to your email."
      );

    } catch (error) {

      console.error("Resend OTP error:", error);

      toast.error(
        error.response?.data?.msg ||
        error.response?.data?.message ||
        "Unable to resend OTP. Please try again."
      );

    } finally {

      setResending(false);

    }
  };

  // Email missing
  if (!email) {

    return (

      <main className="login-page">

                <div className="login-background-orb login-orb-one" />
                <div className="login-background-orb login-orb-two" />

                <div className="container login-container">

                    <div className="login-glass-container">

                        <section className="login-form-section">

                            <div className="login-form-heading">

                                <span className="login-form-kicker">
                                    {t("EMAIL VERIFICATION")}
                                </span>

                                <h2>{t("Email address missing")}</h2>

                                <p>
                                    {t("We couldn't find your email address. Please return to the login or registration page.")}
                                
                </p>

                            </div>

                            <Link
                to="/login"
                className="login-submit-btn text-decoration-none d-flex justify-content-center align-items-center"
              >
                                {t("Go to Login")}
                                <i className="bi bi-arrow-right ms-2" />
                            </Link>

                            <div className="text-center mt-3">

                                <Link to="/register">
                                    {t("Create a new account")}
                                </Link>

                            </div>

                        </section>

                    </div>

                </div>

            </main>);

  }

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
                                <i className="bi bi-shield-check" />
                                {t("EMAIL SECURITY")}
                            </span>

                            <h1>
                                {t("Verify your")}
                                <br />
                                <span>{t("identity.")}</span>
                            </h1>

                            <p>
                                {t("Enter the security code sent to your email address to activate your account and protect your PrivateRide account.")}
                            

              </p>

                        </div>

                        <div className="login-info-footer">
                            {t("Private-car journeys made simple.")}
                        </div>

                    </section>

                    {/* RIGHT OTP FORM */}

                    <section className="login-form-section">

                        <div className="login-form-heading">

                            <div className="login-mobile-brand">

                                <span>
                                    <i className="bi bi-car-front-fill" />
                                </span>

                                {t("PrivateRide")}

                            </div>

                            <span className="login-form-kicker">
                                {t("EMAIL VERIFICATION")}
                            </span>

                            <h2>{t("Verify your email")}</h2>

                            <p>
                                {t("We sent a 6-digit verification code to:")}
                            </p>

                            <strong>{email}</strong>

                            {/* VERIFICATION BADGE */}

                            {verified &&

              <div className="mt-3">

                                    <span className="badge rounded-pill bg-success px-3 py-2">

                                        <i className="bi bi-patch-check-fill me-2" />

                                        {t("Verified Successfully")}

                                    </span>

                                </div>

              }

                        </div>

                        {/* OTP INPUT FORM */}

                        <form onSubmit={handleVerify}>

                            <div className="login-form-group mt-4">

                                <label htmlFor="otp">
                                    {t("Enter OTP code")}
                                </label>

                                <div className="login-input-wrapper">

                                    <i className="bi bi-key" />

                                    <input
                    type="text"
                    id="otp"
                    name="otp"
                    className="form-control text-center"
                    placeholder={t("000000")}
                    value={otp}
                    onChange={handleOtpChange}
                    maxLength={6}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    disabled={loading || verified}
                  />

                                </div>

                                <small className="text-muted mt-2 d-block">
                                    {t("Your verification code expires after 5 minutes.")}
                                </small>

                            </div>

                            {/* VERIFY BUTTON */}

                            <button
                type="submit"
                className="login-submit-btn"
                disabled={loading || verified || otp.length !== 6}
              >

                                {verified ?
                <>
                                        <i className="bi bi-check-circle-fill me-2" />
                                        {t("Email Verified")}
                                    </> :
                loading ?
                <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        {t("Verifying...")}
                                    </> :

                <>
                                        {t("Verify Email")}
                                        <i className="bi bi-arrow-right ms-2" />
                                    </>
                }

                            </button>

                        </form>

                        {/* RESEND OTP */}

                        <div className="login-register-link">

                            {t("Didn't receive the code?")}

                            <button
                type="button"
                className="btn btn-link p-0 ms-2"
                onClick={handleResendOtp}
                disabled={resending || loading || verified}
              >

                                {resending ?
                <>
                                        <span className="spinner-border spinner-border-sm me-1" />
                                        {t("Sending...")}
                                    </> :

                t("Resend OTP")
                }

                            </button>

                        </div>

                        {/* BACK TO LOGIN */}

                        <div className="text-center mt-3">

                            <Link
                to="/login"
                className={verified ? "disabled" : ""}
                onClick={(event) => {
                  if (verified) {
                    event.preventDefault();
                  }
                }}
              >
                                <i className="bi bi-arrow-left me-2" />
                                {t("Back to Login")}
                            </Link>

                        </div>

                        {/* SECURITY NOTE */}

                        <div className="login-security-note mt-4">

                            <i className="bi bi-shield-check" />

                            {verified ?
              t("Your email has been successfully verified. Redirecting to login...") :
              t("Your account information is securely protected.")
              }

                        </div>

                    </section>

                </div>

            </div>

        </main>);

}
