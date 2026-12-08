import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../hooks/AuthContext';
import { EstabelecimentoProvider } from '../hooks/EstabelecimentoContext';
import { AppRoutes } from '../routes/AppRoutes';
import type { Estabelecimento, ItemPortfolio, Servico } from '../services/types';

export const estabVazio: Estabelecimento = {
  nome: 'NATYELLE NAIL DESIGNER', frase: null, endereco: null, bairro: null, cidade: null, estado: null, cep: null,
  latitude: null, longitude: null, whatsapp: null, instagram: null, facebook: null, sobreTexto: null,
  sobreEspecialidades: null, sobreExperiencia: null, sobreDiferenciais: null, fotoProfissionalUrl: null,
};
export const servicos: Servico[] = [
  { id: 1, nome: 'Manicure em Gel', descricao: 'Esmaltação em gel', imagemUrl: null, preco: 80, duracaoMinutos: 90 },
  { id: 2, nome: 'Alongamento', descricao: null, imagemUrl: null, preco: 150.5, duracaoMinutos: 150 },
];
export const portfolio: ItemPortfolio[] = [
  { id: 10, titulo: 'Nude clássico', descricao: 'Acabamento liso', categoria: 'Gel', imagemUrl: null },
  { id: 11, titulo: 'Folhas delicadas', descricao: null, categoria: 'Nail Art', imagemUrl: null },
  { id: 12, titulo: 'Vermelho intenso', descricao: null, categoria: 'Gel', imagemUrl: null },
];

type Resposta = { status?: number; body?: unknown } | Error;
export type Rotas = Record<string, Resposta | ((init?: RequestInit, url?: string) => Resposta)>;

/** Simula a API por "METODO /caminho" (com ou sem a query). Rotas nao listadas respondem 404. Retorna o mock para inspecionar chamadas. */
export function mockApi(rotas: Rotas) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const metodo = init?.method ?? 'GET';
    let r = rotas[`${metodo} ${url}`] ?? rotas[`${metodo} ${url.split('?')[0]}`];
    if (typeof r === 'function') r = r(init, url);
    if (r instanceof Error) throw r;
    const status = r?.status ?? (r ? 200 : 404);
    const body = r ? r.body : { status: 404, mensagem: 'Recurso não encontrado.' };
    return new Response(status === 204 ? null : JSON.stringify(body ?? null), { status });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

/** Chamadas feitas a uma rota: [url, init] */
export function chamadas(fn: ReturnType<typeof mockApi>, metodo: string, trecho: string) {
  return fn.mock.calls.filter(([u, i]) => (i?.method ?? 'GET') === metodo && String(u).includes(trecho)) as [string, RequestInit | undefined][];
}
export const corpo = (c: [string, RequestInit | undefined]) => JSON.parse(String(c[1]?.body));

export function base(estab: Partial<Estabelecimento> = {}): Rotas {
  return {
    'GET /api/public/estabelecimento': { body: { ...estabVazio, ...estab } },
    'GET /api/public/servicos': { body: servicos },
    'GET /api/public/portfolio': { body: portfolio },
    'GET /api/auth/me': { status: 401, body: { status: 401, mensagem: 'Faça login para continuar.' } },
  };
}

export function renderApp(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <EstabelecimentoProvider><AuthProvider><AppRoutes /></AuthProvider></EstabelecimentoProvider>
    </MemoryRouter>,
  );
}
