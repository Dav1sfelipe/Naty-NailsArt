package com.natyelle.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.natyelle.model.Agendamento;
import com.natyelle.model.StatusAgendamento;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public record AgendamentoDto(Long id, Long clienteId, String clienteNome, Long servicoId, String servicoNome,
                             LocalDate data,
                             @JsonFormat(pattern = "HH:mm") LocalTime horaInicio,
                             @JsonFormat(pattern = "HH:mm") LocalTime horaFim,
                             BigDecimal valor, String observacoes, StatusAgendamento status) {
    /** Deve ser chamado dentro de transacao (cliente e servico sao carregados sob demanda). */
    public static AgendamentoDto de(Agendamento a) {
        return new AgendamentoDto(a.getId(), a.getCliente().getId(), a.getCliente().getNome(), a.getServico().getId(),
                a.getServico().getNome(), a.getData(), a.getHoraInicio(), a.getHoraFim(), a.getValor(), a.getObservacoes(), a.getStatus());
    }
}
