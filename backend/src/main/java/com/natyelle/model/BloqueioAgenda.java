package com.natyelle.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Folga, ferias ou bloqueio. Sem horas = dia(s) inteiro(s); com horas = esse intervalo em cada dia do periodo. */
@Entity
@Table(name = "bloqueio_agenda")
public class BloqueioAgenda {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private TipoBloqueio tipo = TipoBloqueio.BLOQUEIO;
    @Column(name = "data_inicio", nullable = false) private LocalDate dataInicio;
    @Column(name = "data_fim", nullable = false) private LocalDate dataFim;
    @Column(name = "hora_inicio") private LocalTime horaInicio;
    @Column(name = "hora_fim") private LocalTime horaFim;
    @Column(length = 200) private String motivo;
    @Column(name = "criado_em", insertable = false, updatable = false) private LocalDateTime criadoEm;

    public Long getId() { return id; }
    public TipoBloqueio getTipo() { return tipo; } public void setTipo(TipoBloqueio v) { tipo = v; }
    public LocalDate getDataInicio() { return dataInicio; } public void setDataInicio(LocalDate v) { dataInicio = v; }
    public LocalDate getDataFim() { return dataFim; } public void setDataFim(LocalDate v) { dataFim = v; }
    public LocalTime getHoraInicio() { return horaInicio; } public void setHoraInicio(LocalTime v) { horaInicio = v; }
    public LocalTime getHoraFim() { return horaFim; } public void setHoraFim(LocalTime v) { horaFim = v; }
    public String getMotivo() { return motivo; } public void setMotivo(String v) { motivo = v; }
}
