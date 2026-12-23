package com.transport_management.serviceImpl;

import com.transport_management.entity.Booking;
import com.transport_management.entity.Payment;
import com.transport_management.entity.PaymentImage;
import com.transport_management.entity.User;

import com.transport_management.enums.BookingPaymentPolicy;
import com.transport_management.enums.BookingPaymentStatus;
import com.transport_management.enums.BookingStatus;
import com.transport_management.enums.NotificationType;
import com.transport_management.enums.PaymentMethod;
import com.transport_management.enums.PaymentStatus;

import com.transport_management.repository.BookingRepository;
import com.transport_management.repository.PaymentRepository;
import com.transport_management.repository.UserRepository;

import com.transport_management.service.FileStorageService;
import com.transport_management.service.NotificationService;
import com.transport_management.service.PaymentService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentServiceImpl implements PaymentService {

//	======= Injections ===
    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;

    // =========================================
    // RECORD PAYMENT
    // =========================================

    @Override
    public Payment recordPayment(
            Payment payment,
            MultipartFile image) {

        if (payment == null
                || payment.getBooking() == null
                || payment.getBooking().getBookingId() == null) {

            throw new IllegalArgumentException(
                    "Booking is required."
            );
        }

        if (payment.getAmount() == null
                || payment.getAmount().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Payment amount must be greater than zero."
            );
        }

        if (payment.getPaymentMethod() == null) {

            throw new IllegalArgumentException(
                    "Payment method is required."
            );
        }

        Booking booking = getExistingBooking(
                payment.getBooking().getBookingId()
        );

        User loggedInUser = getLoggedInUser();

        validateBookingAccess(booking, loggedInUser);

        if (booking.getPaymentPolicy() == null) {

            throw new IllegalStateException(
                    "Booking payment policy is not configured."
            );
        }

        if (booking.getBookingStatus() == BookingStatus.CANCELLED
                || booking.getBookingStatus() == BookingStatus.COMPLETED) {

            throw new IllegalStateException(
                    "Payment is not allowed for this booking."
            );
        }

        // =====================================
        // VALIDATE PAYMENT IMAGE
        // =====================================

        if (payment.getPaymentMethod() != PaymentMethod.CASH
                && (image == null || image.isEmpty())) {

            throw new IllegalArgumentException(
                    "Transaction screenshot is required for online payments."
            );
        }

        if (payment.getPaymentMethod() == PaymentMethod.CASH
                && image != null && !image.isEmpty()) {

            throw new IllegalArgumentException(
                    "Cash payments do not require a transaction screenshot."
            );
        }

        // =====================================
        // CALCULATE REMAINING AMOUNT
        // =====================================

        BigDecimal remaining = getRemainingAmount(
                booking.getBookingId()
        );

        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalStateException(
                    "This booking has already been fully paid."
            );
        }

        if (payment.getAmount().compareTo(remaining) != 0) {

            throw new IllegalArgumentException(
                    "Full outstanding payment is required. Amount must equal: "
                            + remaining
            );
        }

        // =====================================
        // VALIDATE PAYMENT POLICY
        // =====================================

        if (booking.getPaymentPolicy() == BookingPaymentPolicy.PAY_AT_GATE
                && payment.getPaymentMethod() != PaymentMethod.CASH) {

            throw new IllegalArgumentException(
                    "Pay-at-gate bookings must use cash payment."
            );
        }

        if (booking.getPaymentPolicy() == BookingPaymentPolicy.PREPAID
                && payment.getPaymentMethod() == PaymentMethod.CASH) {

            throw new IllegalArgumentException(
                    "Prepaid bookings must use an online payment method."
            );
        }

        // =====================================
        // PREVENT DUPLICATE PENDING PAYMENTS
        // =====================================

        boolean pendingExists = paymentRepository
                .findAllByBookingBookingIdAndDeletedAtIsNull(
                        booking.getBookingId()
                )
                .stream()
                .anyMatch(existing ->
                        existing.getPaymentStatus() == PaymentStatus.PENDING
                );

        if (pendingExists) {

            throw new IllegalStateException(
                    "A payment is already waiting for verification."
            );
        }

        // =====================================
        // PREPARE PAYMENT
        // =====================================

        payment.setPaymentId(null);
        payment.setBooking(booking);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setNotes(null);

        // =====================================
        // CASH PAYMENT
        // =====================================

        if (payment.getPaymentMethod() == PaymentMethod.CASH) {

            if (loggedInUser.getRole() == null
                    || !"GATE".equals(loggedInUser.getRole().name())) {

                throw new AccessDeniedException(
                        "Only gate staff can receive cash payments."
                );
            }

            payment.setReceivedBy(loggedInUser);
            payment.setPaymentStatus(PaymentStatus.COMPLETED);

        }

        // =====================================
        // ONLINE PAYMENT
        // =====================================

        else {

            payment.setReceivedBy(null);
            payment.setPaymentStatus(PaymentStatus.PENDING);
        }

        // Do not accept client-supplied image records.
        payment.setPaymentImages(new ArrayList<>());

        Payment savedPayment = paymentRepository.save(payment);

        // =====================================
        // SAVE TRANSACTION IMAGE
        // =====================================

        if (image != null && !image.isEmpty()) {

            String imageUrl =
                    fileStorageService.storePaymentImage(image);

            PaymentImage paymentImage = new PaymentImage();

            paymentImage.setPayment(savedPayment);
            paymentImage.setImageUrl(imageUrl);
            paymentImage.setOriginalFileName(image.getOriginalFilename());
            paymentImage.setContentType(image.getContentType());
            paymentImage.setFileSize(image.getSize());

            savedPayment.getPaymentImages().add(paymentImage);

            savedPayment = paymentRepository.save(savedPayment);
        }

        // =====================================
        // UPDATE BOOKING PAYMENT STATUS
        // =====================================

        if (savedPayment.getPaymentStatus() == PaymentStatus.COMPLETED) {

            refreshBookingPaymentStatus(booking);
        }

        // Notify Gate Staff when customer submits an online payment
        if (loggedInUser.getRole() != null
                && "CUSTOMER".equals(loggedInUser.getRole().name())) {

            List<User> gateStaff = userRepository.findAllByDeletedAtIsNull()
                    .stream()
                    .filter(user -> user.getRole() != null
                            && "GATE".equals(user.getRole().name()))
                    .toList();

            for (User gate : gateStaff) {

                notificationService.createNotification(
                        gate.getUserId(),
                        "New Payment Submitted",
                        "Payment for booking #"
                                + booking.getBookingNumber()
                                + " is waiting for verification.",
                        NotificationType.PAYMENT,
                        savedPayment.getPaymentId()
                );
            }
        }

        return savedPayment;

        
    }

    // =========================================
    // GET PAYMENTS BY BOOKING
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByBooking(Long bookingId) {

        if (bookingId == null) {

            throw new IllegalArgumentException(
                    "Booking ID is required."
            );
        }

        validateBookingAccess(
                getExistingBooking(bookingId),
                getLoggedInUser()
        );

        return paymentRepository
                .findAllByBookingBookingIdAndDeletedAtIsNull(bookingId);
    }

    // =========================================
    // GET PAYMENTS BY RECEIVER
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByReceiver(Long userId) {

        if (userId == null) {

            throw new IllegalArgumentException(
                    "User ID is required."
            );
        }

        return paymentRepository
                .findAllByReceivedByUserIdAndDeletedAtIsNull(userId);
    }

    // =========================================
    // GET PAYMENTS BY STATUS
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByStatus(PaymentStatus status) {

        if (status == null) {

            throw new IllegalArgumentException(
                    "Payment status is required."
            );
        }

        return paymentRepository.findAllByDeletedAtIsNull()
                .stream()
                .filter(payment ->
                        payment.getPaymentStatus() == status
                )
                .toList();
    }

    // =========================================
    // GET TOTAL PAID AMOUNT
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getTotalPaidAmount(Long bookingId) {

        if (bookingId == null) {

            throw new IllegalArgumentException(
                    "Booking ID is required."
            );
        }

        validateBookingAccess(
                getExistingBooking(bookingId),
                getLoggedInUser()
        );

        return paymentRepository
                .findAllByBookingBookingIdAndDeletedAtIsNull(bookingId)
                .stream()
                .filter(payment ->
                        payment.getPaymentStatus() == PaymentStatus.COMPLETED
                )
                .map(Payment::getAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // =========================================
    // VERIFY PAYMENT
    // =========================================

    @Override
    public Payment verifyPayment(Long paymentId, Long receivedByUserId) {

        Payment payment = getExistingPayment(paymentId);

        if (payment.getPaymentStatus() != PaymentStatus.PENDING) {

            throw new IllegalStateException(
                    "Only pending payments can be verified."
            );
        }

        if (payment.getPaymentMethod() == PaymentMethod.CASH) {

            throw new IllegalStateException(
                    "Cash payments are completed at the gate."
            );
        }

        if (receivedByUserId == null) {

            throw new IllegalArgumentException(
                    "Gate staff user ID is required."
            );
        }

        User receiver = getLoggedInUser();

        if (receiver.getRole() == null
                || !"GATE".equals(receiver.getRole().name())) {

            throw new AccessDeniedException(
                    "Only gate staff can verify payments."
            );
        }

        if (!receiver.getUserId().equals(receivedByUserId)) {

            throw new AccessDeniedException(
                    "You cannot verify a payment using another user's ID."
            );
        }

        Booking booking = payment.getBooking();

        if (booking.getBookingStatus() == BookingStatus.CANCELLED
                || booking.getBookingStatus() == BookingStatus.COMPLETED) {

            throw new IllegalStateException(
                    "Payment verification is not allowed for this booking."
            );
        }

        BigDecimal remainingBeforeVerification =
                getRemainingAmount(booking.getBookingId());

        if (payment.getAmount().compareTo(remainingBeforeVerification) != 0) {

            throw new IllegalStateException(
                    "Payment amount no longer matches the outstanding booking balance."
            );
        }

        payment.setReceivedBy(receiver);
        payment.setPaymentStatus(PaymentStatus.COMPLETED);

        Payment savedPayment = paymentRepository.save(payment);

        refreshBookingPaymentStatus(booking);

        // Notify customer
        notificationService.createNotification(
                booking.getCustomer().getUserId(),
                "Payment Verified",
                "Your payment for booking #"
                        + booking.getBookingNumber()
                        + " has been verified successfully.",
                NotificationType.PAYMENT,
                savedPayment.getPaymentId()
        );

        return savedPayment;
    }

    // =========================================
    // GET REMAINING AMOUNT
    // =========================================

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getRemainingAmount(Long bookingId) {

        Booking booking = getExistingBooking(bookingId);

        validateBookingAccess(
                booking,
                getLoggedInUser()
        );

        BigDecimal totalFare = booking.getTotalFare();

        if (totalFare == null
                || totalFare.compareTo(BigDecimal.ZERO) < 0) {

            throw new IllegalStateException(
                    "Booking total fare is invalid."
            );
        }

        return totalFare.subtract(
                getTotalPaidAmount(bookingId)
        ).max(BigDecimal.ZERO);
    }

    // =========================================
    // REFUND PAYMENT
    // =========================================
//
//    @Override
//    public Payment refundPayment(Long paymentId) {
//
//        User loggedInUser = getLoggedInUser();
//
//        if (loggedInUser.getRole() == null
//                || !"GATE".equals(loggedInUser.getRole().name())) {
//
//            throw new AccessDeniedException(
//                    "Only gate staff can refund payments."
//            );
//        }
//
//        Payment payment = getExistingPayment(paymentId);
//
//        if (payment.getPaymentStatus() != PaymentStatus.COMPLETED) {
//
//            throw new IllegalStateException(
//                    "Only completed payments can be refunded."
//            );
//        }
//
//        payment.setPaymentStatus(PaymentStatus.REFUNDED);
//
//        Payment savedPayment = paymentRepository.save(payment);
//
//        refreshBookingPaymentStatus(payment.getBooking());
//
//        return savedPayment;
//    }
    @Override
    public Payment refundPayment(Long paymentId) {

        User loggedInUser = getLoggedInUser();

        if (!"GATE".equals(loggedInUser.getRole().name())) {
            throw new AccessDeniedException(
                    "Only gate staff can refund payments."
            );
        }

        Payment payment = getExistingPayment(paymentId);

        // Only completed payments can be refunded
        if (payment.getPaymentStatus() != PaymentStatus.COMPLETED) {
            throw new RuntimeException(
                    "Only completed payments can be refunded."
            );
        }

        // Booking must be cancelled first
        Booking booking = payment.getBooking();

        if (booking.getBookingStatus() != BookingStatus.CANCELLED) {
            throw new RuntimeException(
                    "Only cancelled bookings can be refunded."
            );
        }

        // Process refund
        payment.setPaymentStatus(PaymentStatus.REFUNDED);

        Payment refundedPayment = paymentRepository.save(payment);

        refreshBookingPaymentStatus(booking);

        return refundedPayment;
    }

    // =========================================
    // REFRESH BOOKING PAYMENT STATUS
    // =========================================

    private void refreshBookingPaymentStatus(Booking booking) {

        BigDecimal paid = getTotalPaidAmount(
                booking.getBookingId()
        );

        BigDecimal total = booking.getTotalFare();

        if (total != null && paid.compareTo(total) >= 0) {

            booking.setPaymentStatus(BookingPaymentStatus.PAID);

        } else {

            booking.setPaymentStatus(BookingPaymentStatus.UNPAID);

            if (booking.getBookingStatus() == BookingStatus.CONFIRMED) {

                booking.setBookingStatus(BookingStatus.PENDING);
            }
        }

        bookingRepository.save(booking);
    }

    // =========================================
    // GET LOGGED-IN USER
    // =========================================

    private User getLoggedInUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            throw new AccessDeniedException(
                    "Please login first."
            );
        }

        return userRepository.findByEmailAndDeletedAtIsNull(
                authentication.getName()
        ).orElseThrow(() ->
                new AccessDeniedException(
                        "Logged-in user not found."
                )
        );
    }

    // =========================================
    // VALIDATE BOOKING ACCESS
    // =========================================

    private void validateBookingAccess(
            Booking booking,
            User loggedInUser) {

        if (loggedInUser.getRole() != null
                && "CUSTOMER".equals(loggedInUser.getRole().name())
                && (booking.getCustomer() == null
                || !booking.getCustomer().getUserId()
                .equals(loggedInUser.getUserId()))) {

            throw new AccessDeniedException(
                    "You are not authorized to access this booking's payment."
            );
        }

        if (loggedInUser.getRole() == null
                || (!"CUSTOMER".equals(loggedInUser.getRole().name())
                && !"GATE".equals(loggedInUser.getRole().name()))) {

            throw new AccessDeniedException(
                    "You are not authorized to access payments."
            );
        }
    }

    // =========================================
    // GET EXISTING BOOKING
    // =========================================

    private Booking getExistingBooking(Long bookingId) {

        if (bookingId == null) {

            throw new IllegalArgumentException(
                    "Booking ID is required."
            );
        }

        return bookingRepository.findById(bookingId)
                .filter(booking ->
                        booking.getDeletedAt() == null
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Booking not found."
                        )
                );
    }

    // =========================================
    // GET EXISTING PAYMENT
    // =========================================

    private Payment getExistingPayment(Long paymentId) {

        if (paymentId == null) {

            throw new IllegalArgumentException(
                    "Payment ID is required."
            );
        }

        return paymentRepository.findById(paymentId)
                .filter(payment ->
                        payment.getDeletedAt() == null
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Payment not found with ID: " + paymentId
                        )
                );
    }
 // =========================================
 // GET LOGGED-IN CUSTOMER PAYMENT HISTORY
 // =========================================

 @Override
 @Transactional(readOnly = true)
 public List<Payment> getMyPayments() {

     User loggedInUser = getLoggedInUser();

     if (loggedInUser.getRole() == null
             || !"CUSTOMER".equals(loggedInUser.getRole().name())) {

         throw new AccessDeniedException(
                 "Only customers can access their payment history."
         );
     }

     return paymentRepository
             .findAllByBookingCustomerUserIdAndDeletedAtIsNullOrderByPaymentDateDesc(
                     loggedInUser.getUserId()
             );
 }
}