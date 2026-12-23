package com.transport_management.service;

import com.transport_management.entity.Payment;
import com.transport_management.enums.PaymentStatus;

import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;

public interface PaymentService {

    Payment recordPayment(Payment payment, MultipartFile image);

    List<Payment> getPaymentsByBooking(Long bookingId);

    List<Payment> getPaymentsByReceiver(Long userId);

    List<Payment> getPaymentsByStatus(PaymentStatus status);

    BigDecimal getTotalPaidAmount(Long bookingId);

    BigDecimal getRemainingAmount(Long bookingId);

    Payment verifyPayment(Long paymentId, Long receivedByUserId);

    Payment refundPayment(Long paymentId);
    List<Payment> getMyPayments();
}