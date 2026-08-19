package com.trainticket.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;

/**
 * 车次查询请求
 */
@Data
@Schema(description = "车次查询请求")
public class TrainSearchRequest {

    @NotBlank(message = "出发站不能为空")
    @Schema(description = "出发站代码", example = "BJP", required = true)
    private String fromStation;

    @NotBlank(message = "到达站不能为空")
    @Schema(description = "到达站代码", example = "SHH", required = true)
    private String toStation;

    @DateTimeFormat(pattern = "yyyy-MM-dd")
    @Schema(description = "出行日期", example = "2026-08-01", required = true)
    private LocalDate travelDate;
}
