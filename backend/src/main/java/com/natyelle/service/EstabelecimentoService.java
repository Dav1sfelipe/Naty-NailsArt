package com.natyelle.service;

import static com.natyelle.util.Textos.limpar;

import com.natyelle.dto.EstabelecimentoDto;
import com.natyelle.model.Estabelecimento;
import com.natyelle.repository.EstabelecimentoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EstabelecimentoService {
    private final EstabelecimentoRepository repo;
    private final UploadService uploads;
    public EstabelecimentoService(EstabelecimentoRepository repo, UploadService uploads) { this.repo = repo; this.uploads = uploads; }

    @Transactional
    public EstabelecimentoDto obter() { return dto(carregar()); }

    @Transactional
    public EstabelecimentoDto atualizar(EstabelecimentoDto r) {
        Estabelecimento e = carregar();
        String fotoAntiga = e.getFotoProfissionalUrl();
        e.setNome(r.nome().trim());
        e.setFrase(limpar(r.frase()));
        e.setEndereco(limpar(r.endereco()));
        e.setBairro(limpar(r.bairro()));
        e.setCidade(limpar(r.cidade()));
        String uf = limpar(r.estado());
        e.setEstado(uf == null ? null : uf.toUpperCase());
        e.setCep(limpar(r.cep()));
        e.setLatitude(r.latitude());
        e.setLongitude(r.longitude());
        e.setWhatsapp(limpar(r.whatsapp()));
        e.setInstagram(limpar(r.instagram()));
        e.setFacebook(limpar(r.facebook()));
        e.setSobreTexto(limpar(r.sobreTexto()));
        e.setSobreEspecialidades(limpar(r.sobreEspecialidades()));
        e.setSobreExperiencia(limpar(r.sobreExperiencia()));
        e.setSobreDiferenciais(limpar(r.sobreDiferenciais()));
        e.setFotoProfissionalUrl(limpar(r.fotoProfissionalUrl()));
        repo.saveAndFlush(e);
        if (fotoAntiga != null && !fotoAntiga.equals(e.getFotoProfissionalUrl())) uploads.removerSeLocal(fotoAntiga);
        return dto(e);
    }

    private Estabelecimento carregar() { return repo.findById(Estabelecimento.ID).orElseGet(() -> repo.save(new Estabelecimento())); }

    private static EstabelecimentoDto dto(Estabelecimento e) {
        return new EstabelecimentoDto(e.getNome(), e.getFrase(), e.getEndereco(), e.getBairro(), e.getCidade(), e.getEstado(), e.getCep(),
                e.getLatitude(), e.getLongitude(), e.getWhatsapp(), e.getInstagram(), e.getFacebook(), e.getSobreTexto(),
                e.getSobreEspecialidades(), e.getSobreExperiencia(), e.getSobreDiferenciais(), e.getFotoProfissionalUrl());
    }
}
