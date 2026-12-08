package com.natyelle.service;

import com.natyelle.exception.BusinessException;
import com.natyelle.model.*;
import com.natyelle.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras da agenda em UM so lugar (usadas ao cadastrar/editar e ao listar horarios livres):
 * dia de atendimento, expediente, intervalo, bloqueios e conflito com outros atendimentos.
 */
@Service
public class AgendaRegras {
    public record Violacao(int status, String mensagem) {}

    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HH:mm");
    private final HorarioFuncionamentoRepository horarios;
    private final BloqueioRepository bloqueios;
    private final AgendamentoRepository agendamentos;

    public AgendaRegras(HorarioFuncionamentoRepository horarios, BloqueioRepository bloqueios, AgendamentoRepository agendamentos) {
        this.horarios = horarios; this.bloqueios = bloqueios; this.agendamentos = agendamentos;
    }

    /** Fim = inicio + duracao. Recusa atendimentos que atravessariam a meia-noite. */
    public static LocalTime calcularFim(LocalDate data, LocalTime inicio, int duracaoMinutos) {
        LocalDateTime fim = LocalDateTime.of(data, inicio).plusMinutes(duracaoMinutos);
        if (!fim.toLocalDate().equals(data)) throw new BusinessException("O atendimento terminaria depois da meia-noite.");
        return fim.toLocalTime();
    }

    @Transactional(readOnly = true)
    public Optional<Violacao> verificar(LocalDate data, LocalTime inicio, LocalTime fim, Long ignorarId) {
        Optional<Violacao> expediente = verificarExpediente(data, inicio, fim);
        if (expediente.isPresent()) return expediente;

        List<BloqueioAgenda> bl = bloqueios.sobrepostos(data, inicio, fim);
        if (!bl.isEmpty()) {
            String motivo = bl.get(0).getMotivo();
            return Optional.of(new Violacao(409, "Horário bloqueado na agenda" + (motivo == null ? "." : " (" + motivo + ").")));
        }

        List<Agendamento> conflitos = agendamentos.conflitos(data, inicio, fim, ativos(), ignorarId == null ? -1L : ignorarId);
        if (!conflitos.isEmpty()) {
            Agendamento c = conflitos.get(0);
            return Optional.of(new Violacao(409, "Horário ocupado: " + c.getCliente().getNome() + " das "
                    + c.getHoraInicio().format(HM) + " às " + c.getHoraFim().format(HM) + "."));
        }
        return Optional.empty();
    }

    @Transactional(readOnly = true)
    public void exigirLivre(LocalDate data, LocalTime inicio, LocalTime fim, Long ignorarId) {
        verificar(data, inicio, fim, ignorarId).ifPresent(v -> { throw new BusinessException(v.status(), v.mensagem()); });
    }

    @Transactional(readOnly = true)
    public Optional<Violacao> verificarExpediente(LocalDate data, LocalTime inicio, LocalTime fim) {
        HorarioFuncionamento h = horarios.findByDiaSemana((short) data.getDayOfWeek().getValue()).orElse(null);
        if (h == null || !h.isAtivo() || h.getAbertura() == null || h.getFechamento() == null) {
            return Optional.of(new Violacao(400, "A profissional não atende neste dia da semana."));
        }
        if (inicio.isBefore(h.getAbertura()) || fim.isAfter(h.getFechamento())) {
            return Optional.of(new Violacao(400, "Fora do horário de funcionamento (" + h.getAbertura().format(HM) + " às " + h.getFechamento().format(HM) + ")."));
        }
        if (h.getIntervaloInicio() != null && inicio.isBefore(h.getIntervaloFim()) && fim.isAfter(h.getIntervaloInicio())) {
            return Optional.of(new Violacao(400, "O atendimento coincide com o intervalo (" + h.getIntervaloInicio().format(HM) + " às " + h.getIntervaloFim().format(HM) + ")."));
        }
        return Optional.empty();
    }

    /** Horarios de INICIO possiveis no dia para um servico de 'duracao' minutos, em passos de 'passo' minutos. */
    @Transactional(readOnly = true)
    public List<LocalTime> horariosLivres(LocalDate data, int duracao, int passo, Long ignorarId) {
        List<LocalTime> livres = new ArrayList<>();
        HorarioFuncionamento h = horarios.findByDiaSemana((short) data.getDayOfWeek().getValue()).orElse(null);
        if (h == null || !h.isAtivo() || h.getAbertura() == null || h.getFechamento() == null) return livres;
        for (LocalDateTime t = LocalDateTime.of(data, h.getAbertura()); ; t = t.plusMinutes(passo)) {
            LocalDateTime fim = t.plusMinutes(duracao);
            if (!fim.toLocalDate().equals(data) || fim.toLocalTime().isAfter(h.getFechamento())) break;
            if (verificar(data, t.toLocalTime(), fim.toLocalTime(), ignorarId).isEmpty()) livres.add(t.toLocalTime());
        }
        return livres;
    }

    public static List<StatusAgendamento> ativos() {
        return List.of(StatusAgendamento.PENDENTE, StatusAgendamento.CONFIRMADO, StatusAgendamento.CONCLUIDO);
    }
}
