package com.trainticket.mapper;

import com.trainticket.entity.Station;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface StationMapper {

    Station selectById(Long id);

    Station selectByCode(String code);

    List<Station> selectByNameOrCity(@Param("name") String name, @Param("city") String city);
}
