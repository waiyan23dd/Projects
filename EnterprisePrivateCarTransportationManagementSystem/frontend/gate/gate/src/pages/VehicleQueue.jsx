
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { selectGateData } from "../selectors";
import { useTranslation } from "react-i18next";
import {
    Plus,
    PhoneCall,
    ClipboardList,
    Trash2,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import axiosClient from "../api/axiosClient";
import { loadQueues } from "../reducers/vehicleQueueReducer";
import { loadVehicles } from "../reducers/vehiclesReducer";

import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";

// ==========================================
// LOCAL DATE
// ==========================================

// gets today's date in local timezone
const today = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// normalizes the api response into an array
const normalizeQueues = (response) => {
    const data = response?.data;

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.data)) {
        return data.data;
    }

    if (Array.isArray(data?.content)) {
        return data.content;
    }

    if (Array.isArray(data?.result)) {
        return data.result;
    }

    return [];
};

// ==========================================
// GATE DIRECTIONS
// ==========================================

const GATE_DIRECTIONS = {
    MANDALAY: "MANDALAY_TO_PYIN_OO_LWIN",
    PYIN_OO_LWIN: "PYIN_OO_LWIN_TO_MANDALAY"
};

const PAGE_SIZE = 10;

export default function VehicleQueue() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { t } = useTranslation();

    const { queues, vehicles } = useSelector(selectGateData);

    // ==========================================
    // STATES
    // ==========================================

    const [date, setDate] = useState(today());

    const [filterMode, setFilterMode] = useState("TODAY");

    const [gateLocation, setGateLocation] = useState("MANDALAY");

    const [show, setShow] = useState(false);

    const [vehicleId, setVehicleId] = useState("");

    const [loading, setLoading] = useState(false);

    const [allQueues, setAllQueues] = useState([]);

    const [allQueuesLoading, setAllQueuesLoading] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");

    const [currentPage, setCurrentPage] = useState(1);

    const direction = GATE_DIRECTIONS[gateLocation];

    // uses today's date when adding a queue from the all or today view
    const effectiveDate =
        filterMode === "DATE" ? date : today();

    // ==========================================
    // LOAD ALL QUEUES
    // ==========================================

    const loadAllQueues = async () => {

        try {

            setAllQueuesLoading(true);

            const response = await axiosClient.get(
                "/vehicle-queues/all"
            );

            setAllQueues(normalizeQueues(response));

        } catch (error) {

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("Unable to load all vehicle queues")
            );

            setAllQueues([]);

        } finally {

            setAllQueuesLoading(false);
        }
    };

    // ==========================================
    // REFRESH
    // ==========================================

    const refresh = () => {

        if (filterMode === "ALL") {

            loadAllQueues();

        } else if (filterMode === "TODAY") {

            dispatch(loadQueues(today()));

        } else {

            dispatch(loadQueues(date));
        }

        dispatch(loadVehicles());
    };

    useEffect(() => {

        refresh();

        setCurrentPage(1);

    }, [filterMode, date]);

    // ==========================================
    // SELECT QUEUE DATA
    // ==========================================

    const sourceQueues = useMemo(() => {

        if (filterMode === "ALL") {
            return allQueues;
        }

        return queues;

    }, [filterMode, allQueues, queues]);

    // ==========================================
    // FILTER QUEUES
    // ==========================================

    const gateQueues = useMemo(() => {

        let filtered = sourceQueues.filter(
            (q) => q.queueDirection === direction
        );

        // filters queues by today's date
        if (filterMode === "TODAY") {

            filtered = filtered.filter(
                (q) => q.queueDate === today()
            );

        }

        // filters queues by selected date
        else if (filterMode === "DATE") {

            filtered = filtered.filter(
                (q) => q.queueDate === date
            );
        }

        // searches queues by vehicle number
        if (searchTerm.trim()) {

            const keyword = searchTerm.trim().toLowerCase();

            filtered = filtered.filter((q) =>
                q.vehicle?.vehicleNumber
                    ?.toLowerCase()
                    .includes(keyword)
            );
        }

        // sorts queues by date and queue number
        return filtered.sort((a, b) => {

            if (a.queueDate !== b.queueDate) {

                return (b.queueDate || "").localeCompare(
                    a.queueDate || ""
                );
            }

            return (a.queueNumber || 0) - (b.queueNumber || 0);
        });

    }, [
        sourceQueues,
        direction,
        filterMode,
        date,
        searchTerm
    ]);

    // ==========================================
    // PAGINATION
    // ==========================================

    const totalPages = Math.max(
        1,
        Math.ceil(gateQueues.length / PAGE_SIZE)
    );

    const paginatedQueues = useMemo(() => {

        const startIndex = (currentPage - 1) * PAGE_SIZE;

        return gateQueues.slice(
            startIndex,
            startIndex + PAGE_SIZE
        );

    }, [gateQueues, currentPage]);

    useEffect(() => {

        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }

    }, [currentPage, totalPages]);

  

    // ==========================================
    // VEHICLES ALREADY IN AN ACTIVE QUEUE
    // ==========================================

    const queuedVehicleIds = useMemo(() => {

        return new Set(
            sourceQueues
                .filter((q) =>
                    q.queueDate === effectiveDate &&
                    ["WAITING", "CALLED"].includes(q.queueStatus)
                )
                .map((q) => q.vehicle?.vehicleId)
                .filter(Boolean)
        );

    }, [sourceQueues, effectiveDate]);

    // ==========================================
    // AVAILABLE VEHICLES ACCORDING TO GATE LOCATION
    // ==========================================

    const availableVehicles = useMemo(() => {

        return vehicles.filter((vehicle) =>
            vehicle.status === "AVAILABLE" &&
            vehicle.currentLocation?.trim().toUpperCase() === gateLocation &&
            !queuedVehicleIds.has(vehicle.vehicleId)
        );

    }, [vehicles, gateLocation, queuedVehicleIds]);

    // ==========================================
    // CLEAR SELECTED VEHICLE WHEN GATE OR DATE CHANGES
    // ==========================================

    useEffect(() => {

        setVehicleId("");

    }, [gateLocation, effectiveDate]);

console.log(
    "VEHICLE LOCATIONS:",
    vehicles.map((v) => ({
        vehicleId: v.vehicleId,
        vehicleNumber: v.vehicleNumber,
        status: v.status,
        currentLocation: v.currentLocation
    }))
);
    // ADD VEHICLE TO QUEUE
    // ==========================================

    const add = async (e) => {

        e.preventDefault();

        if (!vehicleId) {

            alert(t("Please select a vehicle."));

            return;
        }

        try {

            setLoading(true);

            await axiosClient.post("/vehicle-queues", {

                vehicle: {
                    vehicleId: Number(vehicleId)
                },

                queueDate: effectiveDate,

                queueDirection: direction
            });

            setShow(false);

            setVehicleId("");

            refresh();

        } catch (error) {

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("Unable to add vehicle")
            );

        } finally {

            setLoading(false);
        }
    };

    // ==========================================
    // CALL NEXT VEHICLE
    // ==========================================

    const callNext = async () => {

        if (filterMode === "ALL") {

            alert(
                t("Please select Today or a specific date to call the next vehicle.")
            );

            return;
        }

        try {

            setLoading(true);

            await axiosClient.put(
                "/vehicle-queues/call-next",
                null,
                {
                    params: {
                        queueDate: effectiveDate,
                        direction
                    }
                }
            );

            refresh();

        } catch (error) {

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("No waiting vehicles")
            );

        } finally {

            setLoading(false);
        }
    };

    // ==========================================
    // UPDATE QUEUE STATUS
    // ==========================================

    const update = async (queue, status) => {

        try {

            await axiosClient.patch(
                `/vehicle-queues/${queue.queueId}/status`,
                null,
                {
                    params: {
                        status
                    }
                }
            );

            refresh();

        } catch (error) {

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("Unable to update queue")
            );
        }
    };

    // ==========================================
    // REMOVE VEHICLE FROM QUEUE
    // ==========================================

    const remove = async (queue) => {

        if (!window.confirm(
            t("Remove this vehicle from queue?")
        )) {
            return;
        }

        try {

            await axiosClient.delete(
                `/vehicle-queues/${queue.queueId}`
            );

            refresh();

        } catch (error) {

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                t("Unable to remove queue entry")
            );
        }
    };

    // ==========================================
    // ASSIGN TRIP
    // ==========================================

    const assignTrip = (queue) => {

        navigate("/trips/create", {
            state: {
                vehicleQueue: queue
            }
        });
    };

    // ==========================================
    // RENDER
    // ==========================================

    return (

        <div>

            <PageHeader
                title={t("Vehicle Queue")}
                description={t("Daily vehicle queues by gate location")}
                onRefresh={refresh}
                action={
                    <button
                        className="primary-btn"
                        onClick={() => {
                            setVehicleId("");
                            refresh();
                            setShow(true);
                        }}
                    >
                        <Plus size={17} />
                        {t("Add to Queue")}
                    </button>
                }
            />

            {/* ======================================
                QUEUE CONTROLS
            ====================================== */}

            <div className="queue-control">

                <div className="gate-location-select">

                    <label>{t("Gate Location")}</label>

                    <select
                        value={gateLocation}
                        onChange={(e) => {
                            setGateLocation(e.target.value);
                            setCurrentPage(1);
                        }}
                    >
                        <option value="MANDALAY">
                            {t("Mandalay Gate")}
                        </option>

                        <option value="PYIN_OO_LWIN">
                            {t("Pyin Oo Lwin Gate")}
                        </option>
                    </select>

                </div>

                <button
                    className="secondary-btn"
                    onClick={callNext}
                    disabled={
                        loading ||
                        filterMode === "ALL" ||
                        !gateQueues.some(
                            (q) => q.queueStatus === "WAITING"
                        )
                    }
                >
                    <PhoneCall size={16} />
                    {t("Call Next Vehicle")}
                </button>

            </div>

            {/* ======================================
                GATE INFORMATION AND QUEUE FILTERS
            ====================================== */}

            <div
                className="panel queue-summary-panel"
                style={{
                    padding: "18px",
                    marginBottom: "16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "24px",
                    flexWrap: "wrap"
                }}
            >

                {/* left side: gate information */}
                <div
                    style={{
                        flex: "1",
                        minWidth: "260px"
                    }}
                >

                    <strong style={{ fontSize: "17px" }}>
                        {gateLocation === "MANDALAY"
                            ? t("Mandalay Gate")
                            : t("Pyin Oo Lwin Gate")}
                    </strong>

                    <div
                        style={{
                            marginTop: "6px",
                            color: "var(--muted)",
                            fontSize: "13px"
                        }}
                    >
                        {t(direction)}
                    </div>

                    <div
                        style={{
                            marginTop: "14px",
                            display: "flex",
                            gap: "22px",
                            flexWrap: "wrap",
                            fontSize: "14px"
                        }}
                    >

                        <span>
                            {t("Total")}:{" "}
                            <b>{gateQueues.length}</b>
                        </span>

                        <span>
                            {t("Waiting")}:{" "}
                            <b>
                                {
                                    gateQueues.filter(
                                        (q) => q.queueStatus === "WAITING"
                                    ).length
                                }
                            </b>
                        </span>

                        <span>
                            {t("Called")}:{" "}
                            <b>
                                {
                                    gateQueues.filter(
                                        (q) => q.queueStatus === "CALLED"
                                    ).length
                                }
                            </b>
                        </span>

                        <span>
                            {t("Departed")}:{" "}
                            <b>
                                {
                                    gateQueues.filter(
                                        (q) => q.queueStatus === "DEPARTED"
                                    ).length
                                }
                            </b>
                        </span>

                    </div>

                </div>

                {/* right side: queue filter and search */}
                <div
                    className="queue-summary-filters"
                    style={{
                        display: "flex",
                        alignItems: "flex-end",
                        justifyContent: "flex-end",
                        gap: "12px",
                        flexWrap: "wrap"
                    }}
                >

                    <label>
                        {t("Queue Filter")}

                        <select
                            value={filterMode}
                            onChange={(e) => {
                                setFilterMode(e.target.value);
                                setCurrentPage(1);
                            }}
                            style={{
                                minWidth: "145px"
                            }}
                        >
                            <option value="ALL">
                                {t("All Queues")}
                            </option>

                            <option value="TODAY">
                                {t("Today")}
                            </option>

                            <option value="DATE">
                                {t("Select Date")}
                            </option>
                        </select>
                    </label>

                    {filterMode === "DATE" && (

                        <label>
                            {t("Queue Date")}

                            <input
                                type="date"
                                value={date}
                                onChange={(e) => {
                                    setDate(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </label>

                    )}

                    <label>
                        {t("Search")}

                        <input
                            type="search"
                            placeholder={t("Search vehicle number...")}
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                            style={{
                                minWidth: "190px"
                            }}
                        />
                    </label>

                </div>

            </div>

            {/* ======================================
                QUEUE TABLE
            ====================================== */}

            <div className="panel">

                <div className="table-wrap">

                    <table>

                        <thead>

                            <tr>
                                
                                <th>{t("Queue Number")}</th>
                                <th>{t("Vehicle Number")}</th>
                                <th>{t("Queue Direction")}</th>
                                <th>{t("Queue Date")}</th>
                                <th>{t("Arrival Time")}</th>
                                <th>{t("Called Time")}</th>
                                <th>{t("Departure Time")}</th>
                                <th>{t("Status")}</th>
                                <th>{t("Actions")}</th>
                            </tr>

                        </thead>

                        <tbody>

                            {paginatedQueues.map((q) => (

                                <tr key={q.queueId}>

                                   

                                    <td>
                                        <b>#{q.queueNumber}</b>
                                    </td>

                                    <td>
                                        {q.vehicle?.vehicleNumber || "—"}
                                    </td>

                                    <td>
                                        {t(q.queueDirection)}
                                    </td>

                                     <td>
                                        {q.queueDate || "—"}
                                    </td>

                                    <td>
                                        {q.arrivalTime || "—"}
                                    </td>

                                    <td>
                                        {q.calledTime || "—"}
                                    </td>

                                    <td>
                                        {q.departureTime || "—"}
                                    </td>

                                    <td>
                                        <StatusBadge
                                            status={q.queueStatus}
                                        />
                                    </td>

                                    <td>

                                        <div className="row-actions">

                                            {/* shows the call button for waiting vehicles */}
                                            {q.queueStatus === "WAITING" && (

                                                <button
                                                    className="secondary-btn small-btn"
                                                    onClick={() =>
                                                        update(q, "CALLED")
                                                    }
                                                >
                                                    <PhoneCall size={14} />
                                                    {t("Call")}
                                                </button>

                                            )}

                                            {/* allows gate staff to assign a trip */}
                                            {q.queueStatus === "CALLED" && (

                                                <button
                                                    className="primary-btn small-btn"
                                                    onClick={() =>
                                                        assignTrip(q)
                                                    }
                                                >
                                                    <ClipboardList size={14} />
                                                    {t("Assign Trip")}
                                                </button>

                                            )}

                                            {/* allows gate staff to remove waiting or called vehicles */}
                                            {["WAITING", "CALLED"].includes(
                                                q.queueStatus
                                            ) && (

                                                <button
                                                    className="action-danger"
                                                    onClick={() => remove(q)}
                                                    title={t("Remove")}
                                                >
                                                    <Trash2 size={15} />
                                                </button>

                                            )}

                                            {/* displays the departed status */}
                                            {q.queueStatus === "DEPARTED" && (

                                                <span
                                                    className="text-muted"
                                                    style={{
                                                        fontSize: "12px"
                                                    }}
                                                >
                                                    {t("Trip Departed")}
                                                </span>

                                            )}

                                            {/* displays the cancelled status */}
                                            {q.queueStatus === "CANCELLED" && (

                                                <span
                                                    className="text-muted"
                                                    style={{
                                                        fontSize: "12px"
                                                    }}
                                                >
                                                    {t("Cancelled")}
                                                </span>

                                            )}

                                        </div>

                                    </td>

                                </tr>

                            ))}

                            {!paginatedQueues.length && (

                                <tr>

                                    <td
                                        colSpan="9"
                                        className="empty-cell"
                                    >
                                        {allQueuesLoading
                                            ? t("Loading...")
                                            : t("No vehicles in this gate queue")}
                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

                {/* ======================================
                    PAGINATION
                ====================================== */}

                {gateQueues.length > 0 && (

                    <div
                        className="pagination-container"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            padding: "16px",
                            flexWrap: "wrap"
                        }}
                    >

                        <span
                            style={{
                                color: "var(--muted)",
                                fontSize: "13px"
                            }}
                        >
                            {t("Showing")}{" "}
                            {(currentPage - 1) * PAGE_SIZE + 1}
                            {" - "}
                            {Math.min(
                                currentPage * PAGE_SIZE,
                                gateQueues.length
                            )}
                            {" "}
                            {t("of")} {gateQueues.length}
                        </span>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px"
                            }}
                        >

                            <button
                                className="secondary-btn small-btn"
                                onClick={() =>
                                    setCurrentPage((prev) =>
                                        Math.max(1, prev - 1)
                                    )
                                }
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft size={16} />
                                {t("Previous")}
                            </button>

                            <span
                                style={{
                                    fontSize: "13px",
                                    fontWeight: 600
                                }}
                            >
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                className="secondary-btn small-btn"
                                onClick={() =>
                                    setCurrentPage((prev) =>
                                        Math.min(totalPages, prev + 1)
                                    )
                                }
                                disabled={currentPage === totalPages}
                            >
                                {t("Next")}
                                <ChevronRight size={16} />
                            </button>

                        </div>

                    </div>

                )}

            </div>

            {/* ======================================
                ADD VEHICLE MODAL
            ====================================== */}

            {show && (

                <Modal
                    title={t("Add to Queue")}
                    onClose={() => setShow(false)}
                >

                    <form
                        className="form-grid one-col"
                        onSubmit={add}
                    >

                        <label>
                            {t("Gate Location")}

                            <input
                                value={
                                    gateLocation === "MANDALAY"
                                        ? t("Mandalay Gate")
                                        : t("Pyin Oo Lwin Gate")
                                }
                                disabled
                            />
                        </label>

                        <label>
                            {t("Vehicle Number")}

                            <select
                                value={vehicleId}
                                onChange={(e) =>
                                    setVehicleId(e.target.value)
                                }
                                required
                            >

                                <option value="">
                                    -- {t("Select Vehicle")} --
                                </option>

                                {availableVehicles.map((v) => (

                                    <option
                                        key={v.vehicleId}
                                        value={v.vehicleId}
                                    >
                                        {v.vehicleNumber}
                                        {" · "}
                                        {v.vehicleModel}
                                    </option>

                                ))}

                            </select>

                            {!availableVehicles.length && (

                                <small style={{ color: "var(--muted)" }}>
                                    {t("No available vehicles")}
                                </small>

                            )}

                        </label>

                        <label>
                            {t("Queue Direction")}

                            <input
                                value={t(direction)}
                                disabled
                            />
                        </label>

                        <label>
                            {t("Queue Date")}

                            <input
                                type="date"
                                value={effectiveDate}
                                disabled
                            />
                        </label>

                        <div className="modal-actions">

                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => setShow(false)}
                            >
                                {t("Cancel")}
                            </button>

                            <button
                                className="primary-btn"
                                disabled={
                                    loading ||
                                    !availableVehicles.length
                                }
                            >
                                {loading
                                    ? t("Adding...")
                                    : t("Add to Queue")}
                            </button>

                        </div>

                    </form>

                </Modal>

            )}

        </div>
    );
}
