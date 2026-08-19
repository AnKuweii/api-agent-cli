package com.trainticket.mapper;

import com.trainticket.entity.Seat;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDate;
import java.util.List;

@Mapper
public interface SeatMapper {

    List<Seat> selectByTrainIdAndTravelDate(@Param("trainId") Long trainId,
                                            @Param("travelDate") LocalDate travelDate);

    Seat selectByTrainIdAndTravelDateAndSeatType(@Param("trainId") Long trainId,
                                                 @Param("travelDate") LocalDate travelDate,
                                                 @Param("seatType") String seatType);

    int updateRemaining(@Param("id") Long id, @Param("remaining") Integer remaining);
}
