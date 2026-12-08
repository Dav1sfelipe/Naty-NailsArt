package com.natyelle.service;

import static com.natyelle.util.Textos.limpar;

import com.natyelle.dto.*;
import com.natyelle.exception.NotFoundException;
import com.natyelle.model.Servico;
import com.natyelle.repository.ServicoRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServicoService {
    private final ServicoRepository repo;
    private final UploadService uploads;
    public ServicoService(ServicoRepository repo, UploadService uploads) { this.repo = repo; this.uploads = uploads; }

    @Transactional(readOnly = true)
    public List<ServicoDto> listarPublico() {
        return repo.findByAtivoTrueOrderByNomeAsc().stream()
                .map(s -> new ServicoDto(s.getId(), s.getNome(), s.getDescricao(), s.getImagemUrl(), s.getPreco(), s.getDuracaoMinutos()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ServicoAdminDto> listarAdmin() { return repo.findAllByOrderByNomeAsc().stream().map(ServicoService::admin).toList(); }

    @Transactional
    public ServicoAdminDto criar(ServicoRequest r) {
        Servico s = new Servico();
        aplicar(s, r);
        return admin(repo.save(s));
    }

    @Transactional
    public ServicoAdminDto atualizar(Long id, ServicoRequest r) {
        Servico s = buscar(id);
        String imagemAntiga = s.getImagemUrl();
        aplicar(s, r);
        repo.saveAndFlush(s);
        if (imagemAntiga != null && !imagemAntiga.equals(s.getImagemUrl())) uploads.removerSeLocal(imagemAntiga);
        return admin(s);
    }

    /** Servicos com historico de atendimentos nao podem ser excluidos (a FK impede): o handler global devolve 409. */
    @Transactional
    public void excluir(Long id) {
        Servico s = buscar(id);
        repo.delete(s);
        repo.flush();
        uploads.removerSeLocal(s.getImagemUrl());
    }

    private Servico buscar(Long id) { return repo.findById(id).orElseThrow(() -> new NotFoundException("Serviço não encontrado.")); }

    private static void aplicar(Servico s, ServicoRequest r) {
        s.setNome(r.nome().trim());
        s.setDescricao(limpar(r.descricao()));
        s.setImagemUrl(limpar(r.imagemUrl()));
        s.setPreco(r.preco());
        s.setDuracaoMinutos(r.duracaoMinutos());
        s.setAtivo(r.ativo() == null || r.ativo());
    }

    private static ServicoAdminDto admin(Servico s) {
        return new ServicoAdminDto(s.getId(), s.getNome(), s.getDescricao(), s.getImagemUrl(), s.getPreco(), s.getDuracaoMinutos(), s.isAtivo());
    }
}
