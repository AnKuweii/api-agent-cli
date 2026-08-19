package com.trainticket.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("🚄 仿12306火车票预订系统 API")
                        .description("基于 Spring Boot 3 + Vue 3 的火车票预订系统\n\n" +
                                "**三层架构：** 表现层(Controller) → 服务层(Service) → 持久化层(Mapper/MyBatis)\n\n" +
                                "**API 规范：** OpenAPI 3.0 (Swagger)")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("MXS")
                                .email("mxs@example.com"))
                        .license(new License()
                                .name("MIT")
                                .url("https://opensource.org/licenses/MIT"))
                )
                // JWT Bearer 认证
                .addSecurityItem(new SecurityRequirement().addList("BearerAuth"))
                .components(new Components()
                        .addSecuritySchemes("BearerAuth", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("在下方输入 JWT Token（登录后获取）"))
                );
    }
}
