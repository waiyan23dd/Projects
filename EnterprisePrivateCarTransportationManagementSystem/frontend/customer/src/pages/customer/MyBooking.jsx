import { useTranslation } from "react-i18next";
import i18n from "../../i18n/i18n";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

import {
    fetchMyBookings,
    fetchBookingById,
    clearSelectedBooking
} from "../../reducers/BookingSlice";

import paymentAPI from "../../api/paymentAPI";
import axiosClient from "../../api/axioClient";

import "../../assets/css/common.css";
import "../../assets/css/mybooking.css";


const formatDate = (date, t) => {
    if (!date) return t("N/A");

    return new Date(date).toLocaleDateString(
        i18n.language === "my" ? "my-MM" : "en-US",
        {
            year: "numeric",
            month: "long",
            day: "numeric"
        }
    );
};


const formatDateTime = (date, t) => {
    if (!date) return t("N/A");

    return new Date(date).toLocaleString(
        i18n.language === "my" ? "my-MM" : "en-US",
        {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    );
};


const formatAmount = (amount, t) => {
    if (amount === null || amount === undefined) {
        return t("N/A");
    }

    return Number(amount).toLocaleString() + " MMK";
};


const getStatusClass = (status) => {
    return (status || "UNKNOWN").toLowerCase().replaceAll("_", "-");
};


const formatStatus = (status, t) => {
    const normalized = (status || "UNKNOWN").replaceAll("_", " ");
    return t(normalized);
};


const formatDirection = (direction, t) => {
    if (!direction) return t("N/A");

    const normalized = direction
        .toString()
        .trim()
        .toUpperCase()
        .replaceAll("-", "_")
        .replaceAll(" ", "_");

    const directions = {
        MANDALAY_TO_PYIN_OO_LWIN: t("Mandalay → Pyin Oo Lwin"),
        PYIN_OO_LWIN_TO_MANDALAY: t("Pyin Oo Lwin → Mandalay")
    };

    return directions[normalized] || t(direction);
};


const getBookingContact = (booking) => {
    if (!booking) return {};

    if (booking.bookingContact) return booking.bookingContact;
    if (booking.contact) return booking.contact;

    if (Array.isArray(booking.bookingContacts)) {
        return booking.bookingContacts[0] || {};
    }

    return {};
};


const getPickupLocation = (booking, t) => {
    const contact = getBookingContact(booking);

    return (
        booking?.pickupAddress ||
        booking?.pickupLocation ||
        booking?.startLocation ||
        contact?.pickupAddress ||
        contact?.pickupLocation ||
        contact?.startLocation ||
        t("N/A")
    );
};


const getDestination = (booking, t) => {
    const contact = getBookingContact(booking);

    return (
        booking?.dropoffAddress ||
        booking?.dropoffLocation ||
        booking?.destination ||
        booking?.endLocation ||
        contact?.dropoffAddress ||
        contact?.dropoffLocation ||
        contact?.destination ||
        contact?.endLocation ||
        t("N/A")
    );
};


const getPaymentImageUrl = (image) => {
    const rawImageUrl =
        typeof image === "string" ? image : image?.imageUrl;

    if (!rawImageUrl || typeof rawImageUrl !== "string") {
        return null;
    }

    const imageUrl = rawImageUrl.trim().replace(/\\/g, "/");

    if (!imageUrl) return null;

    if (/^(https?:|data:|blob:)/i.test(imageUrl)) {
        return imageUrl;
    }

    try {
        const apiBaseUrl =
            axiosClient.defaults.baseURL || window.location.origin;

        const backendOrigin = new URL(
            apiBaseUrl,
            window.location.origin
        ).origin;

        return `${backendOrigin}/${imageUrl.replace(/^\/+/, "")}`;

    } catch (error) {
        console.error("Invalid payment image URL:", imageUrl, error);
        return imageUrl;
    }
};


// Extract payment list from common API response structures.
const getPaymentList = (result) => {
    if (Array.isArray(result)) {
        return result;
    }

    if (Array.isArray(result?.data)) {
        return result.data;
    }

    if (Array.isArray(result?.payments)) {
        return result.payments;
    }

    if (Array.isArray(result?.data?.payments)) {
        return result.data.payments;
    }

    if (Array.isArray(result?.data?.data)) {
        return result.data.data;
    }

    return [];
};


const MyBookings = () => {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        bookings,
        selectedBooking,
        loading
    } = useSelector((state) => state.booking);


    const [showModal, setShowModal] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [payments, setPayments] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [previewImage, setPreviewImage] = useState(null);

    // Tracks whether each booking has an existing Payment record.
    // checking = API request in progress
    // exists = Payment record exists
    // none = No Payment record exists
    // error = Could not verify payment records
    const [paymentCheckByBooking, setPaymentCheckByBooking] = useState({});

    const itemsPerPage = 5;


    // Load customer bookings.
    useEffect(() => {
        dispatch(fetchMyBookings());
    }, [dispatch]);


    // Check Payment records for every booking.
    useEffect(() => {
        const bookingList = Array.isArray(bookings) ? bookings : [];

        if (bookingList.length === 0) {
            setPaymentCheckByBooking({});
            return;
        }

        let cancelled = false;

        const checkPayments = async () => {
            const initialChecks = {};

            bookingList.forEach((booking) => {
                const bookingId = booking.bookingId || booking.id;

                if (bookingId !== undefined && bookingId !== null) {
                    initialChecks[bookingId] = "checking";
                }
            });

            setPaymentCheckByBooking(initialChecks);

            const results = await Promise.all(
                bookingList.map(async (booking) => {
                    const bookingId = booking.bookingId || booking.id;

                    if (bookingId === undefined || bookingId === null) {
                        return null;
                    }

                    try {
                        const result =
                            await paymentAPI.getPaymentsByBookingId(bookingId);

                        const paymentList = getPaymentList(result);

                        return {
                            bookingId,
                            status: paymentList.length > 0 ? "exists" : "none"
                        };

                    } catch (error) {
                        console.error(
                            `Unable to check payments for booking ${bookingId}:`,
                            error
                        );

                        return {
                            bookingId,
                            status: "error"
                        };
                    }
                })
            );

            if (cancelled) return;

            const updatedChecks = {};

            results.forEach((result) => {
                if (result) {
                    updatedChecks[result.bookingId] = result.status;
                }
            });

            setPaymentCheckByBooking(updatedChecks);
        };

        checkPayments();

        return () => {
            cancelled = true;
        };

    }, [bookings]);


    const sortedBookings = [...(bookings || [])].sort((a, b) => {
        const dateA = new Date(
            a.createdAt || a.bookingDate || a.travelDate || 0
        ).getTime();

        const dateB = new Date(
            b.createdAt || b.bookingDate || b.travelDate || 0
        ).getTime();

        return dateB - dateA;
    });


    const totalPages = Math.ceil(
        sortedBookings.length / itemsPerPage
    );

    const startIndex = (currentPage - 1) * itemsPerPage;

    const currentBookings = sortedBookings.slice(
        startIndex,
        startIndex + itemsPerPage
    );


    // View booking details.
    const handleViewDetails = async (booking) => {
        const bookingId = booking.bookingId || booking.id;

        setShowModal(true);
        setDetailsLoading(true);
        setPayments([]);
        setPreviewImage(null);

        dispatch(clearSelectedBooking());

        try {
            await dispatch(fetchBookingById(bookingId)).unwrap();

            const paymentResult =
                await paymentAPI.getPaymentsByBookingId(bookingId);

            const paymentList = getPaymentList(paymentResult);

            const sortedPayments = [...paymentList].sort((a, b) => {
                const dateA = new Date(
                    a.paymentDate || a.createdAt || 0
                ).getTime();

                const dateB = new Date(
                    b.paymentDate || b.createdAt || 0
                ).getTime();

                return dateB - dateA;
            });

            setPayments(sortedPayments);

        } catch (error) {
            console.error(error);
            toast.error(t("Unable to load booking details."));

        } finally {
            setDetailsLoading(false);
        }
    };


    // Close booking details modal.
    const closeModal = () => {
        setShowModal(false);
        setPreviewImage(null);
        setPayments([]);
        dispatch(clearSelectedBooking());
    };


    const contact = getBookingContact(selectedBooking);

    const payment = payments.length > 0 ? payments[0] : null;

    const paymentImages = Array.isArray(payment?.paymentImages)
        ? payment.paymentImages
        : [];


    // Cancel booking.
    const handleCancelBooking = async (booking) => {
        const bookingId = booking.bookingId || booking.id;

        const confirmed = window.confirm(
            t("cancelBookingConfirm")
        );

        if (!confirmed) return;

        try {
            await axiosClient.put(
                `/bookings/${bookingId}/cancel`
            );

            toast.success(t("bookingCancelled"));

            dispatch(fetchMyBookings());

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                t("cancelBookingFailed")
            );
        }
    };


    return (
        <div className="my-bookings-page">

            <div className="my-bookings-container">

                {/* PAGE HEADER */}

                <header className="my-bookings-header">

                    <div className="my-bookings-heading">

                        <div className="my-bookings-heading-icon">
                            <i className="bi bi-ticket-perforated"></i>
                        </div>

                        <div>
                            <span className="my-bookings-eyebrow">
                                {t("YOUR JOURNEYS")}
                            </span>

                            <h1>{t("My Bookings")}</h1>

                            <p>
                                {t("Manage your reservations and travel information.")}
                            </p>
                        </div>

                    </div>

                </header>


                {/* SUMMARY */}

                <section className="booking-summary-card">

                    <div className="booking-summary-content">

                        <span className="booking-summary-label">
                            {t("TOTAL RESERVATIONS")}
                        </span>

                        <h2>{sortedBookings.length}</h2>

                        <p>
                            {t("Your transportation bookings, all in one place.")}
                        </p>

                    </div>

                    <div className="booking-summary-decoration">

                        <div className="summary-decoration-circle">
                            <i className="bi bi-car-front-fill"></i>
                        </div>

                        <div className="summary-decoration-small">
                            <i className="bi bi-check-circle-fill"></i>
                        </div>

                    </div>

                </section>


                {/* BOOKING LIST */}

                <section className="booking-list-section">

                    <div className="booking-list-header">

                        <div>
                            <span className="section-eyebrow">
                                {t("RESERVATION HISTORY")}
                            </span>

                            <h2>{t("Your Reservations")}</h2>

                            <p>
                                {t("View your journey details and payment information.")}
                            </p>
                        </div>

                        <div className="booking-count-badge">
                            <i className="bi bi-journal-check"></i>
                            {sortedBookings.length} {t("Bookings")}
                        </div>

                    </div>


                    {loading ?

                        <div className="booking-loading">
                            <div className="booking-spinner"></div>
                            <p>{t("Loading your bookings...")}</p>
                        </div> :

                        sortedBookings.length === 0 ?

                            <div className="booking-empty">

                                <div className="booking-empty-icon">
                                    <i className="bi bi-calendar2-x"></i>
                                </div>

                                <h3>{t("No bookings yet")}</h3>

                                <p>
                                    {t("You haven't made any reservations. Your upcoming journeys will appear here.")}
                                </p>

                            </div> :

                            <>

                                <div className="booking-cards">

                                    {currentBookings.map((booking) => {

                                        const bookingId =
                                            booking.bookingId || booking.id;

                                        const status = (
                                            booking.bookingStatus ||
                                            booking.status ||
                                            "PENDING"
                                        ).toUpperCase();


                                        // Check the actual Payment record.
                                        const paymentCheck =
                                            paymentCheckByBooking[bookingId];


                                        const hasPayment =
                                            paymentCheck === "exists";


                                        const direction = formatDirection(
                                            booking.direction ||
                                            booking.queueDirection,
                                            t
                                        );

                                        const routeParts =
                                            direction.split(" → ");


                                        const passengerCount =
                                            booking.passengerCount ||
                                            booking.numberOfPassengers ||
                                            0;


                                        const fare =
                                            booking.totalFare ??
                                            booking.fareAmount ??
                                            booking.amount;


                                        return (

                                            <article
                                                className="booking-card"
                                                key={bookingId}
                                            >

                                                {/* CARD HEADER */}

                                                <div className="booking-card-header">

                                                    <div className="booking-reference">

                                                        <div className="booking-reference-icon">
                                                            <i className="bi bi-receipt"></i>
                                                        </div>

                                                        <div>
                                                            <span>{t("BOOKING REFERENCE")}</span>
                                                            <h3>{t("#")}{bookingId}</h3>
                                                        </div>

                                                    </div>

                                                    <span className={`booking-status-badge ${getStatusClass(status)}`}>
                                                        <span className="status-dot"></span>
                                                        {formatStatus(status, t)}
                                                    </span>

                                                </div>


                                                {/* ROUTE */}

                                                <div className="booking-route">

                                                    <div className="booking-route-point">

                                                        <div className="route-indicator route-start"></div>

                                                        <div className="route-location">
                                                            <span>{t("FROM")}</span>

                                                            <h4>
                                                                {routeParts[0] || t("N/A")}
                                                            </h4>
                                                        </div>

                                                    </div>

                                                    <div className="booking-route-connector">
                                                        <div className="route-connector-line"></div>
                                                        <i className="bi bi-car-front-fill"></i>
                                                    </div>

                                                    <div className="booking-route-point">

                                                        <div className="route-indicator route-end"></div>

                                                        <div className="route-location">
                                                            <span>{t("TO")}</span>

                                                            <h4>
                                                                {routeParts[1] || t("N/A")}
                                                            </h4>
                                                        </div>

                                                    </div>

                                                </div>


                                                {/* BOOKING INFORMATION */}

                                                <div className="booking-card-info">

                                                    <div className="booking-info-item">

                                                        <div className="booking-info-icon">
                                                            <i className="bi bi-calendar-event"></i>
                                                        </div>

                                                        <div>
                                                            <span>{t("Travel Date")}</span>
                                                            <strong>
                                                                {formatDate(
                                                                    booking.travelDate ||
                                                                    booking.queueDate,
                                                                    t
                                                                )}
                                                            </strong>
                                                        </div>

                                                    </div>

                                                    <div className="booking-info-item">

                                                        <div className="booking-info-icon">
                                                            <i className="bi bi-people"></i>
                                                        </div>

                                                        <div>
                                                            <span>{t("Passengers")}</span>
                                                            <strong>
                                                                {passengerCount}
                                                            </strong>
                                                        </div>

                                                    </div>

                                                    <div className="booking-info-item">

                                                        <div className="booking-info-icon">
                                                            <i className="bi bi-wallet2"></i>
                                                        </div>

                                                        <div>
                                                            <span>{t("Total Fare")}</span>
                                                            <strong className="booking-fare">
                                                                {formatAmount(fare, t)}
                                                            </strong>
                                                        </div>

                                                    </div>

                                                </div>


                                                {/* CARD FOOTER */}

                                                <div className="booking-card-footer">

                                                    <span className="booking-card-date">
                                                        <i className="bi bi-clock-history"></i>

                                                        {formatDateTime(
                                                            booking.createdAt ||
                                                            booking.bookingDate,
                                                            t
                                                        )}
                                                    </span>


                                                    {/* CANCEL BOOKING */}

                                                    {["PENDING", "CONFIRMED"].includes(status) && (

                                                        <button
                                                            type="button"
                                                            className="cancel-booking-btn"
                                                            onClick={() =>
                                                                handleCancelBooking(booking)
                                                            }
                                                        >
                                                            {t("cancelBooking")}
                                                        </button>

                                                    )}


                                                    {/* MAKE PAYMENT */}

                                                    {status === "PENDING" &&
                                                        paymentCheck === "none" && (

                                                            <button
                                                                type="button"
                                                                className="make-payment-btn"
                                                                onClick={() =>
                                                                    navigate(
                                                                        `/booking-payment?bookingId=${bookingId}`,
                                                                        {
                                                                            state: { booking }
                                                                        }
                                                                    )
                                                                }
                                                            >
                                                                <i className="bi bi-credit-card"></i>
                                                                {t("Make Payment")}
                                                            </button>

                                                        )}


                                                    <button
                                                        type="button"
                                                        className="booking-view-btn"
                                                        onClick={() =>
                                                            handleViewDetails(booking)
                                                        }
                                                    >
                                                        {t("View Details")}
                                                        <i className="bi bi-arrow-up-right"></i>
                                                    </button>

                                                </div>

                                            </article>
                                        );

                                    })}

                                </div>


                                {/* PAGINATION */}

                                {totalPages > 1 &&

                                    <div className="booking-pagination">

                                        <button
                                            className="pagination-navigation"
                                            disabled={currentPage === 1}
                                            onClick={() =>
                                                setCurrentPage((prev) => prev - 1)
                                            }
                                        >
                                            <i className="bi bi-chevron-left"></i>
                                            {t("Previous")}
                                        </button>

                                        <div className="pagination-pages">

                                            {Array.from(
                                                { length: totalPages },
                                                (_, index) => index + 1
                                            ).map((page) =>

                                                <button
                                                    key={page}
                                                    className={
                                                        currentPage === page
                                                            ? "active"
                                                            : ""
                                                    }
                                                    onClick={() =>
                                                        setCurrentPage(page)
                                                    }
                                                >
                                                    {page}
                                                </button>

                                            )}

                                        </div>

                                        <button
                                            className="pagination-navigation"
                                            disabled={currentPage === totalPages}
                                            onClick={() =>
                                                setCurrentPage((prev) => prev + 1)
                                            }
                                        >
                                            {t("Next")}
                                            <i className="bi bi-chevron-right"></i>
                                        </button>

                                    </div>

                                }

                            </>

                    }

                </section>

            </div>


            {/* BOOKING DETAILS MODAL */}

            {showModal &&

                <div
                    className="booking-modal-overlay"
                    onClick={closeModal}
                >

                    <div
                        className="booking-details-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* MODAL HEADER */}

                        <div className="booking-modal-header">

                            <div>
                                <span>{t("RESERVATION DETAILS")}</span>

                                <h2>
                                    {t("Booking #")}
                                    {selectedBooking?.bookingId ||
                                        selectedBooking?.id ||
                                        ""}
                                </h2>
                            </div>

                            <button
                                type="button"
                                className="booking-modal-close"
                                onClick={closeModal}
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>

                        </div>


                        {/* MODAL CONTENT */}

                        {detailsLoading ?

                            <div className="booking-loading modal-loading">
                                <div className="booking-spinner"></div>
                                <p>{t("Loading booking details...")}</p>
                            </div> :

                            selectedBooking ?

                                <div className="booking-modal-body">

                                    {/* BOOKING INFORMATION */}

                                    <section className="modal-information-section">

                                        <div className="modal-section-heading">

                                            <div className="modal-section-icon">
                                                <i className="bi bi-ticket-perforated"></i>
                                            </div>

                                            <div>
                                                <h3>{t("Booking Information")}</h3>
                                                <p>{t("Your reservation details")}</p>
                                            </div>

                                        </div>

                                        <div className="modal-information-grid">

                                            <div className="modal-info-box">
                                                <span>{t("Booking ID")}</span>
                                                <strong>
                                                    {t("#")}{selectedBooking.bookingId ||
                                                        selectedBooking.id}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box">
                                                <span>{t("Booking Status")}</span>

                                                <strong className={`booking-status-text ${getStatusClass(
                                                    selectedBooking.bookingStatus ||
                                                    selectedBooking.status
                                                )}`}>
                                                    {formatStatus(
                                                        selectedBooking.bookingStatus ||
                                                        selectedBooking.status,
                                                        t
                                                    )}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box">
                                                <span>{t("Travel Date")}</span>
                                                <strong>
                                                    {formatDate(
                                                        selectedBooking.travelDate ||
                                                        selectedBooking.queueDate,
                                                        t
                                                    )}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box">
                                                <span>{t("Passengers")}</span>
                                                <strong>
                                                    {selectedBooking.passengerCount ||
                                                        selectedBooking.numberOfPassengers ||
                                                        t("N/A")}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box">
                                                <span>{t("Booking Created")}</span>
                                                <strong>
                                                    {formatDateTime(
                                                        selectedBooking.createdAt ||
                                                        selectedBooking.bookingDate,
                                                        t
                                                    )}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box">
                                                <span>{t("Total Fare")}</span>
                                                <strong className="modal-fare">
                                                    {formatAmount(
                                                        selectedBooking.totalFare ??
                                                        selectedBooking.fareAmount ??
                                                        selectedBooking.amount,
                                                        t
                                                    )}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box modal-info-full">
                                                <span>{t("Pickup Address")}</span>
                                                <strong>
                                                    {getPickupLocation(selectedBooking, t)}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box modal-info-full">
                                                <span>{t("Drop-off Address")}</span>
                                                <strong>
                                                    {getDestination(selectedBooking, t)}
                                                </strong>
                                            </div>

                                        </div>

                                    </section>


                                    {/* CONTACT INFORMATION */}

                                    <section className="modal-information-section">

                                        <div className="modal-section-heading">

                                            <div className="modal-section-icon contact-icon">
                                                <i className="bi bi-person-lines-fill"></i>
                                            </div>

                                            <div>
                                                <h3>{t("Contact Information")}</h3>
                                                <p>{t("Booking contact details")}</p>
                                            </div>

                                        </div>

                                        <div className="modal-information-grid">

                                            <div className="modal-info-box">
                                                <span>{t("Contact Name")}</span>
                                                <strong>
                                                    {contact.contactName ||
                                                        contact.name ||
                                                        contact.fullName ||
                                                        t("N/A")}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box">
                                                <span>{t("Phone Number")}</span>
                                                <strong>
                                                    {contact.phoneNumber ||
                                                        contact.phone ||
                                                        contact.contactPhone ||
                                                        t("N/A")}
                                                </strong>
                                            </div>

                                            <div className="modal-info-box modal-info-full">
                                                <span>{t("Email")}</span>
                                                <strong>
                                                    {contact.email ||
                                                        contact.contactEmail ||
                                                        contact.emailAddress ||
                                                        contact.user?.email ||
                                                        selectedBooking.user?.email ||
                                                        selectedBooking.customer?.email ||
                                                        t("N/A")}
                                                </strong>
                                            </div>

                                        </div>

                                    </section>


                                    {/* PAYMENT INFORMATION */}

                                    <section className="modal-information-section">

                                        <div className="modal-section-heading">

                                            <div className="modal-section-icon payment-icon">
                                                <i className="bi bi-credit-card"></i>
                                            </div>

                                            <div>
                                                <h3>{t("Payment Information")}</h3>
                                                <p>{t("Transaction and payment details")}</p>
                                            </div>

                                        </div>


                                        {payment ?

                                            <div className="modal-information-grid">

                                                <div className="modal-info-box">
                                                    <span>{t("Payment Status")}</span>

                                                    <strong className={`payment-status-text ${getStatusClass(
                                                        payment.paymentStatus
                                                    )}`}>
                                                        {formatStatus(
                                                            payment.paymentStatus,
                                                            t
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="modal-info-box">
                                                    <span>{t("Payment Method")}</span>
                                                    <strong>
                                                        {({
                                                            KBZ_PAY: t("KBZ Pay"),
                                                            WAVE_PAY: t("Wave Pay"),
                                                            BANK_TRANSFER: t("Bank Transfer")
                                                        })[payment.paymentMethod] ||
                                                            payment.paymentMethod ||
                                                            t("N/A")}
                                                    </strong>
                                                </div>

                                                <div className="modal-info-box">
                                                    <span>{t("Amount Paid")}</span>
                                                    <strong className="modal-fare">
                                                        {formatAmount(payment.amount, t)}
                                                    </strong>
                                                </div>

                                                <div className="modal-info-box">
                                                    <span>{t("Payment Date")}</span>
                                                    <strong>
                                                        {formatDateTime(
                                                            payment.paymentDate ||
                                                            payment.createdAt,
                                                            t
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="modal-info-box modal-info-full">
                                                    <span>{t("Transaction Reference")}</span>
                                                    <strong>
                                                        {payment.transactionReference || t("N/A")}
                                                    </strong>
                                                </div>

                                                {payment.notes &&

                                                    <div className="modal-info-box modal-info-full">
                                                        <span>{t("Payment Notes")}</span>
                                                        <strong>{payment.notes}</strong>
                                                    </div>

                                                }

                                            </div> :

                                            <div className="payment-empty">
                                                <i className="bi bi-wallet2"></i>
                                                <p>{t("No payment information found.")}</p>
                                            </div>

                                        }


                                        {/* PAYMENT PROOF */}

                                        <div className="payment-proof-section">

                                            <div className="payment-proof-heading">

                                                <div>
                                                    <i className="bi bi-images"></i>
                                                    <h4>{t("Payment Proof")}</h4>
                                                </div>

                                                <span>
                                                    {paymentImages.length} {t("Images")}
                                                </span>

                                            </div>


                                            {paymentImages.length > 0 ?

                                                <div className="payment-proof-gallery">

                                                    {paymentImages.map((image, index) => {

                                                        const imageUrl =
                                                            getPaymentImageUrl(image);

                                                        return imageUrl ?

                                                            <div
                                                                className="payment-proof-card"
                                                                key={
                                                                    (
                                                                        typeof image === "object" &&
                                                                        (image.paymentImageId || image.imageId)
                                                                    ) || index
                                                                }
                                                            >

                                                                <img
                                                                    src={imageUrl}
                                                                    alt={`${t("Payment proof")} ${index + 1}`}
                                                                    onClick={() =>
                                                                        setPreviewImage(imageUrl)
                                                                    }
                                                                />

                                                                <button
                                                                    type="button"
                                                                    className="payment-image-view-btn"
                                                                    onClick={() =>
                                                                        setPreviewImage(imageUrl)
                                                                    }
                                                                >
                                                                    <i className="bi bi-zoom-in"></i>
                                                                    {t("View Image")}
                                                                </button>

                                                            </div> :

                                                            null;

                                                    })}

                                                </div> :

                                                <div className="payment-proof-empty">
                                                    <i className="bi bi-file-earmark-image"></i>
                                                    <p>{t("No payment proof image available.")}</p>
                                                </div>

                                            }

                                        </div>

                                    </section>

                                </div> :

                                <div className="booking-empty">
                                    <p>{t("Booking details are unavailable.")}</p>
                                </div>

                        }


                        {/* MODAL FOOTER */}

                        <div className="booking-modal-footer">

                            <button
                                type="button"
                                className="booking-modal-done-btn"
                                onClick={closeModal}
                            >
                                <i className="bi bi-check2"></i>
                                {t("Close Details")}
                            </button>

                        </div>

                    </div>

                </div>

            }


            {/* PAYMENT IMAGE PREVIEW */}

            {previewImage &&

                <div
                    className="payment-image-preview-overlay"
                    onClick={() => setPreviewImage(null)}
                >

                    <button
                        type="button"
                        className="payment-preview-close"
                        onClick={() => setPreviewImage(null)}
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>

                    <img
                        src={previewImage}
                        alt={t("Payment proof preview")}
                        onClick={(e) => e.stopPropagation()}
                    />

                </div>

            }

        </div>
    );

};


export default MyBookings;