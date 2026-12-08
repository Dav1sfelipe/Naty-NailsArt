package com.natyelle.dto;

import java.util.List;

public record ClienteDetalheDto(Long id, String nome, List<AgendamentoDto> atendimentos, List<ServicoRealizadoDto> servicosRealizados) {
    /** Servicos concluidos pela cliente e quantas vezes. */
    public record ServicoRealizadoDto(String servico, long quantidade) {}
}
