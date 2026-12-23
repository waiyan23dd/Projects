import { useTranslation } from "react-i18next";import React from "react";
import { useNavigate } from "react-router-dom";

import "bootstrap-icons/font/bootstrap-icons.css";
import "../../assets/css/aboutus.css";

const AboutUs = () => {const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="about-page">

            {/* HERO SECTION */}
            <section className="about-hero">
                <div className="about-hero-content">
                    <span className="about-label">{t("ABOUT OUR COMPANY")}</span>

                    <h1>
                        {t("Your Journey,")}
                        <span> {t("Our Responsibility.")}</span>
                    </h1>

                    <p>
                        {t("We make private-car transportation simple, convenient, and reliable. Travel comfortably with a service designed around your journey.")}
                    

          </p>

                    <button
            className="about-primary-btn"
            onClick={() => navigate("/booking")}
          >
                        {t("Book Your Journey")}
                        <i className="bi bi-arrow-right"></i>
                    </button>
                </div>

                <div className="about-hero-decoration">
                    <div className="about-car-card">
                        <div className="about-car-icon">
                            <i className="bi bi-car-front-fill"></i>
                        </div>

                        <h3>{t("Travel Your Way")}</h3>
                        <p>{t("Comfortable private-car transportation")}</p>
                    </div>
                </div>
            </section>


            {/* INTRODUCTION SECTION */}
            <section className="about-intro">
                <div className="about-section-heading">
                    <span className="about-label">{t("WHO WE ARE")}</span>

                    <h2>
                        {t("Making Every Journey")}
                        <span> {t("More Comfortable")}</span>
                    </h2>
                </div>

                <p className="about-intro-text">
                    {t("We are a private-car transportation service focused on providing convenient and comfortable journeys for our customers. Our system allows passengers to book a whole vehicle for their selected destination and travel date. From booking to payment verification and departure confirmation, we aim to make every step easier and more organized.")}
                






        </p>
            </section>


            {/* MISSION & VISION */}
            <section className="about-mission-section">

                <div className="about-info-card">
                    <div className="about-info-icon">
                        <i className="bi bi-bullseye"></i>
                    </div>

                    <h3>{t("Our Mission")}</h3>

                    <p>
                        {t("To provide convenient, comfortable, and dependable private-car transportation while making the booking process simple and accessible for everyone.")}
                    

          </p>
                </div>

                <div className="about-info-card vision-card">
                    <div className="about-info-icon">
                        <i className="bi bi-eye-fill"></i>
                    </div>

                    <h3>{t("Our Vision")}</h3>

                    <p>
                        {t("To become a trusted private-car transportation service by improving customer experiences through organized bookings, reliable operations, and quality service.")}
                    

          </p>
                </div>

            </section>


            {/* WHY CHOOSE US */}
            <section className="about-why-section">

                <div className="about-section-heading">
                    <span className="about-label">{t("WHY CHOOSE US")}</span>

                    <h2>
                        {t("Travel With")}
                        <span> {t("Confidence")}</span>
                    </h2>

                    <p>
                        {t("We focus on making your travel experience convenient from the moment you book until your journey begins.")}
                    
          </p>
                </div>

                <div className="about-features">

                    <div className="about-feature-card">
                        <div className="about-feature-icon">
                            <i className="bi bi-car-front-fill"></i>
                        </div>

                        <h3>{t("Private-Car Service")}</h3>

                        <p>
                            {t("Enjoy a whole-car journey instead of sharing individual seats with unrelated passengers.")}
                        
            </p>
                    </div>

                    <div className="about-feature-card">
                        <div className="about-feature-icon">
                            <i className="bi bi-calendar-check"></i>
                        </div>

                        <h3>{t("Easy Booking")}</h3>

                        <p>
                            {t("Select your destination, travel date, and passenger count through our booking system.")}
                        
            </p>
                    </div>

                    <div className="about-feature-card">
                        <div className="about-feature-icon">
                            <i className="bi bi-credit-card-fill"></i>
                        </div>

                        <h3>{t("Convenient Payment")}</h3>

                        <p>
                            {t("Choose from available payment methods and submit your payment for verification.")}
                        
            </p>
                    </div>

                    <div className="about-feature-card">
                        <div className="about-feature-icon">
                            <i className="bi bi-people-fill"></i>
                        </div>

                        <h3>{t("Organized Service")}</h3>

                        <p>
                            {t("Our gate staff coordinate bookings, vehicles, and departure arrangements.")}
                        
            </p>
                    </div>

                </div>
            </section>


            {/* HOW IT WORKS */}
            <section className="about-process-section">

                <div className="about-section-heading">
                    <span className="about-label">{t("HOW IT WORKS")}</span>

                    <h2>
                        {t("Your Journey in")}
                        <span> {t("Four Simple Steps")}</span>
                    </h2>
                </div>

                <div className="about-process-list">

                    <div className="about-process-item">
                        <div className="about-process-number">
                            <i className="bi bi-signpost-split"></i>
                        </div>

                        <h3>{t("Choose Your Journey")}</h3>

                        <p>
                            {t("Select your travel direction, date, and passenger count.")}
                        
            </p>
                    </div>

                    <div className="about-process-item">
                        <div className="about-process-number">
                            <i className="bi bi-clipboard-check"></i>
                        </div>

                        <h3>{t("Make a Booking")}</h3>

                        <p>
                            {t("Enter your contact information and review your booking details and fare.")}
                        
            </p>
                    </div>

                    <div className="about-process-item">
                        <div className="about-process-number">
                            <i className="bi bi-wallet2"></i>
                        </div>

                        <h3>{t("Complete Payment")}</h3>

                        <p>
                            {t("Submit your full payment using an available payment method.")}
                        
            </p>
                    </div>

                    <div className="about-process-item">
                        <div className="about-process-number">
                            <i className="bi bi-check-circle-fill"></i>
                        </div>

                        <h3>{t("Enjoy Your Journey")}</h3>

                        <p>
                            {t("After verification and booking confirmation, get ready for your trip.")}
                        
            </p>
                    </div>

                </div>
            </section>


            {/* CTA SECTION */}
            <section className="about-cta">

                <div>
                    <span className="about-label">{t("READY TO TRAVEL?")}</span>

                    <h2>{t("Your Next Journey Starts Here.")}</h2>

                    <p>
                        {t("Book your private-car journey with us and enjoy a more convenient travel experience.")}
                    
          </p>
                </div>

                <button
          className="about-cta-btn"
          onClick={() => navigate("/booking")}
        >
                    {t("Book Now")}
                    <i className="bi bi-arrow-right"></i>
                </button>

            </section>
            {/* CONTACT US FOOTER */}
            <footer className="about-footer">
                <div className="about-footer-container">

                    <div className="about-footer-brand">
                        <h2>{t("PrivateCar")}</h2>
                        <p>
                            {t("Your Journey, Our Responsibility.")}
                        </p>
                        <p>
                            {t("Providing comfortable and reliable private-car transportation.")}
                        </p>
                    </div>

                    <div className="about-footer-contact">
                        <h3>{t("Contact Us")}</h3>

                        <p>
                            <i className="bi bi-telephone-fill"></i>
                            <span>+95 9 781 811 866</span>
                        </p>

                        <p>
                            <i className="bi bi-envelope-fill"></i>
                            <span>privatecarmanagement@gmail.com</span>
                        </p>

                        <p>
                            <i className="bi bi-geo-alt-fill"></i>
                            <span>{t("Mandalay, Myanmar")}</span>
                        </p>
                    </div>

                    <div className="about-footer-links">
                        <h3>{t("Quick Links")}</h3>

                        <button onClick={() => navigate("/")}>
                            {t("Home")}
                        </button>

                        <button onClick={() => navigate("/booking")}>
                            {t("Book Your Journey")}
                        </button>

                        <button onClick={() => window.scrollTo({
                            top: 0,
                            behavior: "smooth"
                        })}>
                            {t("About Us")}
                        </button>
                    </div>

                </div>

                <div className="about-footer-bottom">
                    <p>
                        © {new Date().getFullYear()} PrivateCar.
                        {t("All rights reserved.")}
                    </p>
                </div>
            </footer>

        </div>);

};

export default AboutUs;
