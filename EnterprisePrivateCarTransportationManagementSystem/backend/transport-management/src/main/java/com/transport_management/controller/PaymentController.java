package com.transport_management.controller;

import com.transport_management.entity.Payment;
import com.transport_management.enums.PaymentStatus;
import com.transport_management.service.PaymentService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    // =========================================
    // RECORD PAYMENT WITH TRANSACTION IMAGE
    // =========================================

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<Payment> recordPayment(
            @RequestPart("payment") Payment payment,
            @RequestPart(value = "image", required = false) MultipartFile image) {

        Payment savedPayment =
                paymentService.recordPayment(payment, image);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedPayment);
    }

    // =========================================
    // GET PAYMENTS BY BOOKING
    // =========================================

    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<List<Payment>> getPaymentsByBooking(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                paymentService.getPaymentsByBooking(bookingId)
        );
    }

    // =========================================
    // GET PAYMENTS BY RECEIVER
    // =========================================

    @GetMapping("/receiver/{userId}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Payment>> getPaymentsByReceiver(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                paymentService.getPaymentsByReceiver(userId)
        );
    }

    // =========================================
    // GET PAYMENTS BY STATUS
    // =========================================

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<List<Payment>> getPaymentsByStatus(
            @PathVariable PaymentStatus status) {

        return ResponseEntity.ok(
                paymentService.getPaymentsByStatus(status)
        );
    }

    // =========================================
    // GET TOTAL PAID AMOUNT
    // =========================================

    @GetMapping("/booking/{bookingId}/total-paid")
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<BigDecimal> getTotalPaidAmount(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                paymentService.getTotalPaidAmount(bookingId)
        );
    }

    // =========================================
    // GET REMAINING AMOUNT
    // =========================================

    @GetMapping("/booking/{bookingId}/remaining")
    @PreAuthorize("hasAnyRole('GATE', 'CUSTOMER')")
    public ResponseEntity<BigDecimal> getRemainingAmount(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                paymentService.getRemainingAmount(bookingId)
        );
    }

    // =========================================
    // VERIFY PAYMENT
    // =========================================

    @PutMapping("/{paymentId}/verify")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Payment> verifyPayment(
            @PathVariable Long paymentId,
            @RequestParam Long receivedByUserId) {

        Payment verifiedPayment =
                paymentService.verifyPayment(
                        paymentId,
                        receivedByUserId
                );

        return ResponseEntity.ok(verifiedPayment);
    }

    // =========================================
    // REFUND PAYMENT
    // =========================================

    @PutMapping("/{paymentId}/refund")
    @PreAuthorize("hasRole('GATE')")
    public ResponseEntity<Payment> refundPayment(
            @PathVariable Long paymentId) {

        Payment refundedPayment =
                paymentService.refundPayment(paymentId);

        return ResponseEntity.ok(refundedPayment);
    }
	 // =========================================
	 // GET  PAYMENT HISTORY
	 // =========================================

	 @GetMapping("/my-payments")
	 @PreAuthorize("hasRole('CUSTOMER')")
	 public ResponseEntity<List<Payment>> getMyPayments() {
	
	     return ResponseEntity.ok(
	             paymentService.getMyPayments()
	     );
	 }
}