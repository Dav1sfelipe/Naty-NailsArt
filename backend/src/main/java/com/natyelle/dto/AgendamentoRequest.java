package com.natyelle.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.natyelle.model.StatusAgendamento;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Cliente: informe clienteId (cliente ja cadastrada) OU clienteNome (reutiliza se o nome ja existir). Na edicao ambos sao opcionais.
 * Horario de termino NAO e enviado: e calculado pela duracao do servico.
 */
public record AgendamentoRequest(
        Long clienteId,
        @Size(max = 120, message = "Máximo de 120 caracteres") String clienteNome,
        @NotNull(message = "Informe o serviço") Long servicoId,
        @NotNull(message = "Informe a data") LocalDate data,
        @NotNull(message = "Informe o horário de início") @JsonFormat(pattern = "HH:mm") LocalTime horaInicio,
        @DecimalMin(value = "0.00", message = "O valor não pode ser negativo") @DecimalMax(value = "99999.99", message = "Valor muito alto")
        @Digits(integer = 5, fraction = 2, message = "Use no máximo 2 casas decimais") BigDecimal valor,
        @Size(max = 2000, message = "Máximo de 2000 caracteres") String observacoes,
        StatusAgendamento status) {}
