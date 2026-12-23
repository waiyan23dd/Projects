
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import {
    Plus,
    Check,
    Eye,
    ArrowRightLeft,
    AlertTriangle,
    X,
} from "lucide-react";
import axiosClient from "../api/axiosClient";
import { loadTrips } from "../reducers/tripsReducer";
import { loadQueues } from "../reducers/vehicleQueueReducer";
import { loadBookings } from "../reducers/bookingsReducer";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";

const GATE_DIRECTIONS = {
    MANDALAY: "MANDALAY_TO_PYIN_OO_LWIN",
    PYIN_OO_LWIN: "PYIN_OO_LWIN_TO_MANDALAY",
};

const getLocalDate = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const normalizeDate = (value) => {
    if (!value) return "";

    if (Array.isArray(value)) {
        const [year, month, day] = value;

        if (year && month && day) {
            return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        }

        return "";
    }

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return "";
        return getLocalDate(value);
    }

    const dateString = String(value).trim();

    if (!dateString) return "";

    return dateString.split("T")[0].split(" ")[0];
};

const normalizeStatus = (value) =>
    String(value || "").trim().toUpperCase();

const normalizeDirection = (value) =>
    String(value || "").trim().toUpperCase();

const formatDateTime = (value) => {
    if (!value) return "—";

    return String(value).replace("T", " ").substring(0, 16);
};

/*
 * A booking is available only when it has no assigned Trip.
 *
 * Supports:
 * booking.trip.tripId
 * booking.tripId
 *
 * The backend may omit the Trip relationship from its JSON response.
 */
const isBookingUnassigned = (booking) => {
    if (!booking) return false;

    const assignedTripId =
        booking.trip?.tripId ??
        booking.tripId ??
        null;

    return !booking.trip && assignedTripId == null;
};

export default function Trips() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const gateData = useSelector(selectGateData);

    const trips = Array.isArray(gateData?.trips)
        ? gateData.trips
        : [];

    const queues = Array.isArray(gateData?.queues)
        ? gateData.queues
        : [];

    const bookings = Array.isArray(gateData?.bookings)
        ? gateData.bookings
        : [];

    const [show, setShow] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [selectedTrip, setSelectedTrip] = useState(null);

    const [gateLocation, setGateLocation] = useState("MANDALAY");

    const [queueId, setQueueId] = useState("");
    const [departure, setDeparture] = useState(
        `${getLocalDate()}T08:00`
    );

    const [bookingIds, setBookingIds] = useState([]);
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [processingBreakdownId, setProcessingBreakdownId] =
        useState(null);

    const direction = GATE_DIRECTIONS[gateLocation];

    // ==========================================
    // REFRESH DATA
    // ==========================================

    const refresh = useCallback(() => {
        dispatch(loadTrips());
        dispatch(loadQueues());
        dispatch(loadBookings());
    }, [dispatch]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    // ==========================================
    // SELECTED QUEUE
    // ==========================================

    const selectedQueue = useMemo(
        () =>
            queues.find(
                (queue) =>
                    String(queue.queueId) === String(queueId)
            ),
        [queues, queueId]
    );

    // ==========================================
    // ASSIGNED QUEUE IDS
    // ==========================================

    const assignedQueueIds = useMemo(
        () =>
            trips
                .filter(
                    (trip) =>
                        normalizeStatus(trip.tripStatus) !== "CANCELLED"
                )
                .map((trip) => trip.vehicleQueue?.queueId)
                .filter((id) => id != null)
                .map(String),
        [trips]
    );

    // ==========================================
    // AVAILABLE QUEUES
    // ==========================================

    const pendingQueues = useMemo(
        () =>
            queues.filter((queue) => {
                const isCalled =
                    normalizeStatus(queue.queueStatus) === "CALLED";

                const isNotAssigned =
                    !assignedQueueIds.includes(String(queue.queueId));

                const matchesDirection =
                    normalizeDirection(queue.queueDirection) === direction;

                return isCalled && isNotAssigned && matchesDirection;
            }),
        [queues, assignedQueueIds, direction]
    );

    // ==========================================
    // ELIGIBLE BOOKINGS
    // ==========================================

    const eligibleBookings = useMemo(() => {
        if (!selectedQueue) return [];

        const selectedQueueDate = normalizeDate(
            selectedQueue.queueDate
        );

        const selectedQueueDirection = normalizeDirection(
            selectedQueue.queueDirection
        );

        return bookings.filter((booking) => {
            const isConfirmed =
                normalizeStatus(booking.bookingStatus) === "CONFIRMED";

            const isUnassigned =
                isBookingUnassigned(booking);

            const matchesDirection =
                normalizeDirection(booking.direction) ===
                selectedQueueDirection;

            const matchesDate =
                normalizeDate(booking.travelDate) === selectedQueueDate;

            return (
                isConfirmed &&
                isUnassigned &&
                matchesDirection &&
                matchesDate
            );
        });
    }, [bookings, selectedQueue]);

    // ==========================================
    // SELECTED BOOKINGS
    // ==========================================

    const selectedBookings = useMemo(
        () =>
            eligibleBookings.filter((booking) =>
                bookingIds.includes(String(booking.bookingId))
            ),
        [eligibleBookings, bookingIds]
    );

    const totalPassengers = selectedBookings.reduce(
        (total, booking) =>
            total + Number(booking.passengerCount || 0),
        0
    );

    const hasPerPassengerFare = selectedBookings.some(
        (booking) =>
            normalizeStatus(booking.fareType) === "PER_PASSENGER"
    );

    const isPassengerCountValid =
        totalPassengers >= (hasPerPassengerFare ? 2 : 1) &&
        totalPassengers <= 4;

    // ==========================================
    // GET TRIP BOOKINGS
    // ==========================================

    const getTripBookings = (trip) => {
        if (!trip) return [];

        const tripId = Number(trip.tripId);

        const tripBookings = bookings.filter(
            (booking) =>
                Number(booking.trip?.tripId) === tripId ||
                Number(booking.tripId) === tripId
        );

        if (tripBookings.length > 0) {
            return tripBookings;
        }

        return Array.isArray(trip.bookings)
            ? trip.bookings
            : [];
    };

    // ==========================================
    // Get trip passenger count calculate total passenger on trip booking selection 
    // ==========================================

    const getTripPassengerCount = (trip) => {
        const tripBookings = getTripBookings(trip);

        if (tripBookings.length > 0) {
            return tripBookings.reduce(
                (total, booking) =>
                    total + Number(booking.passengerCount || 0),
                0
            );
        }

        return Number(trip?.totalPassengers || 0);
    };

    // ==========================================
    // TRIP DETAILS MODAL
    // ==========================================

   // ==========================================
// TRIP DETAILS MODAL
// ==========================================
const openTripDetails = async (trip) => {
    try {
        const response = await axiosClient.get(
            `/trips/${trip.tripId}`
        );

        console.log("FULL TRIP RESPONSE:", response.data);

        console.log(
            "VEHICLE:",
            response.data.vehicleQueue?.vehicle
        );

        console.log(
            "DRIVER:",
            response.data.vehicleQueue?.vehicle?.driver
        );

        console.log(
            "DRIVER USER:",
            response.data.vehicleQueue?.vehicle?.driver?.user
        );

        console.log(
            "DRIVER NAME:",
            response.data.vehicleQueue?.vehicle?.driver?.user?.fullName
        );

        setSelectedTrip(response.data);
        setShowDetails(true);

    } catch (error) {
        console.error("Get Trip Details Error:", error);
        console.error("Error Response:", error.response?.data);
    }
};
    const closeTripDetails = () => {
        setShowDetails(false);
        setSelectedTrip(null);
    };

    // ==========================================
    // TOGGLE BOOKING
    // ==========================================

    const toggleBooking = (booking, checked) => {
        const id = String(booking.bookingId);

        if (!checked) {
            setBookingIds((previous) =>
                previous.filter((item) => item !== id)
            );
            return;
        }

        if (bookingIds.includes(id)) return;

        const passengerCount = Number(
            booking.passengerCount || 0
        );

        if (totalPassengers + passengerCount > 4) {
            alert("Maximum vehicle capacity is 4 passengers.");
            return;
        }

        setBookingIds((previous) => [
            ...previous,
            id,
        ]);
    };

    // ==========================================
    // CHANGE GATE LOCATION
    // ==========================================

    const changeGateLocation = (location) => {
        setGateLocation(location);
        setQueueId("");
        setBookingIds([]);
        setDeparture(`${getLocalDate()}T08:00`);
    };

    // ==========================================
    // CHANGE QUEUE
    // ==========================================

    const handleQueueChange = (selectedId) => {
        setQueueId(selectedId);
        setBookingIds([]);

        const queue = queues.find(
            (item) =>
                String(item.queueId) === String(selectedId)
        );

        if (queue?.queueDate) {
            setDeparture(
                `${normalizeDate(queue.queueDate)}T08:00`
            );
        }
    };

    // ==========================================
    // OPEN CREATE MODAL
    // ==========================================

    const openCreateModal = () => {
        setQueueId("");
        setBookingIds([]);
        setNotes("");
        setDeparture(`${getLocalDate()}T08:00`);
        setShow(true);
    };

    // ==========================================
    // CLOSE CREATE MODAL
    // ==========================================

    const closeCreateModal = () => {
        if (submitting) return;

        setShow(false);
        setQueueId("");
        setBookingIds([]);
        setNotes("");
    };

    // ==========================================
    // CREATE TRIP
    // ==========================================

    const create = async (e) => {
        e.preventDefault();

        if (submitting) return;

        if (!queueId) {
            alert("Please select a vehicle queue.");
            return;
        }

        const queue = queues.find(
            (item) =>
                String(item.queueId) === String(queueId)
        );

        if (!queue) {
            alert("Selected vehicle queue was not found.");
            return;
        }

        if (normalizeStatus(queue.queueStatus) !== "CALLED") {
            alert("Vehicle must be called before creating a trip.");
            return;
        }

        if (
            normalizeDirection(queue.queueDirection) !== direction
        ) {
            alert("Selected queue does not match the gate direction.");
            return;
        }

        const queueDate = normalizeDate(queue.queueDate);
        const departureDate = normalizeDate(departure);

        if (!queueDate) {
            alert("Selected queue does not have a valid date.");
            return;
        }

        if (departureDate !== queueDate) {
            alert(
                `Departure date must match the queue date: ${queueDate}`
            );

            setDeparture(`${queueDate}T08:00`);
            return;
        }

        if (bookingIds.length === 0) {
            alert("Please manually select at least one booking.");
            return;
        }

        // Revalidate selected bookings before submitting.
        const currentEligibleBookings = bookings.filter(
            (booking) =>
                bookingIds.includes(String(booking.bookingId)) &&
                normalizeStatus(booking.bookingStatus) === "CONFIRMED" &&
                isBookingUnassigned(booking) &&
                normalizeDirection(booking.direction) ===
                normalizeDirection(queue.queueDirection) &&
                normalizeDate(booking.travelDate) === queueDate
        );

        if (
            currentEligibleBookings.length !== bookingIds.length
        ) {
            alert(
                `Selected bookings must be confirmed, unassigned, and match the queue direction and date (${queueDate}). Please refresh and review your selections.`
            );
            return;
        }

        const passengerCount = currentEligibleBookings.reduce(
            (total, booking) =>
                total + Number(booking.passengerCount || 0),
            0
        );

        const hasPerPassenger = currentEligibleBookings.some(
            (booking) =>
                normalizeStatus(booking.fareType) === "PER_PASSENGER"
        );

        if (passengerCount > 4) {
            alert("Maximum vehicle capacity is 4 passengers.");
            return;
        }

        if (passengerCount < 1) {
            alert("At least one passenger is required.");
            return;
        }

        if (hasPerPassenger && passengerCount < 2) {
            alert(
                "PER_PASSENGER fare requires at least 2 passengers in total."
            );
            return;
        }

        try {
            setSubmitting(true);

            const payload = {
                vehicleQueue: {
                    queueId: Number(queueId),
                },
                scheduledDepartureTime: departure,
                bookings: currentEligibleBookings.map((booking) => ({
                    bookingId: Number(booking.bookingId),
                })),
                notes: notes.trim(),
            };

            await axiosClient.post("/trips", payload);

            alert("Trip created successfully.");

            setShow(false);
            setQueueId("");
            setBookingIds([]);
            setNotes("");
            setDeparture(`${getLocalDate()}T08:00`);

            refresh();
        } catch (error) {
            console.error("Create Trip Error:", error);
            console.error("Response:", error.response?.data);

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.response?.data?.msg ||
                "Unable to create trip."
            );
        } finally {
            setSubmitting(false);
        }
    };

    // ==========================================
    // NORMAL TRIP ACTIONS
    // ==========================================

    const act = async (id, action) => {
        if (
            action === "cancel" &&
            !window.confirm("Cancel this trip?")
        ) {
            return;
        }

        try {
            await axiosClient.put(`/trips/${id}/${action}`);
            refresh();
        } catch (error) {
            console.error("Trip Action Error:", error);

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Unable to update trip."
            );
        }
    };

    // ==========================================
    // REASSIGN AFTER VEHICLE BREAKDOWN
    // ==========================================

    const handleBreakdown = async (trip) => {
        if (!trip?.tripId || processingBreakdownId !== null) {
            return;
        }

        const confirmed = window.confirm(
            `Report vehicle breakdown for TR-${trip.tripId}?\n\n` +
            "Only bookings assigned to this trip will be reassigned " +
            "to a new eligible vehicle queue.\n\n" +
            "Bookings belonging to other trips will NOT be affected.\n\n" +
            "The broken vehicle will be marked as MAINTENANCE, " +
            "and the original trip will be marked as INTERRUPTED.\n\n" +
            "This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            setProcessingBreakdownId(trip.tripId);

            await axiosClient.put(
                `/trips/${trip.tripId}/reassign-after-breakdown`
            );

            closeTripDetails();

            await Promise.all([
                dispatch(loadTrips()),
                dispatch(loadQueues()),
                dispatch(loadBookings())
            ]);

            alert(
                "Vehicle breakdown reported successfully.\n\n" +
                "Only bookings from the affected trip have been reassigned."
            );
        } catch (error) {
            console.error("Reassignment Error:", error);
            console.error("Response:", error.response?.data);

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.response?.data?.msg ||
                "Unable to reassign bookings."
            );
        } finally {
            setProcessingBreakdownId(null);
        }
    };

    // ==========================================
    // FILTER TRIPS BY GATE DIRECTION
    // ==========================================

    const filteredTrips = trips.filter(
        (trip) =>
            normalizeDirection(
                trip.vehicleQueue?.queueDirection
            ) === direction
    );

    const detailBookings = selectedTrip
        ? getTripBookings(selectedTrip)
        : [];

    // ==========================================
    // CHECK BREAKDOWN ELIGIBILITY
    // ==========================================

    const canReassign = (trip) => {
        const tripStatus = normalizeStatus(trip?.tripStatus);
        const queueStatus = normalizeStatus(trip?.vehicleQueue?.queueStatus);

        return (
            (tripStatus === "PENDING" && queueStatus === "CALLED") ||
            (tripStatus === "IN_PROGRESS" && queueStatus === "DEPARTED")
        );
    };

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <div>
            <PageHeader
                title="Trip Management"
                description="Assign confirmed bookings to a called vehicle queue"
                onRefresh={refresh}
                action={
                    <button
                        className="primary-btn"
                        onClick={openCreateModal}
                    >
                        <Plus size={17} />
                        {t("Create Trip")}
                    </button>
                }
            />

            {/* Gate Location Filter */}
            <div
                className="panel "
                style={{
                    padding: "15px",
                    marginBottom: "16px",
                }}
            >
                <label>
                    <strong>{t("Gate Location")}</strong>

                    <select
                        value={gateLocation}
                        onChange={(e) =>
                            changeGateLocation(e.target.value)
                        }
                        style={{
                            maxWidth: "300px",
                            marginTop: "8px",
                        }}
                    >
                        <option value="MANDALAY">
                            Mandalay Gate
                        </option>

                        <option value="PYIN_OO_LWIN">
                            Pyin Oo Lwin Gate
                        </option>
                    </select>
                </label>

                <div
                    style={{
                        marginTop: "8px",
                        fontSize: "13px",
                        color: "var(--muted)",
                    }}
                >
                    {t("Direction")}: {t(direction)}
                </div>
            </div>

            {/* Trips Table */}
            <div className="panel">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Trip #</th>
                                <th>{t("Vehicle Number")}</th>
                                <th>{t("Route")}</th>
                                <th>{t("Scheduled Departure")}</th>
                                <th>{t("Passengers")}</th>
                                <th>{t("Trip Status")}</th>
                                <th>{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredTrips.map((trip) => {
                                const queue = trip.vehicleQueue;

                                const isProcessing =
                                    processingBreakdownId === trip.tripId;

                                return (
                                    <tr key={trip.tripId}>
                                        <td>
                                            <b>TR-{trip.tripId}</b>
                                        </td>

                                        <td>
                                            {queue?.vehicle?.vehicleNumber || "—"}
                                        </td>

                                        <td>
                                            {t(queue?.queueDirection || "—")}
                                        </td>

                                        <td>
                                            {formatDateTime(
                                                trip.scheduledDepartureTime
                                            )}
                                        </td>

                                        <td>
                                            <strong>
                                                {getTripPassengerCount(trip)}
                                            </strong>{" "}
                                            / 4 pax
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={trip.tripStatus}
                                            />
                                        </td>

                                        <td>
                                            <div
                                                className="row-actions"
                                                style={{
                                                    display: "flex",
                                                    gap: "6px",
                                                    flexWrap: "wrap",
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    className="secondary-btn small-btn"
                                                    onClick={() =>
                                                        openTripDetails(trip)
                                                    }
                                                    style={{
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: "5px",
                                                    }}
                                                >
                                                    <Eye size={15} />
                                                    {t("View Details")}
                                                </button>

                                                {normalizeStatus(trip.tripStatus) ===
                                                    "PENDING" && (
                                                        <>
                                                            <button
                                                                className="secondary-btn small-btn"
                                                                onClick={() =>
                                                                    act(
                                                                        trip.tripId,
                                                                        "start"
                                                                    )
                                                                }
                                                            >
                                                                {t("Start Trip")}
                                                            </button>

                                                            <button
                                                                className="action-danger"
                                                                onClick={() =>
                                                                    act(
                                                                        trip.tripId,
                                                                        "cancel"
                                                                    )
                                                                }
                                                                title="Cancel Trip"
                                                            >
                                                                ×
                                                            </button>
                                                        </>
                                                    )}

                                                {normalizeStatus(trip.tripStatus) ===
                                                    "IN_PROGRESS" && (
                                                        <button
                                                            className="primary-btn small-btn"
                                                            onClick={() =>
                                                                act(
                                                                    trip.tripId,
                                                                    "complete"
                                                                )
                                                            }
                                                        >
                                                            {t("Complete Trip")}
                                                        </button>
                                                    )}

                                                {canReassign(trip) && (
                                                    <button
                                                        type="button"
                                                        className="action-danger small-btn"
                                                        onClick={() =>
                                                            handleBreakdown(trip)
                                                        }
                                                        disabled={
                                                            processingBreakdownId !== null
                                                        }
                                                        style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "5px",
                                                            whiteSpace: "nowrap",
                                                        }}
                                                    >
                                                        <ArrowRightLeft size={15} />

                                                        {isProcessing
                                                            ? t("Reassigning...")
                                                            : t("Reassign")}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}

                            {filteredTrips.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="7"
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

            {/* View Trip Details Modal */}
            {showDetails && selectedTrip && (
                <Modal
                    title={`Trip Details - TR-${selectedTrip.tripId}`}
                    onClose={closeTripDetails}
                    wide
                >
                    <div className="trip-detail-content">
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "12px",
                                flexWrap: "wrap",
                                marginBottom: "18px",
                            }}
                        >
                            <h3 style={{ margin: 0 }}>
                                TR-{selectedTrip.tripId}
                            </h3>

                            <StatusBadge
                                status={selectedTrip.tripStatus}
                            />
                        </div>

                        <div
                            className="form-grid"
                            style={{ marginBottom: "20px" }}
                        >
                            <div>
                                <small>{t("Vehicle Number")}</small>
                                <strong style={{ display: "block" }}>
                                    {selectedTrip.vehicleQueue?.vehicle
                                        ?.vehicleNumber || "—"}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Queue Number")}</small>
                                <strong style={{ display: "block" }}>
                                    {selectedTrip.vehicleQueue?.queueNumber != null
                                        ? `#${selectedTrip.vehicleQueue.queueNumber}`
                                        : "—"}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Route")}</small>
                                <strong style={{ display: "block" }}>
                                    {t(
                                        selectedTrip.vehicleQueue
                                            ?.queueDirection || "—"
                                    )}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Queue Date")}</small>
                                <strong style={{ display: "block" }}>
                                    {normalizeDate(
                                        selectedTrip.vehicleQueue?.queueDate
                                    ) || "—"}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Driver")}</small>
                                <strong style={{ display: "block" }}>
                                    {selectedTrip.driver?.user?.fullName ||
                                        selectedTrip.driver?.fullName ||
                                        selectedTrip.vehicleQueue?.vehicle
                                            ?.driver?.user?.fullName ||
                                        "—"}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Scheduled Departure")}</small>
                                <strong style={{ display: "block" }}>
                                    {formatDateTime(
                                        selectedTrip.scheduledDepartureTime
                                    )}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Actual Departure")}</small>
                                <strong style={{ display: "block" }}>
                                    {formatDateTime(
                                        selectedTrip.actualDepartureTime
                                    )}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Actual Arrival")}</small>
                                <strong style={{ display: "block" }}>
                                    {formatDateTime(
                                        selectedTrip.actualArrivalTime
                                    )}
                                </strong>
                            </div>

                            <div>
                                <small>{t("Total Passengers")}</small>
                                <strong style={{ display: "block" }}>
                                    {getTripPassengerCount(selectedTrip)} / 4
                                </strong>
                            </div>
                        </div>

                        <div style={{ marginBottom: "20px" }}>
                            <strong>{t("Notes")}</strong>

                            <p
                                style={{
                                    marginTop: "6px",
                                    color: "var(--muted)",
                                    whiteSpace: "pre-wrap",
                                }}
                            >
                                {selectedTrip.notes || "No notes"}
                            </p>
                        </div>

                        {/* Assigned Bookings */}
                        <div>
                            <h4 style={{ marginBottom: "12px" }}>
                                {t("Assigned Bookings")} (
                                {detailBookings.length})
                            </h4>

                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>{t("Booking Number")}</th>
                                            <th>{t("Customer")}</th>
                                            <th>{t("Travel Date")}</th>
                                            <th>{t("Passengers")}</th>
                                            <th>{t("Fare Type")}</th>
                                            <th>{t("Booking Status")}</th>
                                            <th>{t("Payment Status")}</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {detailBookings.map((booking) => (
                                            <tr key={booking.bookingId}>
                                                <td>
                                                    <strong>
                                                        {booking.bookingNumber ||
                                                            `BK-${booking.bookingId}`}
                                                    </strong>
                                                </td>

                                                <td>
                                                    {booking.contact?.contactName ||
                                                        booking.customer?.fullName ||
                                                        "—"}
                                                </td>

                                                <td>
                                                    {normalizeDate(
                                                        booking.travelDate
                                                    ) || "—"}
                                                </td>

                                                <td>
                                                    {booking.passengerCount || 0}
                                                </td>

                                                <td>
                                                    {booking.fareType || "—"}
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
                                            </tr>
                                        ))}

                                        {detailBookings.length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan="7"
                                                    className="empty-cell"
                                                >
                                                    {t("No bookings assigned to this trip")}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div
                            className="modal-actions"
                            style={{ marginTop: "20px" }}
                        >
                            {canReassign(selectedTrip) && (
                                <button
                                    type="button"
                                    className="action-danger small-btn"
                                    disabled={
                                        processingBreakdownId !== null
                                    }
                                    onClick={() =>
                                        handleBreakdown(selectedTrip)
                                    }
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                    }}
                                >
                                    <AlertTriangle size={16} />
                                    {t("Reassign Bookings")}
                                </button>
                            )}

                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={closeTripDetails}
                            >
                                <X size={15} />
                                {t("Close")}
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Create Trip Modal */}
            {show && (
                <Modal
                    title="Create Trip"
                    onClose={closeCreateModal}
                    wide
                >
                    <form
                        className="form-grid"
                        onSubmit={create}
                    >
                        <label>
                            {t("Gate Location")}

                            <select
                                value={gateLocation}
                                onChange={(e) =>
                                    changeGateLocation(e.target.value)
                                }
                            >
                                <option value="MANDALAY">
                                    Mandalay Gate
                                </option>

                                <option value="PYIN_OO_LWIN">
                                    Pyin Oo Lwin Gate
                                </option>
                            </select>
                        </label>

                        <label>
                            {t("Select Queue")}

                            <select
                                value={queueId}
                                onChange={(e) =>
                                    handleQueueChange(e.target.value)
                                }
                                required
                            >
                                <option value="">
                                    -- Select Queue --
                                </option>

                                {pendingQueues.map((queue) => (
                                    <option
                                        key={queue.queueId}
                                        value={queue.queueId}
                                    >
                                        #{queue.queueNumber} ·{" "}
                                        {queue.vehicle?.vehicleNumber || "Vehicle"} ·{" "}
                                        {t(queue.queueDirection)} ·{" "}
                                        {normalizeDate(queue.queueDate)}
                                    </option>
                                ))}
                            </select>

                            {pendingQueues.length === 0 && (
                                <small style={{ color: "var(--muted)" }}>
                                    No called and unassigned queues are available
                                    for this direction.
                                </small>
                            )}
                        </label>

                        <label>
                            {t("Scheduled Departure")}

                            <input
                                type="datetime-local"
                                value={departure}
                                min={
                                    selectedQueue?.queueDate
                                        ? `${normalizeDate(selectedQueue.queueDate)}T00:00`
                                        : undefined
                                }
                                max={
                                    selectedQueue?.queueDate
                                        ? `${normalizeDate(selectedQueue.queueDate)}T23:59`
                                        : undefined
                                }
                                onChange={(e) =>
                                    setDeparture(e.target.value)
                                }
                                required
                            />
                        </label>

                        {/* Manual Booking Selection */}
                        <div className="full-span">
                            <div className="booking-select-header">
                                <label>
                                    {t("Select Bookings")}
                                </label>

                                <span className="booking-count">
                                    {bookingIds.length} {t("selected")}
                                </span>
                            </div>

                            <div className="booking-select-list">
                                {!selectedQueue ? (
                                    <div className="booking-empty">
                                        <strong>
                                            Please select a vehicle queue first.
                                        </strong>

                                        <br />

                                        Available bookings will appear according
                                        to the selected queue date.
                                    </div>
                                ) : eligibleBookings.length === 0 ? (
                                    <div className="booking-empty">
                                        <strong>
                                            No confirmed unassigned bookings available for this queue.
                                        </strong>

                                        <br />

                                        Queue Date:{" "}
                                        {normalizeDate(selectedQueue.queueDate)}

                                        <br />

                                        Direction:{" "}
                                        {t(selectedQueue.queueDirection)}
                                    </div>
                                ) : (
                                    eligibleBookings.map((booking) => {
                                        const checked = bookingIds.includes(
                                            String(booking.bookingId)
                                        );

                                        return (
                                            <label
                                                key={booking.bookingId}
                                                className={`booking-checkbox-card ${checked ? "selected" : ""
                                                    }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) =>
                                                        toggleBooking(
                                                            booking,
                                                            e.target.checked
                                                        )
                                                    }
                                                />

                                                <span className="booking-check-icon">
                                                    {checked && (
                                                        <Check size={14} />
                                                    )}
                                                </span>

                                                <span className="booking-info">
                                                    <strong>
                                                        {booking.bookingNumber}
                                                    </strong>

                                                    <small>
                                                        {booking.contact?.contactName ||
                                                            booking.customer?.fullName ||
                                                            "Customer"}
                                                    </small>

                                                    <small>
                                                        {normalizeDate(
                                                            booking.travelDate
                                                        )}{" "}
                                                        · {t(booking.direction)}
                                                    </small>

                                                    <small>
                                                        {t(booking.fareType || "—")}
                                                    </small>
                                                </span>

                                                <span className="booking-passengers">
                                                    {booking.passengerCount} pax
                                                </span>
                                            </label>
                                        );
                                    })
                                )}
                            </div>

                            <div className="booking-selection-summary">
                                <span>
                                    Available Bookings:{" "}
                                    <strong>
                                        {eligibleBookings.length}
                                    </strong>
                                </span>

                                <span>
                                    Selected Bookings:{" "}
                                    <strong>
                                        {selectedBookings.length}
                                    </strong>
                                </span>

                                <span>
                                    Total Passengers:{" "}
                                    <strong>
                                        {totalPassengers} / 4
                                    </strong>
                                </span>
                            </div>

                            {hasPerPassengerFare && totalPassengers < 2 && (
                                <small
                                    style={{
                                        display: "block",
                                        marginTop: "8px",
                                        color: "var(--red)",
                                    }}
                                >
                                    PER_PASSENGER fare requires at least 2
                                    passengers in total.
                                </small>
                            )}

                            {selectedQueue && (
                                <small
                                    style={{
                                        display: "block",
                                        marginTop: "8px",
                                        color: "var(--muted)",
                                    }}
                                >
                                    Showing confirmed, unassigned bookings for
                                    queue date:{" "}
                                    {normalizeDate(selectedQueue.queueDate)}
                                </small>
                            )}
                        </div>

                        <label className="full-span">
                            Notes

                            <textarea
                                value={notes}
                                onChange={(e) =>
                                    setNotes(e.target.value)
                                }
                            />
                        </label>

                        <div className="modal-actions full-span">
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={closeCreateModal}
                                disabled={submitting}
                            >
                                {t("Cancel")}
                            </button>

                            <button
                                type="submit"
                                className="primary-btn"
                                disabled={
                                    submitting ||
                                    !queueId ||
                                    !selectedQueue ||
                                    eligibleBookings.length === 0 ||
                                    bookingIds.length === 0 ||
                                    !isPassengerCountValid
                                }
                            >
                                {submitting
                                    ? t("Creating...")
                                    : t("Create Trip")}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}
