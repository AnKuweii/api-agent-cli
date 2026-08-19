package com.trainticket.service.impl;

import com.trainticket.dto.BookingRequest;
import com.trainticket.dto.OrderResponse;
import com.trainticket.entity.*;
import com.trainticket.mapper.*;
import com.trainticket.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderMapper orderMapper;
    private final UserMapper userMapper;
    private final TrainMapper trainMapper;
    private final StationMapper stationMapper;
    private final TrainStationMapper trainStationMapper;
    private final SeatMapper seatMapper;

    @Override
    @Transactional
    public OrderResponse createOrder(Long userId, BookingRequest request) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            throw new RuntimeException("用户不存在");
        }

        Train train = trainMapper.selectByTrainNumber(request.getTrainNumber());
        if (train == null) {
            throw new RuntimeException("车次不存在: " + request.getTrainNumber());
        }

        Station from = stationMapper.selectByCode(request.getFromStation());
        if (from == null) {
            throw new RuntimeException("出发站不存在");
        }
        Station to = stationMapper.selectByCode(request.getToStation());
        if (to == null) {
            throw new RuntimeException("到达站不存在");
        }

        // 查询座位库存并扣减
        Seat seat = seatMapper.selectByTrainIdAndTravelDateAndSeatType(
                train.getId(), request.getTravelDate(), request.getSeatType());
        if (seat == null) {
            throw new RuntimeException("该车次该日期无此类型座位");
        }

        if (seat.getRemaining() <= 0) {
            throw new RuntimeException("该座位类型已售罄");
        }

        seat.setRemaining(seat.getRemaining() - 1);
        seatMapper.updateRemaining(seat.getId(), seat.getRemaining());

        // 获取出发/到达时刻
        List<TrainStation> stops = trainStationMapper.selectByTrainIdOrderByStopOrderAsc(train.getId());
        String departureTime = stops.stream()
                .filter(ts -> ts.getStationId().equals(from.getId()))
                .findFirst().map(ts -> ts.getDepartureTime().toString()).orElse("--");
        String arrivalTime = stops.stream()
                .filter(ts -> ts.getStationId().equals(to.getId()))
                .findFirst().map(ts -> ts.getArrivalTime().toString()).orElse("--");

        // 创建订单
        Order order = Order.builder()
                .orderNumber("T" + System.currentTimeMillis())
                .userId(user.getId())
                .trainId(train.getId())
                .fromStationId(from.getId())
                .toStationId(to.getId())
                .travelDate(request.getTravelDate())
                .departureTime(departureTime)
                .arrivalTime(arrivalTime)
                .seatType(request.getSeatType())
                .price(seat.getPrice())
                .passengerName(request.getPassengerName())
                .idCard(request.getIdCard())
                .status("PAID")
                .createTime(LocalDateTime.now())
                .build();

        orderMapper.insert(order);

        return toOrderResponse(order, train, from, to);
    }

    @Override
    @Transactional
    public void cancelOrder(Long userId, String orderNumber) {
        Order order = orderMapper.selectByOrderNumber(orderNumber);
        if (order == null) {
            throw new RuntimeException("订单不存在");
        }

        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("无权操作此订单");
        }

        if ("CANCELLED".equals(order.getStatus())) {
            throw new RuntimeException("订单已取消");
        }

        orderMapper.updateStatus(order.getId(), "CANCELLED");

        // 恢复座位库存
        Seat seat = seatMapper.selectByTrainIdAndTravelDateAndSeatType(
                order.getTrainId(), order.getTravelDate(), order.getSeatType());
        if (seat != null) {
            seat.setRemaining(seat.getRemaining() + 1);
            seatMapper.updateRemaining(seat.getId(), seat.getRemaining());
        }
    }

    @Override
    public List<OrderResponse> getUserOrders(Long userId) {
        return orderMapper.selectUserOrders(userId);
    }

    @Override
    public Long getUserIdByUsername(String username) {
        User user = userMapper.selectByUsername(username);
        if (user == null) {
            throw new RuntimeException("用户不存在: " + username);
        }
        return user.getId();
    }

    private OrderResponse toOrderResponse(Order order, Train train, Station from, Station to) {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
        return OrderResponse.builder()
                .id(order.getId())
                .orderNumber(order.getOrderNumber())
                .trainNumber(train.getTrainNumber())
                .fromStation(from.getName())
                .toStation(to.getName())
                .travelDate(order.getTravelDate().toString())
                .departureTime(order.getDepartureTime())
                .arrivalTime(order.getArrivalTime())
                .seatType(order.getSeatType())
                .price(order.getPrice())
                .passengerName(order.getPassengerName())
                .idCard(order.getIdCard())
                .status(order.getStatus())
                .createTime(order.getCreateTime() != null ? order.getCreateTime().format(fmt) : null)
                .build();
    }
}
