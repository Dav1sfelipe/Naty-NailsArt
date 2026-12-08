package com.natyelle.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.*;
import java.time.LocalTime;

/** diaSemana: 1 = segunda ... 7 = domingo. Dia inativo ignora os horarios. */
public record HorarioDto(
        @NotNull(message = "Informe o dia da semana") @Min(value = 1, message = "Dia inválido") @Max(value = 7, message = "Dia inválido") Integer diaSemana,
        boolean ativo,
        @JsonFormat(pattern = "HH:mm") LocalTime abertura,
        @JsonFormat(pattern = "HH:mm") LocalTime fechamento,
        @JsonFormat(pattern = "HH:mm") LocalTime intervaloInicio,
        @JsonFormat(pattern = "HH:mm") LocalTime intervaloFim) {}
