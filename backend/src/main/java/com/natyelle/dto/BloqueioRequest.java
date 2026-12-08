package com.natyelle.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.natyelle.model.TipoBloqueio;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

/** Sem horaInicio/horaFim = dia(s) inteiro(s) (folga, ferias). Com horas = esse intervalo em cada dia do periodo. */
public record BloqueioRequest(
        @NotNull(message = "Informe o tipo") TipoBloqueio tipo,
        @NotNull(message = "Informe a data inicial") LocalDate dataInicio,
        @NotNull(message = "Informe a data final") LocalDate dataFim,
        @JsonFormat(pattern = "HH:mm") LocalTime horaInicio,
        @JsonFormat(pattern = "HH:mm") LocalTime horaFim,
        @Size(max = 200, message = "Máximo de 200 caracteres") String motivo) {}
