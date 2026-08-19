package com.trainticket.entity;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Train {

    private Long id;
    private String trainNumber;        // 车次号，如 G101、D301
    private String trainType;          // G-高铁、D-动车、K-快速、T-特快、Z-直达

    /** 额定座位数 */
    private Integer totalSeats;
}
