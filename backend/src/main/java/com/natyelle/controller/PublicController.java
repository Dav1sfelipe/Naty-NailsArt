package com.natyelle.controller;

import com.natyelle.dto.*;
import com.natyelle.service.*;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** Endpoints publicos (somente leitura) usados pelo site das clientes. */
@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final ServicoService servicos;
    private final PortfolioService portfolio;
    private final EstabelecimentoService estabelecimento;

    public PublicController(ServicoService servicos, PortfolioService portfolio, EstabelecimentoService estabelecimento) {
        this.servicos = servicos; this.portfolio = portfolio; this.estabelecimento = estabelecimento;
    }

    @GetMapping("/servicos") public List<ServicoDto> servicos() { return servicos.listarPublico(); }
    @GetMapping("/portfolio") public List<PortfolioDto> portfolio() { return portfolio.listarPublico(); }
    @GetMapping("/estabelecimento") public EstabelecimentoDto estabelecimento() { return estabelecimento.obter(); }
}
