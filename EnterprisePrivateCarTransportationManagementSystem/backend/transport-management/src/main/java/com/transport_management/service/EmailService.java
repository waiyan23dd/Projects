package com.transport_management.service;

import com.transport_management.entity.Booking;
import com.transport_management.entity.BookingContact;
import com.transport_management.entity.User;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender javaMailSender;

    // =========================================
    // BOOKING CONFIRMATION EMAIL
    // =========================================

    public void sendBookingConfirmationEmail(Booking booking) {

        if (booking == null) {
            throw new IllegalArgumentException(
                    "Booking information is required."
            );
        }

        BookingContact contact = booking.getContact();

        if (contact == null) {
            throw new IllegalArgumentException(
                    "Booking contact information is missing."
            );
        }

        User customer = booking.getCustomer();

        if (customer == null) {
            throw new IllegalArgumentException(
                    "Booking customer information is missing."
            );
        }

        String customerEmail = customer.getEmail();

        if (customerEmail == null || customerEmail.isBlank()) {
            throw new IllegalArgumentException(
                    "Customer email is missing."
            );
        }

        // Validate booking information
        if (booking.getBookingNumber() == null
                || booking.getTravelDate() == null
                || booking.getDirection() == null
                || booking.getPassengerCount() == null
                || booking.getTotalFare() == null) {

            throw new IllegalArgumentException(
                    "Booking information is incomplete."
            );
        }

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(customerEmail);

        message.setSubject(
                "Your Private-Car Booking Confirmation"
        );

        message.setText(

                "Dear " + contact.getContactName() + ",\n\n" +

                "Your private-car booking has been confirmed successfully!\n\n" +

                "Booking Information\n" +
                "--------------------------------\n" +

                "Booking Number: " + booking.getBookingNumber() + "\n" +

                "Direction: " + booking.getDirection() + "\n" +

                "Travel Date: " + booking.getTravelDate() + "\n" +

                "Passenger Count: " + booking.getPassengerCount() + "\n" +

                "Fare Type: " + booking.getFareType() + "\n" +

                "Total Fare: " + booking.getTotalFare() + " MMK\n" +

                "Booking Status: " + booking.getBookingStatus() + "\n\n" +

                "Contact Information\n" +
                "--------------------------------\n" +

                "Contact Name: " + contact.getContactName() + "\n" +

                "Phone: " + contact.getContactPhone() + "\n" +

                "Pickup Address: " + contact.getPickupAddress() + "\n" +

                "Drop-off Address: " + contact.getDropoffAddress() + "\n\n" +

                "Thank you for choosing our private-car transportation service.\n\n" +

                "Best regards,\n" +
                "Private-Car Transportation Team"
        );

        javaMailSender.send(message);

        log.info(
                "Booking confirmation email sent successfully for booking: {}",
                booking.getBookingNumber()
        );
    }

    // =========================================
    // TRIP ASSIGNMENT EMAIL
    // =========================================

    public void sendTripAssignmentEmail(
            String toEmail,
            String customerName,
            String bookingNumber,
            String direction,
            String travelDate,
            Integer passengerCount,
            String scheduledDepartureTime,
            String driverName,
            String driverPhone,
            String vehicleNumber,
            String vehicleModel,
            String vehicleColor
    ) {

        if (toEmail == null || toEmail.isBlank()) {
            log.warn("Trip assignment email skipped because customer email is missing.");
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailUsername);
        message.setTo(toEmail);
        message.setSubject("Your Private-Car Trip and Driver Assignment");
        message.setText(
                "Dear " + safe(customerName, "Customer") + ",\n\n" +
                "Your booking has been assigned to a vehicle and driver.\n\n" +
                "Booking Information\n" +
                "--------------------------------\n" +
                "Booking Number: " + safe(bookingNumber, "N/A") + "\n" +
                "Direction: " + safe(direction, "N/A") + "\n" +
                "Travel Date: " + safe(travelDate, "N/A") + "\n" +
                "Passenger Count: " + safe(passengerCount, "N/A") + "\n" +
                "Scheduled Departure: " + safe(scheduledDepartureTime, "N/A") + "\n\n" +
                "Driver Information\n" +
                "--------------------------------\n" +
                "Driver Name: " + safe(driverName, "N/A") + "\n" +
                "Driver Phone: " + safe(driverPhone, "N/A") + "\n\n" +
                "Vehicle Information\n" +
                "--------------------------------\n" +
                "Vehicle Number: " + safe(vehicleNumber, "N/A") + "\n" +
                "Vehicle Model: " + safe(vehicleModel, "N/A") + "\n" +
                "Vehicle Color: " + safe(vehicleColor, "N/A") + "\n\n" +
                "Please keep this information for your trip.\n\n" +
                "Best regards,\n" +
                "Private-Car Transportation Team"
        );

        javaMailSender.send(message);
        log.info("Trip assignment email sent for booking {} to {}", bookingNumber, toEmail);
    }

    private String safe(Object value, String fallback) {
        return value == null || value.toString().isBlank()
                ? fallback
                : value.toString();
    }

    // =========================================
    // OTP EMAIL
    // =========================================

  
    @Value("${spring.mail.username}")
    private String mailUsername;

    public void sendOtpEmail(String toEmail, String otpCode) {

        if (toEmail == null || toEmail.isBlank()) {
            throw new IllegalArgumentException("Recipient email is required.");
        }

        if (otpCode == null || otpCode.isBlank()) {
            throw new IllegalArgumentException("OTP code is required.");
        }

        try {
            log.info("========== OTP EMAIL START ==========");
            log.info("SMTP sender: {}", mailUsername);
            log.info("OTP recipient: {}", toEmail);

            SimpleMailMessage message = new SimpleMailMessage();

            message.setFrom(mailUsername);
            message.setTo(toEmail);
            message.setSubject(
                    "Private-Car Transportation - Email Verification"
            );

            message.setText(
                    "Hello,\n\n" +
                    "Thank you for registering with our Private-Car Transportation Management System.\n\n" +
                    "Your email verification code is:\n\n" +
                    otpCode + "\n\n" +
                    "This OTP will expire in 5 minutes.\n\n" +
                    "Please do not share this code with anyone.\n\n" +
                    "Best regards,\n" +
                    "Private-Car Transportation Team"
            );

            javaMailSender.send(message);

            log.info("OTP EMAIL ACCEPTED BY SMTP");
            log.info("Recipient: {}", toEmail);
            log.info("========== OTP EMAIL END ==========");

        } catch (Exception e) {

            log.error("========== OTP EMAIL FAILED ==========");
            log.error("Recipient: {}", toEmail);
            log.error("Error: ", e);

            throw new RuntimeException("Unable to send OTP email.", e);
        }
    }
    
}