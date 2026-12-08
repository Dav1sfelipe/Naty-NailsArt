package com.natyelle.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record HorariosRequest(@NotNull(message = "Informe os dias") @Size(min = 1, max = 7, message = "Informe de 1 a 7 dias") List<@Valid HorarioDto> dias) {}
