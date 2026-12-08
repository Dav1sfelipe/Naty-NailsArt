package com.natyelle.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ServicoRequest(
        @NotBlank(message = "Informe o nome do serviço") @Size(max = 120, message = "Máximo de 120 caracteres") String nome,
        @Size(max = 2000, message = "Máximo de 2000 caracteres") String descricao,
        @Pattern(regexp = ImagemUrl.REGEX, message = "Endereço de imagem inválido") String imagemUrl,
        @NotNull(message = "Informe o preço") @DecimalMin(value = "0.00", message = "O preço não pode ser negativo")
        @DecimalMax(value = "99999.99", message = "Preço muito alto") @Digits(integer = 5, fraction = 2, message = "Use no máximo 2 casas decimais") BigDecimal preco,
        @NotNull(message = "Informe a duração") @Min(value = 5, message = "A duração mínima é 5 minutos")
        @Max(value = 720, message = "A duração máxima é 720 minutos") Integer duracaoMinutos,
        Boolean ativo) {}
