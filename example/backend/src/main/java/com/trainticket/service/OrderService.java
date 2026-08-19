package com.trainticket.service;

import com.trainticket.dto.BookingRequest;
import com.trainticket.dto.OrderResponse;
import java.util.List;

public interface OrderService {

    /** 购票下单 */
    OrderResponse createOrder(Long userId, BookingRequest request);

    /** 取消订单 */
    void cancelOrder(Long userId, String orderNumber);

    /** 查询用户订单 */
    List<OrderResponse> getUserOrders(Long userId);

    /** 根据用户名获取用户ID */
    Long getUserIdByUsername(String username);
}
