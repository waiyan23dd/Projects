import { useTranslation } from "react-i18next"; import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import "../../assets/css/home.css";

// Get today's date
const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Available booking directions
const directions = [
    {
        value: "MANDALAY_TO_PYIN_OO_LWIN",
        from: "Mandalay",
        to: "Pyin Oo Lwin",
        short: "Mandalay → Pyin Oo Lwin",
        icon: "bi-arrow-right-circle"
    },
    {
        value: "PYIN_OO_LWIN_TO_MANDALAY",
        from: "Pyin Oo Lwin",
        to: "Mandalay",
        short: "Pyin Oo Lwin → Mandalay",
        icon: "bi-arrow-left-circle"
    }];


export default function Home() {
    const { t } = useTranslation();

    const navigate = useNavigate();

    // Calculate today's date once
    const [todayDate] = useState(getTodayDate);

    // Booking form state
    const [booking, setBooking] = useState({
        direction: "MANDALAY_TO_PYIN_OO_LWIN",
        travelDate: todayDate,
        passengerCount: "1"
    });

    // Get selected direction
    const selectedDirection = directions.find(
        (item) => item.value === booking.direction
    );

    // Handle form changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setBooking((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Navigate to booking page
    //    const goToBooking = (direction = booking.direction) => {
    //         // const token =
    //         //     localStorage.getItem("accessToken") ||
    //         //     sessionStorage.getItem("accessToken");

    //         if (!booking.travelDate) {
    //             toast.error("Please select your travel date.");
    //             return;
    //         }

    //         const bookingData = {
    //             direction,
    //             travelDate: booking.travelDate,
    //             passengerCount: Number(booking.passengerCount),
    //         };

    //         // if (!token) {
    //         //     toast.info("Please login to continue your booking.");

    //         //     navigate("/login", {
    //         //         state: {
    //         //             from: "/booking",
    //         //             bookingData,
    //         //         },
    //         //     });

    //         //     return;
    //         // }

    //         navigate("/booking", {
    //             state: bookingData,
    //         });
    //     };

    const goToBooking = (direction = booking.direction) => {
        if (!booking.travelDate) {
            toast.error(t("Please select your travel date."));
            return;
        }

        const bookingData = {
            direction,
            travelDate: booking.travelDate,
            passengerCount: Number(booking.passengerCount)
        };

        navigate("/booking", {
            state: bookingData
        });
    };


    // Handle booking form submission
    const handleSubmit = (event) => {
        event.preventDefault();

        goToBooking();
    };

    // Scroll to section
    const scrollToSection = (sectionId) => {
        document.getElementById(sectionId)?.scrollIntoView({
            behavior: "smooth"
        });
    };

    return (
        <main className="home-page">

            {/* ==============================
           HERO + BOOKING
        ============================== */}

            <section className="home-hero-section">

                <div className="home-hero-orb home-hero-orb-one" />
                <div className="home-hero-orb home-hero-orb-two" />

                <div className="container home-hero-container">

                    <div className="row align-items-center g-5">

                        {/* HERO CONTENT */}

                        <div className="col-lg-6">

                            <div className="home-hero-content">

                                <span className="home-eyebrow">
                                    <i className="bi bi-car-front-fill" />
                                    {t("PRIVATE CAR TRANSPORTATION")}
                                </span>

                                <h1>
                                    {t("Your Journey,")}
                                    <br/>
                                    

                                    <span className="private-ride-text">{t("Your Private Ride.")}</span>
                                </h1>

                                <p className="home-hero-description">
                                    {t("Travel between Mandalay and Pyin Oo Lwin comfortably with a private car reserved for your journey.")}


                                </p>

                                <div className="home-hero-points">

                                    <div>
                                        <i className="bi bi-shield-check" />
                                        <span>{t("Reliable travel")}</span>
                                    </div>

                                    <div>
                                        <i className="bi bi-car-front" />
                                        <span>{t("Private whole-car service")}</span>
                                    </div>

                                    <div>
                                        <i className="bi bi-clock" />
                                        <span>{t("Plan your departure")}</span>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    className="home-explore-link"
                                    onClick={() =>
                                        scrollToSection("home-how-it-works")
                                    }
                                >
                                    {t("Discover how it works")}
                                    <i className="bi bi-arrow-down-right" />
                                </button>

                            </div>

                        </div>

                        {/* BOOKING CARD */}

                        <div className="col-lg-6">

                            <div className="home-booking-card">

                                <div className="home-booking-card-heading">

                                    <div>
                                        <span className="home-card-kicker">
                                            {t("START YOUR TRIP")}
                                        </span>

                                        <h2>{t("Book Your Private Car")}</h2>

                                        <p>
                                            {t("Choose your route and travel date.")}
                                        </p>
                                    </div>

                                    <div className="home-booking-icon">
                                        <i className="bi bi-car-front-fill" />
                                    </div>

                                </div>

                                <form onSubmit={handleSubmit}>

                                    {/* DIRECTION SELECTION */}

                                    <div className="home-form-label-row">

                                        <label className="form-label">
                                            {t("Choose your direction")}
                                        </label>

                                        <span className="home-required-label">
                                            {t("REQUIRED")}
                                        </span>

                                    </div>

                                    <div className="home-direction-options">

                                        {directions.map((direction) =>

                                            <button
                                                type="button"
                                                key={direction.value}
                                                className={`home-direction-option ${booking.direction === direction.value ?
                                                        "active" :
                                                        ""}`
                                                }
                                                onClick={() =>
                                                    setBooking((previous) => ({
                                                        ...previous,
                                                        direction: direction.value
                                                    }))
                                                }
                                                aria-pressed={
                                                    booking.direction === direction.value
                                                }
                                            >

                                                <span className="home-direction-icon">
                                                    <i className={`bi ${direction.icon}`} />
                                                </span>

                                                <span className="home-direction-copy">

                                                    <strong>
                                                        {t(direction.from)}
                                                    </strong>

                                                    <span className="home-direction-arrow">
                                                        <i className="bi bi-arrow-down" />
                                                    </span>

                                                    <strong>
                                                        {t(direction.to)}
                                                    </strong>

                                                </span>

                                                <span className="home-direction-check">
                                                    <i className="bi bi-check2" />
                                                </span>

                                            </button>

                                        )}

                                    </div>

                                    {/* SELECTED ROUTE */}

                                    <div className="home-route-summary">

                                        <div className="home-route-summary-icon">
                                            <i className="bi bi-signpost-split" />
                                        </div>

                                        <div>

                                            <small>
                                                {t("YOUR SELECTED ROUTE")}
                                            </small>

                                            <strong>
                                                {t(selectedDirection?.short || "")}
                                            </strong>

                                        </div>

                                    </div>

                                    {/* BOOKING FIELDS */}

                                    <div className="row g-3 home-booking-fields">

                                        {/* TRAVEL DATE */}

                                        <div className="col-sm-7">

                                            <label
                                                htmlFor="travelDate"
                                                className="form-label"
                                            >
                                                {t("Travel date")}
                                            </label>

                                            <div className="home-input-wrap">

                                                <i className="bi bi-calendar3" />

                                                <input
                                                    id="travelDate"
                                                    type="date"
                                                    name="travelDate"
                                                    className="form-control"
                                                    min={todayDate}
                                                    value={booking.travelDate}
                                                    onChange={handleChange}
                                                    required
                                                />

                                            </div>

                                        </div>

                                        {/* PASSENGER COUNT */}

                                        <div className="col-sm-5">

                                            <label
                                                htmlFor="passengerCount"
                                                className="form-label"
                                            >
                                                {t("Passengers")}
                                            </label>

                                            <div className="home-input-wrap">

                                                <i className="bi bi-people" />

                                                <select
                                                    id="passengerCount"
                                                    name="passengerCount"
                                                    className="form-select"
                                                    value={booking.passengerCount}
                                                    onChange={handleChange}
                                                    required
                                                >

                                                    {[1, 2, 3, 4].map((count) =>

                                                        <option
                                                            key={count}
                                                            value={count}
                                                        >
                                                            {count}{" "}
                                                            {count === 1 ?
                                                                t("Passenger") :
                                                                t("Passengers")}
                                                        </option>

                                                    )}

                                                </select>

                                            </div>

                                        </div>

                                    </div>

                                    {/* SUBMIT */}

                                    <button
                                        type="submit"
                                        className="home-booking-submit"
                                    >
                                        {t("Continue to Booking")}
                                        <i className="bi bi-arrow-right" />
                                    </button>

                                    <p className="home-booking-note">
                                        <i className="bi bi-info-circle" />
                                        {t("Fare details will be shown before you confirm.")}

                                    </p>

                                </form>

                            </div>

                        </div>

                    </div>

                </div>

                <div className="home-hero-bottom-shape" />

            </section>


            {/* ==============================
           AVAILABLE ROUTES
        ============================== */}

            <section className="common-section home-routes-section">

                <div className="container">

                    <div className="common-section-heading">

                        <span className="common-section-badge">
                            {t("OUR ROUTES")}
                        </span>

                        <h2>{t("Choose your destination")}</h2>

                        <p>
                            {t("Simple, comfortable private-car journeys between two destinations.")}

                        </p>

                    </div>

                    <div className="row g-4 mt-3">

                        {directions.map((direction, index) =>

                            <div className="col-md-6" key={direction.value}>

                                <button
                                    type="button"
                                    className="home-route-card"
                                    onClick={() =>
                                        goToBooking(direction.value)
                                    }
                                >

                                    <span className="home-route-number">
                                        {t("0")}{index + 1}
                                    </span>

                                    <span className="home-route-card-icon">
                                        <i className="bi bi-car-front-fill" />
                                    </span>

                                    <span className="home-route-card-content">

                                        <small>
                                            {t("PRIVATE CAR ROUTE")}
                                        </small>

                                        <strong>
                                            {t(direction.from)}
                                        </strong>

                                        <span className="home-route-card-arrow">
                                            <i className="bi bi-arrow-down-right" />
                                        </span>

                                        <strong>
                                            {t(direction.to)}
                                        </strong>

                                        <em>
                                            {t("Book this route")}
                                            <i className="bi bi-arrow-right" />
                                        </em>

                                    </span>

                                </button>

                            </div>

                        )}

                    </div>

                </div>

            </section>


            {/* ==============================
           HOW IT WORKS
        ============================== */}

            <section
                className="common-section home-how-section"
                id="home-how-it-works"
            >

                <div className="container">

                    <div className="common-section-heading">

                        <span className="common-section-badge">
                            {t("HOW IT WORKS")}
                        </span>

                        <h2>{t("Your trip in three simple steps")}</h2>

                        <p>
                            {t("From choosing your route to getting on the road.")}
                        </p>

                    </div>

                    <div className="row g-4 mt-3">

                        <div className="col-md-4">

                            <article className="home-step-card">

                                <span className="home-step-number">
                                    {t("01")}
                                </span>

                                <div className="home-step-icon">
                                    <i className="bi bi-signpost-2" />
                                </div>

                                <h3>{t("Choose your route")}</h3>

                                <p>
                                    {t("Select your direction, travel date and number of passengers.")}

                                </p>

                            </article>

                        </div>

                        <div className="col-md-4">

                            <article className="home-step-card">

                                <span className="home-step-number">
                                    {t("02")}
                                </span>

                                <div className="home-step-icon">
                                    <i className="bi bi-receipt" />
                                </div>

                                <h3>{t("Review your booking")}</h3>

                                <p>
                                    {t("Enter your trip details and review the fare before confirming.")}

                                </p>

                            </article>

                        </div>

                        <div className="col-md-4">

                            <article className="home-step-card">

                                <span className="home-step-number">
                                    {t("03")}
                                </span>

                                <div className="home-step-icon">
                                    <i className="bi bi-car-front" />
                                </div>

                                <h3>{t("Enjoy your journey")}</h3>

                                <p>
                                    {t("Get ready for a comfortable private-car trip to your destination.")}

                                </p>

                            </article>

                        </div>

                    </div>

                </div>

            </section>


            {/* ==============================
           WHY CHOOSE US
        ============================== */}

            <section className="home-benefits-section">

                <div className="container">

                    <div className="row align-items-center g-5">

                        <div className="col-lg-5">

                            <span className="home-benefits-kicker">
                                {t("WHY TRAVEL WITH US")}
                            </span>

                            <h2>
                                {t("A more comfortable way to travel.")}
                            </h2>

                            <p>
                                {t("Book a private car for your journey and travel with the people you choose, on a date that works for you.")}


                            </p>

                        </div>

                        <div className="col-lg-7">

                            <div className="row g-3">

                                <div className="col-sm-6">

                                    <div className="home-benefit-item">

                                        <i className="bi bi-people-fill" />

                                        <div>
                                            <strong>
                                                {t("Your own travel group")}
                                            </strong>

                                            <span>
                                                {t("Travel together in one private car.")}
                                            </span>
                                        </div>

                                    </div>

                                </div>

                                <div className="col-sm-6">

                                    <div className="home-benefit-item">

                                        <i className="bi bi-calendar-check" />

                                        <div>
                                            <strong>{t("Plan ahead")}</strong>

                                            <span>
                                                {t("Choose the date that suits your plans.")}
                                            </span>
                                        </div>

                                    </div>

                                </div>

                                <div className="col-sm-6">

                                    <div className="home-benefit-item">

                                        <i className="bi bi-cash-coin" />

                                        <div>
                                            <strong>{t("Clear fare details")}</strong>

                                            <span>
                                                {t("Review the fare before confirming.")}
                                            </span>
                                        </div>

                                    </div>

                                </div>

                                <div className="col-sm-6">

                                    <div className="home-benefit-item">

                                        <i className="bi bi-headset" />

                                        <div>
                                            <strong>{t("Booking support")}</strong>

                                            <span>
                                                {t("Get assistance with your reservation.")}
                                            </span>
                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </section>


            {/* ==============================
           FOOTER
        ============================== */}

            <footer className="home-footer">

                <div className="container home-footer-content">

                    <div>

                        <Link to="/" className="home-footer-brand">

                            <span>
                                <i className="bi bi-car-front-fill" />
                            </span>

                            {t("PrivateRide")}

                        </Link>

                        <p>
                            {t("Private-car journeys made simple.")}
                        </p>

                    </div>

                    <div className="home-footer-copy">

                        {t("©")} {new Date().getFullYear()} {t("PrivateRide. All rights reserved.")}


                    </div>

                </div>

            </footer>

        </main>);

}
