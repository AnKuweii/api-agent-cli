package com.trainticket.mapper;

import com.trainticket.entity.Train;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TrainMapper {

    Train selectById(Long id);

    Train selectByTrainNumber(String trainNumber);

    List<Train> selectByIds(@Param("ids") List<Long> ids);
}
