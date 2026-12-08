package com.natyelle;

import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

/** Garante banco limpo (apaga tudo e reaplica as migrations) antes dos testes. */
@TestConfiguration
public class TestFlywayConfig {
    @Bean
    FlywayMigrationStrategy cleanMigrate() {
        return flyway -> { flyway.clean(); flyway.migrate(); };
    }
}
