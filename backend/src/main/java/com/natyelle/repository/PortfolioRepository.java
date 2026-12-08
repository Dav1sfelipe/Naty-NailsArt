package com.natyelle.repository;

import com.natyelle.model.ItemPortfolio;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PortfolioRepository extends JpaRepository<ItemPortfolio, Long> {
    List<ItemPortfolio> findAllByOrderByOrdemAscIdDesc();
}
