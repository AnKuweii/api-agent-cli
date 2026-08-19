package com.trainticket.service.impl;

import com.trainticket.dto.TrainSearchRequest;
import com.trainticket.dto.TrainSearchResponse;
import com.trainticket.entity.*;
import com.trainticket.mapper.*;
import com.trainticket.service.TrainService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TrainServiceImpl implements TrainService {

    private final StationMapper stationMapper;
    private final TrainStationMapper trainStationMapper;
    private final SeatMapper seatMapper;
    private final TrainMapper trainMapper;

    @Override
    public List<TrainSearchResponse> searchTrains(TrainSearchRequest request) {
        // 1. 查询出发站和到达站
        Station fromStation = stationMapper.selectByCode(request.getFromStation());
        if (fromStation == null) {
            throw new RuntimeException("出发站不存在: " + request.getFromStation());
        }
        Station toStation = stationMapper.selectByCode(request.getToStation());
        if (toStation == null) {
            throw new RuntimeException("到达站不存在: " + request.getToStation());
        }

        if (fromStation.getId().equals(toStation.getId())) {
            throw new RuntimeException("出发站和到达站不能相同");
        }

        // 2. 找出所有经过出发站和到达站的列车
        List<TrainStation> fromStops = trainStationMapper.selectByStationId(fromStation.getId());
        List<TrainStation> toStops = trainStationMapper.selectByStationId(toStation.getId());

        // 按车次分组
        Map<Long, TrainStation> fromMap = fromStops.stream()
                .collect(Collectors.toMap(TrainStation::getTrainId, ts -> ts));
        Map<Long, TrainStation> toMap = toStops.stream()
                .collect(Collectors.toMap(TrainStation::getTrainId, ts -> ts));

        if (fromMap.isEmpty()) {
            return new ArrayList<>();
        }

        List<Train> trains = trainMapper.selectByIds(new ArrayList<>(fromMap.keySet()));
        Map<Long, Train> trainMap = trains.stream()
                .collect(Collectors.toMap(Train::getId, t -> t));

        List<TrainSearchResponse> results = new ArrayList<>();

        for (Long trainId : fromMap.keySet()) {
            TrainStation fromTS = fromMap.get(trainId);
            TrainStation toTS = toMap.get(trainId);
            Train train = trainMap.get(trainId);

            // 必须是经过出发站后才到到达站（站序递增）
            if (toTS == null || fromTS.getStopOrder() >= toTS.getStopOrder()) {
                continue;
            }

            // 查询该车次该日期的余票信息
            List<Seat> seats = seatMapper.selectByTrainIdAndTravelDate(trainId, request.getTravelDate());

            TrainSearchResponse response = TrainSearchResponse.builder()
                    .trainNumber(train.getTrainNumber())
                    .trainType(train.getTrainType())
                    .fromStation(fromStation.getName())
                    .toStation(toStation.getName())
                    .departureTime(fromTS.getDepartureTime().toString())
                    .arrivalTime(toTS.getArrivalTime().toString())
                    .duration(formatDuration(fromTS.getDepartureTime(), toTS.getArrivalTime()))
                    .seats(seats.stream()
                            .map(s -> TrainSearchResponse.SeatInfo.builder()
                                    .seatType(s.getSeatType())
                                    .price(s.getPrice())
                                    .remaining(s.getRemaining())
                                    .build())
                            .collect(Collectors.toList()))
                    .build();

            results.add(response);
        }

        return results;
    }

    /** 计算历时，如 "4时28分" */
    private String formatDuration(java.time.LocalTime departure, java.time.LocalTime arrival) {
        long minutes = Duration.between(departure, arrival).toMinutes();
        return (minutes / 60) + "时" + (minutes % 60) + "分";
    }
}
