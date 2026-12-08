package com.natyelle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

import com.natyelle.config.AdminInitializer;
import com.natyelle.model.Administrador;
import com.natyelle.repository.AdministradorRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

class AdminInitializerTest {
    AdministradorRepository repo = mock(AdministradorRepository.class);
    BCryptPasswordEncoder enc = new BCryptPasswordEncoder(4);

    @Test void naoSobrescreveAdministradoraExistente() {
        when(repo.count()).thenReturn(1L);
        new AdminInitializer(repo, enc, "N", "a@b.com", "SenhaForte#2026").run(null);
        verify(repo, never()).save(any());
    }

    @Test void semVariaveisNaoCriaNada() {
        when(repo.count()).thenReturn(0L);
        new AdminInitializer(repo, enc, "N", "", "").run(null);
        verify(repo, never()).save(any());
    }

    @Test void senhaCurtaEhRecusada() {
        when(repo.count()).thenReturn(0L);
        assertThatThrownBy(() -> new AdminInitializer(repo, enc, "N", "a@b.com", "curta").run(null))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test void criaComHashNuncaTextoPuro() {
        when(repo.count()).thenReturn(0L);
        new AdminInitializer(repo, enc, "N", " a@b.com ", "SenhaForte#2026").run(null);
        var cap = org.mockito.ArgumentCaptor.forClass(Administrador.class);
        verify(repo).save(cap.capture());
        assertThat(cap.getValue().getEmail()).isEqualTo("a@b.com");
        assertThat(cap.getValue().getSenhaHash()).isNotEqualTo("SenhaForte#2026");
        assertThat(enc.matches("SenhaForte#2026", cap.getValue().getSenhaHash())).isTrue();
    }
}
