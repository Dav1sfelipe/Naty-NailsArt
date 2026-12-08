import { hojeISO } from '../lib/datas';
import type { Agendamento, Horario, ServicoAdmin } from '../services/types';
import { base, type Rotas } from './helpers';

/** Dados e rotas comuns aos testes do painel administrativo. */
export const hoje = hojeISO();
export const ag = (o: Partial<Agendamento> = {}): Agendamento => ({ id: 1, clienteId: 1, clienteNome: 'Juliana Santos', servicoId: 1, servicoNome: 'Manicure em Gel', data: hoje, horaInicio: '14:00', horaFim: '15:30', valor: 80, observacoes: null, status: 'CONFIRMADO', ...o });
export const servicos: ServicoAdmin[] = [
  { id: 1, nome: 'Manicure em Gel', descricao: null, imagemUrl: null, preco: 80, duracaoMinutos: 90, ativo: true },
  { id: 2, nome: 'Esmaltação', descricao: null, imagemUrl: null, preco: 40, duracaoMinutos: 60, ativo: true },
  { id: 3, nome: 'Descontinuado', descricao: null, imagemUrl: null, preco: 10, duracaoMinutos: 30, ativo: false },
];
export const dia = (n: number, ativo = true): Horario => ({ diaSemana: n, ativo, abertura: ativo ? '08:00' : null, fechamento: ativo ? '19:00' : null, intervaloInicio: null, intervaloFim: null });
export const todosAbertos = [1, 2, 3, 4, 5, 6, 7].map((n) => dia(n));
export const todosFechados = [1, 2, 3, 4, 5, 6, 7].map((n) => dia(n, false));
export const livres = (inicios: string[], atende = true) => ({ body: { data: hoje, atende, inicios } });

export function adminBase(extra: Rotas = {}): Rotas {
  return {
    ...base(),
    'GET /api/auth/me': { body: { nome: 'Natyelle', email: 'n@x.com' } },
    'GET /api/auth/csrf': { body: { headerName: 'X-XSRF-TOKEN', token: 'tok' } },
    'GET /api/admin/servicos': { body: servicos },
    'GET /api/admin/clientes': { body: [{ id: 1, nome: 'Juliana Santos', totalAtendimentos: 2, ultimoAtendimento: hoje }] },
    'GET /api/admin/horarios': { body: todosAbertos },
    'GET /api/admin/bloqueios': { body: [] },
    'GET /api/admin/agendamentos': { body: [] },
    'GET /api/admin/agenda/horarios-livres': livres(['09:00', '10:00', '14:00']),
    ...extra,
  };
}
