package com.natyelle.exception;

/** Erro de regra de negocio ou de dados enviados (HTTP 400 por padrao, 409 se conflito). */
public class BusinessException extends RuntimeException {
    private final int status;
    public BusinessException(String mensagem) { this(400, mensagem); }
    public BusinessException(int status, String mensagem) { super(mensagem); this.status = status; }
    public int getStatus() { return status; }
}
