package com.trainticket.entity;

import lombok.*;
import java.time.LocalTime;

/**
 * 车次时刻表实体
 * 表示某趟列车经过某个站的时刻信息（包含到达/出发时间、停留序号）
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrainStation {

    private Long id;

    /** 关联车次ID */
    private Long trainId;

    /** 关联站点ID */
    private Long stationId;

    /** 站序（1, 2, 3...） */
    private Integer stopOrder;

    /** 到达时间 */
    private LocalTime arrivalTime;

    /** 出发时间 */
    private LocalTime departureTime;

    /** 距始发站里程（公里） */
    private Integer distance;
}
