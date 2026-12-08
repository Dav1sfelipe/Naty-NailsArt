package com.natyelle.service;

import com.natyelle.dto.AgendamentoDto;
import com.natyelle.dto.DashboardDto;
import com.natyelle.model.StatusAgendamento;
import com.natyelle.repository.AgendamentoRepository;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {
    private final AgendamentoRepository repo;
    private final Clock clock;
    public DashboardService(AgendamentoRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    @Transactional(readOnly = true)
    public DashboardDto resumo(int limiteProximos) {
        LocalDate hoje = LocalDate.now(clock);
        LocalTime agora = LocalTime.now(clock);
        LocalDate ini = hoje.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate fim = ini.plusDays(6);
        List<AgendamentoDto> proximos = repo.proximos(List.of(StatusAgendamento.PENDENTE, StatusAgendamento.CONFIRMADO), hoje, agora,
                PageRequest.of(0, Math.max(1, Math.min(limiteProximos, 50)))).stream().map(AgendamentoDto::de).toList();
        return new DashboardDto(hoje, ini, fim,
                repo.countByDataAndStatusIn(hoje, AgendaRegras.ativos()),
                repo.countByDataBetweenAndStatusIn(ini, fim, AgendaRegras.ativos()),
                repo.countByDataBetweenAndStatus(ini, fim, StatusAgendamento.CONFIRMADO),
                repo.countByDataBetweenAndStatus(ini, fim, StatusAgendamento.PENDENTE),
                repo.countByDataBetweenAndStatus(ini, fim, StatusAgendamento.CONCLUIDO),
                repo.countByDataBetweenAndStatus(ini, fim, StatusAgendamento.CANCELADO),
                proximos);
    }
}
