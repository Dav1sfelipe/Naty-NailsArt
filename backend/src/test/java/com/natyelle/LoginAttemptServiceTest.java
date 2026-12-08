package com.natyelle;

import static org.assertj.core.api.Assertions.assertThat;

import com.natyelle.service.LoginAttemptService;
import org.junit.jupiter.api.Test;

class LoginAttemptServiceTest {
    @Test void bloqueiaNaQuintaFalhaEIsolaChaves() {
        var s = new LoginAttemptService(5, 15);
        String k = LoginAttemptService.chave(" A@B.com ", "1.1.1.1");
        for (int i = 0; i < 4; i++) s.registrarFalha(k);
        assertThat(s.bloqueado(k)).isFalse();
        s.registrarFalha(k);
        assertThat(s.bloqueado(k)).isTrue();
        assertThat(s.bloqueado(LoginAttemptService.chave("a@b.com", "2.2.2.2"))).isFalse();
        s.limparChave(k);
        assertThat(s.bloqueado(k)).isFalse();
    }
    @Test void chaveIgnoraCaixaEEspacos() {
        assertThat(LoginAttemptService.chave(" A@B.com ", "1")).isEqualTo(LoginAttemptService.chave("a@b.com", "1"));
    }
}
