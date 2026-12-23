import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import { fetchMyPayments } from "../../reducers/PaymentSlice";
import "../../assets/css/payment-history.css";

export default function PaymentHistory() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const { payments, loading, error } = useSelector(
        (state) => state.payment
    );

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [selectedImage, setSelectedImage] = useState(null);

    // PAGINATION
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    useEffect(() => {
        dispatch(fetchMyPayments());
    }, [dispatch]);

    // RESET PAGE WHEN SEARCH OR FILTER CHANGES
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const paymentList = Array.isArray(payments) ? payments : [];

    // SUMMARY
    const completedPayments = paymentList.filter(
        (payment) => payment.paymentStatus === "COMPLETED"
    ).length;

    const pendingPayments = paymentList.filter(
        (payment) => payment.paymentStatus === "PENDING"
    ).length;

    const totalAmount = paymentList
        .filter((payment) => payment.paymentStatus === "COMPLETED")
        .reduce(
            (total, payment) => total + Number(payment.amount || 0),
            0
        );

    // FILTER PAYMENTS
    const filteredPayments = useMemo(() => {
        return paymentList.filter((payment) => {
            const bookingId = String(payment.booking?.bookingId || "");
            const reference = payment.transactionReference || "";
            const method = payment.paymentMethod || "";

            const search = searchTerm.toLowerCase();

            const matchesSearch =
                bookingId.toLowerCase().includes(search) ||
                reference.toLowerCase().includes(search) ||
                method.toLowerCase().includes(search);

            const matchesStatus =
                statusFilter === "ALL" ||
                payment.paymentStatus === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [paymentList, searchTerm, statusFilter]);

    // PAGINATION CALCULATION
    const totalPages = Math.ceil(
        filteredPayments.length / itemsPerPage
    );

    const startIndex = (currentPage - 1) * itemsPerPage;

    const currentPayments = filteredPayments.slice(
        startIndex,
        startIndex + itemsPerPage
    );

    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return t("Date unavailable");

        return new Date(date).toLocaleString(undefined, {
            year: "numeric",
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // FORMAT AMOUNT
    const formatAmount = (amount) => {
        return Number(amount || 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    // PAYMENT METHOD
    const getPaymentMethodName = (method) => {
        const methods = {
            CASH: "Cash",
            KBZ_PAY: "KBZ Pay",
            WAVE_PAY: "Wave Pay",
            BANK_TRANSFER: "Bank Transfer",
        };

        return t(methods[method] || "Payment");
    };

    // PAYMENT IMAGE
    const getPaymentImageUrl = (image) => {
        const imagePath =
            image?.imagePath ||
            image?.imageUrl ||
            image?.filePath ||
            image?.url;

        if (!imagePath) return null;

        if (
            imagePath.startsWith("http://") ||
            imagePath.startsWith("https://")
        ) {
            return imagePath;
        }

        return `http://localhost:8080${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
    };

    // STATUS
    const getStatusClass = (status) => {
        switch (status) {
            case "COMPLETED":
                return "completed";
            case "PENDING":
                return "pending";
            case "FAILED":
                return "failed";
            case "REFUNDED":
                return "refunded";
            default:
                return "default";
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case "COMPLETED":
                return "bi-check-circle-fill";
            case "PENDING":
                return "bi-clock-fill";
            case "FAILED":
                return "bi-x-circle-fill";
            case "REFUNDED":
                return "bi-arrow-counterclockwise";
            default:
                return "bi-info-circle";
        }
    };

    // PAYMENT STATUS MESSAGE
    const getPaymentMessage = (status) => {
        switch (status) {
            case "COMPLETED":
                return t("Payment successfully verified");
            case "PENDING":
                return t("Awaiting payment verification");
            case "REFUNDED":
                return t("Payment has been refunded");
            case "FAILED":
                return t("Payment failed");
            default:
                return t("Payment transaction information");
        }
    };

    // PAGINATION NUMBERS
    const getPageNumbers = () => {
        const pages = [];

        for (let i = 1; i <= totalPages; i++) {
            pages.push(i);
        }

        return pages;
    };

    return (
        <div className="payment-history-page">
            <div className="payment-history-container">

                {/* CUSTOMER HEADER */}
                <div className="payment-history-hero">
                    <div className="payment-history-hero-content">
                        <span className="payment-history-eyebrow">
                            {t("My Account")}
                        </span>

                        <h1>{t("Payment History")}</h1>

                        <p>
                            {t("Keep track of your payments and view your transaction receipts in one place.")}
                        </p>
                    </div>

                    <div className="payment-history-hero-icon">
                        <i className="bi bi-wallet2"></i>
                    </div>
                </div>

                {/* CUSTOMER SUMMARY */}
                <div className="payment-history-summary">

                    <div className="customer-summary-card">
                        <div className="customer-summary-icon total">
                            <i className="bi bi-receipt"></i>
                        </div>

                        <div>
                            <span>{t("Total Transactions")}</span>
                            <h3>{paymentList.length}</h3>
                            <small>{t("All payment records")}</small>
                        </div>
                    </div>

                    <div className="customer-summary-card">
                        <div className="customer-summary-icon completed">
                            <i className="bi bi-check-circle"></i>
                        </div>

                        <div>
                            <span>{t("Successful Payments")}</span>
                            <h3>{completedPayments}</h3>
                            <small>{t("Successfully completed")}</small>
                        </div>
                    </div>

                    <div className="customer-summary-card">
                        <div className="customer-summary-icon pending">
                            <i className="bi bi-clock-history"></i>
                        </div>

                        <div>
                            <span>{t("Pending Payments")}</span>
                            <h3>{pendingPayments}</h3>
                            <small>{t("Waiting for verification")}</small>
                        </div>
                    </div>

                </div>

                {/* TOTAL PAID */}
                <div className="customer-total-paid">
                    <div className="customer-total-paid-icon">
                        <i className="bi bi-cash-stack"></i>
                    </div>

                    <div className="customer-total-paid-info">
                        <span>{t("Total Successfully Paid")}</span>

                        <h2>
                            {formatAmount(totalAmount)} <small>MMK</small>
                        </h2>

                        <p>{t("Your completed payment transactions")}</p>
                    </div>

                    <i className="bi bi-wallet2 customer-total-decoration"></i>
                </div>

                {/* PAYMENT SECTION */}
                <div className="customer-payment-section">

                    <div className="customer-payment-heading">
                        <div>
                            <h3>{t("My Transactions")}</h3>
                            <p>
                                {t("View your payment details and receipts.")}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="customer-refresh-btn"
                            onClick={() => dispatch(fetchMyPayments())}
                            disabled={loading}
                        >
                            <i
                                className={`bi bi-arrow-clockwise ${
                                    loading ? "history-spinning" : ""
                                }`}
                            ></i>
                            {t("Refresh")}
                        </button>
                    </div>

                    {/* SEARCH AND FILTER */}
                    <div className="customer-payment-toolbar">

                        <div className="customer-payment-search">
                            <i className="bi bi-search"></i>

                            <input
                                type="text"
                                placeholder={t("Search by booking ID, reference or method...")}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />

                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm("")}
                                    aria-label={t("Clear search")}
                                >
                                    <i className="bi bi-x-lg"></i>
                                </button>
                            )}
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="customer-payment-filter"
                        >
                            <option value="ALL">{t("All Payments")}</option>
                            <option value="COMPLETED">{t("Completed")}</option>
                            <option value="PENDING">{t("Pending")}</option>
                            <option value="FAILED">{t("Failed")}</option>
                            <option value="REFUNDED">{t("Refunded")}</option>
                        </select>

                    </div>

                    {/* LOADING */}
                    {loading && (
                        <div className="customer-payment-message">
                            <div className="history-spinner"></div>
                            <p>{t("Loading your payment history...")}</p>
                        </div>
                    )}

                    {/* ERROR */}
                    {!loading && error && (
                        <div className="customer-payment-message error">
                            <i className="bi bi-exclamation-circle"></i>
                            <h4>{t("Unable to Load Payments")}</h4>
                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={() => dispatch(fetchMyPayments())}
                            >
                                {t("Try Again")}
                            </button>
                        </div>
                    )}

                    {/* EMPTY */}
                    {!loading && !error && paymentList.length === 0 && (
                        <div className="customer-payment-empty">
                            <div className="customer-empty-icon">
                                <i className="bi bi-wallet2"></i>
                            </div>

                            <h4>{t("No Payments Yet")}</h4>

                            <p>
                                {t("Your payment transactions will appear here after you make a booking payment.")}
                            </p>
                        </div>
                    )}

                    {/* NO FILTER RESULTS */}
                    {!loading &&
                        !error &&
                        paymentList.length > 0 &&
                        filteredPayments.length === 0 && (
                            <div className="customer-payment-empty">
                                <div className="customer-empty-icon">
                                    <i className="bi bi-search"></i>
                                </div>

                                <h4>{t("No Matching Payments")}</h4>

                                <p>
                                    {t("We couldn't find any transactions matching your search.")}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchTerm("");
                                        setStatusFilter("ALL");
                                    }}
                                >
                                    {t("Clear Filters")}
                                </button>
                            </div>
                        )}

                    {/* PAYMENT CARDS */}
                    {!loading && !error && currentPayments.length > 0 && (
                        <div className="customer-payment-list">

                            {currentPayments.map((payment) => {
                                const images = payment.paymentImages || [];

                                const receiptImage =
                                    images.length > 0
                                        ? getPaymentImageUrl(images[0])
                                        : null;

                                return (
                                    <div
                                        className="customer-payment-card"
                                        key={payment.paymentId}
                                    >
                                        <div className="customer-payment-card-top">

                                            <div className="customer-payment-type">
                                                <div className="customer-payment-method-icon">
                                                    <i className="bi bi-credit-card"></i>
                                                </div>

                                                <div>
                                                    <span className="customer-payment-label">
                                                        {t("Payment Transaction")}
                                                    </span>

                                                    <h4>
                                                        {getPaymentMethodName(payment.paymentMethod)}
                                                    </h4>
                                                </div>
                                            </div>

                                            <span
                                                className={`customer-payment-status ${getStatusClass(payment.paymentStatus)}`}
                                            >
                                                <i
                                                    className={`bi ${getStatusIcon(payment.paymentStatus)}`}
                                                ></i>
                                                {t(payment.paymentStatus || "Unknown")}
                                            </span>

                                        </div>

                                        <div className="customer-payment-amount">
                                            <span>{t("Payment Amount")}</span>

                                            <h2>
                                                {formatAmount(payment.amount)}
                                                <small> MMK</small>
                                            </h2>
                                        </div>

                                        <div className="customer-payment-details">

                                            <div className="customer-payment-detail">
                                                <span>{t("Booking ID")}</span>
                                                <strong>
                                                    #{payment.booking?.bookingId || "N/A"}
                                                </strong>
                                            </div>

                                            <div className="customer-payment-detail">
                                                <span>{t("Payment ID")}</span>
                                                <strong>#{payment.paymentId}</strong>
                                            </div>

                                            <div className="customer-payment-detail">
                                                <span>{t("Payment Date")}</span>
                                                <strong>
                                                    {formatDate(payment.paymentDate)}
                                                </strong>
                                            </div>

                                            <div className="customer-payment-detail">
                                                <span>{t("Reference Number")}</span>
                                                <strong>
                                                    {payment.transactionReference || "N/A"}
                                                </strong>
                                            </div>

                                        </div>

                                        <div className="customer-payment-card-footer">

                                            <div className="customer-payment-footer-info">
                                                <i className="bi bi-shield-check"></i>
                                                <span>
                                                    {getPaymentMessage(payment.paymentStatus)}
                                                </span>
                                            </div>

                                            {receiptImage ? (
                                                <button
                                                    type="button"
                                                    className="customer-receipt-btn"
                                                    onClick={() =>
                                                        setSelectedImage(receiptImage)
                                                    }
                                                >
                                                    <i className="bi bi-image"></i>
                                                    {t("View Receipt")}
                                                </button>
                                            ) : (
                                                <span className="customer-no-receipt">
                                                    <i className="bi bi-image"></i>
                                                    {t("No Receipt")}
                                                </span>
                                            )}

                                        </div>
                                    </div>
                                );
                            })}

                        </div>
                    )}

                    {/* PAGINATION */}
                    {!loading &&
                        !error &&
                        filteredPayments.length > itemsPerPage && (
                            <div className="customer-payment-pagination">

                                <span className="pagination-info">
                                    {t("Showing")} {startIndex + 1}–
                                    {Math.min(
                                        startIndex + itemsPerPage,
                                        filteredPayments.length
                                    )}{" "}
                                    {t("of")} {filteredPayments.length}{" "}
                                    {t("transactions")}
                                </span>

                                <div className="pagination-controls">

                                    <button
                                        type="button"
                                        className="pagination-arrow"
                                        disabled={currentPage === 1}
                                        onClick={() => goToPage(currentPage - 1)}
                                        aria-label={t("Previous page")}
                                    >
                                        <i className="bi bi-chevron-left"></i>
                                    </button>

                                    {getPageNumbers().map((page) => (
                                        <button
                                            type="button"
                                            key={page}
                                            className={`pagination-number ${
                                                currentPage === page ? "active" : ""
                                            }`}
                                            onClick={() => goToPage(page)}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        className="pagination-arrow"
                                        disabled={currentPage === totalPages}
                                        onClick={() => goToPage(currentPage + 1)}
                                        aria-label={t("Next page")}
                                    >
                                        <i className="bi bi-chevron-right"></i>
                                    </button>

                                </div>
                            </div>
                        )}

                    {!loading && !error && filteredPayments.length > 0 && (
                        <div className="customer-payment-result-count">
                            {t("Showing")} {startIndex + 1}–
                            {Math.min(
                                startIndex + itemsPerPage,
                                filteredPayments.length
                            )}{" "}
                            {t("of")} {filteredPayments.length}{" "}
                            {t("transactions")}
                        </div>
                    )}

                </div>
            </div>

            {/* RECEIPT MODAL */}
            {selectedImage && (
                <div
                    className="customer-receipt-modal"
                    onClick={() => setSelectedImage(null)}
                >
                    <div
                        className="customer-receipt-modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="customer-receipt-modal-header">
                            <div>
                                <span>{t("Payment Document")}</span>
                                <h4>{t("Payment Receipt")}</h4>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedImage(null)}
                                aria-label={t("Close receipt")}
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>
                        </div>

                        <div className="customer-receipt-modal-body">
                            <img
                                src={selectedImage}
                                alt={t("Payment Receipt")}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}