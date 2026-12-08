package com.natyelle.repository;

import com.natyelle.model.Agendamento;
import com.natyelle.model.StatusAgendamento;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Long>, JpaSpecificationExecutor<Agendamento> {

    @Override @EntityGraph(attributePaths = {"cliente", "servico"})
    List<Agendamento> findAll(Specification<Agendamento> spec, Sort sort);

    @Override @EntityGraph(attributePaths = {"cliente", "servico"})
    Optional<Agendamento> findById(Long id);

    @EntityGraph(attributePaths = {"cliente", "servico"})
    List<Agendamento> findByClienteIdOrderByDataDescHoraInicioDesc(Long clienteId);

    boolean existsByClienteId(Long clienteId);
    boolean existsByServicoId(Long servicoId);

    /** Agendamentos ativos que se sobrepoem ao periodo [inicio, fim) naquele dia (encostar nao conta como sobrepor). */
    @Query("select a from Agendamento a join fetch a.cliente where a.data = :data and a.status in :ativos "
         + "and a.horaInicio < :fim and a.horaFim > :inicio and a.id <> :ignorarId order by a.horaInicio")
    List<Agendamento> conflitos(@Param("data") LocalDate data, @Param("inicio") LocalTime inicio, @Param("fim") LocalTime fim,
                                @Param("ativos") Collection<StatusAgendamento> ativos, @Param("ignorarId") long ignorarId);

    @Query("select a from Agendamento a where a.data between :de and :ate and a.status in :ativos")
    List<Agendamento> ativosNoPeriodo(@Param("de") LocalDate de, @Param("ate") LocalDate ate,
                                      @Param("ativos") Collection<StatusAgendamento> ativos);

    @Query("select a from Agendamento a join fetch a.cliente join fetch a.servico where a.status in :status "
         + "and (a.data > :hoje or (a.data = :hoje and a.horaInicio >= :agora)) order by a.data, a.horaInicio")
    List<Agendamento> proximos(@Param("status") Collection<StatusAgendamento> status, @Param("hoje") LocalDate hoje,
                               @Param("agora") LocalTime agora, Pageable pageable);

    long countByDataAndStatusIn(LocalDate data, Collection<StatusAgendamento> status);
    long countByDataBetweenAndStatusIn(LocalDate de, LocalDate ate, Collection<StatusAgendamento> status);
    long countByDataBetweenAndStatus(LocalDate de, LocalDate ate, StatusAgendamento status);
}
