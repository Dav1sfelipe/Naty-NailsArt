package com.natyelle.dto;

import java.util.Map;

/** Formato unico de erro da API. "campos" so aparece em erros de validacao. */
public record ApiError(int status, String mensagem, Map<String, String> campos) {
    public static ApiError of(int status, String mensagem) { return new ApiError(status, mensagem, null); }
}
