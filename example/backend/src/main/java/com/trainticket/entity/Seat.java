package com.trainticket.entity;

import lombok.*;
import java.time.LocalDate;

/**
 * 座位库存实体
 * 按车次+日期+座位类型记录余票数量
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Seat {

    private Long id;

    /** 关联车次ID */
    private Long trainId;

    /** 出行日期 */
    private LocalDate travelDate;

    /** 座位类型：商务座、一等座、二等座、硬卧、软卧、硬座、无座 */
    private String seatType;

    /** 票价 */
    private Double price;

    /** 剩余票数 */
    private Integer remaining;
}
