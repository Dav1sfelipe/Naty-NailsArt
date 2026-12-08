package com.natyelle.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

/** Linha unica (id = 1). Campos nulos = ainda nao informados. */
@Entity
@Table(name = "estabelecimento")
public class Estabelecimento {
    public static final short ID = 1;
    @Id private Short id = ID;
    @Column(nullable = false, length = 120) private String nome = "NATYELLE NAIL DESIGNER";
    @Column(name = "frase_apresentacao") private String frase;
    private String endereco;
    private String bairro;
    private String cidade;
    @Column(length = 2) private String estado;
    @Column(length = 9) private String cep;
    @Column(precision = 9, scale = 6) private BigDecimal latitude;
    @Column(precision = 9, scale = 6) private BigDecimal longitude;
    @Column(length = 20) private String whatsapp;
    private String instagram;
    private String facebook;
    @Column(name = "sobre_texto", columnDefinition = "text") private String sobreTexto;
    @Column(name = "sobre_especialidades", columnDefinition = "text") private String sobreEspecialidades;
    @Column(name = "sobre_experiencia", columnDefinition = "text") private String sobreExperiencia;
    @Column(name = "sobre_diferenciais", columnDefinition = "text") private String sobreDiferenciais;
    @Column(name = "foto_profissional_url", length = 500) private String fotoProfissionalUrl;

    public String getNome() { return nome; } public void setNome(String v) { nome = v; }
    public String getFrase() { return frase; } public void setFrase(String v) { frase = v; }
    public String getEndereco() { return endereco; } public void setEndereco(String v) { endereco = v; }
    public String getBairro() { return bairro; } public void setBairro(String v) { bairro = v; }
    public String getCidade() { return cidade; } public void setCidade(String v) { cidade = v; }
    public String getEstado() { return estado; } public void setEstado(String v) { estado = v; }
    public String getCep() { return cep; } public void setCep(String v) { cep = v; }
    public BigDecimal getLatitude() { return latitude; } public void setLatitude(BigDecimal v) { latitude = v; }
    public BigDecimal getLongitude() { return longitude; } public void setLongitude(BigDecimal v) { longitude = v; }
    public String getWhatsapp() { return whatsapp; } public void setWhatsapp(String v) { whatsapp = v; }
    public String getInstagram() { return instagram; } public void setInstagram(String v) { instagram = v; }
    public String getFacebook() { return facebook; } public void setFacebook(String v) { facebook = v; }
    public String getSobreTexto() { return sobreTexto; } public void setSobreTexto(String v) { sobreTexto = v; }
    public String getSobreEspecialidades() { return sobreEspecialidades; } public void setSobreEspecialidades(String v) { sobreEspecialidades = v; }
    public String getSobreExperiencia() { return sobreExperiencia; } public void setSobreExperiencia(String v) { sobreExperiencia = v; }
    public String getSobreDiferenciais() { return sobreDiferenciais; } public void setSobreDiferenciais(String v) { sobreDiferenciais = v; }
    public String getFotoProfissionalUrl() { return fotoProfissionalUrl; } public void setFotoProfissionalUrl(String v) { fotoProfissionalUrl = v; }
}
