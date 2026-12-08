package com.natyelle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.natyelle.repository.*;
import com.natyelle.service.UploadService;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestFlywayConfig.class)
class CatalogoIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ServicoRepository servicos;
    @Autowired PortfolioRepository portfolio;
    @Autowired EstabelecimentoRepository estab;
    @Autowired UploadService uploads;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;
    MockHttpSession admin;

    @BeforeEach void preparar() throws Exception {
        jdbc.execute("delete from agendamento");
        servicos.deleteAll(); portfolio.deleteAll(); estab.deleteAll();
        admin = (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"admin@teste.com\",\"senha\":\"SenhaForte#2026\"}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    ResultActions postAdmin(String url, String json) throws Exception {
        return mvc.perform(post(url).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }
    ResultActions putAdmin(String url, String json) throws Exception {
        return mvc.perform(put(url).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }
    static String servico(String nome, String preco, int min, boolean ativo) {
        return "{\"nome\":\"" + nome + "\",\"preco\":" + preco + ",\"duracaoMinutos\":" + min + ",\"ativo\":" + ativo + "}";
    }
    long criarServico(String nome, String preco, int min, boolean ativo) throws Exception {
        String body = postAdmin("/api/admin/servicos", servico(nome, preco, min, ativo)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    // ---------- Publico ----------
    @Test void publicoListaSomenteServicosAtivosOrdenadosSemCamposInternos() throws Exception {
        criarServico("Zeta", "10.00", 30, true);
        criarServico("Alfa", "80.50", 90, true);
        criarServico("Oculto", "50.00", 60, false);
        mvc.perform(get("/api/public/servicos")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].nome").value("Alfa"))
                .andExpect(jsonPath("$[0].preco").value(80.5))
                .andExpect(jsonPath("$[0].duracaoMinutos").value(90))
                .andExpect(jsonPath("$[0].ativo").doesNotExist())
                .andExpect(jsonPath("$[1].nome").value("Zeta"));
    }

    @Test void publicoEstabelecimentoNaoInventaDados() throws Exception {
        mvc.perform(get("/api/public/estabelecimento")).andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("NATYELLE NAIL DESIGNER"))
                .andExpect(jsonPath("$.endereco").value((Object) null))
                .andExpect(jsonPath("$.whatsapp").value((Object) null))
                .andExpect(jsonPath("$.latitude").value((Object) null));
    }

    // ---------- Seguranca ----------
    @Test void rotasAdminDoCatalogoExigemLoginECsrf() throws Exception {
        mvc.perform(get("/api/admin/servicos")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/portfolio")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/estabelecimento")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/uploads").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/servicos").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(servico("X", "1", 30, true))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/servicos").session(admin).contentType(MediaType.APPLICATION_JSON)
                .content(servico("X", "1", 30, true))).andExpect(status().isForbidden());   // sem CSRF
        assertThat(servicos.count()).isZero();
    }

    // ---------- Servicos ----------
    @Test void criarEditarDesativarEExcluirServico() throws Exception {
        long id = criarServico("  Manicure  ", "80", 90, true);
        assertThat(servicos.findById(id).orElseThrow().getNome()).isEqualTo("Manicure");   // trim

        putAdmin("/api/admin/servicos/" + id, servico("Manicure Gel", "95.90", 120, true)).andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Manicure Gel")).andExpect(jsonPath("$.preco").value(95.9));
        mvc.perform(get("/api/public/servicos")).andExpect(jsonPath("$.length()").value(1));

        putAdmin("/api/admin/servicos/" + id, servico("Manicure Gel", "95.90", 120, false)).andExpect(status().isOk());
        mvc.perform(get("/api/public/servicos")).andExpect(jsonPath("$.length()").value(0));       // sumiu do site
        mvc.perform(get("/api/admin/servicos").session(admin)).andExpect(jsonPath("$.length()").value(1))   // continua no painel
                .andExpect(jsonPath("$[0].ativo").value(false));

        mvc.perform(delete("/api/admin/servicos/" + id).session(admin).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/servicos/" + id).session(admin).with(csrf())).andExpect(status().isNotFound());
    }

    @Test void validacaoDeServico() throws Exception {
        postAdmin("/api/admin/servicos", servico("X", "-1", 30, true)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.preco").exists());
        postAdmin("/api/admin/servicos", servico("X", "10", 0, true)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.duracaoMinutos").exists());
        postAdmin("/api/admin/servicos", servico("X", "10", 721, true)).andExpect(status().isBadRequest());
        postAdmin("/api/admin/servicos", servico("X", "10.999", 30, true)).andExpect(status().isBadRequest());
        postAdmin("/api/admin/servicos", servico("   ", "10", 30, true)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.nome").exists());
        postAdmin("/api/admin/servicos", "{\"nome\":\"X\",\"duracaoMinutos\":30}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.preco").exists());
        postAdmin("/api/admin/servicos", "{\"nome\":\"X\",\"preco\":10,\"duracaoMinutos\":30,\"imagemUrl\":\"javascript:alert(1)\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.imagemUrl").exists());
        assertThat(servicos.count()).isZero();
    }

    @Test void atualizarServicoInexistenteRetorna404() throws Exception {
        putAdmin("/api/admin/servicos/999999", servico("X", "10", 30, true)).andExpect(status().isNotFound());
    }

    // ---------- Portfolio ----------
    @Test void portfolioCrudECategoriaObrigatoria() throws Exception {
        postAdmin("/api/admin/portfolio", "{\"titulo\":\"Nude\",\"categoria\":\"Gel\",\"descricao\":\"  \"}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.descricao").value((Object) null)).andExpect(jsonPath("$.imagemUrl").value((Object) null));
        postAdmin("/api/admin/portfolio", "{\"titulo\":\"Sem categoria\"}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.categoria").exists());
        long id = portfolio.findAll().get(0).getId();
        putAdmin("/api/admin/portfolio/" + id, "{\"titulo\":\"Nude 2\",\"categoria\":\"Nail Art\"}").andExpect(status().isOk());
        mvc.perform(get("/api/public/portfolio")).andExpect(jsonPath("$[0].titulo").value("Nude 2")).andExpect(jsonPath("$[0].categoria").value("Nail Art"));
        mvc.perform(delete("/api/admin/portfolio/" + id).session(admin).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/public/portfolio")).andExpect(jsonPath("$.length()").value(0));
    }

    @Test void portfolioRespeitaOrdem() throws Exception {
        postAdmin("/api/admin/portfolio", "{\"titulo\":\"B\",\"categoria\":\"Gel\",\"ordem\":2}").andExpect(status().isCreated());
        postAdmin("/api/admin/portfolio", "{\"titulo\":\"A\",\"categoria\":\"Gel\",\"ordem\":1}").andExpect(status().isCreated());
        mvc.perform(get("/api/public/portfolio")).andExpect(jsonPath("$[0].titulo").value("A")).andExpect(jsonPath("$[1].titulo").value("B"));
    }

    // ---------- Estabelecimento ----------
    @Test void atualizarEstabelecimentoRefleteNoPublico() throws Exception {
        putAdmin("/api/admin/estabelecimento", "{\"nome\":\"NATYELLE NAIL DESIGNER\",\"endereco\":\" Rua Exemplo, 10 \",\"cidade\":\"Cidade\",\"estado\":\"sp\","
                + "\"cep\":\"01001-000\",\"latitude\":-23.55052,\"longitude\":-46.633308,\"whatsapp\":\"(11) 91234-5678\",\"instagram\":\"@natyelle\",\"bairro\":\"\"}")
                .andExpect(status().isOk());
        mvc.perform(get("/api/public/estabelecimento")).andExpect(status().isOk())
                .andExpect(jsonPath("$.endereco").value("Rua Exemplo, 10"))
                .andExpect(jsonPath("$.estado").value("SP"))
                .andExpect(jsonPath("$.bairro").value((Object) null))
                .andExpect(jsonPath("$.latitude").value(-23.55052))
                .andExpect(jsonPath("$.whatsapp").value("(11) 91234-5678"));
    }

    @Test void validacaoDoEstabelecimento() throws Exception {
        putAdmin("/api/admin/estabelecimento", "{\"nome\":\"N\",\"latitude\":100}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.latitude").exists());
        putAdmin("/api/admin/estabelecimento", "{\"nome\":\"N\",\"estado\":\"SPX\"}").andExpect(status().isBadRequest());
        putAdmin("/api/admin/estabelecimento", "{\"nome\":\"N\",\"cep\":\"123\"}").andExpect(status().isBadRequest());
        putAdmin("/api/admin/estabelecimento", "{\"nome\":\"N\",\"whatsapp\":\"abc\"}").andExpect(status().isBadRequest());
        putAdmin("/api/admin/estabelecimento", "{\"nome\":\"\"}").andExpect(status().isBadRequest());
    }

    // ---------- Upload ----------
    static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D, 'I', 'H', 'D', 'R'};
    static final byte[] JPG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10, 'J', 'F', 'I', 'F', 0, 1};
    static final byte[] WEBP = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' '};

    ResultActions enviar(String nome, String tipo, byte[] bytes) throws Exception {
        return mvc.perform(multipart("/api/admin/uploads").file(new MockMultipartFile("arquivo", nome, tipo, bytes)).session(admin).with(csrf()));
    }

    @Test void uploadAceitaJpgPngWebpEServeOArquivo() throws Exception {
        for (Object[] c : new Object[][]{{"a.png", "image/png", PNG, ".png"}, {"b.jpg", "image/jpeg", JPG, ".jpg"}, {"c.webp", "image/webp", WEBP, ".webp"}}) {
            String corpo = enviar((String) c[0], (String) c[1], (byte[]) c[2]).andExpect(status().isCreated())
                    .andExpect(jsonPath("$.url").value(org.hamcrest.Matchers.startsWith("/uploads/")))
                    .andExpect(jsonPath("$.url").value(org.hamcrest.Matchers.endsWith((String) c[3])))
                    .andReturn().getResponse().getContentAsString();
            String url = corpo.replaceAll(".*\"url\":\"([^\"]+)\".*", "$1");
            assertThat(url).doesNotContain(String.valueOf(c[0]));        // nome gerado pelo servidor
            mvc.perform(get(url)).andExpect(status().isOk());             // publico
        }
    }

    @Test void uploadValidaOConteudoNaoONome() throws Exception {
        enviar("falso.png", "image/png", "isto nao e imagem".getBytes()).andExpect(status().isBadRequest());
        enviar("script.svg", "image/svg+xml", "<svg onload=alert(1)/>".getBytes()).andExpect(status().isBadRequest());
        enviar("x.png", "image/png", new byte[0]).andExpect(status().isBadRequest());
        enviar("../../etc/passwd.png", "image/png", PNG).andExpect(status().isCreated())   // nome do cliente e ignorado
                .andExpect(jsonPath("$.url").value(org.hamcrest.Matchers.matchesPattern("^/uploads/[0-9a-f-]{36}\\.png$")));
    }

    @Test void excluirItemRemoveArquivoLocal() throws Exception {
        String corpo = enviar("a.png", "image/png", PNG).andReturn().getResponse().getContentAsString();
        String url = corpo.replaceAll(".*\"url\":\"([^\"]+)\".*", "$1");
        Path arquivo = uploads.pasta().resolve(url.substring("/uploads/".length()));
        assertThat(Files.exists(arquivo)).isTrue();
        postAdmin("/api/admin/portfolio", "{\"titulo\":\"Com foto\",\"categoria\":\"Gel\",\"imagemUrl\":\"" + url + "\"}").andExpect(status().isCreated());
        long id = portfolio.findAll().get(0).getId();
        mvc.perform(delete("/api/admin/portfolio/" + id).session(admin).with(csrf())).andExpect(status().isNoContent());
        assertThat(Files.exists(arquivo)).isFalse();
    }

    @Test void trocarImagemApagaArquivoAntigo() throws Exception {
        String url = enviar("a.png", "image/png", PNG).andReturn().getResponse().getContentAsString().replaceAll(".*\"url\":\"([^\"]+)\".*", "$1");
        Path arquivo = uploads.pasta().resolve(url.substring("/uploads/".length()));
        postAdmin("/api/admin/portfolio", "{\"titulo\":\"T\",\"categoria\":\"Gel\",\"imagemUrl\":\"" + url + "\"}").andExpect(status().isCreated());
        long id = portfolio.findAll().get(0).getId();
        putAdmin("/api/admin/portfolio/" + id, "{\"titulo\":\"T\",\"categoria\":\"Gel\",\"imagemUrl\":\"\"}").andExpect(status().isOk());
        assertThat(Files.exists(arquivo)).isFalse();
    }
}
