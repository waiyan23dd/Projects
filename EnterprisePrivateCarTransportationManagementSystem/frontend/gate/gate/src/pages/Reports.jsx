import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectReportsData } from "../selectors";
import { useTranslation } from "react-i18next";
import { loadBookings } from "../reducers/bookingsReducer";
import { loadPayments } from "../reducers/paymentsReducer";
import { loadTrips } from "../reducers/tripsReducer";
import PageHeader from "../components/PageHeader";

const money = (n) => `${Number(n || 0).toLocaleString()} MMK`;

export default function Reports() {
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const { bookings, payments, trips } = useSelector(selectReportsData);

    useEffect(() => {
        dispatch(loadBookings());
        dispatch(loadPayments());
        dispatch(loadTrips());
    }, []);

    const total = payments
        .filter((p) => p.paymentStatus === "COMPLETED")
        .reduce((a, p) => a + Number(p.amount || 0), 0);

    const groups = [
        ["Bookings", bookings.length],
        [
            "Pending Bookings",
            bookings.filter((b) => b.bookingStatus === "PENDING").length
        ],
        [
            "Confirmed Bookings",
            bookings.filter((b) => b.bookingStatus === "CONFIRMED").length
        ],
        [
            "Completed Trips",
            trips.filter((x) => x.tripStatus === "COMPLETED").length
        ],
        [
            "Pending Payments",
            payments.filter((p) => p.paymentStatus === "PENDING").length
        ]
    ];

    return (
        <div>
            <PageHeader
                title="Reports"
                description="Summary based on records returned by the backend"
            />

            <div className="stats-grid">
                {groups.map(([label, value]) => (
                    <div className="stat-card" key={label}>
                        <div>
                            <span>{t(label)}</span>
                            <strong>{value}</strong>
                        </div>
                    </div>
                ))}
            </div>

            <div className="revenue-strip">
                <span>{t("Revenue (Completed Payments)")}</span>
                <strong>{money(total)}</strong>
            </div>

            <p className="form-note">
                This report is calculated from the existing booking, trip and
                payment APIs. The backend currently does not expose a dedicated
                reporting endpoint.
            </p>
        </div>
    );
}