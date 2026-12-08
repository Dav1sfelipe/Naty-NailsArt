import { ApiError, mutate, request } from './api';
import type {
  Agendamento, AgendamentoEnvio, Bloqueio, BloqueioEnvio, ClienteDetalhe, ClienteResumo, Dashboard, Estabelecimento, Horario,
  HorariosLivres, PortfolioAdmin, PortfolioEnvio, ServicoAdmin, ServicoEnvio, StatusAgendamento,
} from './types';

export interface FiltroAgendamentos { de?: string; ate?: string; status?: StatusAgendamento | ''; clienteId?: number }

function consulta(params: Record<string, string | number | undefined | null>): string {
  const q = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&');
  return q ? `?${q}` : '';
}

export const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
export const TAMANHO_MAX_IMAGEM = 5 * 1024 * 1024;

export interface AdminApi {
  dashboard(): Promise<Dashboard>;
  agendamentos(f: FiltroAgendamentos): Promise<Agendamento[]>;
  criarAgendamento(b: AgendamentoEnvio): Promise<Agendamento>;
  atualizarAgendamento(id: number, b: AgendamentoEnvio): Promise<Agendamento>;
  mudarStatus(id: number, status: StatusAgendamento): Promise<Agendamento>;
  horariosLivres(data: string, servicoId: number, ignorarId?: number): Promise<HorariosLivres>;
  clientes(busca?: string): Promise<ClienteResumo[]>;
  cliente(id: number): Promise<ClienteDetalhe>;
  criarCliente(nome: string): Promise<ClienteResumo>;
  renomearCliente(id: number, nome: string): Promise<ClienteResumo>;
  excluirCliente(id: number): Promise<void>;
  servicos(): Promise<ServicoAdmin[]>;
  criarServico(b: ServicoEnvio): Promise<ServicoAdmin>;
  atualizarServico(id: number, b: ServicoEnvio): Promise<ServicoAdmin>;
  excluirServico(id: number): Promise<void>;
  portfolio(): Promise<PortfolioAdmin[]>;
  criarPortfolio(b: PortfolioEnvio): Promise<PortfolioAdmin>;
  atualizarPortfolio(id: number, b: PortfolioEnvio): Promise<PortfolioAdmin>;
  excluirPortfolio(id: number): Promise<void>;
  upload(arquivo: File): Promise<{ url: string }>;
  horarios(): Promise<Horario[]>;
  salvarHorarios(dias: Horario[]): Promise<Horario[]>;
  bloqueios(de?: string, ate?: string): Promise<Bloqueio[]>;
  criarBloqueio(b: BloqueioEnvio): Promise<Bloqueio>;
  removerBloqueio(id: number): Promise<void>;
  estabelecimento(): Promise<Estabelecimento>;
  salvarEstabelecimento(b: Estabelecimento): Promise<Estabelecimento>;
}

const A = '/api/admin';
const real: AdminApi = {
  dashboard: () => request(`${A}/dashboard`),
  agendamentos: (f) => request(`${A}/agendamentos${consulta({ de: f.de, ate: f.ate, status: f.status, clienteId: f.clienteId })}`),
  criarAgendamento: (b) => mutate('POST', `${A}/agendamentos`, b),
  atualizarAgendamento: (id, b) => mutate('PUT', `${A}/agendamentos/${id}`, b),
  mudarStatus: (id, status) => mutate('PATCH', `${A}/agendamentos/${id}/status`, { status }),
  horariosLivres: (data, servicoId, ignorarId) => request(`${A}/agenda/horarios-livres${consulta({ data, servicoId, ignorarId })}`),
  clientes: (busca) => request(`${A}/clientes${consulta({ busca })}`),
  cliente: (id) => request(`${A}/clientes/${id}`),
  criarCliente: (nome) => mutate('POST', `${A}/clientes`, { nome }),
  renomearCliente: (id, nome) => mutate('PUT', `${A}/clientes/${id}`, { nome }),
  excluirCliente: (id) => mutate('DELETE', `${A}/clientes/${id}`),
  servicos: () => request(`${A}/servicos`),
  criarServico: (b) => mutate('POST', `${A}/servicos`, b),
  atualizarServico: (id, b) => mutate('PUT', `${A}/servicos/${id}`, b),
  excluirServico: (id) => mutate('DELETE', `${A}/servicos/${id}`),
  portfolio: () => request(`${A}/portfolio`),
  criarPortfolio: (b) => mutate('POST', `${A}/portfolio`, b),
  atualizarPortfolio: (id, b) => mutate('PUT', `${A}/portfolio/${id}`, b),
  excluirPortfolio: (id) => mutate('DELETE', `${A}/portfolio/${id}`),
  async upload(arquivo) {
    const csrf = await request<{ headerName: string; token: string }>('/api/auth/csrf');
    const form = new FormData();
    form.append('arquivo', arquivo);
    return request<{ url: string }>(`${A}/uploads`, { method: 'POST', headers: { [csrf.headerName]: csrf.token }, body: form });
  },
  horarios: () => request(`${A}/horarios`),
  salvarHorarios: (dias) => mutate('PUT', `${A}/horarios`, { dias }),
  bloqueios: (de, ate) => request(`${A}/bloqueios${consulta({ de, ate })}`),
  criarBloqueio: (b) => mutate('POST', `${A}/bloqueios`, b),
  removerBloqueio: (id) => mutate('DELETE', `${A}/bloqueios/${id}`),
  estabelecimento: () => request(`${A}/estabelecimento`),
  salvarEstabelecimento: (b) => mutate('PUT', `${A}/estabelecimento`, b),
};

export { ApiError };
export let adminApi: AdminApi = real;
/** A versao de demonstracao (arquivo unico) troca a implementacao por uma em memoria. */
export function usarAdminApi(impl: AdminApi) { adminApi = impl; }
