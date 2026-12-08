package com.natyelle.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "portfolio")
public class ItemPortfolio {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 120) private String titulo;
    @Column(columnDefinition = "text") private String descricao;
    @Column(nullable = false, length = 80) private String categoria;
    @Column(name = "imagem_url", length = 500) private String imagemUrl;
    @Column(nullable = false) private int ordem;
    @Column(name = "criado_em", insertable = false, updatable = false) private LocalDateTime criadoEm;

    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String v) { this.titulo = v; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String v) { this.descricao = v; }
    public String getCategoria() { return categoria; }
    public void setCategoria(String v) { this.categoria = v; }
    public String getImagemUrl() { return imagemUrl; }
    public void setImagemUrl(String v) { this.imagemUrl = v; }
    public int getOrdem() { return ordem; }
    public void setOrdem(int v) { this.ordem = v; }
}
