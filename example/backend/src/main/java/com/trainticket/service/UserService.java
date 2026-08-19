package com.trainticket.service;

import com.trainticket.dto.*;
import com.trainticket.entity.User;

public interface UserService {

    /** 用户注册 */
    User register(RegisterRequest request);

    /** 用户登录，返回 JWT */
    LoginResponse login(LoginRequest request);

    /** 根据用户名查询 */
    User findByUsername(String username);

    /** 根据ID查询 */
    User findById(Long id);
}
