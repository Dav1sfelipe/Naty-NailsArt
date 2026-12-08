package com.natyelle.repository;

import com.natyelle.model.HorarioFuncionamento;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HorarioFuncionamentoRepository extends JpaRepository<HorarioFuncionamento, Long> {
    Optional<HorarioFuncionamento> findByDiaSemana(short diaSemana);
    List<HorarioFuncionamento> findAllByOrderByDiaSemanaAsc();
}
