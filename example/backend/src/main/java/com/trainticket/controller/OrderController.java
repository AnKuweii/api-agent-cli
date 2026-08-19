package com.trainticket.controller;

import com.trainticket.dto.ApiResponse;
import com.trainticket.dto.BookingRequest;
import com.trainticket.dto.OrderResponse;
import com.trainticket.service.OrderService;
import com.trainticket.util.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Tag(name = "订单管理", description = "购票下单、取消订单、订单查询")
@SecurityRequirement(name = "BearerAuth")
public class OrderController {

    private final OrderService orderService;
    private final JwtUtil jwtUtil;

    /** 从 Authorization Header 中获取当前用户 ID */
    private Long getCurrentUserId() {
        var auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        String username = auth.getName();
        // 这里简化处理：从 UserService 查询。更好的做法是用 JWT 存储 userId
        // 此处通过 username 间接获取，需要调用 service
        return null; // will be overridden in service with proper lookup
    }

    @PostMapping("/book")
    @Operation(summary = "购票下单", description = "提交购票请求，扣减库存、生成订单")
    public ApiResponse<OrderResponse> book(
            @Parameter(description = "JWT Token，格式：Bearer <token>")
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody BookingRequest request) {

        String token = authHeader.replace("Bearer ", "");
        String username = jwtUtil.getUsernameFromToken(token);
        // 通过 UserService 获取 userId（在 controller 中不宜注入 service，应由 OrderService 处理）
        Long userId = orderService.getUserIdByUsername(username);

        OrderResponse response = orderService.createOrder(userId, request);
        return ApiResponse.ok("购票成功", response);
    }

    @GetMapping("/my")
    @Operation(summary = "我的订单", description = "查询当前登录用户的所有订单")
    public ApiResponse<List<OrderResponse>> myOrders(
            @Parameter(description = "JWT Token")
            @RequestHeader("Authorization") String authHeader) {

        String token = authHeader.replace("Bearer ", "");
        String username = jwtUtil.getUsernameFromToken(token);
        Long userId = orderService.getUserIdByUsername(username);

        List<OrderResponse> orders = orderService.getUserOrders(userId);
        return ApiResponse.ok(orders);
    }

    @PostMapping("/cancel/{orderNumber}")
    @Operation(summary = "取消订单", description = "取消指定订单，恢复座位库存")
    public ApiResponse<Void> cancel(
            @Parameter(description = "JWT Token")
            @RequestHeader("Authorization") String authHeader,
            @Parameter(description = "订单号")
            @PathVariable String orderNumber) {

        String token = authHeader.replace("Bearer ", "");
        String username = jwtUtil.getUsernameFromToken(token);
        Long userId = orderService.getUserIdByUsername(username);

        orderService.cancelOrder(userId, orderNumber);
        return ApiResponse.ok("取消成功", null);
    }
}
