package com.natyelle.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClienteRequest(@NotBlank(message = "Informe o nome da cliente") @Size(max = 120, message = "Máximo de 120 caracteres") String nome) {}
