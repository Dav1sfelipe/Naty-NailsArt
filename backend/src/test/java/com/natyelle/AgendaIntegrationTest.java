package com.natyelle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.natyelle.model.*;
import com.natyelle.repository.*;
import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestFlywayConfig.class)
class AgendaIntegrationTest {
    static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ServicoRepository servicos;
    @Autowired ClienteRepository clientes;
    @Autowired AgendamentoRepository agendamentos;
    MockHttpSession admin;
    LocalDate seg;        // proxima segunda-feira (dia util: 09:00-18:00, intervalo 12:00-13:00)
    long s90, s60, inativo;

    @BeforeEach void preparar() throws Exception {
        jdbc.execute("delete from agendamento");
        jdbc.execute("delete from bloqueio_agenda");
        jdbc.execute("delete from horario_funcionamento");
        jdbc.execute("insert into horario_funcionamento (dia_semana, ativo, abertura, fechamento, intervalo_inicio, intervalo_fim) values "
                + "(1,true,'09:00','18:00','12:00','13:00'),(2,true,'09:00','18:00','12:00','13:00'),(3,true,'09:00','18:00','12:00','13:00'),"
                + "(4,true,'09:00','18:00','12:00','13:00'),(5,true,'09:00','18:00','12:00','13:00'),(6,false,null,null,null,null),(7,false,null,null,null,null)");
        servicos.deleteAll();
        clientes.deleteAll();
        seg = LocalDate.now(FUSO).with(TemporalAdjusters.next(DayOfWeek.MONDAY));
        s90 = novoServico("Manicure em Gel", "80.00", 90, true);
        s60 = novoServico("Esmaltação", "40.00", 60, true);
        inativo = novoServico("Descontinuado", "10.00", 30, false);
        admin = (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"admin@teste.com\",\"senha\":\"SenhaForte#2026\"}")).andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    long novoServico(String nome, String preco, int min, boolean ativo) {
        Servico s = new Servico(); s.setNome(nome); s.setPreco(new BigDecimal(preco)); s.setDuracaoMinutos(min); s.setAtivo(ativo);
        return servicos.save(s).getId();
    }

    // ---------- helpers ----------
    String ag(String cliente, long servico, LocalDate d, String hora, String extra) {
        return "{\"clienteNome\":\"" + cliente + "\",\"servicoId\":" + servico + ",\"data\":\"" + d + "\",\"horaInicio\":\"" + hora + "\"" + extra + "}";
    }
    ResultActions postJson(String url, String json) throws Exception {
        return mvc.perform(post(url).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }
    ResultActions putJson(String url, String json) throws Exception {
        return mvc.perform(put(url).session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }
    ResultActions patchStatus(long id, String status) throws Exception {
        return mvc.perform(patch("/api/admin/agendamentos/" + id + "/status").session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + status + "\"}"));
    }
    ResultActions criar(String cliente, long servico, LocalDate d, String hora) throws Exception { return postJson("/api/admin/agendamentos", ag(cliente, servico, d, hora, "")); }
    long criarOk(String cliente, long servico, LocalDate d, String hora, String extra) throws Exception {
        String body = postJson("/api/admin/agendamentos", ag(cliente, servico, d, hora, extra)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }
    long criarOk(String cliente, long servico, LocalDate d, String hora) throws Exception { return criarOk(cliente, servico, d, hora, ""); }
    Agendamento direto(Cliente c, Servico s, LocalDate d, String ini, String fim, StatusAgendamento st) {
        Agendamento a = new Agendamento(); a.setCliente(c); a.setServico(s); a.setData(d); a.setHoraInicio(LocalTime.parse(ini));
        a.setHoraFim(LocalTime.parse(fim)); a.setValor(BigDecimal.TEN); a.setStatus(st); return agendamentos.saveAndFlush(a);
    }

    // ---------- seguranca ----------
    @Test void rotasDaAgendaExigemLoginECsrf() throws Exception {
        for (String url : List.of("/api/admin/agendamentos", "/api/admin/dashboard", "/api/admin/clientes", "/api/admin/horarios",
                "/api/admin/bloqueios", "/api/admin/agenda/horarios-livres?data=2030-01-07&servicoId=1")) {
            mvc.perform(get(url)).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/admin/agendamentos").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(ag("X", s60, seg, "10:00", ""))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/agendamentos").session(admin).contentType(MediaType.APPLICATION_JSON).content(ag("X", s60, seg, "10:00", ""))).andExpect(status().isForbidden());
        assertThat(agendamentos.count()).isZero();
    }

    // ---------- criacao ----------
    @Test void calculaFimEValorPadraoEStatusPendente() throws Exception {
        criar("Juliana Santos", s90, seg, "14:00").andExpect(status().isCreated())
                .andExpect(jsonPath("$.horaInicio").value("14:00")).andExpect(jsonPath("$.horaFim").value("15:30"))
                .andExpect(jsonPath("$.valor").value(80.0)).andExpect(jsonPath("$.status").value("PENDENTE"))
                .andExpect(jsonPath("$.clienteNome").value("Juliana Santos")).andExpect(jsonPath("$.servicoNome").value("Manicure em Gel"));
    }

    @Test void valorPodeSerAlteradoNoAgendamento() throws Exception {
        postJson("/api/admin/agendamentos", ag("Ana", s90, seg, "10:00", ",\"valor\":65.50")).andExpect(status().isCreated()).andExpect(jsonPath("$.valor").value(65.5));
        postJson("/api/admin/agendamentos", ag("Ana", s60, seg, "14:00", ",\"valor\":-1")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.valor").exists());
    }

    @Test void reutilizaClientePorNomeSemDuplicar() throws Exception {
        criar("Juliana Santos", s60, seg, "09:00").andExpect(status().isCreated());
        criar("  JULIANA santos ", s60, seg, "10:00").andExpect(status().isCreated());
        assertThat(clientes.count()).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(distinct cliente_id) from agendamento", Long.class)).isEqualTo(1L);
    }

    @Test void nomeDaClienteObrigatorioMasTelefoneEEmailNao() throws Exception {
        postJson("/api/admin/agendamentos", "{\"servicoId\":" + s60 + ",\"data\":\"" + seg + "\",\"horaInicio\":\"10:00\"}").andExpect(status().isBadRequest());
        postJson("/api/admin/agendamentos", ag("   ", s60, seg, "10:00", "")).andExpect(status().isBadRequest());
        criar("So o nome", s60, seg, "10:00").andExpect(status().isCreated());
    }

    @Test void servicoInativoOuInexistenteNaoPodeSerAgendado() throws Exception {
        criar("Ana", inativo, seg, "10:00").andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value(containsString("desativado")));
        criar("Ana", 999999, seg, "10:00").andExpect(status().isBadRequest());
        assertThat(clientes.count()).isZero();     // nada ficou gravado (a cliente tambem foi desfeita)
    }

    @Test void validaCamposObrigatoriosEFormatos() throws Exception {
        postJson("/api/admin/agendamentos", "{\"clienteNome\":\"A\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.servicoId").exists()).andExpect(jsonPath("$.campos.data").exists()).andExpect(jsonPath("$.campos.horaInicio").exists());
        postJson("/api/admin/agendamentos", ag("A", s60, seg, "25:99", "")).andExpect(status().isBadRequest());
        postJson("/api/admin/agendamentos", "{\"clienteNome\":\"A\",\"servicoId\":" + s60 + ",\"data\":\"31/12/2030\",\"horaInicio\":\"10:00\"}").andExpect(status().isBadRequest());
        postJson("/api/admin/agendamentos", ag("A", s60, seg, "10:00", ",\"status\":\"TALVEZ\"")).andExpect(status().isBadRequest());
    }

    // ---------- conflitos ----------
    @Test void impedeConflitosDeHorario() throws Exception {
        criarOk("A", s90, seg, "14:00");                                   // 14:00-15:30
        criar("B", s90, seg, "14:00").andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").value(containsString("Horário ocupado")));
        criar("B", s60, seg, "15:00").andExpect(status().isConflict());    // sobreposicao parcial (fim)
        criar("B", s60, seg, "13:30").andExpect(status().isConflict());    // sobreposicao parcial (inicio)
        criar("B", s60, seg, "14:30").andExpect(status().isConflict());    // contido
        criar("B", s60, seg, "13:00").andExpect(status().isCreated());     // 13:00-14:00 encosta antes
        criar("C", s60, seg, "15:30").andExpect(status().isCreated());     // 15:30-16:30 encosta depois
        criar("D", s90, seg.plusDays(1), "14:00").andExpect(status().isCreated());   // outro dia
        assertThat(agendamentos.count()).isEqualTo(4);
    }

    @Test void cancelamentoLiberaOHorarioEReativarRevalida() throws Exception {
        long a = criarOk("A", s60, seg, "10:00");
        patchStatus(a, "CANCELADO").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELADO"));
        criarOk("B", s60, seg, "10:00");                                    // horario liberado
        patchStatus(a, "CONFIRMADO").andExpect(status().isConflict());       // reativar em conflito
        mvc.perform(get("/api/admin/agendamentos/" + a).session(admin)).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELADO"));   // historico mantido
    }

    @Test void concluidoTambemOcupaOHorario() throws Exception {
        criarOk("A", s60, seg, "10:00", ",\"status\":\"CONCLUIDO\"");
        criar("B", s60, seg, "10:30").andExpect(status().isConflict());
    }

    @Test void duasRequisicoesSimultaneasParaOMesmoHorarioGravamApenasUma() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            List<String> horas = List.of("09:00", "10:00", "11:00", "13:00", "14:00");   // evita o intervalo de almoco (12h-13h)
            for (int rodada = 0; rodada < horas.size(); rodada++) {
                String hora = horas.get(rodada);
                CountDownLatch largada = new CountDownLatch(1);
                List<Future<Integer>> fs = new ArrayList<>();
                for (String nome : List.of("Cliente X", "Cliente Y")) {
                    fs.add(pool.submit(() -> { largada.await(); return criar(nome + hora, s60, seg.plusDays(2), hora).andReturn().getResponse().getStatus(); }));
                }
                largada.countDown();
                List<Integer> codigos = new ArrayList<>();
                for (Future<Integer> f : fs) codigos.add(f.get(30, TimeUnit.SECONDS));
                Collections.sort(codigos);
                assertThat(codigos).as("rodada %d (%s)", rodada, hora).containsExactly(201, 409);
            }
        } finally { pool.shutdownNow(); }
        assertThat(agendamentos.count()).isEqualTo(5);
    }

    @Test void mesmaClienteNovaEmDuasRequisicoesSimultaneasNaoDuplica() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            CountDownLatch largada = new CountDownLatch(1);
            List<Future<Integer>> fs = new ArrayList<>();
            for (String hora : List.of("09:00", "10:00")) {
                fs.add(pool.submit(() -> { largada.await(); return criar("Cliente Concorrente", s60, seg, hora).andReturn().getResponse().getStatus(); }));
            }
            largada.countDown();
            for (Future<Integer> f : fs) assertThat(f.get(30, TimeUnit.SECONDS)).isEqualTo(201);
        } finally { pool.shutdownNow(); }
        assertThat(clientes.count()).isEqualTo(1);
    }

    // ---------- expediente ----------
    @Test void respeitaHorarioDeFuncionamentoDiasEIntervalo() throws Exception {
        criar("A", s60, seg, "08:00").andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value(containsString("Fora do horário")));
        criar("A", s90, seg, "17:30").andExpect(status().isBadRequest());                       // termina 19:00
        criar("A", s60, seg, "17:00").andExpect(status().isCreated());                          // termina 18:00 exato
        criar("A", s60, seg.plusDays(5), "10:00").andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value(containsString("não atende")));   // sabado
        criar("A", s60, seg.plusDays(6), "10:00").andExpect(status().isBadRequest());           // domingo
        criar("A", s60, seg.plusDays(1), "11:30").andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value(containsString("intervalo")));
        criar("A", s60, seg.plusDays(1), "12:00").andExpect(status().isBadRequest());
        criar("A", s60, seg.plusDays(1), "11:00").andExpect(status().isCreated());              // termina 12:00, encosta no intervalo
        criar("A", s60, seg.plusDays(1), "13:00").andExpect(status().isCreated());              // comeca quando o intervalo termina
    }

    @Test void atendimentoNaoPodeAtravessarAMeiaNoite() throws Exception {
        jdbc.execute("update horario_funcionamento set fechamento='23:59', intervalo_inicio=null, intervalo_fim=null where dia_semana=1");
        long longo = novoServico("Longo", "10", 180, true);
        criar("A", longo, seg, "22:00").andExpect(status().isBadRequest());
    }

    // ---------- bloqueios ----------
    @Test void bloqueioDeDiaInteiroImpedeAgendamentoEAoRemoverLibera() throws Exception {
        String corpo = postJson("/api/admin/bloqueios", "{\"tipo\":\"FOLGA\",\"dataInicio\":\"" + seg + "\",\"dataFim\":\"" + seg + "\",\"motivo\":\"Consulta\"}")
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(corpo.replaceAll(".*\"id\":(\\d+).*", "$1"));
        criar("A", s60, seg, "10:00").andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").value(containsString("bloqueado")))
                .andExpect(jsonPath("$.mensagem").value(containsString("Consulta")));
        criar("A", s60, seg.plusDays(1), "10:00").andExpect(status().isCreated());              // dia seguinte livre
        mvc.perform(delete("/api/admin/bloqueios/" + id).session(admin).with(csrf())).andExpect(status().isNoContent());
        criar("A", s60, seg, "10:00").andExpect(status().isCreated());
        mvc.perform(delete("/api/admin/bloqueios/" + id).session(admin).with(csrf())).andExpect(status().isNotFound());
    }

    @Test void bloqueioParcialAfetaSoOIntervaloEFeriasVariosDias() throws Exception {
        LocalDate ter = seg.plusDays(1);
        postJson("/api/admin/bloqueios", "{\"tipo\":\"BLOQUEIO\",\"dataInicio\":\"" + ter + "\",\"dataFim\":\"" + ter + "\",\"horaInicio\":\"15:00\",\"horaFim\":\"17:00\"}").andExpect(status().isCreated());
        criar("A", s60, ter, "14:00").andExpect(status().isCreated());                          // 14-15 encosta
        criar("A", s60, ter, "15:30").andExpect(status().isConflict());
        criar("A", s60, ter, "17:00").andExpect(status().isCreated());                          // depois do bloqueio
        postJson("/api/admin/bloqueios", "{\"tipo\":\"FERIAS\",\"dataInicio\":\"" + seg.plusDays(7) + "\",\"dataFim\":\"" + seg.plusDays(11) + "\"}").andExpect(status().isCreated());
        for (int i = 7; i <= 11; i++) criar("B", s60, seg.plusDays(i), "10:00").andExpect(status().isConflict());
        criar("B", s60, seg.plusDays(14), "10:00").andExpect(status().isCreated());             // segunda seguinte as ferias
    }

    @Test void naoBloqueiaPorCimaDeAtendimentoMarcadoEValidaDados() throws Exception {
        criarOk("A", s60, seg, "10:00");
        postJson("/api/admin/bloqueios", "{\"tipo\":\"FOLGA\",\"dataInicio\":\"" + seg + "\",\"dataFim\":\"" + seg + "\"}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value(containsString("atendimento")));
        postJson("/api/admin/bloqueios", "{\"tipo\":\"BLOQUEIO\",\"dataInicio\":\"" + seg + "\",\"dataFim\":\"" + seg + "\",\"horaInicio\":\"15:00\",\"horaFim\":\"16:00\"}").andExpect(status().isCreated());   // nao atinge 10:00
        postJson("/api/admin/bloqueios", "{\"tipo\":\"FOLGA\",\"dataInicio\":\"" + seg.plusDays(3) + "\",\"dataFim\":\"" + seg + "\"}").andExpect(status().isBadRequest());
        postJson("/api/admin/bloqueios", "{\"tipo\":\"BLOQUEIO\",\"dataInicio\":\"" + seg + "\",\"dataFim\":\"" + seg + "\",\"horaInicio\":\"10:00\"}").andExpect(status().isBadRequest());
        postJson("/api/admin/bloqueios", "{\"tipo\":\"BLOQUEIO\",\"dataInicio\":\"" + seg + "\",\"dataFim\":\"" + seg + "\",\"horaInicio\":\"11:00\",\"horaFim\":\"10:00\"}").andExpect(status().isBadRequest());
        postJson("/api/admin/bloqueios", "{\"tipo\":\"FERIAS\",\"dataInicio\":\"" + seg + "\",\"dataFim\":\"" + seg.plusDays(400) + "\"}").andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/bloqueios").session(admin)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    }

    // ---------- edicao ----------
    @Test void editarRecalculaFimEExigeHorarioLivreIgnorandoOProprio() throws Exception {
        long a = criarOk("A", s60, seg, "14:00");                                               // 14:00-15:00
        criarOk("B", s60, seg, "16:00");                                                         // 16:00-17:00
        putJson("/api/admin/agendamentos/" + a, ag("A", s90, seg, "14:00", "")).andExpect(status().isOk()).andExpect(jsonPath("$.horaFim").value("15:30"));   // trocou servico
        putJson("/api/admin/agendamentos/" + a, ag("A", s90, seg, "10:00", "")).andExpect(status().isOk()).andExpect(jsonPath("$.horaInicio").value("10:00")).andExpect(jsonPath("$.horaFim").value("11:30"));
        putJson("/api/admin/agendamentos/" + a, ag("A", s90, seg.plusDays(1), "10:00", "")).andExpect(status().isOk()).andExpect(jsonPath("$.data").value(seg.plusDays(1).toString()));
        putJson("/api/admin/agendamentos/" + a, ag("A", s90, seg, "15:30", "")).andExpect(status().isConflict());   // 15:30-17:00 bate com o de 16:00
        putJson("/api/admin/agendamentos/" + a, ag("A", s90, seg.plusDays(1), "10:00", ",\"observacoes\":\"Trazer referencia\",\"status\":\"CONFIRMADO\"")).andExpect(status().isOk())
                .andExpect(jsonPath("$.observacoes").value("Trazer referencia")).andExpect(jsonPath("$.status").value("CONFIRMADO"));
        putJson("/api/admin/agendamentos/999999", ag("A", s90, seg, "10:00", "")).andExpect(status().isNotFound());
    }

    @Test void atendimentoAntigoContinuaEditavelMesmoSeOExpedienteMudou() throws Exception {
        long a = criarOk("A", s60, seg, "14:00");
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":false}]}").andExpect(status().isOk());     // segunda deixa de atender
        putJson("/api/admin/agendamentos/" + a, ag("A", s60, seg, "14:00", ",\"observacoes\":\"anotacao\",\"status\":\"CONCLUIDO\"")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDO"));
        putJson("/api/admin/agendamentos/" + a, ag("A", s60, seg, "15:00", "")).andExpect(status().isBadRequest());      // mudar horario revalida
    }

    @Test void alterarServicoParaInativoNaoPermitidoMasMantemOAtual() throws Exception {
        long a = criarOk("A", s60, seg, "14:00");
        putJson("/api/admin/agendamentos/" + a, ag("A", inativo, seg, "14:00", "")).andExpect(status().isBadRequest());
        jdbc.update("update servico set ativo=false where id=?", s60);
        putJson("/api/admin/agendamentos/" + a, ag("A", s60, seg, "14:00", ",\"observacoes\":\"ok\"")).andExpect(status().isOk());   // servico desativado depois: atendimento segue editavel
    }

    @Test void statusInvalidoRetorna400() throws Exception {
        long a = criarOk("A", s60, seg, "14:00");
        patchStatus(a, "NADA").andExpect(status().isBadRequest());
        patchStatus(a, "CONFIRMADO").andExpect(status().isOk());
        patchStatus(999999, "CONFIRMADO").andExpect(status().isNotFound());
    }

    // ---------- consultas ----------
    @Test void filtraPorDataEStatusOrdenado() throws Exception {
        criarOk("A", s60, seg, "15:00");
        criarOk("B", s60, seg, "10:00", ",\"status\":\"CONFIRMADO\"");
        long c = criarOk("C", s60, seg.plusDays(1), "10:00");
        patchStatus(c, "CANCELADO").andExpect(status().isOk());
        mvc.perform(get("/api/admin/agendamentos").session(admin).param("de", seg.toString()).param("ate", seg.toString()))
                .andExpect(jsonPath("$.length()").value(2)).andExpect(jsonPath("$[0].clienteNome").value("B")).andExpect(jsonPath("$[1].clienteNome").value("A"));
        mvc.perform(get("/api/admin/agendamentos").session(admin).param("status", "CANCELADO")).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].clienteNome").value("C"));
        mvc.perform(get("/api/admin/agendamentos").session(admin).param("de", seg.plusDays(3).toString())).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/admin/agendamentos").session(admin).param("de", seg.toString()).param("ate", seg.minusDays(1).toString())).andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/agendamentos").session(admin).param("status", "XYZ")).andExpect(status().isBadRequest());
    }

    @Test void horariosLivresConsideramExpedienteIntervaloEOcupados() throws Exception {
        criarOk("A", s60, seg, "10:00");                                                         // 10:00-11:00
        String json = mvc.perform(get("/api/admin/agenda/horarios-livres").session(admin).param("data", seg.toString()).param("servicoId", String.valueOf(s60)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.atende").value(true)).andReturn().getResponse().getContentAsString();
        for (String ok : List.of("09:00", "11:00", "11:00", "13:00", "17:00")) assertThat(json).contains("\"" + ok + "\"");
        for (String no : List.of("08:45", "09:15", "10:00", "10:45", "11:15", "12:00", "12:45", "17:15")) assertThat(json).doesNotContain("\"" + no + "\"");
        mvc.perform(get("/api/admin/agenda/horarios-livres").session(admin).param("data", seg.plusDays(5).toString()).param("servicoId", String.valueOf(s60)))
                .andExpect(jsonPath("$.atende").value(false)).andExpect(jsonPath("$.inicios.length()").value(0));
        mvc.perform(get("/api/admin/agenda/horarios-livres").session(admin).param("data", seg.toString()).param("servicoId", "999999")).andExpect(status().isNotFound());
    }

    @Test void dashboardContaPorStatusSemContarCancelados() throws Exception {
        LocalDate hoje = LocalDate.now(FUSO), amanha = hoje.plusDays(1);
        Cliente c = clientes.save(new Cliente("Dash"));
        Servico s = servicos.findById(s60).orElseThrow();
        direto(c, s, hoje, "10:00", "11:00", StatusAgendamento.CONFIRMADO);
        direto(c, s, hoje, "12:00", "13:00", StatusAgendamento.CANCELADO);
        direto(c, s, hoje, "14:00", "15:00", StatusAgendamento.PENDENTE);
        direto(c, s, amanha, "09:00", "10:00", StatusAgendamento.PENDENTE);
        boolean amanhaNaSemana = !amanha.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).isAfter(hoje) && amanha.getDayOfWeek() != DayOfWeek.MONDAY;
        long esperadoSemana = 2 + (amanhaNaSemana ? 1 : 0);
        mvc.perform(get("/api/admin/dashboard").session(admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.agendamentosHoje").value(2)).andExpect(jsonPath("$.agendamentosSemana").value((int) esperadoSemana))
                .andExpect(jsonPath("$.confirmados").value(1)).andExpect(jsonPath("$.cancelados").value(1))
                .andExpect(jsonPath("$.pendentes").value(1 + (amanhaNaSemana ? 1 : 0)))
                .andExpect(jsonPath("$.proximos[?(@.status=='CANCELADO')]").isEmpty())
                .andExpect(jsonPath("$.proximos[*].data", hasItem(amanha.toString())));
    }

    // ---------- horarios de funcionamento ----------
    @Test void editaHorariosEValida() throws Exception {
        mvc.perform(get("/api/admin/horarios").session(admin)).andExpect(jsonPath("$.length()").value(7)).andExpect(jsonPath("$[0].diaSemana").value(1)).andExpect(jsonPath("$[0].abertura").value("09:00"));
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":true,\"abertura\":\"18:00\",\"fechamento\":\"09:00\"}]}").andExpect(status().isBadRequest());
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":true,\"abertura\":\"09:00\",\"fechamento\":\"18:00\",\"intervaloInicio\":\"07:00\",\"intervaloFim\":\"08:00\"}]}").andExpect(status().isBadRequest());
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":true,\"abertura\":\"09:00\",\"fechamento\":\"18:00\",\"intervaloInicio\":\"12:00\"}]}").andExpect(status().isBadRequest());
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":true}]}").andExpect(status().isBadRequest());
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":9,\"ativo\":false}]}").andExpect(status().isBadRequest());
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":false},{\"diaSemana\":1,\"ativo\":false}]}").andExpect(status().isBadRequest());
        putJson("/api/admin/horarios", "{\"dias\":[{\"diaSemana\":1,\"ativo\":true,\"abertura\":\"08:00\",\"fechamento\":\"12:00\"},{\"diaSemana\":6,\"ativo\":true,\"abertura\":\"09:00\",\"fechamento\":\"13:00\"}]}").andExpect(status().isOk());
        criar("A", s60, seg, "14:00").andExpect(status().isBadRequest());                       // segunda agora fecha 12:00
        criar("A", s60, seg, "08:00").andExpect(status().isCreated());                          // e abre 08:00
        criar("B", s60, seg.plusDays(5), "10:00").andExpect(status().isCreated());              // sabado passou a atender
    }

    // ---------- clientes ----------
    @Test void listaClientesComHistoricoEServicosRealizados() throws Exception {
        long a1 = criarOk("Juliana Santos", s90, seg, "09:00");
        long a2 = criarOk("Juliana Santos", s60, seg.plusDays(1), "09:00");
        criarOk("Maria Costa", s60, seg, "14:00");
        patchStatus(a1, "CONCLUIDO").andExpect(status().isOk());
        patchStatus(a2, "CONCLUIDO").andExpect(status().isOk());
        mvc.perform(get("/api/admin/clientes").session(admin)).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].nome").value("Juliana Santos")).andExpect(jsonPath("$[0].totalAtendimentos").value(2))
                .andExpect(jsonPath("$[0].ultimoAtendimento").value(seg.plusDays(1).toString())).andExpect(jsonPath("$[1].totalAtendimentos").value(1));
        mvc.perform(get("/api/admin/clientes").session(admin).param("busca", "maria")).andExpect(jsonPath("$.length()").value(1));
        long id = clientes.buscarPorNome("Juliana Santos").orElseThrow().getId();
        mvc.perform(get("/api/admin/clientes/" + id).session(admin)).andExpect(jsonPath("$.atendimentos.length()").value(2))
                .andExpect(jsonPath("$.atendimentos[0].data").value(seg.plusDays(1).toString()))
                .andExpect(jsonPath("$.servicosRealizados.length()").value(2)).andExpect(jsonPath("$.servicosRealizados[0].quantidade").value(1));
        mvc.perform(get("/api/admin/clientes/999999").session(admin)).andExpect(status().isNotFound());
    }

    @Test void clienteCriarRenomearEExcluir() throws Exception {
        postJson("/api/admin/clientes", "{\"nome\":\"Nova Cliente\"}").andExpect(status().isCreated()).andExpect(jsonPath("$.totalAtendimentos").value(0));
        postJson("/api/admin/clientes", "{\"nome\":\"  nova cliente \"}").andExpect(status().isConflict());
        postJson("/api/admin/clientes", "{\"nome\":\"   \"}").andExpect(status().isBadRequest());
        postJson("/api/admin/clientes", "{\"nome\":\"Outra\"}").andExpect(status().isCreated());
        long nova = clientes.buscarPorNome("Nova Cliente").orElseThrow().getId();
        putJson("/api/admin/clientes/" + nova, "{\"nome\":\"outra\"}").andExpect(status().isConflict());
        putJson("/api/admin/clientes/" + nova, "{\"nome\":\"Nova Cliente Silva\"}").andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("Nova Cliente Silva"));
        mvc.perform(delete("/api/admin/clientes/" + nova).session(admin).with(csrf())).andExpect(status().isNoContent());
        criarOk("Com Historico", s60, seg, "10:00");
        long com = clientes.buscarPorNome("Com Historico").orElseThrow().getId();
        mvc.perform(delete("/api/admin/clientes/" + com).session(admin).with(csrf())).andExpect(status().isConflict());
    }

    // ---------- integridade com o catalogo (pendencia do Modulo 3) ----------
    @Test void servicoComAtendimentosNaoPodeSerExcluidoMasPodeSerDesativado() throws Exception {
        criarOk("A", s60, seg, "10:00");
        mvc.perform(delete("/api/admin/servicos/" + s60).session(admin).with(csrf())).andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value(containsString("Desative")));
        putJson("/api/admin/servicos/" + s60, "{\"nome\":\"Esmaltação\",\"preco\":40,\"duracaoMinutos\":60,\"ativo\":false}").andExpect(status().isOk());
        criar("B", s60, seg, "15:00").andExpect(status().isBadRequest());                        // desativado: nao aparece para novos agendamentos
        mvc.perform(get("/api/public/servicos")).andExpect(jsonPath("$[?(@.id==" + s60 + ")]").isEmpty());
    }

    @Test void calcularFimRecusaMeiaNoite() {
        org.junit.jupiter.api.Assertions.assertThrows(com.natyelle.exception.BusinessException.class,
                () -> com.natyelle.service.AgendaRegras.calcularFim(seg, LocalTime.of(23, 0), 90));
        assertThat(com.natyelle.service.AgendaRegras.calcularFim(seg, LocalTime.of(9, 0), 90)).isEqualTo(LocalTime.of(10, 30));
    }
}
