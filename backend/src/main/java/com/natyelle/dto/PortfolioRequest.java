package com.natyelle.dto;

import jakarta.validation.constraints.*;

public record PortfolioRequest(
        @NotBlank(message = "Informe o título") @Size(max = 120, message = "Máximo de 120 caracteres") String titulo,
        @Size(max = 2000, message = "Máximo de 2000 caracteres") String descricao,
        @NotBlank(message = "Informe a categoria") @Size(max = 80, message = "Máximo de 80 caracteres") String categoria,
        @Pattern(regexp = ImagemUrl.REGEX, message = "Endereço de imagem inválido") String imagemUrl,
        @Min(value = 0, message = "A ordem não pode ser negativa") @Max(value = 100000, message = "Ordem muito alta") Integer ordem) {}
