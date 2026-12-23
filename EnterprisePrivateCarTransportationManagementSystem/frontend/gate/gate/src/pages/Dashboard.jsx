import { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import {
    ClipboardList,
    CreditCard,
    Users,
    CarFront,
    Route,
    Clock,
    TrendingUp,
    Wallet,
    ChartNoAxesCombined,
    Activity
} from "lucide-react";

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend
} from "recharts";

import PageHeader from "../components/PageHeader";
import LoadingState from "../components/LoadingState";
import StatusBadge from "../components/StatusBadge";

import { selectDashboardData } from "../selectors";

import { loadBookings } from "../reducers/bookingsReducer";
import { loadDrivers } from "../reducers/driversReducer";
import { loadVehicles } from "../reducers/vehiclesReducer";
import { loadTrips } from "../reducers/tripsReducer";
import { loadPayments } from "../reducers/paymentsReducer";
import { loadQueues } from "../reducers/vehicleQueueReducer";

import "../assets/css/Dashboard.css";


/* =========================================
   HELPERS
========================================= */

const money = (value) =>
    `${Number(value || 0).toLocaleString()} MMK`;


const CHART_COLORS = [
    "#218653",
    "#f28c28",
    "#4285f4",
    "#8b5cf6",
    "#e05252",
    "#14b8a6"
];


// Get local date instead of UTC date
const getLocalDateKey = (date = new Date()) => {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


// Extract date from LocalDate or LocalDateTime
const getDateKey = (value) => {

    if (!value) return null;

    return String(value).slice(0, 10);
};


// Last 7 days
const getLastSevenDays = () => {

    const dates = [];

    for (let i = 6; i >= 0; i--) {

        const date = new Date();

        date.setDate(date.getDate() - i);

        dates.push({

            date: getLocalDateKey(date),

            label: date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric"
            })

        });

    }

    return dates;
};


// Chart tooltip styling
const tooltipStyle = {

    backgroundColor: "var(--surface)",

    border: "1px solid var(--line)",

    borderRadius: "10px",

    padding: "10px 14px",

    color: "var(--ink)",

    boxShadow: "0 4px 15px rgba(0,0,0,0.06)"

};


/* =========================================
   DASHBOARD COMPONENT
========================================= */

export default function Dashboard() {

    const dispatch = useDispatch();

    const { t } = useTranslation();


    /* =====================================
       REDUX DATA
    ===================================== */

    const {
        bookings,
        drivers,
        vehicles,
        trips,
        payments,
        queues,
        loading,
        error
    } = useSelector(selectDashboardData);


    const today = getLocalDateKey();


    /* =====================================
       REFRESH DATA
    ===================================== */

    const refresh = useCallback(() => {

        dispatch(loadBookings());

        dispatch(loadDrivers());

        dispatch(loadVehicles());

        dispatch(loadTrips());

        dispatch(loadPayments());

        dispatch(loadQueues(today));

    }, [dispatch, today]);


    useEffect(() => {

        refresh();

    }, [refresh]);


    /* =====================================
       STATISTICS
    ===================================== */

    const pendingPayments = payments.filter(
        (payment) =>
            payment.paymentStatus === "PENDING"
    );


    const revenue = payments

        .filter(
            (payment) =>
                payment.paymentStatus === "COMPLETED"
        )

        .reduce(
            (total, payment) =>
                total + Number(payment.amount || 0),
            0
        );


    const cards = [

        [
            ClipboardList,
            "Total Bookings",
            bookings.length,
            "green"
        ],

        [
            Clock,
            "Pending Bookings",

            bookings.filter(
                (booking) =>
                    booking.bookingStatus === "PENDING"
            ).length,

            "orange"
        ],

        [
            CreditCard,
            "Pending Payments",
            pendingPayments.length,
            "blue"
        ],

        [
            Users,
            "Active Drivers",

            drivers.filter(
                (driver) =>
                    ["AVAILABLE", "ASSIGNED"].includes(driver.status)
            ).length,

            "purple"
        ],

        [
            CarFront,
            "Available Vehicles",

            vehicles.filter(
                (vehicle) =>
                    vehicle.status === "AVAILABLE"
            ).length,

            "green"
        ],

        [
            Route,
            "Today's Trips",

            trips.filter(
                (trip) =>
                    getDateKey(trip.scheduledDepartureTime) === today
            ).length,

            "blue"
        ]

    ];


    /* =====================================
        BOOKING TRENDS
    ===================================== */

    const bookingTrendData = useMemo(() => {

        return getLastSevenDays().map((day) => {

            const count = bookings.filter(
                (booking) =>

                    getDateKey(booking.travelDate) === day.date &&

                    booking.bookingStatus !== "CANCELLED"

            ).length;


            return {

                date: day.label,

                bookings: count

            };

        });

    }, [bookings]);


    /* =====================================
        REVENUE OVERVIEW
    ===================================== */

    const revenueTrendData = useMemo(() => {

        return getLastSevenDays().map((day) => {

            const dailyRevenue = payments

                .filter((payment) => {

                    const paymentDate =
                        payment.paymentDate || payment.createdAt;

                    return (

                        payment.paymentStatus === "COMPLETED" &&

                        getDateKey(paymentDate) === day.date

                    );

                })

                .reduce(

                    (total, payment) =>

                        total + Number(payment.amount || 0),

                    0

                );


            return {

                date: day.label,

                revenue: dailyRevenue

            };

        });

    }, [payments]);


    /* =====================================
        BOOKING STATUS
    ===================================== */

    const bookingStatusData = useMemo(() => {

        const statuses = [

            "PENDING",

            "CONFIRMED",

            "COMPLETED",

            "CANCELLED"

        ];


        return statuses

            .map((status) => ({

                name: status,

                value: bookings.filter(

                    (booking) =>
                        booking.bookingStatus === status

                ).length

            }))

            .filter((item) => item.value > 0);

    }, [bookings]);


    /* =====================================
       CHART 4: TRIP PERFORMANCE
    ===================================== */

    const tripStatusData = useMemo(() => {

        const statuses = [

            "SCHEDULED",

            "PENDING",

            "IN_PROGRESS",

            "COMPLETED",

            "CANCELLED",

            "INTERRUPTED"

        ];


        return statuses.map((status) => ({

            name: status,

            trips: trips.filter(

                (trip) =>
                    trip.tripStatus === status

            ).length

        }));

    }, [trips]);


    /* =====================================
       CHART 5: TRAVEL DIRECTION
    ===================================== */

    const directionData = useMemo(() => {

        const directions = [

            {
                name: "MANDALAY_TO_PYIN_OO_LWIN",
                label: "Mandalay to Pyin Oo Lwin"
            },

            {
                name: "PYIN_OO_LWIN_TO_MANDALAY",
                label: "Pyin Oo Lwin to Mandalay"
            }

        ];


        return directions.map((direction) => ({

            name: direction.label,

            bookings: bookings.filter(

                (booking) =>

                    booking.direction === direction.name &&

                    booking.bookingStatus !== "CANCELLED"

            ).length

        }));

    }, [bookings]);


   


    /* =====================================
       LOADING STATE
    ===================================== */

    if (loading && bookings.length === 0) {

        return <LoadingState error={error} />;

    }


    /* =====================================
       RENDER
    ===================================== */

    return (

        <div className="dashboard-page">

            {/* =================================
                PAGE HEADER
            ================================= */}

            <PageHeader

                title={t("Dashboard")}

                description={t("Overview")}

                onRefresh={refresh}

            />


            {/* =================================
                STATISTICS CARDS
            ================================= */}

            <div className="stats-grid">

                {cards.map(([Icon, label, value, color]) => (

                    <div className="stat-card" key={label}>

                        <div className={`stat-icon ${color}`}>

                            <Icon size={21} />

                        </div>

                        <div>

                            <span>{t(label)}</span>

                            <strong>{value}</strong>

                        </div>

                    </div>

                ))}

            </div>


            {/* =================================
                ANALYTICS SECTION
            ================================= */}

            <div className="dashboard-analytics">


                {/* =================================
                    1. BOOKING TRENDS
                ================================= */}

                <section className="panel analytics-panel">

                    <div className="analytics-heading">

                        <div>

                            <div className="analytics-title">

                                <div className="analytics-icon green">

                                    <TrendingUp size={19} />

                                </div>

                                <h2>{t("Booking Trends")}</h2>

                            </div>

                            <p>
                                {t("Bookings over the last 7 days")}
                            </p>

                        </div>

                        <span className="analytics-period">

                            {t("Last 7 Days")}

                        </span>

                    </div>


                    <div className="chart-container">

                        {bookingTrendData.some(
                            (item) => item.bookings > 0
                        ) ? (

                            <ResponsiveContainer width="100%" height="100%">

                                <AreaChart data={bookingTrendData}>

                                    <defs>

                                        <linearGradient
                                            id="bookingGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >

                                            <stop
                                                offset="0%"
                                                stopColor="#218653"
                                                stopOpacity={0.25}
                                            />

                                            <stop
                                                offset="95%"
                                                stopColor="#218653"
                                                stopOpacity={0.02}
                                            />

                                        </linearGradient>

                                    </defs>


                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="var(--line)"
                                    />


                                    <XAxis

                                        dataKey="date"

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                    />


                                    <YAxis

                                        allowDecimals={false}

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                    />


                                    <Tooltip

                                        contentStyle={tooltipStyle}

                                    />


                                    <Area

                                        type="monotone"

                                        dataKey="bookings"

                                        name={t("Bookings")}

                                        stroke="#218653"

                                        strokeWidth={3}

                                        fill="url(#bookingGradient)"

                                        activeDot={{ r: 6 }}

                                    />

                                </AreaChart>

                            </ResponsiveContainer>

                        ) : (

                            <div className="chart-empty">

                                <Activity size={30} />

                                <span>{t("No booking data available")}</span>

                            </div>

                        )}

                    </div>

                </section>


                {/* =================================
                    2. REVENUE OVERVIEW
                ================================= */}

                <section className="panel analytics-panel">

                    <div className="analytics-heading">

                        <div>

                            <div className="analytics-title">

                                <div className="analytics-icon orange">

                                    <Wallet size={19} />

                                </div>

                                <h2>{t("Revenue Overview")}</h2>

                            </div>

                            <p>
                                {t("Completed payment revenue over 7 days")}
                            </p>

                        </div>

                        <span className="analytics-period">

                            MMK

                        </span>

                    </div>


                    <div className="chart-container">

                        {revenueTrendData.some(
                            (item) => item.revenue > 0
                        ) ? (

                            <ResponsiveContainer width="100%" height="100%">

                                <AreaChart data={revenueTrendData}>

                                    <defs>

                                        <linearGradient
                                            id="revenueGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >

                                            <stop
                                                offset="0%"
                                                stopColor="#f28c28"
                                                stopOpacity={0.25}
                                            />

                                            <stop
                                                offset="95%"
                                                stopColor="#f28c28"
                                                stopOpacity={0.02}
                                            />

                                        </linearGradient>

                                    </defs>


                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="var(--line)"
                                    />


                                    <XAxis

                                        dataKey="date"

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                    />


                                    <YAxis

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                        tickFormatter={(value) => {

                                            if (value >= 1000000) {

                                                return `${(value / 1000000).toFixed(1)}M`;

                                            }

                                            if (value >= 1000) {

                                                return `${(value / 1000).toFixed(0)}K`;

                                            }

                                            return value;

                                        }}

                                    />


                                    <Tooltip

                                        formatter={(value) => money(value)}

                                        contentStyle={tooltipStyle}

                                    />


                                    <Area

                                        type="monotone"

                                        dataKey="revenue"

                                        name={t("Revenue")}

                                        stroke="#f28c28"

                                        strokeWidth={3}

                                        fill="url(#revenueGradient)"

                                        activeDot={{ r: 6 }}

                                    />

                                </AreaChart>

                            </ResponsiveContainer>

                        ) : (

                            <div className="chart-empty">

                                <Wallet size={30} />

                                <span>{t("No revenue data available")}</span>

                            </div>

                        )}

                    </div>

                </section>


                {/* =================================
                    3. BOOKING STATUS
                ================================= */}

                <section className="panel analytics-panel">

                    <div className="analytics-heading">

                        <div>

                            <div className="analytics-title">

                                <div className="analytics-icon blue">

                                    <ClipboardList size={19} />

                                </div>

                                <h2>{t("Booking Status")}</h2>

                            </div>

                            <p>
                                {t("Booking status distribution")}
                            </p>

                        </div>

                    </div>


                    <div className="chart-container donut-container">

                        {bookingStatusData.length > 0 ? (

                            <ResponsiveContainer width="100%" height="100%">

                                <PieChart>

                                    <Pie

                                        data={bookingStatusData}

                                        dataKey="value"

                                        nameKey="name"

                                        cx="50%"

                                        cy="45%"

                                        innerRadius={65}

                                        outerRadius={95}

                                        paddingAngle={4}

                                        stroke="none"

                                    >

                                        {bookingStatusData.map(
                                            (entry, index) => (

                                                <Cell

                                                    key={entry.name}

                                                    fill={
                                                        CHART_COLORS[index % CHART_COLORS.length]
                                                    }

                                                />

                                            )
                                        )}

                                    </Pie>


                                    <Tooltip

                                        formatter={(value, name) => [

                                            value,

                                            t(name)

                                        ]}

                                        contentStyle={tooltipStyle}

                                    />


                                    <Legend

                                        verticalAlign="bottom"

                                        height={36}

                                        formatter={(value) => t(value)}

                                    />

                                </PieChart>

                            </ResponsiveContainer>

                        ) : (

                            <div className="chart-empty">

                                <ClipboardList size={30} />

                                <span>{t("No booking data available")}</span>

                            </div>

                        )}

                    </div>

                </section>


                {/* =================================
                    4. TRIP PERFORMANCE
                ================================= */}

                <section className="panel analytics-panel">

                    <div className="analytics-heading">

                        <div>

                            <div className="analytics-title">

                                <div className="analytics-icon purple">

                                    <ChartNoAxesCombined size={19} />

                                </div>

                                <h2>{t("Trip Performance")}</h2>

                            </div>

                            <p>
                                {t("Trips by current status")}
                            </p>

                        </div>

                    </div>


                    <div className="chart-container">

                        {trips.length > 0 ? (

                            <ResponsiveContainer width="100%" height="100%">

                                <BarChart

                                    data={tripStatusData}

                                    margin={{
                                        top: 10,
                                        right: 5,
                                        left: -15,
                                        bottom: 5
                                    }}

                                >

                                    <CartesianGrid

                                        strokeDasharray="3 3"

                                        vertical={false}

                                        stroke="var(--line)"

                                    />


                                    <XAxis

                                        dataKey="name"

                                        axisLine={false}

                                        tickLine={false}

                                        interval={0}

                                        angle={-20}

                                        textAnchor="end"

                                        height={65}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 10
                                        }}

                                        tickFormatter={(value) =>

                                            t(value).replaceAll("_", " ")

                                        }

                                    />


                                    <YAxis

                                        allowDecimals={false}

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                    />


                                    <Tooltip

                                        formatter={(value) => [

                                            value,

                                            t("Trips")

                                        ]}

                                        contentStyle={tooltipStyle}

                                    />


                                    <Bar

                                        dataKey="trips"

                                        name={t("Trips")}

                                        fill="#8b5cf6"

                                        radius={[6, 6, 0, 0]}

                                        barSize={35}

                                    />

                                </BarChart>

                            </ResponsiveContainer>

                        ) : (

                            <div className="chart-empty">

                                <Route size={30} />

                                <span>{t("No trip data available")}</span>

                            </div>

                        )}

                    </div>

                </section>


                {/* =================================
                    5. TRAVEL DIRECTION
                ================================= */}

                <section className="panel analytics-panel direction-panel">

                    <div className="analytics-heading">

                        <div>

                            <div className="analytics-title">

                                <div className="analytics-icon green">

                                    <Route size={19} />

                                </div>

                                <h2>{t("Travel Direction")}</h2>

                            </div>

                            <p>
                                {t("Booking demand by travel direction")}
                            </p>

                        </div>

                    </div>


                    <div className="chart-container direction-chart">

                        {bookings.length > 0 ? (

                            <ResponsiveContainer width="100%" height="100%">

                                <BarChart

                                    data={directionData}

                                    layout="vertical"

                                    margin={{
                                        top: 10,
                                        right: 25,
                                        left: 20,
                                        bottom: 10
                                    }}

                                >

                                    <CartesianGrid

                                        strokeDasharray="3 3"

                                        horizontal={false}

                                        stroke="var(--line)"

                                    />


                                    <XAxis

                                        type="number"

                                        allowDecimals={false}

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                    />


                                    <YAxis

                                        type="category"

                                        dataKey="name"

                                        width={155}

                                        axisLine={false}

                                        tickLine={false}

                                        tick={{
                                            fill: "var(--muted)",
                                            fontSize: 11
                                        }}

                                    />


                                    <Tooltip

                                        formatter={(value) => [

                                            value,

                                            t("Bookings")

                                        ]}

                                        contentStyle={tooltipStyle}

                                    />


                                    <Bar

                                        dataKey="bookings"

                                        name={t("Bookings")}

                                        fill="#218653"

                                        radius={[0, 6, 6, 0]}

                                        barSize={35}

                                    />

                                </BarChart>

                            </ResponsiveContainer>

                        ) : (

                            <div className="chart-empty">

                                <Route size={30} />

                                <span>{t("No booking data available")}</span>

                            </div>

                        )}

                    </div>

                </section>


            </div>


            {/* =================================
                RECENT BOOKINGS AND QUEUE
            ================================= */}

            <div className="dashboard-grid">


                {/* RECENT BOOKINGS */}

                <section className="panel">

                    <div className="panel-heading">

                        <div>

                            <h2>{t("Recent Bookings")}</h2>

                            <p>
                                {t("Manage bookings and customer requests")}
                            </p>

                        </div>

                    </div>


                    <div className="table-wrap">

                        <table>

                            <thead>

                                <tr>

                                    <th>{t("Booking Number")}</th>

                                    <th>{t("Customer")}</th>

                                    <th>{t("Travel Date")}</th>

                                    <th>{t("Total Fare")}</th>

                                    <th>{t("Status")}</th>

                                </tr>

                            </thead>


                            <tbody>

                                {bookings.slice(0, 7).map((booking) => (

                                    <tr key={booking.bookingId}>

                                        <td>

                                            <b>{booking.bookingNumber}</b>

                                        </td>


                                        <td>

                                            {booking.customer?.fullName ||

                                                booking.contact?.contactName ||

                                                "—"}

                                        </td>


                                        <td>

                                            {booking.travelDate}

                                        </td>


                                        <td>

                                            {money(booking.totalFare)}

                                        </td>


                                        <td>

                                            <StatusBadge
                                                status={booking.bookingStatus}
                                            />

                                        </td>

                                    </tr>

                                ))}


                                {bookings.length === 0 && (

                                    <tr>

                                        <td
                                            colSpan="5"
                                            className="empty-cell"
                                        >

                                            {t("No records found")}

                                        </td>

                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                </section>


                {/* CURRENT QUEUE */}

                <section className="panel">

                    <div className="panel-heading">

                        <div>

                            <h2>{t("Current Queue")}</h2>

                            <p>{today}</p>

                        </div>

                    </div>


                    <div className="queue-summary">

                        {queues.slice(0, 7).map((queue) => (

                            <div
                                className="queue-summary-row"
                                key={queue.queueId}
                            >

                                <div>

                                    <b>#{queue.queueNumber}</b>

                                    <span>
                                        {queue.vehicle?.vehicleNumber}
                                    </span>

                                </div>


                                <div>

                                    {t(queue.queueDirection)}

                                </div>


                                <StatusBadge
                                    status={queue.queueStatus}
                                />

                            </div>

                        ))}


                        {queues.length === 0 && (

                            <div className="empty-cell">

                                {t("No data available")}

                            </div>

                        )}

                    </div>

                </section>


            </div>


            {/* =================================
                REVENUE SUMMARY
            ================================= */}

            <div className="revenue-strip">

                <span>
                    {t("Revenue (Completed Payments)")}
                </span>

                <strong>{money(revenue)}</strong>

            </div>


        </div>

    );

}