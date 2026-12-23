//package com.transport_management.serviceImpl;
//
//import com.transport_management.entity.OtpVerification;
//import com.transport_management.entity.User;
//
//import com.transport_management.repository.OtpVerificationRepository;
//import com.transport_management.repository.UserRepository;
//
//import com.transport_management.service.EmailService;
//import com.transport_management.service.OtpVerificationService;
//
//import lombok.RequiredArgsConstructor;
//
//import org.springframework.stereotype.Service;
//import org.springframework.transaction.annotation.Transactional;
//
//import java.time.LocalDateTime;
//import java.security.SecureRandom;
//
//@Service
//@RequiredArgsConstructor
//public class OtpVerificationServiceImpl
//        implements OtpVerificationService {
//
//    private final OtpVerificationRepository otpVerificationRepository;
//    private final UserRepository userRepository;
//    private final EmailService emailService;
//
//    private static final int OTP_EXPIRATION_MINUTES = 5;
//
//    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
//
//    private String generateOtpCode() {
//        return String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
//    }
//
//    @Override
//    public String generateOtp(String email) {
//        User user = userRepository.findByEmailAndDeletedAtIsNull(email)
//                .orElseThrow(() -> new RuntimeException("User not found"));
//
//        if (Boolean.TRUE.equals(user.getEnabled())) {
//            throw new RuntimeException("Email is already verified");
//        }
//
//        return createAndSendOtp(user);
//    }
//
//   private String createAndSendOtp(User user) {
//
//    String otpCode = String.format(
//            "%06d",
//            SECURE_RANDOM.nextInt(1_000_000)
//    );
//
//    // Invalidate previous OTP
//    otpVerificationRepository
//            .findFirstByEmailAndUsedFalseAndDeletedAtIsNullOrderByOtpIdDesc(user.getEmail())
//            .ifPresent(oldOtp -> {
//                oldOtp.setUsed(true);
//                otpVerificationRepository.save(oldOtp);
//            });
//
//    OtpVerification otp = new OtpVerification();
//    otp.setEmail(user.getEmail());
//    otp.setOtp(otpCode);
//    otp.setUser(user);
//    otp.setUsed(false);
//    otp.setExpiredAt(LocalDateTime.now().plusMinutes(5));
//
//    otpVerificationRepository.save(otp);
//
//    emailService.sendOtpEmail(user.getEmail(), otpCode);
//
//    return otpCode;
//}
//
//    @Override
//    @Transactional
//    public boolean verifyOtp(String email, String otpCode) {
//
//        OtpVerification otp = otpVerificationRepository
//                .findFirstByEmailAndUsedFalseAndDeletedAtIsNullOrderByOtpIdDesc(email)
//                .orElseThrow(() ->
//                        new IllegalArgumentException(
//                                "OTP not found. Please request a new OTP."
//                        )
//                );
//
//        if (otp.getExpiredAt().isBefore(LocalDateTime.now())
//                || otp.getExpiredAt().isEqual(LocalDateTime.now())) {
//
//            otp.setUsed(true);
//            otpVerificationRepository.save(otp);
//
//            throw new IllegalArgumentException(
//                    "OTP has expired. Please request a new OTP."
//            );
//        }
//
//        if (!otp.getOtp().equals(otpCode)) {
//            throw new IllegalArgumentException("Invalid OTP.");
//        }
//
//        otp.setUsed(true);
//        otpVerificationRepository.save(otp);
//
//        User user = otp.getUser();
//
//        if (user == null) {
//            throw new IllegalArgumentException(
//                    "User associated with OTP not found."
//            );
//        }
//
//        user.setEnabled(true);
//
//        userRepository.save(user);
//
//        return true;
//    }
//
//    @Override
//    @Transactional
//    public void resendOtp(String email) {
//
//        User user = userRepository.findByEmailAndDeletedAtIsNull(email)
//                .orElseThrow(() ->
//                        new IllegalArgumentException("User not found.")
//                );
//
//        if (Boolean.TRUE.equals(user.getEnabled())) {
//            throw new IllegalArgumentException(
//                    "This email has already been verified."
//            );
//        }
//
//        createAndSendOtp(user);
//    }
//    @Override
//    @Transactional
//    public void generatePasswordChangeOtp(String email) {
//
//        User user = userRepository.findByEmailAndDeletedAtIsNull(email)
//                .orElseThrow(() ->
//                        new IllegalArgumentException("User not found.")
//                );
//
//        if (!Boolean.TRUE.equals(user.getEnabled())) {
//            throw new IllegalArgumentException(
//                    "Please verify your email before changing your password."
//            );
//        }
//
//        createAndSendOtp(user);
//    }
//
//    @Override
//    @Transactional
//    public boolean verifyPasswordChangeOtp(String email, String otpCode) {
//
//        OtpVerification otp = otpVerificationRepository
//                .findFirstByEmailAndUsedFalseAndDeletedAtIsNullOrderByOtpIdDesc(email)
//                .orElseThrow(() ->
//                        new IllegalArgumentException(
//                                "OTP not found. Please request a new OTP."
//                        )
//                );
//
//        if (otp.getExpiredAt().isBefore(LocalDateTime.now())
//                || otp.getExpiredAt().isEqual(LocalDateTime.now())) {
//
//            otp.setUsed(true);
//            otpVerificationRepository.save(otp);
//
//            throw new IllegalArgumentException(
//                    "OTP has expired. Please request a new OTP."
//            );
//        }
//
//        if (!otp.getOtp().equals(otpCode)) {
//            throw new IllegalArgumentException("Invalid OTP.");
//        }
//
//        otp.setUsed(true);
//        otpVerificationRepository.save(otp);
//
//        return true;
//    }
//}


package com.transport_management.serviceImpl;

import com.transport_management.entity.OtpVerification;
import com.transport_management.entity.User;
import com.transport_management.repository.OtpVerificationRepository;
import com.transport_management.repository.UserRepository;
import com.transport_management.service.EmailService;
import com.transport_management.service.OtpVerificationService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Transactional
public class OtpVerificationServiceImpl implements OtpVerificationService {

    private final OtpVerificationRepository otpVerificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    private static final int OTP_EXPIRATION_MINUTES = 5;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private String generateOtpCode() {
        return String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
    }

    @Override
    public String generateOtp(String email) {

        User user = userRepository.findByEmailAndDeletedAtIsNull(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (Boolean.TRUE.equals(user.getEnabled())) {
            throw new RuntimeException("Email is already verified");
        }

        return createAndSendOtp(user);
    }

    private String createAndSendOtp(User user) {

        String otpCode = generateOtpCode();

        // Send email first. If sending fails, do not replace the previous OTP.
        emailService.sendOtpEmail(user.getEmail(), otpCode);

        // Invalidate previous OTP after successful email sending.
        otpVerificationRepository
                .findFirstByEmailAndUsedFalseAndDeletedAtIsNullOrderByOtpIdDesc(
                        user.getEmail()
                )
                .ifPresent(oldOtp -> {
                    oldOtp.setUsed(true);
                    otpVerificationRepository.save(oldOtp);
                });

        OtpVerification otp = new OtpVerification();

        otp.setEmail(user.getEmail());
        otp.setOtp(otpCode);
        otp.setUser(user);
        otp.setUsed(false);
        otp.setExpiredAt(
                LocalDateTime.now().plusMinutes(OTP_EXPIRATION_MINUTES)
        );

        otpVerificationRepository.save(otp);

        return otpCode;
    }

    @Override
    public boolean verifyOtp(String email, String otpCode) {

        OtpVerification otp = otpVerificationRepository
                .findFirstByEmailAndUsedFalseAndDeletedAtIsNullOrderByOtpIdDesc(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "OTP not found. Please request a new OTP."
                        )
                );

        if (!otp.getExpiredAt().isAfter(LocalDateTime.now())) {

            otp.setUsed(true);
            otpVerificationRepository.save(otp);

            throw new IllegalArgumentException(
                    "OTP has expired. Please request a new OTP."
            );
        }

        if (!otp.getOtp().equals(otpCode)) {
            throw new IllegalArgumentException("Invalid OTP.");
        }

        otp.setUsed(true);
        otpVerificationRepository.save(otp);

        User user = otp.getUser();

        if (user == null) {
            throw new IllegalArgumentException(
                    "User associated with OTP not found."
            );
        }

        user.setEnabled(true);
        userRepository.save(user);

        return true;
    }

    @Override
    public void resendOtp(String email) {

        User user = userRepository.findByEmailAndDeletedAtIsNull(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        if (Boolean.TRUE.equals(user.getEnabled())) {
            throw new IllegalArgumentException(
                    "This email has already been verified."
            );
        }

        createAndSendOtp(user);
    }

    @Override
    public void generatePasswordChangeOtp(String email) {

        User user = userRepository.findByEmailAndDeletedAtIsNull(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new IllegalArgumentException(
                    "Please verify your email before changing your password."
            );
        }

        createAndSendOtp(user);
    }

    @Override
    public boolean verifyPasswordChangeOtp(String email, String otpCode) {

        OtpVerification otp = otpVerificationRepository
                .findFirstByEmailAndUsedFalseAndDeletedAtIsNullOrderByOtpIdDesc(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "OTP not found. Please request a new OTP."
                        )
                );

        if (!otp.getExpiredAt().isAfter(LocalDateTime.now())) {

            otp.setUsed(true);
            otpVerificationRepository.save(otp);

            throw new IllegalArgumentException(
                    "OTP has expired. Please request a new OTP."
            );
        }

        if (!otp.getOtp().equals(otpCode)) {
            throw new IllegalArgumentException("Invalid OTP.");
        }

        otp.setUsed(true);
        otpVerificationRepository.save(otp);

        return true;
    }
}
