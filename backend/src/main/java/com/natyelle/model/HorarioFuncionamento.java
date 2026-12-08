package com.natyelle.model;

import jakarta.persistence.*;
import java.time.LocalTime;

/** diaSemana no padrao ISO: 1 = segunda ... 7 = domingo. */
@Entity
@Table(name = "horario_funcionamento")
public class HorarioFuncionamento {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "dia_semana", nullable = false) private short diaSemana;
    @Column(nullable = false) private boolean ativo;
    private LocalTime abertura;
    private LocalTime fechamento;
    @Column(name = "intervalo_inicio") private LocalTime intervaloInicio;
    @Column(name = "intervalo_fim") private LocalTime intervaloFim;

    public Long getId() { return id; }
    public short getDiaSemana() { return diaSemana; }
    public boolean isAtivo() { return ativo; } public void setAtivo(boolean v) { ativo = v; }
    public LocalTime getAbertura() { return abertura; } public void setAbertura(LocalTime v) { abertura = v; }
    public LocalTime getFechamento() { return fechamento; } public void setFechamento(LocalTime v) { fechamento = v; }
    public LocalTime getIntervaloInicio() { return intervaloInicio; } public void setIntervaloInicio(LocalTime v) { intervaloInicio = v; }
    public LocalTime getIntervaloFim() { return intervaloFim; } public void setIntervaloFim(LocalTime v) { intervaloFim = v; }
}
