package com.trainticket.entity;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    private Long id;
    private String username;
    private String password;           // BCrypt 加密存储
    private String realName;           // 真实姓名
    private String idCard;             // 身份证号
    private String phone;

    @Builder.Default
    private String role = "USER";      // USER / ADMIN
}
