package com.natyelle.model;

public enum StatusAgendamento {
    PENDENTE, CONFIRMADO, CONCLUIDO, CANCELADO;

    /** Ocupa o horario na agenda? (CANCELADO libera.) Espelha a exclusion constraint do banco. */
    public boolean ativo() { return this != CANCELADO; }
}
