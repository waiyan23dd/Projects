import { useTranslation } from "react-i18next";import { useLocation, useNavigate } from "react-router-dom";

import "../../assets/css/common.css";
import "../../assets/css/payment.css";

const formatPaymentMethod = (method, t) => {
  const methods = { KBZ_PAY: t("KBZ Pay"), WAVE_PAY: t("Wave Pay"), BANK_TRANSFER: t("Bank Transfer") };
  return methods[method] || method;
};

const formatFare = (amount, t) => {
  if (amount === null || amount === undefined) {
    return t("Not available");
  }

  return `${Number(amount).toLocaleString()} MMK`;
};

export default function PaymentSuccess() {const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state?.booking;
  const payment = location.state?.payment;

  const bookingId = booking?.bookingId || booking?.id;

  if (!booking || !payment) {
    return (
      <div className="payment-page">
                <div className="payment-empty-card">
                    <h2>{t("Payment Information Not Found")}</h2>

                    <p>
                        {t("Please check your booking and payment information.")}
                    </p>

                    <button
            type="button"
            onClick={() => navigate("/")}
          >
                        {t("Back to Home")}
                    </button>
                </div>
            </div>);

  }

  return (
    <div className="payment-page">
            <div className="payment-container">

                <div className="payment-empty-card">

                    <div className="payment-success-icon">
                        {t("✓")}
                    </div>

                    <h2>{t("Payment Submitted Successfully!")}</h2>

                    <p>
                        {t("Your payment information has been submitted. Gate Staff will verify your transaction before confirming your booking.")}
                    

          </p>

                    <div className="payment-booking-id">
                        <small>{t("BOOKING ID")}</small>

                        <strong>
                            {t("#")}{bookingId}
                        </strong>
                    </div>

                    <div className="payment-summary-details">

                        <div>
                            <span>{t("Payment Method")}</span>

                            <strong>
                                {formatPaymentMethod(payment.paymentMethod, t) || t("N/A")}
                            </strong>
                        </div>

                        <div>
                            <span>{t("Transaction Reference")}</span>

                            <strong>
                                {payment.transactionReference || t("N/A")}
                            </strong>
                        </div>

                        <div>
                            <span>{t("Payment Amount")}</span>

                            <strong>
                                {formatFare(payment.amount, t)}
                            </strong>
                        </div>

                        <div>
                            <span>{t("Payment Status")}</span>

                            <strong className="payment-pending-status">
                                {t((payment.paymentStatus || "PENDING").replaceAll("_", " "))}
                            </strong>
                        </div>

                    </div>

                    <button
            type="button"
            onClick={() => navigate("/")}
          >
                        {t("Back to Home")}
                    </button>

                </div>

            </div>
        </div>);

}
