package com.trainticket.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

/**
 * 车次查询结果
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "车次查询结果")
public class TrainSearchResponse {

    @Schema(description = "车次号", example = "G101")
    private String trainNumber;

    @Schema(description = "列车类型", example = "G")
    private String trainType;

    @Schema(description = "出发站名", example = "北京南")
    private String fromStation;

    @Schema(description = "到达站名", example = "上海虹桥")
    private String toStation;

    @Schema(description = "出发时间", example = "06:00")
    private String departureTime;

    @Schema(description = "到达时间", example = "10:28")
    private String arrivalTime;

    @Schema(description = "历时", example = "4时28分")
    private String duration;

    /** 剩余座位信息 */
    @Schema(description = "座位信息列表")
    private List<SeatInfo> seats;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    @Schema(description = "座位信息")
    public static class SeatInfo {

        @Schema(description = "座位类型", example = "二等座")
        private String seatType;

        @Schema(description = "票价", example = "553.0")
        private Double price;

        @Schema(description = "剩余票数")
        private Integer remaining;
    }
}
