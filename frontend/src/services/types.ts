/** Contrato da API publica (implementada no backend, Modulo 3). Campos nulos = ainda nao informados. */
export interface Servico {
  id: number;
  nome: string;
  descricao: string | null;
  imagemUrl: string | null;
  preco: number;
  duracaoMinutos: number;
}
export interface ItemPortfolio {
  id: number;
  titulo: string;
  descricao: string | null;
  categoria: string;
  imagemUrl: string | null;
}
export interface Estabelecimento {
  nome: string;
  frase: string | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  cep: string | null;
  latitude: number | null;
  longitude: number | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  sobreTexto: string | null;
  sobreEspecialidades: string | null;
  sobreExperiencia: string | null;
  sobreDiferenciais: string | null;
  fotoProfissionalUrl: string | null;
}
export interface Usuario { nome: string; email: string }

/* ---------- Painel administrativo (contrato com a API /api/admin/**) ---------- */
export type StatusAgendamento = 'PENDENTE' | 'CONFIRMADO' | 'CONCLUIDO' | 'CANCELADO';
export const STATUS_ROTULO: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente', CONFIRMADO: 'Confirmado', CONCLUIDO: 'Concluído', CANCELADO: 'Cancelado',
};
export const STATUS_LISTA: StatusAgendamento[] = ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO'];

export interface Agendamento {
  id: number; clienteId: number; clienteNome: string; servicoId: number; servicoNome: string;
  data: string; horaInicio: string; horaFim: string; valor: number; observacoes: string | null; status: StatusAgendamento;
}
/** O horario de termino NAO e enviado: o backend calcula pela duracao do servico. */
export interface AgendamentoEnvio {
  clienteNome: string; servicoId: number; data: string; horaInicio: string;
  valor: number | null; observacoes: string | null; status: StatusAgendamento;
}
export interface HorariosLivres { data: string; atende: boolean; inicios: string[] }
export interface ClienteResumo { id: number; nome: string; totalAtendimentos: number; ultimoAtendimento: string | null }
export interface ClienteDetalhe {
  id: number; nome: string; atendimentos: Agendamento[]; servicosRealizados: { servico: string; quantidade: number }[];
}
export interface Horario {
  diaSemana: number; ativo: boolean; abertura: string | null; fechamento: string | null;
  intervaloInicio: string | null; intervaloFim: string | null;
}
export type TipoBloqueio = 'FOLGA' | 'FERIAS' | 'BLOQUEIO';
export const TIPO_BLOQUEIO_ROTULO: Record<TipoBloqueio, string> = { FOLGA: 'Folga', FERIAS: 'Férias', BLOQUEIO: 'Bloqueio' };
export interface Bloqueio {
  id: number; tipo: TipoBloqueio; dataInicio: string; dataFim: string;
  horaInicio: string | null; horaFim: string | null; motivo: string | null;
}
export interface BloqueioEnvio {
  tipo: TipoBloqueio; dataInicio: string; dataFim: string; horaInicio: string | null; horaFim: string | null; motivo: string | null;
}
export interface Dashboard {
  hoje: string; semanaInicio: string; semanaFim: string; agendamentosHoje: number; agendamentosSemana: number;
  confirmados: number; pendentes: number; concluidos: number; cancelados: number; proximos: Agendamento[];
}
export interface ServicoAdmin extends Servico { ativo: boolean }
export interface ServicoEnvio { nome: string; descricao: string | null; imagemUrl: string | null; preco: number; duracaoMinutos: number; ativo: boolean }
export interface PortfolioAdmin extends ItemPortfolio { ordem: number }
export interface PortfolioEnvio { titulo: string; descricao: string | null; categoria: string; imagemUrl: string | null; ordem: number }
