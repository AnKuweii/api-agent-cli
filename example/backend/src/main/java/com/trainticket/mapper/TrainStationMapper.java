package com.trainticket.mapper;

import com.trainticket.entity.TrainStation;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TrainStationMapper {

    List<TrainStation> selectByTrainIdOrderByStopOrderAsc(Long trainId);

    List<TrainStation> selectByTrainIdAndStationIds(@Param("trainId") Long trainId,
                                                    @Param("stationIds") List<Long> stationIds);

    List<TrainStation> selectByStationId(Long stationId);
}
