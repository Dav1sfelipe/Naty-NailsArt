import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { base, mockApi, renderApp } from './helpers';

afterEach(() => vi.unstubAllGlobals());
const csrf = { 'GET /api/auth/csrf': { body: { headerName: 'X-XSRF-TOKEN', token: 'tok123' } } };

async function preencher(email: string, senha: string) {
  await userEvent.type(await screen.findByLabelText('E-mail'), email);
  await userEvent.type(screen.getByLabelText('Senha'), senha);
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('Rotas protegidas', () => {
  it('/admin sem sessao redireciona para o login', async () => {
    mockApi(base());
    renderApp('/admin');
    expect(await screen.findByRole('heading', { name: 'Área da profissional' })).toBeInTheDocument();
    expect(screen.queryByText(/Olá,/)).not.toBeInTheDocument();
  });
  it('/admin com sessao valida mostra o painel', async () => {
    mockApi({ ...base(), 'GET /api/auth/me': { body: { nome: 'Natyelle', email: 'n@x.com' } } });
    renderApp('/admin');
    expect(await screen.findByRole('heading', { name: 'Olá, Natyelle' })).toBeInTheDocument();
  });
});

describe('Login', () => {
  it('valida campos antes de chamar a API', async () => {
    const f = mockApi({ ...base(), ...csrf });
    renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }));
    expect(screen.getByText('Informe o e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe a senha.')).toBeInTheDocument();
    expect(f.mock.calls.some(([u]) => String(u).includes('/api/auth/login'))).toBe(false);
  });
  it('rejeita e-mail mal formado', async () => {
    mockApi({ ...base(), ...csrf });
    renderApp('/login');
    await preencher('naoemail', 'x');
    expect(await screen.findByText('E-mail inválido.')).toBeInTheDocument();
  });
  it('login correto: envia CSRF + credenciais e entra no painel', async () => {
    const f = mockApi({ ...base(), ...csrf, 'POST /api/auth/login': { body: { nome: 'Natyelle', email: 'n@x.com' } } });
    renderApp('/login');
    await preencher('n@x.com', 'SenhaForte#2026');
    expect(await screen.findByRole('heading', { name: 'Olá, Natyelle' })).toBeInTheDocument();
    const [, init] = f.mock.calls.find(([u, i]) => String(u).includes('/api/auth/login') && i?.method === 'POST')!;
    expect((init!.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok123');
    expect(init!.credentials).toBe('include');
    expect(JSON.parse(init!.body as string)).toEqual({ email: 'n@x.com', senha: 'SenhaForte#2026' });
  });
  it('credenciais invalidas: mostra a mensagem do servidor e permanece na tela', async () => {
    mockApi({ ...base(), ...csrf, 'POST /api/auth/login': { status: 401, body: { status: 401, mensagem: 'E-mail ou senha inválidos.' } } });
    renderApp('/login');
    await preencher('n@x.com', 'errada');
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });
  it('bloqueio por tentativas (429) mostra aviso claro', async () => {
    mockApi({ ...base(), ...csrf, 'POST /api/auth/login': { status: 429, body: { status: 429, mensagem: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' } } });
    renderApp('/login');
    await preencher('n@x.com', 'x');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Muitas tentativas/);
  });
  it('servidor fora do ar: mensagem de conexao', async () => {
    mockApi({ ...base(), 'GET /api/auth/csrf': new Error('offline') });
    renderApp('/login');
    await preencher('n@x.com', 'x');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Não foi possível conectar/);
  });
  it('sair encerra a sessao e volta ao login', async () => {
    const f = mockApi({ ...base(), ...csrf, 'GET /api/auth/me': { body: { nome: 'Natyelle', email: 'n@x.com' } }, 'POST /api/auth/logout': { status: 204 } });
    renderApp('/admin');
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Área da profissional' })).toBeInTheDocument();
    await waitFor(() => expect(f.mock.calls.some(([u, i]) => String(u).includes('/api/auth/logout') && i?.method === 'POST')).toBe(true));
  });
});
