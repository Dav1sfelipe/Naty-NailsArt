package com.natyelle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.natyelle.repository.AdministradorRepository;
import com.natyelle.service.LoginAttemptService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestFlywayConfig.class)
class AuthSecurityIntegrationTest {
    static final String EMAIL = "admin@teste.com", SENHA = "SenhaForte#2026";

    @Autowired MockMvc mvc;
    @Autowired AdministradorRepository admins;
    @Autowired LoginAttemptService tentativas;

    @BeforeEach void limpar() { tentativas.resetTudo(); }

    private String json(String email, String senha) {
        return "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}";
    }

    private MockHttpSession login() throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json(EMAIL, SENHA)))
                .andExpect(status().isOk()).andReturn();
        return (MockHttpSession) r.getRequest().getSession(false);
    }

    @Test void administradoraInicialFoiCriadaComSenhaEmHash() {
        var a = admins.findByEmailIgnoreCase(EMAIL).orElseThrow();
        assertThat(a.getSenhaHash()).isNotEqualTo(SENHA).startsWith("$2");   // BCrypt
        assertThat(admins.count()).isEqualTo(1);
    }

    @Test void loginCorretoRetornaUsuarioEMantemSessao() throws Exception {
        MockHttpSession s = login();
        assertThat(s).isNotNull();
        mvc.perform(get("/api/auth/me").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL))
                .andExpect(jsonPath("$.nome").value("Natyelle Teste"))
                .andExpect(jsonPath("$.senhaHash").doesNotExist());
    }

    @Test void emailNaoDistingueMaiusculas() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json("ADMIN@TESTE.COM", SENHA))).andExpect(status().isOk());
    }

    @Test void senhaErradaRetorna401() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json(EMAIL, "errada12345"))).andExpect(status().isUnauthorized());
    }

    @Test void emailInexistenteTemMesmaRespostaQueSenhaErrada() throws Exception {
        String a = mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json(EMAIL, "errada12345"))).andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        String b = mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json("outra@teste.com", "qualquer123"))).andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        assertThat(a).isEqualTo(b);
    }

    @Test void loginSemTokenCsrfEhRejeitado() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(json(EMAIL, SENHA)))
                .andExpect(status().isForbidden());
    }

    @Test void validacaoRetorna400ComCampos() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"nao-e-email\",\"senha\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").exists())
                .andExpect(jsonPath("$.campos.senha").exists());
    }

    @Test void corpoMalformadoRetorna400() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest());
    }

    @Test void rotasAdminExigemLogin() throws Exception {
        mvc.perform(get("/api/admin/qualquer-coisa")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/agendamentos").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/admin/servicos/1").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test void rotaAdminComSessaoValidaPassaPelaSeguranca() throws Exception {
        // 404 (nao existe ainda) prova que a seguranca liberou; sem sessao seria 401
        mvc.perform(get("/api/admin/qualquer-coisa").session(login())).andExpect(status().isNotFound());
    }

    @Test void rotasPublicasSaoLivres() throws Exception {
        mvc.perform(get("/api/public/qualquer-coisa")).andExpect(status().isNotFound());   // nao 401/403
    }

    @Test void rotasNaoMapeadasSaoNegadas() throws Exception {
        mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
    }

    @Test void logoutEncerraSessao() throws Exception {
        MockHttpSession s = login();
        mvc.perform(post("/api/auth/logout").with(csrf()).session(s)).andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").session(s)).andExpect(status().isUnauthorized());
    }

    @Test void bloqueiaAposCincoFalhasMesmoComSenhaCorreta() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content(json(EMAIL, "errada" + i + "1234"))).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json(EMAIL, SENHA))).andExpect(status().isTooManyRequests());
    }

    @Test void corsPermiteSomenteOrigemConfigurada() throws Exception {
        mvc.perform(options("/api/auth/login").header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type,x-xsrf-token"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
        mvc.perform(options("/api/auth/login").header("Origin", "http://site-malicioso.com")
                .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }

    @Test void endpointCsrfEntregaToken() throws Exception {
        mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk())
                .andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }
}
