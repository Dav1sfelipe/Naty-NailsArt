package com.natyelle.dto;

import java.math.BigDecimal;

/** Resposta publica: so servicos ativos, sem campos internos. */
public record ServicoDto(Long id, String nome, String descricao, String imagemUrl, BigDecimal preco, int duracaoMinutos) {}
