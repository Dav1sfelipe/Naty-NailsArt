package com.natyelle.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Bloqueia temporariamente tentativas de login repetidas (por e-mail + IP). Em memoria: suficiente para 1 instancia. */
@Service
public class LoginAttemptService {
    private final ConcurrentHashMap<String, Deque<Instant>> falhas = new ConcurrentHashMap<>();
    private final int maxTentativas;
    private final Duration janela;

    public LoginAttemptService(@Value("${app.login.max-attempts}") int maxTentativas,
                               @Value("${app.login.block-minutes}") long minutos) {
        this.maxTentativas = maxTentativas;
        this.janela = Duration.ofMinutes(minutos);
    }

    public static String chave(String email, String ip) { return email.trim().toLowerCase() + "|" + ip; }

    public boolean bloqueado(String chave) {
        Deque<Instant> d = falhas.get(chave);
        if (d == null) return false;
        synchronized (d) { limpar(d); return d.size() >= maxTentativas; }
    }

    public void registrarFalha(String chave) {
        Deque<Instant> d = falhas.computeIfAbsent(chave, k -> new ArrayDeque<>());
        synchronized (d) { limpar(d); d.addLast(Instant.now()); }
    }

    public void limparChave(String chave) { falhas.remove(chave); }
    public void resetTudo() { falhas.clear(); }

    private void limpar(Deque<Instant> d) {
        Instant limite = Instant.now().minus(janela);
        while (!d.isEmpty() && d.peekFirst().isBefore(limite)) d.removeFirst();
    }
}
