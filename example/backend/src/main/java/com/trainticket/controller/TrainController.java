package com.trainticket.controller;

import com.trainticket.dto.ApiResponse;
import com.trainticket.dto.TrainSearchRequest;
import com.trainticket.dto.TrainSearchResponse;
import com.trainticket.service.TrainService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trains")
@RequiredArgsConstructor
@Tag(name = "车次查询", description = "列车时刻表查询、余票查询")
@SecurityRequirement(name = "BearerAuth")
public class TrainController {

    private final TrainService trainService;

    @PostMapping("/search")
    @Operation(summary = "查询车次", description = "根据出发站、到达站、出行日期查询可购车次及余票信息")
    public ApiResponse<List<TrainSearchResponse>> search(@Valid @RequestBody TrainSearchRequest request) {
        List<TrainSearchResponse> results = trainService.searchTrains(request);
        return ApiResponse.ok(results);
    }
}
