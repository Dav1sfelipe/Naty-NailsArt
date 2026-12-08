package com.natyelle.service;

import com.natyelle.dto.*;
import com.natyelle.exception.BusinessException;
import com.natyelle.exception.NotFoundException;
import com.natyelle.model.*;
import com.natyelle.repository.*;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClienteService {
    private final ClienteRepository repo;
    private final AgendamentoRepository agendamentos;
    public ClienteService(ClienteRepository repo, AgendamentoRepository agendamentos) { this.repo = repo; this.agendamentos = agendamentos; }

    @Transactional(readOnly = true)
    public List<ClienteDto> listar(String busca) {
        String termo = busca == null ? "" : busca.replace("%", "").replace("_", "").trim();
        return repo.listarComResumo(termo).stream()
                .map(l -> new ClienteDto((Long) l[0], (String) l[1], (Long) l[2], (LocalDate) l[3])).toList();
    }

    @Transactional(readOnly = true)
    public ClienteDetalheDto detalhe(Long id) {
        Cliente c = repo.findById(id).orElseThrow(() -> new NotFoundException("Cliente não encontrada."));
        List<AgendamentoDto> historico = agendamentos.findByClienteIdOrderByDataDescHoraInicioDesc(id).stream().map(AgendamentoDto::de).toList();
        Map<String, Long> contagem = new LinkedHashMap<>();
        historico.stream().filter(a -> a.status() == StatusAgendamento.CONCLUIDO).forEach(a -> contagem.merge(a.servicoNome(), 1L, Long::sum));
        return new ClienteDetalheDto(c.getId(), c.getNome(),  historico,
                contagem.entrySet().stream().map(e -> new ClienteDetalheDto.ServicoRealizadoDto(e.getKey(), e.getValue())).toList());
    }

    @Transactional
    public ClienteDto criar(ClienteRequest r) {
        String nome = r.nome().trim();
        if (repo.buscarPorNome(nome).isPresent()) throw new BusinessException(409, "Já existe uma cliente com este nome.");
        Cliente c = repo.saveAndFlush(new Cliente(nome));
        return new ClienteDto(c.getId(), c.getNome(), 0, null);
    }

    @Transactional
    public ClienteDto renomear(Long id, ClienteRequest r) {
        Cliente c = repo.findById(id).orElseThrow(() -> new NotFoundException("Cliente não encontrada."));
        String nome = r.nome().trim();
        repo.buscarPorNome(nome).filter(o -> !o.getId().equals(id)).ifPresent(o -> { throw new BusinessException(409, "Já existe uma cliente com este nome."); });
        c.setNome(nome);
        repo.saveAndFlush(c);
        return listar(nome).stream().filter(d -> d.id().equals(id)).findFirst().orElseThrow();
    }

    /** Cliente com historico nao pode ser excluida (preserva os atendimentos). */
    @Transactional
    public void excluir(Long id) {
        Cliente c = repo.findById(id).orElseThrow(() -> new NotFoundException("Cliente não encontrada."));
        if (agendamentos.existsByClienteId(id)) throw new BusinessException(409, "Esta cliente possui atendimentos registrados e não pode ser excluída.");
        repo.delete(c);
    }

    /**
     * Reaproveita a cliente existente (pelo id ou pelo nome, ignorando maiusculas e espacos) ou cria uma nova,
     * sem duplicar mesmo com requisicoes simultaneas. Retorna null se nem id nem nome foram informados.
     */
    @Transactional
    public Cliente resolver(Long clienteId, String nome) {
        if (clienteId != null) return repo.findById(clienteId).orElseThrow(() -> new BusinessException("Cliente não encontrada."));
        String n = com.natyelle.util.Textos.limpar(nome);
        if (n == null) return null;
        repo.inserirSeAusente(n);
        return repo.buscarPorNome(n).orElseThrow();
    }
}
