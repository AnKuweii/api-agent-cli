package com.trainticket.entity;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Station {

    private Long id;
    private String name;               // 站名，如"北京南"
    private String code;               // 站代码，如"BJP"
    private String city;               // 所属城市
}
