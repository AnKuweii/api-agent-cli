package com.trainticket.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import java.time.LocalDate;

/**
 * 购票请求
 */
@Data
@Schema(description = "购票请求")
public class BookingRequest {

    @NotBlank(message = "车次号不能为空")
    @Schema(description = "车次号", example = "G101", required = true)
    private String trainNumber;

    @NotBlank(message = "出发站不能为空")
    @Schema(description = "出发站代码", example = "BJP", required = true)
    private String fromStation;

    @NotBlank(message = "到达站不能为空")
    @Schema(description = "到达站代码", example = "SHH", required = true)
    private String toStation;

    @NotNull(message = "出行日期不能为空")
    @Schema(description = "出行日期", example = "2026-08-01", required = true)
    private LocalDate travelDate;

    @NotBlank(message = "座位类型不能为空")
    @Schema(description = "座位类型", example = "二等座", required = true)
    private String seatType;

    @NotBlank(message = "乘客姓名不能为空")
    @Schema(description = "乘客姓名", example = "张三", required = true)
    private String passengerName;

    @Pattern(regexp = "^\\d{17}[\\dXx]$", message = "身份证号格式不正确")
    @Schema(description = "身份证号", example = "110101199001011234", required = true)
    private String idCard;
}
