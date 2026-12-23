
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  calculateFare,
  clearCalculatedFare,
  clearFareError
} from "../../reducers/FareSlice";

import {
  createBooking,
  clearCreatedBooking,
  clearBookingError
} from "../../reducers/BookingSlice";

import {
  selectCalculatedFare,
  selectFareLoading,
  selectFareError
} from "../../selectors/FareSelector";

import {
  selectBookingLoading,
  selectBookingError
} from "../../selectors/BookingSelector";

import "../../assets/css/common.css";
import "../../assets/css/booking.css";

// gets today's date using  timezone
// this prevents date differences between the frontend and backend
const getTodayDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Yangon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = {};

  // extracts the year, month, and day from the formatted date
  parts.forEach(({ type, value }) => {
    values[type] = value;
  });

  // returns the date in yyyy-mm-dd format for the date input
  return `${values.year}-${values.month}-${values.day}`;
};



// Checks whether same-day booking is closed (Myanmar Time)
const isSameDayBookingClosed = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Yangon",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const values = {};

  parts.forEach(({ type, value }) => {
    values[type] = value;
  });

  const currentTime =
    Number(values.hour) * 60 + Number(values.minute);

  // Booking closes at 2:00 PM (14:00)
  return currentTime >= 14 * 60;
};



// calculates the last allowed booking date
// customers can book today or any date within the next seven days
const getLastAllowedDate = () => {
  const [year, month, day] = getTodayDate()
    .split("-")
    .map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day + 7)
  );

  // returns the final allowed date in yyyy-mm-dd format
  return date.toISOString().split("T")[0];
};

// extracts fare information from different possible api response structures
const getFareDetails = (response) => {
  let result = response;

  // checks nested data or result properties to get the actual fare object
  for (let i = 0; i < 4; i++) {
    if (result?.data) {
      result = result.data;
    } else if (result?.result) {
      result = result.result;
    } else {
      break;
    }
  }

  return result;
};

// formats the fare amount with thousand separators and the mmk currency
const formatFare = (amount, t) => {
  if (amount === null || amount === undefined) {
    return t("Not available");
  }

  return `${Number(amount).toLocaleString()} MMK`;
};

// main booking component
export default function Booking() {

  const { t } = useTranslation();

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // Get phone number from localStorage or sessionStorage
  const savedPhoneNumber =
      localStorage.getItem("phoneNumber") ||
      sessionStorage.getItem("phoneNumber") ||
      "";

  console.log("Saved Phone Number:", savedPhoneNumber);


  // gets booking information passed from the previous page
  const bookingData =
    location.state?.bookingData ||
    location.state ||
    {};

  // stores all customer booking form values
  const [formData, setFormData] = useState({
    direction: bookingData.direction || "",
    travelDate: bookingData.travelDate || "",
    passengerCount: Number(bookingData.passengerCount) || 1,
    fareType: bookingData.fareType || "PER_PASSENGER",

    contactName: "",
    contactPhone: bookingData.contactPhone||savedPhoneNumber,
    pickupAddress: "",
    dropoffAddress: "",
    specialRequest: ""
  });

  // gets fare calculation information from redux
  const calculatedFare = useSelector(selectCalculatedFare);
  const fareLoading = useSelector(selectFareLoading);
  const fareError = useSelector(selectFareError);

  // gets booking submission information from redux
  const bookingLoading = useSelector(selectBookingLoading);
  const bookingError = useSelector(selectBookingError);

  // converts passenger count into a number for validation and fare calculation
  const passengerCount = Number(formData.passengerCount);

  // extracts the actual fare details from the api response
  const fareDetails = getFareDetails(calculatedFare);

  // gets the total fare returned by the backend
  const totalFare = fareDetails?.totalFare;

  // checks whether the calculated fare is a valid positive number
  const hasValidFare =
    totalFare !== null &&
    totalFare !== undefined &&
    Number.isFinite(Number(totalFare)) &&
    Number(totalFare) > 0;

  // extracts readable error messages from redux state
  const fareErrorMessage =
    typeof fareError === "string"
      ? fareError
      : fareError?.message;

  const bookingErrorMessage =
    typeof bookingError === "string"
      ? bookingError
      : bookingError?.message;

  // clears previous fare and booking information when the page loads
  useEffect(() => {

    dispatch(clearCalculatedFare());
    dispatch(clearCreatedBooking());
    dispatch(clearFareError());
    dispatch(clearBookingError());

  }, [dispatch]);

  // automatically calculates the fare when travel details change
  useEffect(() => {

    // checks whether the passenger count is between one and four
    const isValidPassengerCount =
      Number.isInteger(passengerCount) &&
      passengerCount >= 1 &&
      passengerCount <= 4;

    // checks whether the selected date is within the allowed seven-day period
    const isValidDate =
      formData.travelDate &&
      formData.travelDate >= getTodayDate() &&
      formData.travelDate <= getLastAllowedDate();

    // clears the previous fare if the booking information is incomplete or invalid
    if (
      !formData.direction ||
      !isValidDate ||
      !isValidPassengerCount ||
      !formData.fareType
    ) {

      dispatch(clearCalculatedFare());

      return;
    }

    // delays fare calculation slightly to avoid sending unnecessary api requests
    const timer = setTimeout(() => {

      dispatch(clearCalculatedFare());
      dispatch(clearFareError());

      // sends the selected travel information to the backend for fare calculation
      dispatch(
        calculateFare({
          direction: formData.direction,
          travelDate: formData.travelDate,
          passengerCount,
          fareType: formData.fareType
        })
      );

    }, 300);

    // cancels the previous timer when the customer changes the form again
    return () => clearTimeout(timer);

  }, [
    dispatch,
    formData.direction,
    formData.travelDate,
    formData.fareType,
    passengerCount
  ]);

  // updates the form state whenever the customer changes an input field
  const handleChange = (event) => {

    const { name, value } = event.target;

    // converts passenger count into a number before saving it
    if (name === "passengerCount") {

      setFormData((previous) => ({
        ...previous,
        passengerCount: value === "" ? "" : Number(value)
      }));

      return;
    }

    // updates the selected form field while keeping other values unchanged
    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // updates the selected fare type
  const handleFareTypeChange = (event) => {

    setFormData((previous) => ({
      ...previous,
      fareType: event.target.value
    }));

  };

  // validates the booking form and submits the booking to the backend
  const handleSubmit = async (event) => {

    event.preventDefault();

    // prevents duplicate submissions while a booking request is processing
    if (bookingLoading) return;

    // checks whether the customer has a login token
    const token =
      localStorage.getItem("accessToken") ||
      sessionStorage.getItem("accessToken");

    // redirects customers to the login page if they are not authenticated
    if (!token) {

      toast.info(
        t("Please login before booking.")
      );

      navigate("/login", {
        state: {
          from: "/booking",
          bookingData: formData
        }
      });

      return;
    }

    // validates the selected travel direction
    if (!formData.direction) {

      toast.error(
        t("Please select your travel direction.")
      );

      return;
    }

    // checks whether the customer has selected a travel date
    if (!formData.travelDate) {

      toast.error(
        t("Please select your travel date.")
      );

      return;
    }

    // prevents customers from booking dates in the past
    if (formData.travelDate < getTodayDate()) {

      toast.error(
        t("Travel date cannot be in the past.")
      );

      return;
    }
    // Prevents same-day bookings after 2:00 PM Myanmar Time
    // if (
    //   formData.travelDate === getTodayDate() &&
    //   isSameDayBookingClosed()
    // ) {
    //   toast.error(
    //     t("Same-day bookings are closed after 2:00 PM. Please select another travel date.")
    //   );

    //   return;
    // }
    // prevents customers from booking more than seven days in advance
    if (formData.travelDate > getLastAllowedDate()) {

      toast.error(
        t("Bookings are allowed only within the next 7 days.")
      );

      return;
    }

    // validates the passenger count because each private car has a maximum capacity of four
    if (
      !Number.isInteger(passengerCount) ||
      passengerCount < 1 ||
      passengerCount > 4
    ) {

      toast.error(
        t("Passenger count must be between 1 and 4.")
      );

      return;
    }

    // checks whether the customer has selected a fare type
    if (!formData.fareType) {

      toast.error(
        t("Please select a fare type.")
      );

      return;
    }

    // validates the contact person's name
    if (!formData.contactName.trim()) {

      toast.error(
        t("Please enter contact name.")
      );

      return;
    }

    // validates the contact phone number
    if (!formData.contactPhone.trim()) {

      toast.error(
        t("Please enter contact phone number.")
      );

      
      return;
    }

    // validates the pickup address
    if (!formData.pickupAddress.trim()) {

      toast.error(
        t("Please enter pickup address.")
      );

      return;
    }

    // validates the drop-off address
    if (!formData.dropoffAddress.trim()) {

      toast.error(
        t("Please enter drop-off address.")
      );

      return;
    }

    // prevents booking submission while fare calculation is still processing
    if (fareLoading) {

      toast.info(
        t("Please wait while we calculate your fare.")
      );

      return;
    }

    // prevents booking submission if the backend returned a fare calculation error
    if (fareError) {

      toast.error(
        fareErrorMessage ||
        t("Unable to calculate fare.")
      );

      return;
    }

    // ensures that a valid fare has been calculated before creating the booking
    if (!hasValidFare) {

      toast.error(
        t("Fare is not available. Check your travel details.")
      );

      return;
    }

    // prepares the booking information in the format expected by the backend
    const bookingPayload = {

      direction: formData.direction,

      travelDate: formData.travelDate,

      passengerCount,

      fareType: formData.fareType,

      bookingSource: "ONLINE",

      paymentPolicy: "PREPAID",

      specialRequest:
        formData.specialRequest.trim() || null,

      contact: {

        contactName: formData.contactName.trim(),

        contactPhone: formData.contactPhone.trim(),

        pickupAddress: formData.pickupAddress.trim(),

        dropoffAddress: formData.dropoffAddress.trim()

      }

    };

    // sends the booking information to the backend and handles the response
    try {

      console.log(
        "Submitting booking:",
        bookingPayload
      );

      // dispatches the create booking action and waits for its result
      const result = await dispatch(
        createBooking(bookingPayload)
      ).unwrap();

      console.log(
        "Booking Response:",
        result
      );

      // checks whether the backend returned a booking identifier
      if (!result?.bookingId && !result?.id) {

        throw new Error(
          "Booking information is missing."
        );

      }

      // displays a success message after the booking is created
      toast.success(
        t("Booking created successfully!")
      );

      console.log(
        "Navigating to Payment.jsx..."
      );

      // navigates to the payment page and passes the created booking information
      navigate("/booking-payment", {

        state: {
          booking: result
        }

      });

    } catch (error) {

      // logs the error and displays a message if booking creation fails
      console.error(
        "Booking Submission Error:",
        error
      );

      const errorMessage =
      error?.response?.data?.message ||
      error?.message ||
      t("Failed to create booking.");

    toast.error(errorMessage);

    }

  };

  // displays the booking form and the booking summary
  return (

    <div className="booking-page">

      <div className="booking-container">

        {/* displays the booking page heading */}

        <div className="booking-header">

          <div>

            <span className="booking-eyebrow">
              {t("TRAVEL RESERVATION")}
            </span>

            <h2>
              {t("Book Your Trip")}
            </h2>

            <p>
              {t("Reserve your private car in a few steps.")}
            </p>

          </div>

          <div className="booking-header-badge">

            <span className="header-badge-icon">
              {t("✓")}
            </span>

            <span>
              {t("Easy Booking")}
            </span>

          </div>

        </div>

        {/* Booking time and daily departure information */}

        <div className="booking-information-notice">

          <div className="booking-notice-item">

            <div className="booking-notice-icon">
              <i className="bi bi-clock-history"></i>
            </div>

            <div className="booking-notice-content">

              <strong>
                {t("Same-Day Booking Cutoff")}
              </strong>

              <p>
                {t("Same-day bookings are accepted until 2:00 PM Myanmar Time. Bookings after 2:00 PM must select another travel date.")}
              </p>

            </div>

          </div>

          <div className="booking-notice-divider"></div>

          <div className="booking-notice-item">

            <div className="booking-notice-icon">
              <i className="bi bi-car-front-fill"></i>
            </div>

            <div className="booking-notice-content">

              <strong>
                {t("Daily Departure Time")}
              </strong>

              <p>
                {t("Daily trips start departing at 8:00 AM. Please be ready at your pickup location before departure time.")}
              </p>

            </div>

          </div>

        </div>

        {/* contains the booking form and booking summary */}

        <div className="booking-layout">

          {/* collects the customer's travel and contact information */}

          <form
            id="booking-form"
            className="booking-form-card"
            onSubmit={handleSubmit}
          >

            {/* section 01: collects travel direction, date, and passenger count */}

            <section className="booking-section section-full">

              <div className="section-heading">

                <span className="section-number">
                  {t("01")}
                </span>

                <div>

                  <h3>
                    {t("Travel Information")}
                  </h3>

                  <p>
                    {t("Select your route and date.")}
                  </p>

                </div>

              </div>

              <div className="booking-grid travel-grid">

                <div className="form-group">

                  <label htmlFor="direction">
                    {t("Travel Direction")}
                  </label>

                  <select
                    id="direction"
                    name="direction"
                    value={formData.direction}
                    onChange={handleChange}
                    required
                  >

                    <option value="">
                      {t("Select direction")}
                    </option>

                    <option value="MANDALAY_TO_PYIN_OO_LWIN">
                      {t("Mandalay to Pyin Oo Lwin")}
                    </option>

                    <option value="PYIN_OO_LWIN_TO_MANDALAY">
                      {t("Pyin Oo Lwin to Mandalay")}
                    </option>

                  </select>

                </div>

                <div className="form-group">

                  <label htmlFor="travelDate">
                    {t("Travel Date")}
                  </label>

                  <input
                    type="date"
                    id="travelDate"
                    name="travelDate"
                    min={getTodayDate()}
                    max={getLastAllowedDate()}
                    value={formData.travelDate}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="form-group">

                  <label htmlFor="passengerCount">
                    {t("Passengers")}
                  </label>

                  <input
                    type="number"
                    id="passengerCount"
                    name="passengerCount"
                    min="1"
                    max="4"
                    value={formData.passengerCount}
                    onChange={handleChange}
                    required
                  />

                  <small>
                    {t("Maximum 4.")}
                  </small>

                </div>

              </div>

            </section>

            {/* section 02: lets customers choose their preferred fare type */}

            <section className="booking-section section-full">

              <div className="section-heading">

                <span className="section-number">
                  {t("02")}
                </span>

                <div>

                  <h3>
                    {t("Choose Your Fare")}
                  </h3>

                  <p>
                    {t("Select your travel arrangement.")}
                  </p>

                </div>

              </div>

              <div className="fare-type-options">

                <label
                  className={`fare-type-option ${
                    formData.fareType === "PER_PASSENGER"
                      ? "selected"
                      : ""
                  }`}
                >

                  <input
                    type="radio"
                    name="fareType"
                    value="PER_PASSENGER"
                    checked={
                      formData.fareType === "PER_PASSENGER"
                    }
                    onChange={handleFareTypeChange}
                  />

                  <div className="fare-option-content">

                    <div className="fare-option-top">

                      <strong>
                        {t("Per Passenger")}
                      </strong>

                      <span className="fare-option-icon">
                        <i className="bi bi-people-fill"></i>
                      </span>

                    </div>

                    <span>
                      {t("Pay per passenger. Other bookings may share the car.")}
                    </span>

                  </div>

                </label>

                <label
                  className={`fare-type-option ${
                    formData.fareType === "WHOLE_CAR"
                      ? "selected"
                      : ""
                  }`}
                >

                  <input
                    type="radio"
                    name="fareType"
                    value="WHOLE_CAR"
                    checked={
                      formData.fareType === "WHOLE_CAR"
                    }
                    onChange={handleFareTypeChange}
                  />

                  <div className="fare-option-content">

                    <div className="fare-option-top">

                      <strong>
                        {t("Whole Car")}
                      </strong>

                      <span className="fare-option-icon">
                        <i className="bi bi-car-front-fill"></i>
                      </span>

                    </div>

                    <span>
                      {t("Reserve the entire car privately.")}
                    </span>

                  </div>

                </label>

              </div>

              {/* explains the per-passenger fare arrangement */}

              {formData.fareType === "PER_PASSENGER" && (

                <div className="fare-type-notice">

                  <span className="notice-icon">
                    {t("ⓘ")}
                  </span>

                  <div>

                    <strong>
                      {t("Fare Information")}
                    </strong>

                    <p>
                      {t("If no other passengers join, the whole-car fare may apply.")}
                    </p>

                  </div>

                </div>

              )}

            </section>

            {/*  collects the contact person's details */}

            <section className="booking-section section-half">

              <div className="section-heading">

                <span className="section-number">
                  {t("03")}
                </span>

                <div>

                  <h3>
                    {t("Contact Information")}
                  </h3>

                  <p>
                    {t("Your contact details.")}
                  </p>

                </div>

              </div>

              <div className="booking-grid">

                <div className="form-group">

                  <label htmlFor="contactName">
                    {t("Contact Name")}
                  </label>

                  <input
                    type="text"
                    id="contactName"
                    name="contactName"
                    placeholder={t("Enter name")}
                    value={formData.contactName}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="form-group">

                  <label htmlFor="contactPhone">
                    {t("Phone Number")}
                  </label>

                  <input
                    type="tel"
                    id="contactPhone"
                    name="contactPhone"
                    placeholder={t("Enter phone number")}
                    value={formData.contactPhone}
                    onChange={handleChange}
                    required
                  />

                </div>

              </div>

            </section>

            {/*  collects the pickup and drop-off addresses */}

            <section className="booking-section section-half">

              <div className="section-heading">

                <span className="section-number">
                  {t("04")}
                </span>

                <div>

                  <h3>
                    {t("Pickup & Drop-off")}
                  </h3>

                  <p>
                    {t("Enter both addresses.")}
                  </p>

                </div>

              </div>

              <div className="booking-grid">

                <div className="form-group">

                  <label htmlFor="pickupAddress">
                    {t("Pickup Address")}
                  </label>

                  <textarea
                    id="pickupAddress"
                    name="pickupAddress"
                    rows="1"
                    placeholder={t("Enter pickup address")}
                    value={formData.pickupAddress}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="form-group">

                  <label htmlFor="dropoffAddress">
                    {t("Drop-off Address")}
                  </label>

                  <textarea
                    id="dropoffAddress"
                    name="dropoffAddress"
                    rows="1"
                    placeholder={t("Enter drop-off address")}
                    value={formData.dropoffAddress}
                    onChange={handleChange}
                    required
                  />

                </div>

              </div>

            </section>

            {/*  collects optional special requests */}

            <section className="booking-section section-full">

              <div className="section-heading">

                <span className="section-number">
                  {t("05")}
                </span>

                <div>

                  <h3>
                    {t("Additional Information")}
                  </h3>

                  <p>
                    {t("Optional special requests.")}
                  </p>

                </div>

              </div>

              <div className="form-group">

                <label htmlFor="specialRequest">

                  {t("Special Request")}

                  <span className="optional-label">
                    {t("(Optional)")}
                  </span>

                </label>

                <textarea
                  id="specialRequest"
                  name="specialRequest"
                  rows="2"
                  placeholder={t("Write your request...")}
                  value={formData.specialRequest}
                  onChange={handleChange}
                />

              </div>

            </section>

          </form>

          {/* displays a summary of the selected booking information */}

          <aside className="booking-summary-card">

            <div className="summary-header">

              <span className="summary-label">
                {t("YOUR RESERVATION")}
              </span>

              <h3>
                {t("Booking Summary")}
              </h3>

              <p>
                {t("Review your trip details.")}
              </p>

            </div>

            {/* displays the selected travel direction */}

            <div className="summary-route">

              <span className="route-dot"></span>

              <div>

                <small>
                  {t("TRAVEL ROUTE")}
                </small>

                <strong>

                  {formData.direction === "MANDALAY_TO_PYIN_OO_LWIN"
                    ? t("Mandalay → Pyin Oo Lwin")
                    : formData.direction === "PYIN_OO_LWIN_TO_MANDALAY"
                      ? t("Pyin Oo Lwin → Mandalay")
                      : t("Select your direction")}

                </strong>

              </div>

            </div>

            {/* displays the selected date, passenger count, and fare type */}

            <div className="summary-details">

              <div className="summary-row">

                <span>
                  {t("Travel Date")}
                </span>

                <strong>
                  {formData.travelDate || t("Not selected")}
                </strong>

              </div>

              <div className="summary-row">

                <span>
                  {t("Passengers")}
                </span>

                <strong>
                  {formData.passengerCount || 0} {t("/ 4")}
                </strong>

              </div>

              <div className="summary-row">

                <span>
                  {t("Fare Type")}
                </span>

                <strong>

                  {formData.fareType === "WHOLE_CAR"
                    ? t("Whole Car")
                    : t("Per Passenger")}

                </strong>

              </div>

            </div>

            {/* displays the calculated fare or the current fare calculation status */}

            <div className="summary-fare">

              <span>
                {t("Estimated Total Fare")}
              </span>

              {fareLoading ? (

                <strong className="fare-loading">
                  {t("Calculating...")}
                </strong>

              ) : fareError ? (

                <strong className="fare-unavailable">
                  {t("Unable to calculate")}
                </strong>

              ) : hasValidFare ? (

                <strong className="fare-amount">
                  {formatFare(totalFare, t)}
                </strong>

              ) : (

                <strong className="fare-unavailable">
                  {t("Not available")}
                </strong>

              )}

              {/* displays the fare calculation error when one occurs */}

              {fareErrorMessage && (

                <p className="fare-error-message">
                  {fareErrorMessage}
                </p>

              )}

              {/* explains how the per-passenger fare works */}

              {formData.fareType === "PER_PASSENGER" && (

                <p className="fare-help-text">
                  {t("Final fare may change depending on vehicle grouping.")}
                </p>

              )}

              {/* explains the whole-car reservation */}

              {formData.fareType === "WHOLE_CAR" && (

                <p className="fare-help-text">
                  {t("Entire car reservation.")}
                </p>

              )}

              {/* asks the customer to select travel details before fare calculation */}

              {(!formData.direction || !formData.travelDate) && (

                <p className="fare-help-text">
                  {t("Select a route and date to see your fare.")}
                </p>

              )}

            </div>

            {/* explains the online payment process */}

            <div className="summary-payment">

              <div className="payment-info">

                <span className="payment-icon">
                  {t("✓")}
                </span>

                <div>

                  <strong>
                    {t("Payment Process")}
                  </strong>

                  <p>
                    {t("Pay after booking. Gate Staff will verify your payment before confirmation.")}
                  </p>

                </div>

              </div>

            </div>

            {/* displays booking submission errors */}

            {bookingErrorMessage && (

              <div className="booking-error-message">
                {bookingErrorMessage}
              </div>

            )}

            {/* submits the booking form and continues to payment */}

            <button
              type="submit"
              form="booking-form"
              className="booking-submit-btn"
              disabled={
                bookingLoading ||
                fareLoading ||
                !hasValidFare ||
                !!fareError
              }
            >

              {bookingLoading
                ? t("Creating Booking...")
                : t("Continue to Payment →")}

            </button>

            <p className="summary-footer">
              {t("Check your details before continuing.")}
            </p>

          </aside>

        </div>

      </div>

    </div>

  );

}
