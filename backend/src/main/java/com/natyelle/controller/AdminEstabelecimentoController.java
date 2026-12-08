package com.natyelle.controller;

import com.natyelle.dto.EstabelecimentoDto;
import com.natyelle.service.EstabelecimentoService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/estabelecimento")
public class AdminEstabelecimentoController {
    private final EstabelecimentoService service;
    public AdminEstabelecimentoController(EstabelecimentoService service) { this.service = service; }

    @GetMapping public EstabelecimentoDto obter() { return service.obter(); }
    @PutMapping public EstabelecimentoDto atualizar(@Valid @RequestBody EstabelecimentoDto r) { return service.atualizar(r); }
}
