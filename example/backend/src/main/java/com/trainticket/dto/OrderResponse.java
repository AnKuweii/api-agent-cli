package com.trainticket.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "订单信息")
public class OrderResponse {

    @Schema(description = "订单ID")
    private Long id;

    @Schema(description = "订单号", example = "T20260728001")
    private String orderNumber;

    @Schema(description = "车次号", example = "G101")
    private String trainNumber;

    @Schema(description = "出发站", example = "北京南")
    private String fromStation;

    @Schema(description = "到达站", example = "上海虹桥")
    private String toStation;

    @Schema(description = "出行日期", example = "2026-08-01")
    private String travelDate;

    @Schema(description = "出发时间", example = "06:00")
    private String departureTime;

    @Schema(description = "到达时间", example = "10:28")
    private String arrivalTime;

    @Schema(description = "座位类型", example = "二等座")
    private String seatType;

    @Schema(description = "票价")
    private Double price;

    @Schema(description = "乘客姓名")
    private String passengerName;

    @Schema(description = "身份证号")
    private String idCard;

    @Schema(description = "状态", example = "PAID")
    private String status;

    @Schema(description = "下单时间")
    private String createTime;
}
