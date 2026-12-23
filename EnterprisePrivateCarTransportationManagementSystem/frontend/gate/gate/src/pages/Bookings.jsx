import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import { Plus, Search, CheckCircle, XCircle } from "lucide-react";
import axiosClient from "../api/axiosClient";
import { loadBookings } from "../reducers/bookingsReducer";
import { loadCustomers } from "../reducers/customersReducer";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import LoadingState from "../components/LoadingState";
import Modal from "../components/Modal";

const initial = {
    customerId: "",
    travelDate: new Date().toISOString().slice(0, 10),
    direction: "MANDALAY_TO_PYIN_OO_LWIN",
    passengerCount: 1,
    fareType: "WHOLE_CAR",
    contactName: "",
    contactPhone: "",
    pickupAddress: "",
    dropoffAddress: "",
    specialRequest: ""
};

const money = n => `${Number(n || 0).toLocaleString()} MMK`;

export default function Bookings() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const {
        bookings,
        customers,
        loading,
        error
    } = useSelector(selectGateData);

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("ALL");
    const [show, setShow] = useState(false);
    const [form, setForm] = useState(initial);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    const refresh = () => {
        dispatch(loadBookings());
        dispatch(loadCustomers());
    };

    useEffect(() => {
        refresh();
    }, []);

    const filtered = useMemo(
        () =>
            bookings.filter(
                b =>
                    (filter === "ALL" || b.bookingStatus === filter) &&
                    [
                        b.bookingNumber,
                        b.customer?.fullName,
                        b.contact?.contactName,
                        b.contact?.contactPhone
                    ].some(x =>
                        String(x || "")
                            .toLowerCase()
                            .includes(search.toLowerCase())
                    )
            ),
        [bookings, filter, search]
    );

    const update = e =>
        setForm(p => ({
            ...p,
            [e.target.name]: e.target.value
        }));

    const create = async e => {
        e.preventDefault();
        setSaving(true);
        setMessage("");

        try {
            const payload = {
                customer: {
                    userId: Number(form.customerId)
                },
                travelDate: form.travelDate,
                direction: form.direction,
                passengerCount: Number(form.passengerCount),
                fareType: form.fareType,
                bookingSource: "PHONE",
                paymentPolicy: "PAY_AT_GATE",
                specialRequest: form.specialRequest,
                contact: {
                    contactName: form.contactName,
                    contactPhone: form.contactPhone,
                    pickupAddress: form.pickupAddress,
                    dropoffAddress: form.dropoffAddress
                }
            };

            await axiosClient.post("/bookings/create", payload);

            setShow(false);
            setForm(initial);
            refresh();
        } catch (e) {
            setMessage(
                e.response?.data?.message ||
                e.response?.data?.error ||
                "Something went wrong"
            );
        } finally {
            setSaving(false);
        }
    };

    const confirm = async b => {
        window.location.reload()
        if (
            !window.confirm(
                "Confirm this booking? Payment must be verified first."
            )
        ) {
            return;
        }

        try {
            await axiosClient.put(
                `/bookings/${b.bookingId}/confirm`
            );

            refresh();
        } catch (e) {
            alert(
                e.response?.data?.message ||
                "Unable to confirm booking"
            );
        }
    };

    const cancel = async b => {
        if (!window.confirm("Cancel this booking?")) {
            return;
        }

        try {
            await axiosClient.put(
                `/bookings/${b.bookingId}/cancel`
            );

            refresh();
        } catch (e) {
            alert(
                e.response?.data?.message ||
                "Unable to cancel booking"
            );
        }
    };

    return (
        <div>
            <PageHeader
                title="Booking Management"
                description="Manage bookings and customer requests"
                onRefresh={refresh}
                action={
                    <button
                        className="primary-btn"
                        onClick={() => {
                            dispatch(loadCustomers());
                            setShow(true);
                        }}
                    >
                        <Plus size={17} />
                        {t("Create Phone Booking")}
                    </button>
                }
            />

            <div className="panel">
                <div className="toolbar">
                    <div className="search-box">
                        <Search size={17} />
                        <input
                            placeholder={t("Search")}
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                    >
                        <option value="ALL">{t("All")}</option>

                        {[
                            "PENDING",
                            "CONFIRMED",
                            "CANCELLED",
                            "COMPLETED"
                        ].map(s => (
                            <option key={s} value={s}>
                                {t(s)}
                            </option>
                        ))}
                    </select>
                </div>

                {loading && bookings.length === 0 ? (
                    <LoadingState error={error} />
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>{t("Booking Number")}</th>
                                    <th>{t("Customer")}</th>
                                    <th>{t("Route")}</th>
                                    <th>{t("Travel Date")}</th>
                                    <th>{t("Passengers")}</th>
                                    <th>{t("Total Fare")}</th>
                                    <th>{t("Payment Status")}</th>
                                    <th>{t("Booking Status")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filtered.map(b => (
                                    <tr key={b.bookingId}>
                                        <td>
                                            <b>{b.bookingNumber}</b>
                                            <small className="subtext">
                                                {b.bookingSource}
                                            </small>
                                        </td>

                                        <td>
                                            {b.customer?.fullName ||
                                                b.contact?.contactName ||
                                                "—"}
                                            <small className="subtext">
                                                {b.contact?.contactPhone}
                                            </small>
                                        </td>

                                        <td>{t(b.direction)}</td>
                                        <td>{b.travelDate}</td>
                                        <td>{b.passengerCount}</td>
                                        <td>{money(b.totalFare)}</td>

                                        <td>
                                            <StatusBadge
                                                status={b.paymentStatus}
                                            />
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={b.bookingStatus}
                                            />
                                        </td>

                                        <td>
                                            <div className="row-actions">
                                                {b.bookingStatus === "PENDING" &&
                                                    b.paymentStatus === "PAID" && (
                                                        <button
                                                            className="action-good"
                                                            title={t("Confirm")}
                                                            onClick={() => confirm(b)}
                                                        >
                                                            <CheckCircle size={17} />
                                                        </button>
                                                    )}

                                                {[
                                                    "PENDING",
                                                    "CONFIRMED"
                                                ].includes(b.bookingStatus) && (
                                                    <button
                                                        className="action-danger"
                                                        title={t("Cancel")}
                                                        onClick={() => cancel(b)}
                                                    >
                                                        <XCircle size={17} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {!filtered.length && (
                                    <tr>
                                        <td
                                            colSpan="9"
                                            className="empty-cell"
                                        >
                                            {t("No records found")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {show && (
                <Modal
                    title="Create Phone Booking"
                    onClose={() => setShow(false)}
                    wide
                >
                    <form
                        className="form-grid"
                        onSubmit={create}
                    >
                        <label>
                            {t("Customer")}
                            <select
                                name="customerId"
                                value={form.customerId}
                                onChange={update}
                                required
                            >
                                <option value="">--</option>

                                {customers.map(c => (
                                    <option
                                        key={c.userId}
                                        value={c.userId}
                                    >
                                        {c.fullName || c.username} · {c.phone}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            {t("Travel Date")}
                            <input
                                type="date"
                                name="travelDate"
                                min={new Date().toISOString().slice(0, 10)}
                                value={form.travelDate}
                                onChange={update}
                                required
                            />
                        </label>

                        <label>
                            {t("Direction")}
                            <select
                                name="direction"
                                value={form.direction}
                                onChange={update}
                            >
                                <option value="MANDALAY_TO_PYIN_OO_LWIN">
                                    {t("Mandalay to Pyin Oo Lwin")}
                                </option>

                                <option value="PYIN_OO_LWIN_TO_MANDALAY">
                                    {t("Pyin Oo Lwin to Mandalay")}
                                </option>
                            </select>
                        </label>

                        <label>
                            {t("Passengers")}
                            <select
                                name="passengerCount"
                                value={form.passengerCount}
                                onChange={update}
                            >
                                {[1, 2, 3, 4].map(x => (
                                    <option key={x}>{x}</option>
                                ))}
                            </select>
                        </label>

                        <label>
                            {t("Fare Type")}
                            <select
                                name="fareType"
                                value={form.fareType}
                                onChange={update}
                            >
                                <option value="WHOLE_CAR">
                                    {t("Whole Car")}
                                </option>

                                <option value="PER_PASSENGER">
                                    {t("Per Passenger")}
                                </option>
                            </select>
                        </label>

                        <label>
                            {t("Contact Name")}
                            <input
                                name="contactName"
                                value={form.contactName}
                                onChange={update}
                                required
                            />
                        </label>

                        <label>
                            {t("Contact Phone")}
                            <input
                                name="contactPhone"
                                value={form.contactPhone}
                                onChange={update}
                                required
                            />
                        </label>

                        <label>
                            {t("Pickup Address")}
                            <input
                                name="pickupAddress"
                                value={form.pickupAddress}
                                onChange={update}
                                required
                            />
                        </label>

                        <label>
                            {t("Dropoff Address")}
                            <input
                                name="dropoffAddress"
                                value={form.dropoffAddress}
                                onChange={update}
                                required
                            />
                        </label>

                        <label className="full-span">
                            Special Request
                            <textarea
                                name="specialRequest"
                                value={form.specialRequest}
                                onChange={update}
                            />
                        </label>

                        {message && (
                            <div className="inline-error full-span">
                                {message}
                            </div>
                        )}

                        <div className="modal-actions full-span">
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => setShow(false)}
                            >
                                {t("Cancel")}
                            </button>

                            <button
                                className="primary-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? t("Loading...")
                                    : t("Create Booking")}
                            </button>
                        </div>
                    </form>

                    <p className="form-note">
                        Phone bookings are created as PHONE + PAY_AT_GATE + PENDING according to the backend workflow.
                    </p>
                </Modal>
            )}
        </div>
    );
}