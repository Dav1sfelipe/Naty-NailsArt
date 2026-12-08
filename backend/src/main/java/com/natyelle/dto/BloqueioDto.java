package com.natyelle.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.natyelle.model.BloqueioAgenda;
import com.natyelle.model.TipoBloqueio;
import java.time.LocalDate;
import java.time.LocalTime;

public record BloqueioDto(Long id, TipoBloqueio tipo, LocalDate dataInicio, LocalDate dataFim,
                          @JsonFormat(pattern = "HH:mm") LocalTime horaInicio, @JsonFormat(pattern = "HH:mm") LocalTime horaFim, String motivo) {
    public static BloqueioDto de(BloqueioAgenda b) {
        return new BloqueioDto(b.getId(), b.getTipo(), b.getDataInicio(), b.getDataFim(), b.getHoraInicio(), b.getHoraFim(), b.getMotivo());
    }
}
