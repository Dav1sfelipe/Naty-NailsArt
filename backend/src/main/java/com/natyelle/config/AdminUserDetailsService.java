package com.natyelle.config;

import com.natyelle.repository.AdministradorRepository;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

@Service
public class AdminUserDetailsService implements UserDetailsService {
    private final AdministradorRepository repo;
    public AdminUserDetailsService(AdministradorRepository repo) { this.repo = repo; }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return repo.findByEmailIgnoreCase(email)
                .map(a -> User.withUsername(a.getEmail()).password(a.getSenhaHash()).roles("ADMIN").build())
                .orElseThrow(() -> new UsernameNotFoundException("não encontrado"));
    }
}
