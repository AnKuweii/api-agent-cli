package com.trainticket.service;

import com.trainticket.dto.TrainSearchRequest;
import com.trainticket.dto.TrainSearchResponse;
import java.util.List;

public interface TrainService {

    /**
     * 根据出发站、到达站、日期查询可购车次
     */
    List<TrainSearchResponse> searchTrains(TrainSearchRequest request);
}
