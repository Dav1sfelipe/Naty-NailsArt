package com.natyelle.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * hoje/semana: atendimentos ativos (pendentes, confirmados e concluidos; cancelados nao contam).
 * confirmados/pendentes/concluidos/cancelados: contagem na semana atual (segunda a domingo).
 * proximos: proximos atendimentos pendentes ou confirmados a partir de agora.
 */
public record DashboardDto(LocalDate hoje, LocalDate semanaInicio, LocalDate semanaFim, long agendamentosHoje, long agendamentosSemana,
                           long confirmados, long pendentes, long concluidos, long cancelados, List<AgendamentoDto> proximos) {}
