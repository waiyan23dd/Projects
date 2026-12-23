
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    createPayment,
    clearPayment,
    clearPaymentError
} from "../../reducers/PaymentSlice";

import {
    fetchBookingById
} from "../../reducers/BookingSlice";

import {
    selectPaymentLoading
} from "../../selectors/PaymentSelector";

import "../../assets/css/common.css";
import "../../assets/css/payment.css";

const formatFare = (amount, t) => {
    if (amount === null || amount === undefined) {
        return t("Not available");
    }

    return `${Number(amount).toLocaleString()} MMK`;
};

export default function Payment() {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const routeBookingId = new URLSearchParams(location.search).get("bookingId");

    const selectedBooking = useSelector(
        (state) => state.booking.selectedBooking
    );

    const [fetchedBooking, setFetchedBooking] = useState(null);
    const [bookingLoading, setBookingLoading] = useState(false);

    const booking =
        location.state?.booking ||
        fetchedBooking ||
        (
            String(selectedBooking?.bookingId || selectedBooking?.id) ===
            String(routeBookingId)
                ? selectedBooking
                : null
        );

    const loading = useSelector(selectPaymentLoading);

    const [paymentMethod, setPaymentMethod] = useState("KBZ_PAY");
    const [transactionReference, setTransactionReference] = useState("");
    const [transactionImage, setTransactionImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");

    const fileInputRef = useRef(null);

    const bookingId = booking?.bookingId || booking?.id;
    const totalFare = booking?.totalFare;

    const paymentStatus = (
        booking?.paymentStatus || "UNPAID"
    ).toUpperCase();

    const bookingStatus = (
        booking?.bookingStatus || booking?.status || "PENDING"
    ).toUpperCase();

    const canMakePayment =
        paymentStatus === "UNPAID" &&
        ["PENDING", "CONFIRMED"].includes(bookingStatus);

    // =========================================
    // CLEAR PREVIOUS PAYMENT STATE
    // =========================================

    useEffect(() => {
        dispatch(clearPayment());
        dispatch(clearPaymentError());
    }, [dispatch]);

    // =========================================
    // FETCH BOOKING AFTER PAGE REFRESH
    // =========================================

    useEffect(() => {
        if (!routeBookingId || location.state?.booking) {
            return;
        }

        let active = true;

        const loadBooking = async () => {
            try {
                setBookingLoading(true);

                const result = await dispatch(
                    fetchBookingById(routeBookingId)
                ).unwrap();

                if (active) {
                    setFetchedBooking(
                        result?.data || result?.booking || result
                    );
                }

            } catch (error) {
                console.error("Unable to load booking:", error);

                if (active) {
                    toast.error(t("Unable to load booking details."));
                }

            } finally {
                if (active) {
                    setBookingLoading(false);
                }
            }
        };

        loadBooking();

        return () => {
            active = false;
        };

    }, [routeBookingId, location.state, dispatch, t]);

    // =========================================
    // TRANSACTION IMAGE PREVIEW
    // =========================================

    useEffect(() => {
        if (!transactionImage) {
            setImagePreview("");
            return;
        }

        const previewUrl = URL.createObjectURL(transactionImage);

        setImagePreview(previewUrl);

        return () => {
            URL.revokeObjectURL(previewUrl);
        };

    }, [transactionImage]);

    // =========================================
    // BOOKING VALIDATION
    // =========================================

    if (bookingLoading && !booking) {
        return (
            <div className="payment-page">
                <div className="payment-empty-card">
                    <h2>{t("Loading booking...")}</h2>
                </div>
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="payment-page">
                <div className="payment-empty-card">

                    <h2>{t("Booking Not Found")}</h2>

                    <p>
                        {t("Please create a booking before proceeding to payment.")}
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/")}
                    >
                        {t("Back to Home")}
                    </button>

                </div>
            </div>
        );
    }

    // =========================================
    // HANDLE IMAGE SELECTION
    // =========================================

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            toast.error(
                t("Only JPG, PNG and WEBP images are allowed.")
            );

            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error(
                t("Image size must not exceed 5MB.")
            );

            event.target.value = "";
            return;
        }

        setTransactionImage(file);
    };

    // =========================================
    // REMOVE SELECTED IMAGE
    // =========================================

    const handleRemoveImage = () => {
        setTransactionImage(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // =========================================
    // SUBMIT PAYMENT
    // =========================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (loading) return;

        // Check payment status
        if (paymentStatus !== "UNPAID") {
            toast.info(
                t("Payment has already been submitted or completed.")
            );
            return;
        }

        // Check booking status
        if (!["PENDING", "CONFIRMED"].includes(bookingStatus)) {
            toast.error(
                t("This booking is not eligible for payment.")
            );
            return;
        }

        // Check authentication
        const token =
            localStorage.getItem("accessToken") ||
            sessionStorage.getItem("accessToken");

        if (!token) {
            toast.info(t("Please login to continue."));

            navigate("/login", {
                state: {
                    from: "/booking-payment",
                    booking
                }
            });

            return;
        }

        // Check booking ID
        if (!bookingId) {
            toast.error(t("Booking ID is missing."));
            return;
        }

        // Check booking amount
        if (
            totalFare === null ||
            totalFare === undefined ||
            !Number.isFinite(Number(totalFare)) ||
            Number(totalFare) <= 0
        ) {
            toast.error(t("Invalid booking amount."));
            return;
        }

        // Check payment method
        if (!paymentMethod) {
            toast.error(t("Please select a payment method."));
            return;
        }

        // Check transaction reference
        if (!transactionReference.trim()) {
            toast.error(t("Please enter your transaction reference."));
            return;
        }

        // Check transaction image
        if (!transactionImage) {
            toast.error(
                t("Please upload your transaction screenshot.")
            );
            return;
        }

        // =====================================
        // PAYMENT PAYLOAD
        // =====================================

        const paymentPayload = {
            booking: {
                bookingId: Number(bookingId)
            },
            amount: Number(totalFare),
            paymentMethod,
            transactionReference: transactionReference.trim()
        };

        // =====================================
        // MULTIPART FORM DATA
        // =====================================

        const formData = new FormData();

        formData.append(
            "payment",
            new Blob(
                [JSON.stringify(paymentPayload)],
                {
                    type: "application/json"
                }
            )
        );

        formData.append(
            "image",
            transactionImage
        );

        try {
            console.log("Submitting Payment:", paymentPayload);
            console.log("Transaction Image:", transactionImage);

            const result = await dispatch(
                createPayment(formData)
            ).unwrap();

            console.log("Payment Response:", result);

            toast.success(
                t("Payment submitted successfully! Waiting for verification.")
            );

            navigate("/payment-success", {
                state: {
                    booking,
                    payment: result
                }
            });

        } catch (error) {
            console.error("Payment Submission Error:", error);

            const errorMessage =
                typeof error === "string"
                    ? error
                    : error?.message ||
                    error?.error ||
                    t("Failed to submit payment.");

            toast.error(errorMessage);
        }
    };

    // =========================================
    // PAGE UI
    // =========================================

    return (
        <div className="payment-page">

            <div className="payment-container">

                {/* PAGE HEADER */}

                <div className="payment-header">

                    <div>
                        <span className="payment-eyebrow">
                            {t("SECURE PAYMENT")}
                        </span>

                        <h2>{t("Complete Your Payment")}</h2>

                        <p>
                            {t("Review your booking and submit your payment details.")}
                        </p>
                    </div>

                    <div className="payment-header-badge">
                        <span>{t("✓")}</span>
                        {t("Prepaid Booking")}
                    </div>

                </div>

                {/* PAYMENT LAYOUT */}

                <div className="payment-layout">

                    {/* PAYMENT FORM */}

                    <section className="payment-form-card">

                        {canMakePayment ? (

                            <>
                                <div className="payment-section-heading">

                                    <span className="payment-section-number">
                                        {t("01")}
                                    </span>

                                    <div>
                                        <h3>{t("Payment Method")}</h3>

                                        <p>
                                            {t("Select your preferred payment method.")}
                                        </p>
                                    </div>

                                </div>

                                <form onSubmit={handleSubmit}>

                                    {/* PAYMENT METHODS */}

                                    <div className="payment-method-options">

                                        {/* KBZ PAY */}

                                        <label
                                            className={`payment-method-option ${
                                                paymentMethod === "KBZ_PAY" ? "selected" : ""
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="KBZ_PAY"
                                                checked={paymentMethod === "KBZ_PAY"}
                                                onChange={(event) =>
                                                    setPaymentMethod(event.target.value)
                                                }
                                            />

                                            <span className="payment-method-icon">K</span>

                                            <span className="payment-method-info">
                                                <strong>{t("KBZ Pay")}</strong>
                                                <small>{t("Mobile wallet payment")}</small>
                                                <small className="payment-account">
                                                    {t("Phone")}: 09-123456789
                                                </small>
                                                <small className="payment-account">
                                                    {t("Account Name")}: PrivateRide
                                                </small>
                                            </span>
                                        </label>

                                        {/* WAVE PAY */}

                                        <label
                                            className={`payment-method-option ${
                                                paymentMethod === "WAVE_PAY" ? "selected" : ""
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="WAVE_PAY"
                                                checked={paymentMethod === "WAVE_PAY"}
                                                onChange={(event) =>
                                                    setPaymentMethod(event.target.value)
                                                }
                                            />

                                            <span className="payment-method-icon">W</span>

                                            <span className="payment-method-info">
                                                <strong>{t("Wave Pay")}</strong>
                                                <small>{t("Mobile wallet payment")}</small>
                                                <small className="payment-account">
                                                    {t("Phone")}: 09-987654321
                                                </small>
                                                <small className="payment-account">
                                                    {t("Account Name")}: PrivateRide
                                                </small>
                                            </span>
                                        </label>

                                        {/* BANK TRANSFER */}

                                        <label
                                            className={`payment-method-option ${
                                                paymentMethod === "BANK_TRANSFER" ? "selected" : ""
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value="BANK_TRANSFER"
                                                checked={paymentMethod === "BANK_TRANSFER"}
                                                onChange={(event) =>
                                                    setPaymentMethod(event.target.value)
                                                }
                                            />

                                            <span className="payment-method-icon">B</span>

                                            <span className="payment-method-info">
                                                <strong>{t("Bank Transfer")}</strong>
                                                <small>{t("Bank account payment")}</small>
                                                <small className="payment-account">
                                                    {t("Account Number")}: 1234567890
                                                </small>
                                                <small className="payment-account">
                                                    {t("Bank")}: KBZ Bank
                                                </small>
                                                <small className="payment-account">
                                                    {t("Account Name")}: PrivateRide
                                                </small>
                                            </span>
                                        </label>

                                    </div>

                                    {/* TRANSACTION INFORMATION */}

                                    <div className="payment-section-heading payment-reference-heading">

                                        <span className="payment-section-number">
                                            {t("02")}
                                        </span>

                                        <div>
                                            <h3>{t("Transaction Information")}</h3>

                                            <p>
                                                {t("Enter your payment transaction details.")}
                                            </p>
                                        </div>

                                    </div>

                                    {/* TRANSACTION REFERENCE */}

                                    <div className="form-group">

                                        <label htmlFor="transactionReference">
                                            {t("Transaction Reference")}
                                        </label>

                                        <input
                                          type="text"
                                          id="transactionReference"
                                          name="transactionReference"
                                          placeholder={t("Enter last 5-digit transaction ID")}
                                          maxLength={5}
                                          value={transactionReference}
                                          onChange={(event) => {
                                            const value = event.target.value;

                                            if (/^\d{0,5}$/.test(value)) {
                                              setTransactionReference(value);
                                            }
                                          }}
                                          pattern="[0-9]{5}"
                                          title="Please enter exactly 5 digits"
                                          required
                                        />

                                        <small>
                                            {t("Enter the transaction ID from your payment application or bank receipt.")}
                                        </small>

                                    </div>

                                    {/* TRANSACTION SCREENSHOT */}

                                    <div className="form-group transaction-image-group">

                                        <label htmlFor="transactionImage">
                                            {t("Transaction Screenshot")}
                                        </label>

                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            id="transactionImage"
                                            name="transactionImage"
                                            accept="image/png,image/jpeg,image/webp"
                                            onChange={handleImageChange}
                                            required
                                        />

                                        <small>
                                            {t("Upload your payment receipt or transaction screenshot. Maximum size: 5MB.")}
                                        </small>

                                        {/* IMAGE PREVIEW */}

                                        {imagePreview && (

                                            <div className="transaction-image-preview">

                                                <img
                                                    src={imagePreview}
                                                    alt={t("Transaction receipt preview")}
                                                />

                                                <div className="transaction-image-info">

                                                    <span>
                                                        {transactionImage?.name}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveImage}
                                                    >
                                                        {t("Remove Image")}
                                                    </button>

                                                </div>

                                            </div>

                                        )}

                                    </div>

                                    {/* PAYMENT NOTICE */}

                                    <div className="payment-notice">

                                        <span>{t("ⓘ")}</span>

                                        <div>
                                            <strong>
                                                {t("Payment Verification")}
                                            </strong>

                                            <p>
                                                {t("Your payment will remain pending until Gate Staff verifies your transaction.")}
                                            </p>
                                        </div>

                                    </div>

                                    {/* SUBMIT BUTTON */}

                                    <button
                                        type="submit"
                                        className="payment-submit-btn"
                                        disabled={loading}
                                    >
                                        {loading
                                            ? t("Submitting Payment...")
                                            : t("Submit Payment →")}
                                    </button>

                                    {/* BACK BUTTON */}

                                    <button
                                        type="button"
                                        className="payment-back-btn"
                                        disabled={loading}
                                        onClick={() =>
                                            navigate("/booking", {
                                                state: {
                                                    bookingData: {
                                                        direction: booking.direction,
                                                        travelDate: booking.travelDate,
                                                        passengerCount: booking.passengerCount,
                                                        fareType: booking.fareType
                                                    }
                                                }
                                            })
                                        }
                                    >
                                        {t("Back to Booking")}
                                    </button>

                                </form>
                            </>

                        ) : (

                            <div className="payment-notice">

                                <span>
                                    <i className="bi bi-info-circle"></i>
                                </span>

                                <div>
                                    <strong>
                                        {paymentStatus === "PAID"
                                            ? t("Payment Completed")
                                            : paymentStatus === "UNPAID"
                                                ? t("Payment Not Available")
                                                : t("Payment Already Submitted")}
                                    </strong>

                                    <p>
                                        {paymentStatus === "PAID"
                                            ? t("Your payment has already been verified.")
                                            : paymentStatus === "UNPAID"
                                                ? t("This booking is not eligible for payment.")
                                                : t("Your payment is awaiting verification by Gate Staff.")}
                                    </p>
                                </div>

                            </div>

                        )}

                    </section>

                    {/* BOOKING SUMMARY */}

                    <aside className="payment-summary-card">

                        <div className="payment-summary-header">

                            <span>{t("YOUR RESERVATION")}</span>

                            <h3>{t("Booking Summary")}</h3>

                        </div>

                        {/* BOOKING ID */}

                        <div className="payment-booking-id">

                            <small>{t("BOOKING ID")}</small>

                            <strong>
                                {t("#")}{bookingId}
                            </strong>

                        </div>

                        {/* BOOKING DETAILS */}

                        <div className="payment-summary-details">

                            <div>
                                <span>{t("Travel Direction")}</span>

                                <strong>
                                    {booking.direction === "MANDALAY_TO_PYIN_OO_LWIN"
                                        ? t("Mandalay → Pyin Oo Lwin")
                                        : booking.direction === "PYIN_OO_LWIN_TO_MANDALAY"
                                            ? t("Pyin Oo Lwin → Mandalay")
                                            : booking.direction
                                                ? t(booking.direction)
                                                : t("N/A")}
                                </strong>
                            </div>

                            <div>
                                <span>{t("Travel Date")}</span>

                                <strong>
                                    {booking.travelDate || t("N/A")}
                                </strong>
                            </div>

                            <div>
                                <span>{t("Passengers")}</span>

                                <strong>
                                    {booking.passengerCount ?? t("N/A")}
                                </strong>
                            </div>

                            <div>
                                <span>{t("Fare Type")}</span>

                                <strong>
                                    {booking.fareType === "WHOLE_CAR"
                                        ? t("Whole Car")
                                        : t("Per Passenger")}
                                </strong>
                            </div>

                            <div>
                                <span>{t("Payment Status")}</span>

                                <strong className="payment-pending-status">
                                    {t(paymentStatus)}
                                </strong>
                            </div>

                        </div>

                        {/* TOTAL AMOUNT */}

                        <div className="payment-total">

                            <span>{t("Total Amount")}</span>

                            <strong>
                                {formatFare(totalFare, t)}
                            </strong>

                        </div>

                        <p className="payment-summary-footer">
                            {t("Your booking will be confirmed after successful payment verification by Gate Staff.")}
                        </p>

                    </aside>

                </div>

            </div>

        </div>
    );
}
