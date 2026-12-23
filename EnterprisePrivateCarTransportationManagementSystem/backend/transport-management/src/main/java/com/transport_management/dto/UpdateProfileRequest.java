package com.transport_management.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateProfileRequest {

    private String username;
    private String fullName;
    private String phone;
    private String address;
}