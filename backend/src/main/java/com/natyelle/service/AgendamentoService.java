package com.natyelle.service;

import static com.natyelle.util.Textos.limpar;

import com.natyelle.dto.*;
import com.natyelle.exception.BusinessException;
import com.natyelle.exception.NotFoundException;
import com.natyelle.model.*;
import com.natyelle.repository.*;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AgendamentoService {
    private final AgendamentoRepository repo;
    private final ServicoRepository servicos;
    private final ClienteService clientes;
    private final AgendaRegras regras;

    public AgendamentoService(AgendamentoRepository repo, ServicoRepository servicos, ClienteService clientes, AgendaRegras regras) {
        this.repo = repo; this.servicos = servicos; this.clientes = clientes; this.regras = regras;
    }

    @Transactional(readOnly = true)
    public List<AgendamentoDto> listar(LocalDate de, LocalDate ate, StatusAgendamento status, Long clienteId) {
        if (de != null && ate != null && ate.isBefore(de)) throw new BusinessException("A data final não pode ser anterior à inicial.");
        Specification<Agendamento> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (de != null) p.add(cb.greaterThanOrEqualTo(root.get("data"), de));
            if (ate != null) p.add(cb.lessThanOrEqualTo(root.get("data"), ate));
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (clienteId != null) p.add(cb.equal(root.get("cliente").get("id"), clienteId));
            return cb.and(p.toArray(new Predicate[0]));
        };
        return repo.findAll(spec, Sort.by("data", "horaInicio")).stream().map(AgendamentoDto::de).toList();
    }

    @Transactional(readOnly = true)
    public AgendamentoDto obter(Long id) { return AgendamentoDto.de(buscar(id)); }

    @Transactional
    public AgendamentoDto criar(AgendamentoRequest r) {
        Servico s = servicoDisponivel(r.servicoId());
        Cliente c = clientes.resolver(r.clienteId(), r.clienteNome());
        if (c == null) throw new BusinessException("Informe o nome da cliente.");
        StatusAgendamento status = r.status() == null ? StatusAgendamento.PENDENTE : r.status();
        LocalTime fim = AgendaRegras.calcularFim(r.data(), r.horaInicio(), s.getDuracaoMinutos());
        if (status.ativo()) regras.exigirLivre(r.data(), r.horaInicio(), fim, null);

        Agendamento a = new Agendamento();
        a.setCliente(c); a.setServico(s); a.setData(r.data());
        a.setHoraInicio(r.horaInicio()); a.setHoraFim(fim);
        a.setValor(r.valor() != null ? r.valor() : s.getPreco());
        a.setObservacoes(limpar(r.observacoes()));
        a.setStatus(status);
        // saveAndFlush: se duas requisicoes simultaneas passarem pela verificacao, a exclusion constraint do banco barra a segunda (409).
        return AgendamentoDto.de(repo.saveAndFlush(a));
    }

    @Transactional
    public AgendamentoDto atualizar(Long id, AgendamentoRequest r) {
        Agendamento a = buscar(id);
        Servico s = servicos.findById(r.servicoId()).orElseThrow(() -> new BusinessException("Serviço não encontrado."));
        boolean mesmoServico = s.getId().equals(a.getServico().getId());
        if (!s.isAtivo() && !mesmoServico) throw new BusinessException("Este serviço está desativado e não pode ser usado em novos agendamentos.");

        StatusAgendamento novo = r.status() == null ? a.getStatus() : r.status();
        boolean mudouAgenda = !r.data().equals(a.getData()) || !r.horaInicio().equals(a.getHoraInicio()) || !mesmoServico;
        boolean reativou = !a.getStatus().ativo() && novo.ativo();
        LocalTime fim = mudouAgenda ? AgendaRegras.calcularFim(r.data(), r.horaInicio(), s.getDuracaoMinutos()) : a.getHoraFim();

        // So revalida quando algo que afeta a agenda mudou: atendimentos antigos continuam editaveis (ex.: observacao)
        // mesmo se o expediente foi alterado depois.
        if (novo.ativo() && (mudouAgenda || reativou)) regras.exigirLivre(r.data(), r.horaInicio(), fim, a.getId());

        Cliente c = clientes.resolver(r.clienteId(), r.clienteNome());
        if (c != null) a.setCliente(c);
        a.setServico(s); a.setData(r.data()); a.setHoraInicio(r.horaInicio()); a.setHoraFim(fim);
        if (r.valor() != null) a.setValor(r.valor());
        a.setObservacoes(limpar(r.observacoes()));
        a.setStatus(novo);
        return AgendamentoDto.de(repo.saveAndFlush(a));
    }

    /** Cancelar = status CANCELADO (o historico e mantido e o horario e liberado). Nao ha exclusao definitiva. */
    @Transactional
    public AgendamentoDto mudarStatus(Long id, StatusAgendamento novo) {
        Agendamento a = buscar(id);
        if (novo.ativo() && !a.getStatus().ativo()) regras.exigirLivre(a.getData(), a.getHoraInicio(), a.getHoraFim(), a.getId());
        a.setStatus(novo);
        return AgendamentoDto.de(repo.saveAndFlush(a));
    }

    private Servico servicoDisponivel(Long id) {
        Servico s = servicos.findById(id).orElseThrow(() -> new BusinessException("Serviço não encontrado."));
        if (!s.isAtivo()) throw new BusinessException("Este serviço está desativado e não pode ser agendado.");
        return s;
    }

    private Agendamento buscar(Long id) { return repo.findById(id).orElseThrow(() -> new NotFoundException("Agendamento não encontrado.")); }
}
