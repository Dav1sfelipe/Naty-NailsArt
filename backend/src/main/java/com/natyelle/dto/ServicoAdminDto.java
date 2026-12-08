package com.natyelle.dto;

import java.math.BigDecimal;

public record ServicoAdminDto(Long id, String nome, String descricao, String imagemUrl, BigDecimal preco,
                              int duracaoMinutos, boolean ativo) {}
