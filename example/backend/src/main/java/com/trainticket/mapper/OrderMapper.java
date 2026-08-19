package com.trainticket.mapper;

import com.trainticket.dto.OrderResponse;
import com.trainticket.entity.Order;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface OrderMapper {

    int insert(Order order);

    Order selectByOrderNumber(String orderNumber);

    int updateStatus(@Param("id") Long id, @Param("status") String status);

    List<OrderResponse> selectUserOrders(Long userId);
}
