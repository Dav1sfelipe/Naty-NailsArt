package com.natyelle.service;

import com.natyelle.dto.HorarioDto;
import com.natyelle.dto.HorariosRequest;
import com.natyelle.exception.BusinessException;
import com.natyelle.model.HorarioFuncionamento;
import com.natyelle.repository.HorarioFuncionamentoRepository;
import java.time.format.TextStyle;
import java.time.DayOfWeek;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HorarioService {
    private final HorarioFuncionamentoRepository repo;
    public HorarioService(HorarioFuncionamentoRepository repo) { this.repo = repo; }

    @Transactional(readOnly = true)
    public List<HorarioDto> listar() { return repo.findAllByOrderByDiaSemanaAsc().stream().map(HorarioService::dto).toList(); }

    @Transactional
    public List<HorarioDto> atualizar(HorariosRequest r) {
        Set<Integer> vistos = new HashSet<>();
        for (HorarioDto d : r.dias()) {
            String nome = DayOfWeek.of(d.diaSemana()).getDisplayName(TextStyle.FULL, new Locale("pt", "BR"));
            if (!vistos.add(d.diaSemana())) throw new BusinessException("Dia repetido: " + nome + ".");
            if (!d.ativo()) continue;
            if (d.abertura() == null || d.fechamento() == null) throw new BusinessException(nome + ": informe abertura e encerramento.");
            if (!d.fechamento().isAfter(d.abertura())) throw new BusinessException(nome + ": o encerramento deve ser depois da abertura.");
            boolean temIni = d.intervaloInicio() != null, temFim = d.intervaloFim() != null;
            if (temIni != temFim) throw new BusinessException(nome + ": informe o início e o fim do intervalo.");
            if (temIni && (!d.intervaloFim().isAfter(d.intervaloInicio()) || d.intervaloInicio().isBefore(d.abertura()) || d.intervaloFim().isAfter(d.fechamento()))) {
                throw new BusinessException(nome + ": o intervalo deve estar dentro do horário de funcionamento.");
            }
        }
        for (HorarioDto d : r.dias()) {
            HorarioFuncionamento h = repo.findByDiaSemana(d.diaSemana().shortValue()).orElseThrow(() -> new BusinessException("Dia inválido."));
            h.setAtivo(d.ativo());
            h.setAbertura(d.ativo() ? d.abertura() : null);
            h.setFechamento(d.ativo() ? d.fechamento() : null);
            h.setIntervaloInicio(d.ativo() ? d.intervaloInicio() : null);
            h.setIntervaloFim(d.ativo() ? d.intervaloFim() : null);
        }
        repo.flush();
        return listar();
    }

    private static HorarioDto dto(HorarioFuncionamento h) {
        return new HorarioDto((int) h.getDiaSemana(), h.isAtivo(), h.getAbertura(), h.getFechamento(), h.getIntervaloInicio(), h.getIntervaloFim());
    }
}
