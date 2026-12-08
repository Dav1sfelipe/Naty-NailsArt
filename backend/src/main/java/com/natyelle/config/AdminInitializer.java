package com.natyelle.config;

import com.natyelle.model.Administrador;
import com.natyelle.repository.AdministradorRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Cria a administradora na primeira execucao, a partir de variaveis de ambiente. Nunca sobrescreve uma existente. */
@Component
public class AdminInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);
    static final int SENHA_MINIMA = 10;

    private final AdministradorRepository repo;
    private final PasswordEncoder encoder;
    private final String nome, email, senha;

    public AdminInitializer(AdministradorRepository repo, PasswordEncoder encoder,
                            @Value("${app.admin.nome}") String nome,
                            @Value("${app.admin.email}") String email,
                            @Value("${app.admin.password}") String senha) {
        this.repo = repo; this.encoder = encoder; this.nome = nome; this.email = email; this.senha = senha;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repo.count() > 0) return;
        if (email.isBlank() || senha.isBlank()) {
            log.warn("Nenhuma administradora cadastrada. Defina ADMIN_EMAIL e ADMIN_PASSWORD para criar a primeira.");
            return;
        }
        if (senha.length() < SENHA_MINIMA) {
            throw new IllegalStateException("ADMIN_PASSWORD deve ter pelo menos " + SENHA_MINIMA + " caracteres.");
        }
        repo.save(new Administrador(nome, email.trim(), encoder.encode(senha)));
        log.info("Administradora criada: {}", email.trim());
    }
}
