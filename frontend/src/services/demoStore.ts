/**
 * DEMONSTRACAO (arquivo unico, sem backend): implementacao EM MEMORIA da API do painel, com os mesmos dados de exemplo e as mesmas
 * regras do backend (expediente, intervalo, bloqueios, conflitos). Os dados voltam ao inicio ao recarregar a pagina.
 * Nada aqui e usado no sistema real. O estado e criado sob demanda para que este modulo nao pese na versao de producao.
 */
import { addDias, deMinutos, diaSemanaISO, hojeISO, inicioSemana, fimSemana, minutos, somarMinutos } from '../lib/datas';
import type { AdminApi } from './admin';
import { DEMO_ESTABELECIMENTO, DEMO_PORTFOLIO, DEMO_SERVICOS } from './demo';
import { ApiError } from './erro';
import type {
  Agendamento, Bloqueio, Dashboard, Estabelecimento, Horario, PortfolioAdmin, ServicoAdmin, StatusAgendamento, Usuario,
} from './types';

interface Estado {
  servicos: ServicoAdmin[]; clientes: { id: number; nome: string }[]; ags: Agendamento[]; portfolio: PortfolioAdmin[];
  horarios: Horario[]; bloqueios: Bloqueio[]; estab: Estabelecimento; seq: number; usuario: Usuario | null;
}
let estado: Estado | null = null;
const copia = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const ativo = (s: StatusAgendamento) => s !== 'CANCELADO';

function criar(): Estado {
  const horarios: Horario[] = [1, 2, 3, 4, 5, 6, 7].map((n) => (n <= 5
    ? { diaSemana: n, ativo: true, abertura: '09:00', fechamento: '18:00', intervaloInicio: '12:00', intervaloFim: '13:00' }
    : { diaSemana: n, ativo: false, abertura: null, fechamento: null, intervaloInicio: null, intervaloFim: null }));
  const e: Estado = {
    servicos: DEMO_SERVICOS.map((s) => ({ ...s, ativo: true })),
    clientes: [{ id: 1, nome: 'Cliente exemplo 1' }, { id: 2, nome: 'Cliente exemplo 2' }, { id: 3, nome: 'Cliente exemplo 3' }],
    ags: [], portfolio: DEMO_PORTFOLIO.map((p, i) => ({ ...p, ordem: i + 1 })), horarios, bloqueios: [],
    estab: copia(DEMO_ESTABELECIMENTO), seq: 100, usuario: null,
  };
  // atendimentos de EXEMPLO nos proximos dias uteis (e um concluido/cancelado no passado recente)
  const util = (d: string) => diaSemanaISO(d) <= 5;
  const proximosUteis: string[] = [];
  for (let d = hojeISO(); proximosUteis.length < 3; d = addDias(d, 1)) if (util(d)) proximosUteis.push(d);
  let passado = addDias(hojeISO(), -1); while (!util(passado)) passado = addDias(passado, -1);
  const mk = (id: number, cli: number, srv: number, data: string, ini: string, status: StatusAgendamento): Agendamento => {
    const s = e.servicos.find((x) => x.id === srv)!;
    return { id, clienteId: cli, clienteNome: e.clientes.find((c) => c.id === cli)!.nome, servicoId: srv, servicoNome: s.nome, data, horaInicio: ini, horaFim: somarMinutos(ini, s.duracaoMinutos)!, valor: s.preco, observacoes: null, status };
  };
  e.ags = [
    mk(1, 1, 3, proximosUteis[0], '10:00', 'CONFIRMADO'), mk(2, 2, 1, proximosUteis[0], '14:00', 'PENDENTE'),
    mk(3, 3, 2, proximosUteis[1], '09:00', 'CONFIRMADO'), mk(4, 1, 4, proximosUteis[2], '15:00', 'PENDENTE'),
    mk(5, 2, 3, passado, '10:00', 'CONCLUIDO'), mk(6, 3, 4, passado, '16:00', 'CANCELADO'),
  ];
  return e;
}
const S = (): Estado => (estado ??= criar());
/** So para testes. */
export function resetarDemo() { estado = null; }

// ---------- regras (espelham AgendaRegras do backend) ----------
interface Violacao { status: number; mensagem: string }
function verificar(data: string, ini: string, fim: string, ignorarId?: number): Violacao | null {
  const e = S();
  const h = e.horarios.find((x) => x.diaSemana === diaSemanaISO(data));
  if (!h || !h.ativo || !h.abertura || !h.fechamento) return { status: 400, mensagem: 'A profissional não atende neste dia da semana.' };
  if (minutos(ini) < minutos(h.abertura) || minutos(fim) > minutos(h.fechamento)) return { status: 400, mensagem: `Fora do horário de funcionamento (${h.abertura} às ${h.fechamento}).` };
  if (h.intervaloInicio && h.intervaloFim && minutos(ini) < minutos(h.intervaloFim) && minutos(fim) > minutos(h.intervaloInicio)) return { status: 400, mensagem: `O atendimento coincide com o intervalo (${h.intervaloInicio} às ${h.intervaloFim}).` };
  const bl = e.bloqueios.find((b) => data >= b.dataInicio && data <= b.dataFim && (!b.horaInicio || !b.horaFim || (minutos(b.horaInicio) < minutos(fim) && minutos(b.horaFim) > minutos(ini))));
  if (bl) return { status: 409, mensagem: `Horário bloqueado na agenda${bl.motivo ? ` (${bl.motivo})` : '.'}` };
  const c = e.ags.find((a) => a.id !== ignorarId && ativo(a.status) && a.data === data && minutos(a.horaInicio) < minutos(fim) && minutos(a.horaFim) > minutos(ini));
  if (c) return { status: 409, mensagem: `Horário ocupado: ${c.clienteNome} das ${c.horaInicio} às ${c.horaFim}.` };
  return null;
}
const falhar = (v: Violacao): never => { throw new ApiError(v.status, v.mensagem); };
const calcularFim = (ini: string, dur: number) => somarMinutos(ini, dur) ?? falhar({ status: 400, mensagem: 'O atendimento terminaria depois da meia-noite.' });

function resolverCliente(nome: string | undefined): { id: number; nome: string } | null {
  const n = (nome ?? '').trim();
  if (!n) return null;
  const e = S();
  const achada = e.clientes.find((c) => c.nome.trim().toLowerCase() === n.toLowerCase());
  if (achada) return achada;
  const nova = { id: ++e.seq, nome: n };
  e.clientes.push(nova);
  return nova;
}

// ---------- API do painel ----------
export const demoAdminApi: AdminApi = {
  async dashboard() {
    const e = S(), hoje = hojeISO(), ini = inicioSemana(hoje), fim = fimSemana(hoje), agora = deMinutos(new Date().getHours() * 60 + new Date().getMinutes());
    const na = (a: Agendamento) => a.data >= ini && a.data <= fim;
    const d: Dashboard = {
      hoje, semanaInicio: ini, semanaFim: fim,
      agendamentosHoje: e.ags.filter((a) => a.data === hoje && ativo(a.status)).length,
      agendamentosSemana: e.ags.filter((a) => na(a) && ativo(a.status)).length,
      confirmados: e.ags.filter((a) => na(a) && a.status === 'CONFIRMADO').length, pendentes: e.ags.filter((a) => na(a) && a.status === 'PENDENTE').length,
      concluidos: e.ags.filter((a) => na(a) && a.status === 'CONCLUIDO').length, cancelados: e.ags.filter((a) => na(a) && a.status === 'CANCELADO').length,
      proximos: e.ags.filter((a) => (a.status === 'PENDENTE' || a.status === 'CONFIRMADO') && (a.data > hoje || (a.data === hoje && a.horaInicio >= agora)))
        .sort((x, y) => (x.data + x.horaInicio).localeCompare(y.data + y.horaInicio)).slice(0, 5),
    };
    return copia(d);
  },
  async agendamentos(f) {
    if (f.de && f.ate && f.ate < f.de) throw new ApiError(400, 'A data final não pode ser anterior à inicial.');
    return copia(S().ags.filter((a) => (!f.de || a.data >= f.de) && (!f.ate || a.data <= f.ate) && (!f.status || a.status === f.status) && (!f.clienteId || a.clienteId === f.clienteId))
      .sort((x, y) => (x.data + x.horaInicio).localeCompare(y.data + y.horaInicio)));
  },
  async criarAgendamento(b) {
    const e = S();
    const s = e.servicos.find((x) => x.id === b.servicoId);
    if (!s) throw new ApiError(400, 'Serviço não encontrado.');
    if (!s.ativo) throw new ApiError(400, 'Este serviço está desativado e não pode ser agendado.');
    const fim = calcularFim(b.horaInicio, s.duracaoMinutos);
    if (ativo(b.status)) { const v = verificar(b.data, b.horaInicio, fim); if (v) falhar(v); }
    const c = resolverCliente(b.clienteNome) ?? falhar({ status: 400, mensagem: 'Informe o nome da cliente.' });
    const a: Agendamento = { id: ++e.seq, clienteId: c.id, clienteNome: c.nome, servicoId: s.id, servicoNome: s.nome, data: b.data, horaInicio: b.horaInicio, horaFim: fim, valor: b.valor ?? s.preco, observacoes: b.observacoes, status: b.status };
    e.ags.push(a);
    return copia(a);
  },
  async atualizarAgendamento(id, b) {
    const e = S();
    const a = e.ags.find((x) => x.id === id);
    if (!a) throw new ApiError(404, 'Agendamento não encontrado.');
    const s = e.servicos.find((x) => x.id === b.servicoId);
    if (!s) throw new ApiError(400, 'Serviço não encontrado.');
    if (!s.ativo && s.id !== a.servicoId) throw new ApiError(400, 'Este serviço está desativado e não pode ser usado em novos agendamentos.');
    const mudou = b.data !== a.data || b.horaInicio !== a.horaInicio || s.id !== a.servicoId;
    const reativou = !ativo(a.status) && ativo(b.status);
    const fim = mudou ? calcularFim(b.horaInicio, s.duracaoMinutos) : a.horaFim;
    if (ativo(b.status) && (mudou || reativou)) { const v = verificar(b.data, b.horaInicio, fim, id); if (v) falhar(v); }
    const c = resolverCliente(b.clienteNome);
    if (c) { a.clienteId = c.id; a.clienteNome = c.nome; }
    Object.assign(a, { servicoId: s.id, servicoNome: s.nome, data: b.data, horaInicio: b.horaInicio, horaFim: fim, valor: b.valor ?? a.valor, observacoes: b.observacoes, status: b.status });
    return copia(a);
  },
  async mudarStatus(id, status) {
    const a = S().ags.find((x) => x.id === id);
    if (!a) throw new ApiError(404, 'Agendamento não encontrado.');
    if (ativo(status) && !ativo(a.status)) { const v = verificar(a.data, a.horaInicio, a.horaFim, id); if (v) falhar(v); }
    a.status = status;
    return copia(a);
  },
  async horariosLivres(data, servicoId, ignorarId) {
    const e = S();
    const s = e.servicos.find((x) => x.id === servicoId);
    if (!s) throw new ApiError(404, 'Serviço não encontrado.');
    const h = e.horarios.find((x) => x.diaSemana === diaSemanaISO(data));
    const atende = !!(h && h.ativo && h.abertura && h.fechamento);
    const inicios: string[] = [];
    if (atende) for (let m = minutos(h!.abertura!); m + s.duracaoMinutos <= minutos(h!.fechamento!); m += 15) {
      if (!verificar(data, deMinutos(m), deMinutos(m + s.duracaoMinutos), ignorarId)) inicios.push(deMinutos(m));
    }
    return { data, atende, inicios };
  },
  async clientes(busca) {
    const e = S(), t = (busca ?? '').trim().toLowerCase();
    return e.clientes.filter((c) => c.nome.toLowerCase().includes(t)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map((c) => {
      const as = e.ags.filter((a) => a.clienteId === c.id);
      return { id: c.id, nome: c.nome, totalAtendimentos: as.length, ultimoAtendimento: as.length ? as.map((a) => a.data).sort().at(-1)! : null };
    });
  },
  async cliente(id) {
    const e = S(), c = e.clientes.find((x) => x.id === id);
    if (!c) throw new ApiError(404, 'Cliente não encontrada.');
    const atendimentos = copia(e.ags.filter((a) => a.clienteId === id).sort((x, y) => (y.data + y.horaInicio).localeCompare(x.data + x.horaInicio)));
    const cont = new Map<string, number>();
    atendimentos.filter((a) => a.status === 'CONCLUIDO').forEach((a) => cont.set(a.servicoNome, (cont.get(a.servicoNome) ?? 0) + 1));
    return { id: c.id, nome: c.nome, atendimentos, servicosRealizados: [...cont].map(([servico, quantidade]) => ({ servico, quantidade })) };
  },
  async criarCliente(nome) {
    const e = S(), n = nome.trim();
    if (e.clientes.some((c) => c.nome.trim().toLowerCase() === n.toLowerCase())) throw new ApiError(409, 'Já existe uma cliente com este nome.');
    const c = { id: ++e.seq, nome: n }; e.clientes.push(c);
    return { id: c.id, nome: c.nome, totalAtendimentos: 0, ultimoAtendimento: null };
  },
  async renomearCliente(id, nome) {
    const e = S(), c = e.clientes.find((x) => x.id === id), n = nome.trim();
    if (!c) throw new ApiError(404, 'Cliente não encontrada.');
    if (e.clientes.some((o) => o.id !== id && o.nome.trim().toLowerCase() === n.toLowerCase())) throw new ApiError(409, 'Já existe uma cliente com este nome.');
    c.nome = n; e.ags.filter((a) => a.clienteId === id).forEach((a) => { a.clienteNome = n; });
    return { id, nome: n, totalAtendimentos: e.ags.filter((a) => a.clienteId === id).length, ultimoAtendimento: null };
  },
  async excluirCliente(id) {
    const e = S();
    if (!e.clientes.some((c) => c.id === id)) throw new ApiError(404, 'Cliente não encontrada.');
    if (e.ags.some((a) => a.clienteId === id)) throw new ApiError(409, 'Esta cliente possui atendimentos registrados e não pode ser excluída.');
    e.clientes = e.clientes.filter((c) => c.id !== id);
  },
  async servicos() { return copia([...S().servicos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))); },
  async criarServico(b) { const s: ServicoAdmin = { id: ++S().seq, ...b }; S().servicos.push(s); return copia(s); },
  async atualizarServico(id, b) {
    const s = S().servicos.find((x) => x.id === id);
    if (!s) throw new ApiError(404, 'Serviço não encontrado.');
    Object.assign(s, b);
    return copia(s);
  },
  async excluirServico(id) {
    const e = S();
    if (!e.servicos.some((s) => s.id === id)) throw new ApiError(404, 'Serviço não encontrado.');
    if (e.ags.some((a) => a.servicoId === id)) throw new ApiError(409, 'Este registro está em uso (por exemplo, em atendimentos) e não pode ser excluído. Desative-o em vez disso.');
    e.servicos = e.servicos.filter((s) => s.id !== id);
  },
  async portfolio() { return copia([...S().portfolio].sort((a, b) => a.ordem - b.ordem || b.id - a.id)); },
  async criarPortfolio(b) { const p: PortfolioAdmin = { id: ++S().seq, ...b }; S().portfolio.push(p); return copia(p); },
  async atualizarPortfolio(id, b) {
    const p = S().portfolio.find((x) => x.id === id);
    if (!p) throw new ApiError(404, 'Trabalho não encontrado.');
    Object.assign(p, b);
    return copia(p);
  },
  async excluirPortfolio(id) {
    const e = S();
    if (!e.portfolio.some((p) => p.id === id)) throw new ApiError(404, 'Trabalho não encontrado.');
    e.portfolio = e.portfolio.filter((p) => p.id !== id);
  },
  /** Na demonstracao a foto fica so no navegador (endereco temporario); no sistema real vai para o servidor. */
  async upload(arquivo) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) throw new ApiError(400, 'Formato não suportado. Envie uma imagem JPG, PNG ou WebP.');
    return { url: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(arquivo) : '' };
  },
  async horarios() { return copia(S().horarios); },
  async salvarHorarios(dias) {
    const e = S();
    dias.forEach((d) => { const h = e.horarios.find((x) => x.diaSemana === d.diaSemana); if (h) Object.assign(h, d.ativo ? d : { ...d, abertura: null, fechamento: null, intervaloInicio: null, intervaloFim: null }); });
    return copia(e.horarios);
  },
  async bloqueios(de, ate) { return copia(S().bloqueios.filter((b) => (!de || b.dataFim >= de) && (!ate || b.dataInicio <= ate)).sort((a, b) => a.dataInicio.localeCompare(b.dataInicio))); },
  async criarBloqueio(b) {
    const e = S();
    if (b.dataFim < b.dataInicio) throw new ApiError(400, 'A data final não pode ser anterior à inicial.');
    const afetados = e.ags.filter((a) => ativo(a.status) && a.data >= b.dataInicio && a.data <= b.dataFim
      && (!b.horaInicio || !b.horaFim || (minutos(a.horaInicio) < minutos(b.horaFim) && minutos(a.horaFim) > minutos(b.horaInicio))));
    if (afetados.length) throw new ApiError(409, `Existe(m) ${afetados.length} atendimento(s) ativo(s) neste período. Cancele ou remarque antes de bloquear.`);
    const bl: Bloqueio = { id: ++e.seq, ...b }; e.bloqueios.push(bl);
    return copia(bl);
  },
  async removerBloqueio(id) {
    const e = S();
    if (!e.bloqueios.some((b) => b.id === id)) throw new ApiError(404, 'Bloqueio não encontrado.');
    e.bloqueios = e.bloqueios.filter((b) => b.id !== id);
  },
  async estabelecimento() { return copia(S().estab); },
  async salvarEstabelecimento(b) { S().estab = copia(b); return copia(b); },
};

// ---------- site publico e login na demonstracao (leem o mesmo estado, entao o painel "reflete" no site) ----------
export const demoServicosPublicos = () => copia(S().servicos.filter((s) => s.ativo).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  .map(({ ativo: _ativo, ...resto }) => resto));
export const demoPortfolioPublico = () => copia([...S().portfolio].sort((a, b) => a.ordem - b.ordem || b.id - a.id).map(({ ordem: _ordem, ...resto }) => resto));
export const demoEstabelecimento = () => copia(S().estab);
export const demoUsuario = () => S().usuario;
export function demoEntrar(email: string): Usuario {
  const u = { nome: 'Natyelle', email: email.trim() || 'demo@exemplo.com' };
  S().usuario = u;
  return u;
}
export const demoSair = () => { S().usuario = null; };
