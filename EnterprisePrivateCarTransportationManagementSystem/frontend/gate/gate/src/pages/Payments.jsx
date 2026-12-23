// import { useEffect, useState } from "react";
// import { useDispatch, useSelector } from "react-redux";
// import { selectGateData } from "../selectors";
// import { useTranslation } from "react-i18next";
// import axiosClient from "../api/axiosClient";
// import { loadPayments } from "../reducers/paymentsReducer";
// import PageHeader from "../components/PageHeader";
// import StatusBadge from "../components/StatusBadge";
// import Modal from "../components/Modal";

// const money = (n) => `${Number(n || 0).toLocaleString()} MMK`;

// const canRefund = (payment) =>
//     payment.paymentStatus === "COMPLETED" &&
//     payment.booking?.bookingStatus === "CANCELLED";
// export default function Payments() {
//     const dispatch = useDispatch();
//     const { t } = useTranslation();

//     const { payments } = useSelector(selectGateData);
//     const user = useSelector((s) => s.auth.user);

//     const [selected, setSelected] = useState(null);
//     const [filter, setFilter] = useState("ALL");

//     const refresh = () => dispatch(loadPayments());

//     useEffect(() => {
//         refresh();
//     }, []);

//     const rows = payments.filter(
//         (p) => filter === "ALL" || p.paymentStatus === filter
//     );

//     const verify = async (p) => {
//         if (!window.confirm("Verify this payment?")) return;

//         try {
//             await axiosClient.put(
//                 `/payments/${p.paymentId}/verify`,
//                 null,
//                 {
//                     params: {
//                         receivedByUserId: user.userId
//                     }
//                 }
//             );

//             setSelected(null);
//             refresh();
            
//         } catch (e) {
//             alert(
//                 e.response?.data?.message ||
//                 e.response?.data?.error ||
//                 "Unable to verify payment"
//             );
//         }
//     };

//     const refund = async (p) => {
//         if (!window.confirm("Refund this payment?")) return;

//         try {
//             await axiosClient.put(`/payments/${p.paymentId}/refund`);

//             setSelected(null);
//             refresh();
//         } catch (e) {
//             alert(
//                 e.response?.data?.message ||
//                 e.response?.data?.error ||
//                 "Unable to refund payment"
//             );
//         }
//     };

//     const imageUrl = (url) =>
//         url?.startsWith("http")
//             ? url
//             : `http://localhost:8080/${String(url || "").replace(/^\/+/, "")}`;

//     return (
//         <div>
//             <PageHeader
//                 title="Payment Management"
//                 description="Verify online receipts and manage completed payments"
//                 onRefresh={refresh}
//             />

//             <div className="panel">
//                 <div className="toolbar">
//                     <select
//                         value={filter}
//                         onChange={(e) => setFilter(e.target.value)}
//                     >
//                         <option value="ALL">{t("All")}</option>

//                         {["PENDING", "COMPLETED", "FAILED", "REFUNDED"].map(
//                             (s) => (
//                                 <option key={s}>{s}</option>
//                             )
//                         )}
//                     </select>

//                     <span className="count-label">
//                         {
//                             payments.filter(
//                                 (p) => p.paymentStatus === "PENDING"
//                             ).length
//                         }{" "}
//                         {t("Pending Payments")}
//                     </span>
//                 </div>

//                 <div className="table-wrap">
//                     <table>
//                         <thead>
//                             <tr>
//                                 <th>Payment #</th>
//                                 <th>{t("Booking Number")}</th>
//                                 <th>{t("Customer")}</th>
//                                 <th>{t("Amount")}</th>
//                                 <th>{t("Payment Method")}</th>
//                                 <th>{t("Payment Date")}</th>
//                                 <th>{t("Status")}</th>
//                                 <th>{t("Actions")}</th>
//                             </tr>
//                         </thead>

//                         <tbody>
//                             {rows.map((p) => (
//                                 <tr key={p.paymentId}>
//                                     <td>
//                                         <b>PAY-{p.paymentId}</b>
//                                     </td>

//                                     <td>
//                                         {p.booking?.bookingNumber ||
//                                             `#${p.booking?.bookingId || "—"}`}
//                                     </td>

//                                     <td>
//                                         {p.booking?.contact?.contactName ||
//                                             p.booking?.customer?.fullName ||
//                                             "—"}
//                                     </td>

//                                     <td>{money(p.amount)}</td>

//                                     <td>{t(p.paymentMethod)}</td>

//                                     <td>
//                                         {p.paymentDate?.replace("T", " ") ||
//                                             "—"}
//                                     </td>

//                                     <td>
//                                         <StatusBadge status={p.paymentStatus} />
//                                     </td>

//                                     <td>
//                                         <div className="row-actions">
//                                             <button
//                                                 className="secondary-btn small-btn"
//                                                 onClick={() => setSelected(p)}
//                                             >
//                                                 {t("Receipt")}
//                                             </button>

//                                             {p.paymentStatus === "PENDING" && (
//                                                 <button
//                                                     className="primary-btn small-btn"
//                                                     onClick={() => verify(p)}
//                                                 >
//                                                     {t("Verify Payment")}
//                                                 </button>
//                                             )}

//                                             {canRefund(p) && (
//                                                 <button
//                                                     className="action-danger"
//                                                     onClick={() => refund(p)}
//                                                 >
//                                                     {t("Refund")}
//                                                 </button>
//                                             )}
//                                         </div>
//                                     </td>
//                                 </tr>
//                             ))}

//                             {!rows.length && (
//                                 <tr>
//                                     <td colSpan="8" className="empty-cell">
//                                         {t("No records found")}
//                                     </td>
//                                 </tr>
//                             )}
//                         </tbody>
//                     </table>
//                 </div>
//             </div>

//             {selected && (
//                 <Modal
//                     title="Payment verification"
//                     onClose={() => setSelected(null)}
//                     wide
//                 >
//                     <div className="payment-detail-grid">
//                         <div>
//                             <span>Payment ID</span>
//                             <b>#{selected.paymentId}</b>
//                         </div>

//                         <div>
//                             <span>{t("Booking Number")}</span>
//                             <b>{selected.booking?.bookingNumber}</b>
//                         </div>

//                         <div>
//                             <span>{t("Amount")}</span>
//                             <b>{money(selected.amount)}</b>
//                         </div>

//                         <div>
//                             <span>{t("Payment Method")}</span>
//                             <b>{t(selected.paymentMethod)}</b>
//                         </div>

//                         <div>
//                             <span>{t("Transaction Reference")}</span>
//                             <b>{selected.transactionReference || "—"}</b>
//                         </div>

//                         <div>
//                             <span>{t("Status")}</span>
//                             <StatusBadge status={selected.paymentStatus} />
//                         </div>
//                     </div>

//                     <div className="receipt-list">
//                         {(selected.paymentImages || []).map((img) => (
//                             <a
//                                 key={img.paymentImageId || img.imageUrl}
//                                 href={imageUrl(img.imageUrl)}
//                                 target="_blank"
//                                 rel="noreferrer"
//                             >
//                                 <img
//                                     src={imageUrl(img.imageUrl)}
//                                     alt="Payment receipt"
//                                 />
//                             </a>
//                         ))}

//                         {!selected.paymentImages?.length && (
//                             <p className="empty-cell">
//                                 No receipt image attached.
//                             </p>
//                         )}
//                     </div>

//                     <div className="modal-actions">
//                         {selected.paymentStatus === "PENDING" && (
//                             <button
//                                 className="primary-btn"
//                                 onClick={() => verify(selected)}
//                             >
//                                 {t("Verify Payment")}
//                             </button>
//                         )}

//                         {canRefund(selected) && (
//                             <button
//                                 className="danger-btn"
//                                 onClick={() => refund(selected)}
//                             >
//                                 {t("Refund")}
//                             </button>
//                         )}
//                     </div>
//                 </Modal>
//             )}
//         </div>
//     );
// }

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import axiosClient from "../api/axiosClient";
import { loadPayments } from "../reducers/paymentsReducer";
import { loadBookings } from "../reducers/bookingsReducer";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";

const money = (n) =>
    `${Number(n || 0).toLocaleString()} MMK`;

// =========================================
// REFUND ELIGIBILITY
// =========================================

const canRefund = (payment) =>
    payment.paymentStatus === "COMPLETED" &&
    payment.booking?.bookingStatus === "CANCELLED";

// =========================================
// GATE CASH COLLECTION ELIGIBILITY
// =========================================

const canCollectCash = (booking) =>
    booking.paymentStatus === "UNPAID" &&
    ["PENDING", "CONFIRMED"].includes(
        booking.bookingStatus
    );

export default function Payments() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const { payments, bookings } = useSelector(selectGateData);
    const user = useSelector((s) => s.auth.user);

    // =========================================
    // STATES
    // =========================================

    const [activeTab, setActiveTab] = useState("ONLINE");

    const [selected, setSelected] = useState(null);
    const [filter, setFilter] = useState("ALL");
    const [collectingId, setCollectingId] = useState(null);

    // =========================================
    // REFRESH PAYMENTS AND BOOKINGS
    // =========================================

    const refresh = () => {
        dispatch(loadPayments());
        dispatch(loadBookings());
    };

    useEffect(() => {
        refresh();
    }, []);

    // =========================================
    // ONLINE PAYMENT FILTER
    // Exclude CASH payments
    // =========================================

    const onlinePayments = payments.filter(
        (payment) =>
            payment.paymentMethod !== "CASH"
    );

    const rows = onlinePayments.filter(
        (payment) =>
            filter === "ALL" ||
            payment.paymentStatus === filter
    );

    // =========================================
    // GATE CASH BOOKINGS
    // Show UNPAID and PAID bookings
    // =========================================

    const gateCashBookings = (bookings || []).filter(
        (booking) => {
            const source =
                booking.bookingSource || booking.source;

            const isGateBooking =
                source === "PHONE" &&
                booking.paymentPolicy === "PAY_AT_GATE";

            const isUnpaidAndEligible =
                booking.paymentStatus === "UNPAID" &&
                ["PENDING", "CONFIRMED"].includes(
                    booking.bookingStatus
                );

            const isAlreadyPaid =
                booking.paymentStatus === "PAID";

            return (
                isGateBooking &&
                (isUnpaidAndEligible || isAlreadyPaid)
            );
        }
    );

    // =========================================
    // VERIFY ONLINE PAYMENT
    // =========================================

    const verify = async (payment) => {
        if (!window.confirm("Verify this payment?")) {
            return;
        }

        try {
            await axiosClient.put(
                `/payments/${payment.paymentId}/verify`,
                null,
                {
                    params: {
                        receivedByUserId: user.userId
                    }
                }
            );

            setSelected(null);
            refresh();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Unable to verify payment"
            );
        }
    };

    // =========================================
    // COLLECT GATE CASH PAYMENT
    // =========================================

    const collectCash = async (booking) => {
        if (!canCollectCash(booking)) {
            alert(
                "This booking is not eligible for cash collection."
            );
            return;
        }

        if (
            !window.confirm(
                `Collect ${money(booking.totalFare)} cash for booking ${booking.bookingNumber}?`
            )
        ) {
            return;
        }

        try {
            setCollectingId(booking.bookingId);

            const formData = new FormData();

            const payment = {
                booking: {
                    bookingId: booking.bookingId
                },
                amount: booking.totalFare,
                paymentMethod: "CASH"
            };

            formData.append(
                "payment",
                new Blob(
                    [JSON.stringify(payment)],
                    {
                        type: "application/json"
                    }
                )
            );

            await axiosClient.post(
                "/payments",
                formData
            );

            alert(
                "Cash payment collected successfully!"
            );

            // Reload payment and booking records
            refresh();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Unable to collect cash payment"
            );
        } finally {
            setCollectingId(null);
        }
    };

    // =========================================
    // REFUND PAYMENT
    // =========================================

    const refund = async (payment) => {
        if (!canRefund(payment)) {
            alert(
                "Only completed payments for cancelled bookings can be refunded."
            );
            return;
        }

        if (!window.confirm("Refund this payment?")) {
            return;
        }

        try {
            await axiosClient.put(
                `/payments/${payment.paymentId}/refund`
            );

            setSelected(null);
            refresh();

        } catch (error) {
            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Unable to refund payment"
            );
        }
    };

    // =========================================
    // IMAGE URL
    // =========================================

    const imageUrl = (url) =>
        url?.startsWith("http")
            ? url
            : `http://localhost:8080/${String(url || "").replace(/^\/+/, "")}`;

    // =========================================
    // RENDER
    // =========================================

    return (
        <div>

            <PageHeader
                title="Payment Management"
                description="Collect gate payments, verify online receipts and manage refunds"
                onRefresh={refresh}
            />

            {/* =====================================
                PAYMENT NAVIGATION
            ===================================== */}

            <div className="payment-tabs">

                <button
                    type="button"
                    className={
                        activeTab === "ONLINE"
                            ? "primary-btn"
                            : "secondary-btn"
                    }
                    onClick={() => {
                        setActiveTab("ONLINE");
                        setSelected(null);
                    }}
                >
                    {t("Online Booking Payment")}
                </button>

                <button
                    type="button"
                    className={
                        activeTab === "GATE_CASH"
                            ? "primary-btn"
                            : "secondary-btn"
                    }
                    onClick={() => {
                        setActiveTab("GATE_CASH");
                        setSelected(null);
                    }}
                >
                    {t("Gate Cash Collection")}
                </button>

            </div>

            {/* =====================================
                GATE CASH COLLECTION PAGE
            ===================================== */}

            {activeTab === "GATE_CASH" && (

                <div className="panel">

                    <div className="toolbar">

                        <h3>
                            {t("Gate Cash Collection")}
                        </h3>

                        <span className="count-label">
                            {gateCashBookings.length}{" "}
                            {t("Gate Bookings")}
                        </span>

                    </div>

                    <div className="table-wrap">

                        <table>

                            <thead>
                                <tr>
                                    <th>{t("Booking Number")}</th>
                                    <th>{t("Customer")}</th>
                                    <th>{t("Travel Date")}</th>
                                    <th>{t("Passengers")}</th>
                                    <th>{t("Amount")}</th>
                                    <th>{t("Booking Status")}</th>
                                    <th>{t("Payment Status")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>

                                {gateCashBookings.map((booking) => (

                                    <tr key={booking.bookingId}>

                                        <td>
                                            <b>
                                                {booking.bookingNumber ||
                                                    `#${booking.bookingId}`}
                                            </b>
                                        </td>

                                        <td>
                                            {booking.contact?.contactName ||
                                                booking.customer?.fullName ||
                                                "—"}
                                        </td>

                                        <td>
                                            {booking.travelDate || "—"}
                                        </td>

                                        <td>
                                            {booking.passengerCount || 0}
                                        </td>

                                        <td>
                                            <b>
                                                {money(booking.totalFare)}
                                            </b>
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={booking.bookingStatus}
                                            />
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={booking.paymentStatus}
                                            />
                                        </td>

                                        <td>

                                            <div className="row-actions">

                                                {canCollectCash(booking) ? (

                                                    <button
                                                        type="button"
                                                        className="primary-btn small-btn"
                                                        disabled={
                                                            collectingId === booking.bookingId
                                                        }
                                                        onClick={() =>
                                                            collectCash(booking)
                                                        }
                                                    >
                                                        {collectingId === booking.bookingId
                                                            ? t("Processing...")
                                                            : t("Collect Cash")}
                                                    </button>

                                                ) : (

                                                    <StatusBadge status="PAID" />

                                                )}

                                            </div>

                                        </td>

                                    </tr>

                                ))}

                                {!gateCashBookings.length && (

                                    <tr>
                                        <td
                                            colSpan="8"
                                            className="empty-cell"
                                        >
                                            {t("No gate bookings found")}
                                        </td>
                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                </div>

            )}

            {/* =====================================
                ONLINE BOOKING PAYMENT PAGE
            ===================================== */}

            {activeTab === "ONLINE" && (

                <div className="panel">

                    <div className="toolbar">

                        <h3>
                            {t("Online Booking Payment")}
                        </h3>

                        <select
                            value={filter}
                            onChange={(e) =>
                                setFilter(e.target.value)
                            }
                        >

                            <option value="ALL">
                                {t("All")}
                            </option>

                            {[
                                "PENDING",
                                "COMPLETED",
                                "FAILED",
                                "REFUNDED"
                            ].map((status) => (

                                <option
                                    key={status}
                                    value={status}
                                >
                                    {t(status)}
                                </option>

                            ))}

                        </select>

                        <span className="count-label">
                            {
                                onlinePayments.filter(
                                    (payment) =>
                                        payment.paymentStatus === "PENDING"
                                ).length
                            }{" "}
                            {t("Pending Payments")}
                        </span>

                    </div>

                    <div className="table-wrap">

                        <table>

                            <thead>
                                <tr>
                                    <th>Payment #</th>
                                    <th>{t("Booking Number")}</th>
                                    <th>{t("Customer")}</th>
                                    <th>{t("Amount")}</th>
                                    <th>{t("Payment Method")}</th>
                                    <th>{t("Payment Date")}</th>
                                    <th>{t("Status")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>

                                {rows.map((payment) => (

                                    <tr key={payment.paymentId}>

                                        <td>
                                            <b>
                                                PAY-{payment.paymentId}
                                            </b>
                                        </td>

                                        <td>
                                            {payment.booking?.bookingNumber ||
                                                `#${payment.booking?.bookingId || "—"}`}
                                        </td>

                                        <td>
                                            {payment.booking?.contact?.contactName ||
                                                payment.booking?.customer?.fullName ||
                                                "—"}
                                        </td>

                                        <td>
                                            {money(payment.amount)}
                                        </td>

                                        <td>
                                            {t(payment.paymentMethod)}
                                        </td>

                                        <td>
                                            {payment.paymentDate?.replace("T", " ") ||
                                                "—"}
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={payment.paymentStatus}
                                            />
                                        </td>

                                        <td>

                                            <div className="row-actions">

                                                <button
                                                    type="button"
                                                    className="secondary-btn small-btn"
                                                    onClick={() =>
                                                        setSelected(payment)
                                                    }
                                                >
                                                    {t("Receipt")}
                                                </button>

                                                {payment.paymentStatus === "PENDING" && (

                                                    <button
                                                        type="button"
                                                        className="primary-btn small-btn"
                                                        onClick={() =>
                                                            verify(payment)
                                                        }
                                                    >
                                                        {t("Verify Payment")}
                                                    </button>

                                                )}

                                                {canRefund(payment) && (

                                                    <button
                                                        type="button"
                                                        className="action-danger"
                                                        onClick={() =>
                                                            refund(payment)
                                                        }
                                                    >
                                                        {t("Refund")}
                                                    </button>

                                                )}

                                            </div>

                                        </td>

                                    </tr>

                                ))}

                                {!rows.length && (

                                    <tr>
                                        <td
                                            colSpan="8"
                                            className="empty-cell"
                                        >
                                            {t("No records found")}
                                        </td>
                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                </div>

            )}

            {/* =====================================
                ONLINE PAYMENT DETAIL MODAL
            ===================================== */}

            {activeTab === "ONLINE" && selected && (

                <Modal
                    title="Payment verification"
                    onClose={() => setSelected(null)}
                    wide
                >

                    <div className="payment-detail-grid">

                        <div>
                            <span>Payment ID</span>
                            <b>#{selected.paymentId}</b>
                        </div>

                        <div>
                            <span>{t("Booking Number")}</span>
                            <b>
                                {selected.booking?.bookingNumber || "—"}
                            </b>
                        </div>

                        <div>
                            <span>{t("Amount")}</span>
                            <b>
                                {money(selected.amount)}
                            </b>
                        </div>

                        <div>
                            <span>{t("Payment Method")}</span>
                            <b>
                                {t(selected.paymentMethod)}
                            </b>
                        </div>

                        <div>
                            <span>{t("Transaction Reference")}</span>
                            <b>
                                {selected.transactionReference || "—"}
                            </b>
                        </div>

                        <div>
                            <span>{t("Status")}</span>
                            <StatusBadge
                                status={selected.paymentStatus}
                            />
                        </div>

                        <div>
                            <span>{t("Booking Status")}</span>
                            <StatusBadge
                                status={selected.booking?.bookingStatus}
                            />
                        </div>

                    </div>

                    <div className="receipt-list">

                        {(selected.paymentImages || []).map((img) => (

                            <a
                                key={
                                    img.paymentImageId ||
                                    img.imageUrl
                                }
                                href={imageUrl(img.imageUrl)}
                                target="_blank"
                                rel="noreferrer"
                            >

                                <img
                                    src={imageUrl(img.imageUrl)}
                                    alt="Payment receipt"
                                />

                            </a>

                        ))}

                        {!selected.paymentImages?.length && (

                            <p className="empty-cell">
                                No receipt image attached.
                            </p>

                        )}

                    </div>

                    <div className="modal-actions">

                        {selected.paymentStatus === "PENDING" && (

                            <button
                                type="button"
                                className="primary-btn"
                                onClick={() => verify(selected)}
                            >
                                {t("Verify Payment")}
                            </button>

                        )}

                        {canRefund(selected) && (

                            <button
                                type="button"
                                className="danger-btn"
                                onClick={() => refund(selected)}
                            >
                                {t("Refund")}
                            </button>

                        )}

                    </div>

                </Modal>

            )}

        </div>
    );
}
