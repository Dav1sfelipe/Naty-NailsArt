package com.natyelle.exception;

import com.natyelle.dto.ApiError;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Tratamento global de erros. Estende ResponseEntityExceptionHandler para que erros padrao do Spring MVC
 * (404, 405, 415, corpo ilegivel...) mantenham o status correto, e padroniza o corpo como ApiError.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException e,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> campos = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> campos.putIfAbsent(f.getField(), f.getDefaultMessage()));
        return ResponseEntity.badRequest().body(new ApiError(400, "Dados inválidos.", campos));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception e, Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        int s = status.value();
        String msg = switch (s) {
            case 404 -> "Recurso não encontrado.";
            case 405 -> "Método não permitido.";
            case 415 -> "Tipo de conteúdo não suportado.";
            default -> s >= 500 ? "Erro interno. Tente novamente mais tarde." : "Requisição inválida.";
        };
        if (s >= 500) log.error("Erro {}", s, e);
        return ResponseEntity.status(status).headers(headers).body(ApiError.of(s, msg));
    }

    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ApiError> autenticacao(AuthenticationException e) {
        return ResponseEntity.status(401).body(ApiError.of(401, "Faça login para continuar."));
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ApiError> negado(AccessDeniedException e) {
        return ResponseEntity.status(403).body(ApiError.of(403, "Acesso negado."));
    }

    @ExceptionHandler(NotFoundException.class)
    ResponseEntity<ApiError> naoEncontrado(NotFoundException e) {
        return ResponseEntity.status(404).body(ApiError.of(404, e.getMessage()));
    }

    @ExceptionHandler(BusinessException.class)
    ResponseEntity<ApiError> negocio(BusinessException e) {
        return ResponseEntity.status(e.getStatus()).body(ApiError.of(e.getStatus(), e.getMessage()));
    }

    /** Violacao de integridade (ex.: excluir servico que ja tem atendimentos). Nunca expoe detalhes do banco. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiError> integridade(DataIntegrityViolationException e) {
        String causa = e.getMostSpecificCause().getMessage();
        log.warn("Violacao de integridade: {}", causa);
        // Duas requisicoes simultaneas para o mesmo horario: a exclusion constraint do banco barra a segunda.
        if (causa != null && causa.contains("ex_agendamento_sem_conflito")) {
            return ResponseEntity.status(409).body(ApiError.of(409, "Este horário acabou de ser ocupado por outro atendimento."));
        }
        return ResponseEntity.status(409).body(ApiError.of(409,
                "Este registro está em uso (por exemplo, em atendimentos) e não pode ser excluído. Desative-o em vez disso."));
    }

    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException e,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.status(status).headers(headers)
                .body(ApiError.of(status.value(), "A imagem é grande demais. O limite é 5 MB."));
    }

    /** Qualquer outro erro: registra no log e nunca devolve detalhes internos ao cliente. */
    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> inesperado(Exception e) {
        log.error("Erro inesperado", e);
        return ResponseEntity.status(500).body(ApiError.of(500, "Erro interno. Tente novamente mais tarde."));
    }
}
