package com.natyelle.repository;

import com.natyelle.model.BloqueioAgenda;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BloqueioRepository extends JpaRepository<BloqueioAgenda, Long> {
    List<BloqueioAgenda> findByDataFimGreaterThanEqualAndDataInicioLessThanEqualOrderByDataInicioAsc(LocalDate de, LocalDate ate);

    /** Bloqueios que atingem o periodo [inicio, fim) naquele dia: dia inteiro, ou intervalo de horas sobreposto. */
    @Query("select b from BloqueioAgenda b where b.dataInicio <= :data and b.dataFim >= :data "
         + "and (b.horaInicio is null or (b.horaInicio < :fim and b.horaFim > :inicio))")
    List<BloqueioAgenda> sobrepostos(@Param("data") LocalDate data, @Param("inicio") LocalTime inicio, @Param("fim") LocalTime fim);
}
