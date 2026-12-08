package com.natyelle.controller;

import com.natyelle.dto.*;
import com.natyelle.model.StatusAgendamento;
import com.natyelle.service.AgendamentoService;
import com.natyelle.service.DashboardService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminAgendamentoController {
    private final AgendamentoService service;
    private final DashboardService dashboard;
    public AdminAgendamentoController(AgendamentoService service, DashboardService dashboard) { this.service = service; this.dashboard = dashboard; }

    @GetMapping("/agendamentos")
    public List<AgendamentoDto> listar(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate,
                                       @RequestParam(required = false) StatusAgendamento status,
                                       @RequestParam(required = false) Long clienteId) {
        return service.listar(de, ate, status, clienteId);
    }

    @GetMapping("/agendamentos/{id}") public AgendamentoDto obter(@PathVariable Long id) { return service.obter(id); }

    @PostMapping("/agendamentos") @ResponseStatus(HttpStatus.CREATED)
    public AgendamentoDto criar(@Valid @RequestBody AgendamentoRequest r) { return service.criar(r); }

    @PutMapping("/agendamentos/{id}")
    public AgendamentoDto atualizar(@PathVariable Long id, @Valid @RequestBody AgendamentoRequest r) { return service.atualizar(id, r); }

    @PatchMapping("/agendamentos/{id}/status")
    public AgendamentoDto status(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return service.mudarStatus(id, r.status()); }

    @GetMapping("/dashboard")
    public DashboardDto dashboard(@RequestParam(defaultValue = "5") int proximos) { return dashboard.resumo(proximos); }
}
