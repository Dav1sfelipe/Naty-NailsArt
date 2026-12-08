package com.natyelle.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AppConfig {
    /** Relogio no fuso do estabelecimento ("hoje" e "agora" da agenda). */
    @Bean
    Clock clock(@Value("${app.timezone}") String fuso) { return Clock.system(ZoneId.of(fuso)); }
}
