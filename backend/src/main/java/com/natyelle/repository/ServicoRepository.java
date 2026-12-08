package com.natyelle.repository;

import com.natyelle.model.Servico;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServicoRepository extends JpaRepository<Servico, Long> {
    List<Servico> findByAtivoTrueOrderByNomeAsc();
    List<Servico> findAllByOrderByNomeAsc();
}
