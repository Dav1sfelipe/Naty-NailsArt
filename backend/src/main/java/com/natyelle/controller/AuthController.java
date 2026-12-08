package com.natyelle.controller;

import com.natyelle.dto.ApiError;
import com.natyelle.dto.LoginRequest;
import com.natyelle.dto.UsuarioResponse;
import com.natyelle.repository.AdministradorRepository;
import com.natyelle.service.LoginAttemptService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    static final String MSG_LOGIN_INVALIDO = "E-mail ou senha inválidos.";
    static final String CSRF_HEADER_NAME = "X-XSRF-TOKEN";

    private final AuthenticationManager authManager;
    private final SecurityContextRepository contextRepo;
    private final LoginAttemptService tentativas;
    private final AdministradorRepository admins;

    public AuthController(AuthenticationManager authManager, SecurityContextRepository contextRepo,
                          LoginAttemptService tentativas, AdministradorRepository admins) {
        this.authManager = authManager; this.contextRepo = contextRepo;
        this.tentativas = tentativas; this.admins = admins;
    }

    /** O SPA chama isto antes do login para receber o cookie XSRF-TOKEN. */
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("headerName", CSRF_HEADER_NAME, "token", token.getToken());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest body,
                                   HttpServletRequest req, HttpServletResponse res) {
        String chave = LoginAttemptService.chave(body.email(), req.getRemoteAddr());
        if (tentativas.bloqueado(chave)) {
            return ResponseEntity.status(429).body(ApiError.of(429,
                    "Muitas tentativas. Aguarde alguns minutos e tente novamente."));
        }
        Authentication auth;
        try {
            auth = authManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(body.email().trim(), body.senha()));
        } catch (AuthenticationException e) {
            tentativas.registrarFalha(chave);
            // mesma resposta para e-mail inexistente e senha errada (nao revela quais e-mails existem)
            return ResponseEntity.status(401).body(ApiError.of(401, MSG_LOGIN_INVALIDO));
        }
        tentativas.limparChave(chave);
        if (req.getSession(false) != null) req.changeSessionId();   // previne session fixation
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contextRepo.saveContext(ctx, req, res);
        return ResponseEntity.ok(usuario(auth.getName()));
    }

    @GetMapping("/me")
    public UsuarioResponse me(Authentication auth) { return usuario(auth.getName()); }

    private UsuarioResponse usuario(String email) {
        return admins.findByEmailIgnoreCase(email)
                .map(a -> new UsuarioResponse(a.getNome(), a.getEmail()))
                .orElseThrow(() -> new BadCredentialsException("sessão inválida"));
    }
}
