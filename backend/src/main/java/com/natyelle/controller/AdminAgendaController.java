package com.natyelle.controller;

import com.natyelle.dto.*;
import com.natyelle.exception.BusinessException;
import com.natyelle.exception.NotFoundException;
import com.natyelle.repository.ServicoRepository;
import com.natyelle.service.AgendaRegras;
import com.natyelle.service.BloqueioService;
import com.natyelle.service.HorarioService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminAgendaController {
    /** inicios: horarios ja formatados como "HH:mm". */
    public record HorariosLivresDto(LocalDate data, boolean atende, List<String> inicios) {}

    private final HorarioService horarios;
    private final BloqueioService bloqueios;
    private final AgendaRegras regras;
    private final ServicoRepository servicos;
    private final int passo;

    public AdminAgendaController(HorarioService horarios, BloqueioService bloqueios, AgendaRegras regras, ServicoRepository servicos,
                                 @Value("${app.agenda.passo-minutos}") int passo) {
        this.horarios = horarios; this.bloqueios = bloqueios; this.regras = regras; this.servicos = servicos; this.passo = passo;
    }

    @GetMapping("/horarios") public List<HorarioDto> horarios() { return horarios.listar(); }
    @PutMapping("/horarios") public List<HorarioDto> atualizarHorarios(@Valid @RequestBody HorariosRequest r) { return horarios.atualizar(r); }

    @GetMapping("/bloqueios")
    public List<BloqueioDto> bloqueios(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate) {
        return bloqueios.listar(de, ate);
    }
    @PostMapping("/bloqueios") @ResponseStatus(HttpStatus.CREATED) public BloqueioDto criarBloqueio(@Valid @RequestBody BloqueioRequest r) { return bloqueios.criar(r); }
    @DeleteMapping("/bloqueios/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void removerBloqueio(@PathVariable Long id) { bloqueios.remover(id); }

    /** Horarios de inicio livres no dia para o servico (considera expediente, intervalo, bloqueios e outros atendimentos). */
    @GetMapping("/agenda/horarios-livres")
    public HorariosLivresDto livres(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
                                    @RequestParam Long servicoId, @RequestParam(required = false) Long ignorarId) {
        var s = servicos.findById(servicoId).orElseThrow(() -> new NotFoundException("Serviço não encontrado."));
        if (passo <= 0) throw new BusinessException(500, "Configuração inválida da agenda.");
        List<LocalTime> inicios = regras.horariosLivres(data, s.getDuracaoMinutos(), passo, ignorarId);
        boolean atende = horarios.listar().stream().anyMatch(h -> h.diaSemana() == data.getDayOfWeek().getValue() && h.ativo());
        return new HorariosLivresDto(data, atende, inicios.stream().map(t -> t.format(DateTimeFormatter.ofPattern("HH:mm"))).toList());
    }
}
