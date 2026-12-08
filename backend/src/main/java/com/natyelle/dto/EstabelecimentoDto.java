package com.natyelle.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

/** Usado na resposta (publica e admin) e no PUT do painel. Campos opcionais podem ser nulos/vazios. */
public record EstabelecimentoDto(
        @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
        @Size(max = 255) String frase,
        @Size(max = 200) String endereco,
        @Size(max = 100) String bairro,
        @Size(max = 100) String cidade,
        @Pattern(regexp = "^$|^[A-Za-z]{2}$", message = "Use a sigla do estado com 2 letras") String estado,
        @Pattern(regexp = "^$|^\\d{5}-?\\d{3}$", message = "CEP inválido") String cep,
        @DecimalMin(value = "-90", message = "Latitude inválida") @DecimalMax(value = "90", message = "Latitude inválida") BigDecimal latitude,
        @DecimalMin(value = "-180", message = "Longitude inválida") @DecimalMax(value = "180", message = "Longitude inválida") BigDecimal longitude,
        @Pattern(regexp = "^$|^[0-9()+\\-\\s]{8,20}$", message = "Número de WhatsApp inválido") String whatsapp,
        @Size(max = 200) String instagram,
        @Size(max = 200) String facebook,
        @Size(max = 5000) String sobreTexto,
        @Size(max = 2000) String sobreEspecialidades,
        @Size(max = 2000) String sobreExperiencia,
        @Size(max = 2000) String sobreDiferenciais,
        @Pattern(regexp = ImagemUrl.REGEX, message = "Endereço de imagem inválido") String fotoProfissionalUrl) {}
