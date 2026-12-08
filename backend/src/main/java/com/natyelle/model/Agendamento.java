package com.natyelle.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "agendamento")
public class Agendamento {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "cliente_id") private Cliente cliente;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "servico_id") private Servico servico;
    @Column(nullable = false) private LocalDate data;
    @Column(name = "hora_inicio", nullable = false) private LocalTime horaInicio;
    @Column(name = "hora_fim", nullable = false) private LocalTime horaFim;
    @Column(nullable = false, precision = 10, scale = 2) private BigDecimal valor;
    @Column(columnDefinition = "text") private String observacoes;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private StatusAgendamento status = StatusAgendamento.PENDENTE;
    @Column(name = "criado_em", insertable = false, updatable = false) private LocalDateTime criadoEm;
    @Column(name = "atualizado_em", nullable = false) private LocalDateTime atualizadoEm;

    @PrePersist @PreUpdate void marcarAtualizacao() { atualizadoEm = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Cliente getCliente() { return cliente; } public void setCliente(Cliente v) { cliente = v; }
    public Servico getServico() { return servico; } public void setServico(Servico v) { servico = v; }
    public LocalDate getData() { return data; } public void setData(LocalDate v) { data = v; }
    public LocalTime getHoraInicio() { return horaInicio; } public void setHoraInicio(LocalTime v) { horaInicio = v; }
    public LocalTime getHoraFim() { return horaFim; } public void setHoraFim(LocalTime v) { horaFim = v; }
    public BigDecimal getValor() { return valor; } public void setValor(BigDecimal v) { valor = v; }
    public String getObservacoes() { return observacoes; } public void setObservacoes(String v) { observacoes = v; }
    public StatusAgendamento getStatus() { return status; } public void setStatus(StatusAgendamento v) { status = v; }
}
