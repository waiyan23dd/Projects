package com.transport_management.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class PasswordConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
    	BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    	String encodedPassword = encoder.encode("YourPassword123");
    	System.out.println(encodedPassword);
        return new BCryptPasswordEncoder();
    }
}