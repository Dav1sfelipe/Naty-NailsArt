package com.natyelle.controller;

import com.natyelle.dto.*;
import com.natyelle.service.ClienteService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/clientes")
public class AdminClienteController {
    private final ClienteService service;
    public AdminClienteController(ClienteService service) { this.service = service; }

    @GetMapping public List<ClienteDto> listar(@RequestParam(required = false) String busca) { return service.listar(busca); }
    @GetMapping("/{id}") public ClienteDetalheDto detalhe(@PathVariable Long id) { return service.detalhe(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public ClienteDto criar(@Valid @RequestBody ClienteRequest r) { return service.criar(r); }
    @PutMapping("/{id}") public ClienteDto renomear(@PathVariable Long id, @Valid @RequestBody ClienteRequest r) { return service.renomear(id, r); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void excluir(@PathVariable Long id) { service.excluir(id); }
}
