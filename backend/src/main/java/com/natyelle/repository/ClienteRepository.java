package com.natyelle.repository;

import com.natyelle.model.Cliente;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {
    /** Busca ignorando maiusculas/minusculas e espacos nas pontas (mesma regra do indice unico do banco). */
    @Query("select c from Cliente c where lower(trim(c.nome)) = lower(:nome)")
    Optional<Cliente> buscarPorNome(@Param("nome") String nome);

    /** Insercao segura contra duas requisicoes simultaneas criando a mesma cliente. */
    @Modifying
    @Query(value = "insert into cliente(nome) values (:nome) on conflict ((lower(btrim(nome)))) do nothing", nativeQuery = true)
    int inserirSeAusente(@Param("nome") String nome);

    @Query("select c.id, c.nome, count(a.id), max(a.data) from Cliente c left join Agendamento a on a.cliente.id = c.id "
         + "where lower(c.nome) like lower(concat('%', :busca, '%')) group by c.id, c.nome order by lower(c.nome)")
    List<Object[]> listarComResumo(@Param("busca") String busca);
}
