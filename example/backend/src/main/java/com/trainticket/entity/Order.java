package com.trainticket.entity;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 订单实体
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {

    private Long id;

    /** 订单号（唯一） */
    private String orderNumber;

    /** 下单用户ID */
    private Long userId;

    /** 车次ID */
    private Long trainId;

    /** 出发站ID */
    private Long fromStationId;

    /** 到达站ID */
    private Long toStationId;

    /** 出行日期 */
    private LocalDate travelDate;

    /** 出发时间 */
    private String departureTime;

    /** 到达时间 */
    private String arrivalTime;

    /** 座位类型 */
    private String seatType;

    /** 票价 */
    private Double price;

    /** 乘客姓名 */
    private String passengerName;

    /** 身份证号 */
    private String idCard;

    /** 订单状态：PAID(已支付)、CANCELLED(已取消)、COMPLETED(已完成) */
    @Builder.Default
    private String status = "PAID";

    /** 下单时间 */
    private LocalDateTime createTime;
}
