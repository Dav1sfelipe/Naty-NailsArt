package com.natyelle.controller;

import com.natyelle.dto.*;
import com.natyelle.service.PortfolioService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/portfolio")
public class AdminPortfolioController {
    private final PortfolioService service;
    public AdminPortfolioController(PortfolioService service) { this.service = service; }

    @GetMapping public List<PortfolioAdminDto> listar() { return service.listarAdmin(); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public PortfolioAdminDto criar(@Valid @RequestBody PortfolioRequest r) { return service.criar(r); }
    @PutMapping("/{id}") public PortfolioAdminDto atualizar(@PathVariable Long id, @Valid @RequestBody PortfolioRequest r) { return service.atualizar(id, r); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void excluir(@PathVariable Long id) { service.excluir(id); }
}
