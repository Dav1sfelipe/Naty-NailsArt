package com.natyelle.dto;

import java.time.LocalDate;

public record ClienteDto(Long id, String nome, long totalAtendimentos, LocalDate ultimoAtendimento) {}
