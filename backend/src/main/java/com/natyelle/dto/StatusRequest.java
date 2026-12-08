package com.natyelle.dto;

import com.natyelle.model.StatusAgendamento;
import jakarta.validation.constraints.NotNull;

public record StatusRequest(@NotNull(message = "Informe o status") StatusAgendamento status) {}
