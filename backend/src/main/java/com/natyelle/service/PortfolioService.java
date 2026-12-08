package com.natyelle.service;

import static com.natyelle.util.Textos.limpar;

import com.natyelle.dto.*;
import com.natyelle.exception.NotFoundException;
import com.natyelle.model.ItemPortfolio;
import com.natyelle.repository.PortfolioRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PortfolioService {
    private final PortfolioRepository repo;
    private final UploadService uploads;
    public PortfolioService(PortfolioRepository repo, UploadService uploads) { this.repo = repo; this.uploads = uploads; }

    @Transactional(readOnly = true)
    public List<PortfolioDto> listarPublico() {
        return repo.findAllByOrderByOrdemAscIdDesc().stream()
                .map(p -> new PortfolioDto(p.getId(), p.getTitulo(), p.getDescricao(), p.getCategoria(), p.getImagemUrl())).toList();
    }

    @Transactional(readOnly = true)
    public List<PortfolioAdminDto> listarAdmin() { return repo.findAllByOrderByOrdemAscIdDesc().stream().map(PortfolioService::admin).toList(); }

    @Transactional
    public PortfolioAdminDto criar(PortfolioRequest r) {
        ItemPortfolio p = new ItemPortfolio();
        aplicar(p, r);
        return admin(repo.save(p));
    }

    @Transactional
    public PortfolioAdminDto atualizar(Long id, PortfolioRequest r) {
        ItemPortfolio p = buscar(id);
        String antiga = p.getImagemUrl();
        aplicar(p, r);
        repo.saveAndFlush(p);
        if (antiga != null && !antiga.equals(p.getImagemUrl())) uploads.removerSeLocal(antiga);
        return admin(p);
    }

    @Transactional
    public void excluir(Long id) {
        ItemPortfolio p = buscar(id);
        repo.delete(p);
        repo.flush();
        uploads.removerSeLocal(p.getImagemUrl());
    }

    private ItemPortfolio buscar(Long id) { return repo.findById(id).orElseThrow(() -> new NotFoundException("Trabalho não encontrado.")); }

    private static void aplicar(ItemPortfolio p, PortfolioRequest r) {
        p.setTitulo(r.titulo().trim());
        p.setDescricao(limpar(r.descricao()));
        p.setCategoria(r.categoria().trim());
        p.setImagemUrl(limpar(r.imagemUrl()));
        p.setOrdem(r.ordem() == null ? 0 : r.ordem());
    }

    private static PortfolioAdminDto admin(ItemPortfolio p) {
        return new PortfolioAdminDto(p.getId(), p.getTitulo(), p.getDescricao(), p.getCategoria(), p.getImagemUrl(), p.getOrdem());
    }
}
