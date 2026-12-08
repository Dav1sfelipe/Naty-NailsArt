package com.natyelle.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "servico")
public class Servico {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 120) private String nome;
    @Column(columnDefinition = "text") private String descricao;
    @Column(name = "imagem_url", length = 500) private String imagemUrl;
    @Column(nullable = false, precision = 10, scale = 2) private BigDecimal preco;
    @Column(name = "duracao_minutos", nullable = false) private int duracaoMinutos;
    @Column(nullable = false) private boolean ativo = true;
    @Column(name = "criado_em", insertable = false, updatable = false) private LocalDateTime criadoEm;

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String v) { this.nome = v; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String v) { this.descricao = v; }
    public String getImagemUrl() { return imagemUrl; }
    public void setImagemUrl(String v) { this.imagemUrl = v; }
    public BigDecimal getPreco() { return preco; }
    public void setPreco(BigDecimal v) { this.preco = v; }
    public int getDuracaoMinutos() { return duracaoMinutos; }
    public void setDuracaoMinutos(int v) { this.duracaoMinutos = v; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean v) { this.ativo = v; }
}
