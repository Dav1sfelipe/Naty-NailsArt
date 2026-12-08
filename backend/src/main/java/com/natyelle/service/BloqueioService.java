package com.natyelle.service;

import static com.natyelle.util.Textos.limpar;

import com.natyelle.dto.BloqueioDto;
import com.natyelle.dto.BloqueioRequest;
import com.natyelle.exception.BusinessException;
import com.natyelle.exception.NotFoundException;
import com.natyelle.model.Agendamento;
import com.natyelle.model.BloqueioAgenda;
import com.natyelle.repository.AgendamentoRepository;
import com.natyelle.repository.BloqueioRepository;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BloqueioService {
    private static final long MAX_DIAS = 366;
    private final BloqueioRepository repo;
    private final AgendamentoRepository agendamentos;
    public BloqueioService(BloqueioRepository repo, AgendamentoRepository agendamentos) { this.repo = repo; this.agendamentos = agendamentos; }

    @Transactional(readOnly = true)
    public List<BloqueioDto> listar(LocalDate de, LocalDate ate) {
        LocalDate ini = de == null ? LocalDate.of(2000, 1, 1) : de;
        LocalDate fim = ate == null ? LocalDate.of(2100, 12, 31) : ate;
        return repo.findByDataFimGreaterThanEqualAndDataInicioLessThanEqualOrderByDataInicioAsc(ini, fim).stream().map(BloqueioDto::de).toList();
    }

    @Transactional
    public BloqueioDto criar(BloqueioRequest r) {
        if (r.dataFim().isBefore(r.dataInicio())) throw new BusinessException("A data final não pode ser anterior à inicial.");
        if (ChronoUnit.DAYS.between(r.dataInicio(), r.dataFim()) > MAX_DIAS) throw new BusinessException("O período não pode passar de 366 dias.");
        boolean temIni = r.horaInicio() != null, temFim = r.horaFim() != null;
        if (temIni != temFim) throw new BusinessException("Informe o horário inicial e o final, ou deixe ambos vazios para bloquear o dia inteiro.");
        if (temIni && !r.horaFim().isAfter(r.horaInicio())) throw new BusinessException("O horário final deve ser depois do inicial.");

        // Nao bloqueia por cima de atendimentos ja marcados: a profissional decide antes (cancelar/remarcar).
        List<Agendamento> afetados = agendamentos.ativosNoPeriodo(r.dataInicio(), r.dataFim(), AgendaRegras.ativos()).stream()
                .filter(a -> !temIni || (a.getHoraInicio().isBefore(r.horaFim()) && a.getHoraFim().isAfter(r.horaInicio()))).toList();
        if (!afetados.isEmpty()) {
            throw new BusinessException(409, "Existe(m) " + afetados.size() + " atendimento(s) ativo(s) neste período. Cancele ou remarque antes de bloquear.");
        }
        BloqueioAgenda b = new BloqueioAgenda();
        b.setTipo(r.tipo()); b.setDataInicio(r.dataInicio()); b.setDataFim(r.dataFim());
        b.setHoraInicio(r.horaInicio()); b.setHoraFim(r.horaFim()); b.setMotivo(limpar(r.motivo()));
        return BloqueioDto.de(repo.saveAndFlush(b));
    }

    @Transactional
    public void remover(Long id) {
        repo.delete(repo.findById(id).orElseThrow(() -> new NotFoundException("Bloqueio não encontrado.")));
    }
}
