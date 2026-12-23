package com.transport_management.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.transport_management.entity.Payment;

import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findAllByBookingBookingIdAndDeletedAtIsNull(Long bookingId);

    List<Payment> findAllByReceivedByUserIdAndDeletedAtIsNull(Long userId);

    List<Payment> findAllByDeletedAtIsNull();
    List<Payment> findAllByBookingCustomerUserIdAndDeletedAtIsNullOrderByPaymentDateDesc(
            Long userId
    );
}