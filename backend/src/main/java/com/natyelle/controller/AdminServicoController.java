package com.natyelle.controller;

import com.natyelle.dto.*;
import com.natyelle.service.ServicoService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/servicos")
public class AdminServicoController {
    private final ServicoService service;
    public AdminServicoController(ServicoService service) { this.service = service; }

    @GetMapping public List<ServicoAdminDto> listar() { return service.listarAdmin(); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public ServicoAdminDto criar(@Valid @RequestBody ServicoRequest r) { return service.criar(r); }
    @PutMapping("/{id}") public ServicoAdminDto atualizar(@PathVariable Long id, @Valid @RequestBody ServicoRequest r) { return service.atualizar(id, r); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void excluir(@PathVariable Long id) { service.excluir(id); }
}
