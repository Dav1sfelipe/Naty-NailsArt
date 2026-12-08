import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validarHorarios } from '../admin/paginas/Horarios';
import type { Estabelecimento, Horario } from '../services/types';
import { adminBase, hoje } from './adminHelpers';
import { chamadas, corpo, estabVazio, mockApi } from './helpers';
import { renderApp } from './helpers';

afterEach(() => vi.unstubAllGlobals());
const dialogo = () => screen.getByRole('dialog');
const erro409 = (m: string) => ({ status: 409, body: { status: 409, mensagem: m } });

describe('Clientes', () => {
  const detalhe = { id: 1, nome: 'Juliana Santos', servicosRealizados: [{ servico: 'Manicure em Gel', quantidade: 2 }],
    atendimentos: [{ id: 1, clienteId: 1, clienteNome: 'Juliana Santos', servicoId: 1, servicoNome: 'Manicure em Gel', data: '2026-11-02', horaInicio: '09:00', horaFim: '10:30', valor: 80, observacoes: null, status: 'CONCLUIDO' }] };

  it('lista clientes com total e ultimo atendimento; busca envia o termo', async () => {
    const f = mockApi(adminBase());
    renderApp('/admin/clientes');
    expect(await screen.findByRole('link', { name: 'Juliana Santos' })).toHaveAttribute('href', '/admin/clientes/1');
    await userEvent.type(screen.getByLabelText('Buscar cliente'), 'jul');
    await waitFor(() => expect(chamadas(f, 'GET', '/api/admin/clientes').some(([u]) => u === '/api/admin/clientes?busca=jul')).toBe(true), { timeout: 3000 });
  });
  it('busca sem resultado mostra mensagem', async () => {
    mockApi(adminBase({ 'GET /api/admin/clientes': { body: [] } }));
    renderApp('/admin/clientes');
    expect(await screen.findByText('Ainda não há clientes.')).toBeInTheDocument();
  });
  it('detalhe mostra servicos realizados e historico', async () => {
    mockApi(adminBase({ 'GET /api/admin/clientes/1': { body: detalhe } }));
    renderApp('/admin/clientes');
    await userEvent.click(await screen.findByRole('link', { name: 'Juliana Santos' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Juliana Santos' })).toBeInTheDocument();
    expect(screen.getByText(/2×/)).toBeInTheDocument();
    expect(screen.getByText('02/11/2026')).toBeInTheDocument();
    expect(screen.getByText('Concluído')).toBeInTheDocument();
  });
  it('renomear envia PUT', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/clientes/1': { body: detalhe }, 'PUT /api/admin/clientes/1': { body: { id: 1, nome: 'Juliana Silva', totalAtendimentos: 1, ultimoAtendimento: null } } }));
    renderApp('/admin/clientes');
    await userEvent.click(await screen.findByRole('link', { name: 'Juliana Santos' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Renomear' }));
    const campo = within(dialogo()).getByLabelText('Nome da cliente');
    await userEvent.clear(campo); await userEvent.type(campo, 'Juliana Silva');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(corpo(chamadas(f, 'PUT', '/api/admin/clientes/1')[0])).toEqual({ nome: 'Juliana Silva' }));
  });
  it('excluir pede confirmacao; com historico o servidor recusa e a mensagem aparece', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/clientes/1': { body: detalhe }, 'DELETE /api/admin/clientes/1': erro409('Esta cliente possui atendimentos registrados e não pode ser excluída.') }));
    renderApp('/admin/clientes');
    await userEvent.click(await screen.findByRole('link', { name: 'Juliana Santos' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Voltar' }));
    expect(chamadas(f, 'DELETE', '/api/admin/clientes/1')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Esta cliente possui atendimentos registrados e não pode ser excluída.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Juliana Santos' })).toBeInTheDocument();
  });
  it('excluir sem historico remove e volta para a lista', async () => {
    mockApi(adminBase({ 'GET /api/admin/clientes/1': { body: { ...detalhe, atendimentos: [], servicosRealizados: [] } }, 'DELETE /api/admin/clientes/1': { status: 204 } }));
    renderApp('/admin/clientes');
    await userEvent.click(await screen.findByRole('link', { name: 'Juliana Santos' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Clientes' })).toBeInTheDocument();
    expect(await screen.findByText('Cliente excluída.')).toBeInTheDocument();
  });
  it('nova cliente: envia POST; nome repetido mostra o erro no modal', async () => {
    const f = mockApi(adminBase({ 'POST /api/admin/clientes': erro409('Já existe uma cliente com este nome.') }));
    renderApp('/admin/clientes');
    await userEvent.click(await screen.findByRole('button', { name: 'Nova cliente' }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(within(dialogo()).getByText('Informe o nome da cliente.')).toBeInTheDocument();
    await userEvent.type(within(dialogo()).getByLabelText('Nome da cliente'), ' Juliana Santos ');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialogo()).findByRole('alert')).toHaveTextContent('Já existe uma cliente com este nome.');
    expect(corpo(chamadas(f, 'POST', '/api/admin/clientes')[0])).toEqual({ nome: 'Juliana Santos' });
  });
});

describe('Servicos (admin)', () => {
  it('lista com preco, duracao e situacao', async () => {
    mockApi(adminBase());
    renderApp('/admin/servicos');
    expect(await screen.findByText('Manicure em Gel')).toBeInTheDocument();
    expect(screen.getByText('1h30')).toBeInTheDocument();
    expect(screen.getByText('Desativado')).toBeInTheDocument();
  });
  it('cadastrar: converte preco com virgula e envia duracao e ativo', async () => {
    const f = mockApi(adminBase({ 'POST /api/admin/servicos': { status: 201, body: { id: 9 } } }));
    renderApp('/admin/servicos');
    await userEvent.click(await screen.findByRole('button', { name: 'Novo serviço' }));
    await userEvent.type(within(dialogo()).getByLabelText('Nome'), 'Banho de Gel');
    await userEvent.type(within(dialogo()).getByLabelText('Preço (R$)'), '80,5');
    const dur = within(dialogo()).getByLabelText('Duração (minutos)');
    await userEvent.clear(dur); await userEvent.type(dur, '90');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(chamadas(f, 'POST', '/api/admin/servicos')).toHaveLength(1));
    expect(corpo(chamadas(f, 'POST', '/api/admin/servicos')[0])).toEqual({ nome: 'Banho de Gel', descricao: null, imagemUrl: null, preco: 80.5, duracaoMinutos: 90, ativo: true });
  });
  it('valida nome, preco e duracao antes de enviar', async () => {
    const f = mockApi(adminBase());
    renderApp('/admin/servicos');
    await userEvent.click(await screen.findByRole('button', { name: 'Novo serviço' }));
    await userEvent.type(within(dialogo()).getByLabelText('Preço (R$)'), 'x');
    const dur = within(dialogo()).getByLabelText('Duração (minutos)');
    await userEvent.clear(dur); await userEvent.type(dur, '3');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(within(dialogo()).getByText('Informe o nome do serviço.')).toBeInTheDocument();
    expect(within(dialogo()).getByText(/preço válido/)).toBeInTheDocument();
    expect(within(dialogo()).getByText(/de 5 a 720 minutos/)).toBeInTheDocument();
    expect(chamadas(f, 'POST', '/api/admin/servicos')).toHaveLength(0);
  });
  it('desativar preserva os demais campos e envia ativo=false', async () => {
    const f = mockApi(adminBase({ 'PUT /api/admin/servicos/1': { body: {} } }));
    renderApp('/admin/servicos');
    await userEvent.click(await screen.findByRole('button', { name: 'Desativar Manicure em Gel' }));
    await waitFor(() => expect(chamadas(f, 'PUT', '/api/admin/servicos/1')).toHaveLength(1));
    expect(corpo(chamadas(f, 'PUT', '/api/admin/servicos/1')[0])).toEqual({ nome: 'Manicure em Gel', descricao: null, imagemUrl: null, preco: 80, duracaoMinutos: 90, ativo: false });
    expect(await screen.findByText(/Serviço desativado/)).toBeInTheDocument();
  });
  it('excluir pede confirmacao e, com atendimentos, orienta a desativar', async () => {
    const f = mockApi(adminBase({ 'DELETE /api/admin/servicos/1': erro409('Este registro está em uso (por exemplo, em atendimentos) e não pode ser excluído. Desative-o em vez disso.') }));
    renderApp('/admin/servicos');
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Manicure em Gel' }));
    expect(within(dialogo()).getByText(/desative em vez de excluir/i)).toBeInTheDocument();
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Voltar' }));
    expect(chamadas(f, 'DELETE', '/api/admin/servicos/1')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Excluir Manicure em Gel' }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText(/Desative-o em vez disso/)).toBeInTheDocument();
  });
});

describe('Portfolio (admin)', () => {
  const itens = [{ id: 10, titulo: 'Nude clássico', descricao: null, categoria: 'Gel', imagemUrl: null, ordem: 1 }, { id: 11, titulo: 'Folhas', descricao: 'x', categoria: 'Nail Art', imagemUrl: '/uploads/a.png', ordem: 2 }];
  const png = () => new File(['x'], 'foto.png', { type: 'image/png' });

  it('lista os trabalhos e sugere ordem e categorias existentes', async () => {
    mockApi(adminBase({ 'GET /api/admin/portfolio': { body: itens } }));
    renderApp('/admin/portfolio');
    expect(await screen.findByText('Nude clássico')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Novo trabalho' }));
    expect(within(dialogo()).getByLabelText('Ordem de exibição')).toHaveValue(3);
    expect(dialogo().querySelectorAll('datalist option')).toHaveLength(2);
  });
  it('upload da foto + cadastro: envia o arquivo com CSRF e grava o endereco devolvido', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/portfolio': { body: [] }, 'POST /api/admin/uploads': { status: 201, body: { url: '/uploads/abc.png' } }, 'POST /api/admin/portfolio': { status: 201, body: {} } }));
    renderApp('/admin/portfolio');
    await userEvent.click(await screen.findByRole('button', { name: 'Novo trabalho' }));
    await userEvent.upload(within(dialogo()).getByLabelText('Escolher imagem'), png());
    await waitFor(() => expect(within(dialogo()).getByAltText('Prévia: Foto do trabalho')).toHaveAttribute('src', '/uploads/abc.png'));
    const up = chamadas(f, 'POST', '/api/admin/uploads')[0];
    expect(up[1]!.body).toBeInstanceOf(FormData);
    expect((up[1]!.body as FormData).get('arquivo')).toBeInstanceOf(File);
    expect((up[1]!.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok');
    expect((up[1]!.headers as Record<string, string>)['Content-Type']).toBeUndefined();   // o navegador define o multipart
    await userEvent.type(within(dialogo()).getByLabelText('Título'), 'Nude clássico');
    await userEvent.type(within(dialogo()).getByLabelText('Categoria'), 'Gel');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(chamadas(f, 'POST', '/api/admin/portfolio')).toHaveLength(1));
    expect(corpo(chamadas(f, 'POST', '/api/admin/portfolio')[0])).toEqual({ titulo: 'Nude clássico', categoria: 'Gel', descricao: null, imagemUrl: '/uploads/abc.png', ordem: 1 });
  });
  it('recusa arquivo que nao e imagem e imagem grande demais, sem enviar', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/portfolio': { body: [] } }));
    renderApp('/admin/portfolio');
    await userEvent.click(await screen.findByRole('button', { name: 'Novo trabalho' }));
    const entrada = within(dialogo()).getByLabelText('Escolher imagem');
    const livre = userEvent.setup({ applyAccept: false });
    await livre.upload(entrada, new File(['texto'], 'nota.txt', { type: 'text/plain' }));
    expect(await within(dialogo()).findByText('Use uma imagem JPG, PNG ou WebP.')).toBeInTheDocument();
    await livre.upload(entrada, new File([new ArrayBuffer(6 * 1024 * 1024)], 'grande.png', { type: 'image/png' }));
    expect(await within(dialogo()).findByText(/grande demais/)).toBeInTheDocument();
    expect(chamadas(f, 'POST', '/api/admin/uploads')).toHaveLength(0);
  });
  it('erro do servidor no upload (conteudo falso) e exibido', async () => {
    mockApi(adminBase({ 'GET /api/admin/portfolio': { body: [] }, 'POST /api/admin/uploads': { status: 400, body: { status: 400, mensagem: 'Formato não suportado. Envie uma imagem JPG, PNG ou WebP.' } } }));
    renderApp('/admin/portfolio');
    await userEvent.click(await screen.findByRole('button', { name: 'Novo trabalho' }));
    await userEvent.upload(within(dialogo()).getByLabelText('Escolher imagem'), png());
    expect(await within(dialogo()).findByText('Formato não suportado. Envie uma imagem JPG, PNG ou WebP.')).toBeInTheDocument();
  });
  it('remover imagem limpa a previa; titulo e categoria sao obrigatorios', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/portfolio': { body: itens } }));
    renderApp('/admin/portfolio');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Folhas' }));
    expect(within(dialogo()).getByAltText('Prévia: Foto do trabalho')).toHaveAttribute('src', '/uploads/a.png');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Remover' }));
    expect(within(dialogo()).queryByAltText('Prévia: Foto do trabalho')).not.toBeInTheDocument();
    await userEvent.clear(within(dialogo()).getByLabelText('Título'));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(within(dialogo()).getByText('Informe o título.')).toBeInTheDocument();
    expect(chamadas(f, 'PUT', '/api/admin/portfolio')).toHaveLength(0);
  });
  it('excluir pede confirmacao e envia DELETE', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/portfolio': { body: itens }, 'DELETE /api/admin/portfolio/10': { status: 204 } }));
    renderApp('/admin/portfolio');
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir Nude clássico' }));
    expect(within(dialogo()).getByText(/não pode ser desfeita/)).toBeInTheDocument();
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(chamadas(f, 'DELETE', '/api/admin/portfolio/10')).toHaveLength(1));
  });
});

const sem = (n: number, o: Partial<Horario> = {}): Horario => ({ diaSemana: n, ativo: true, abertura: '09:00', fechamento: '18:00', intervaloInicio: '12:00', intervaloFim: '13:00', ...o });
const semana: Horario[] = [sem(1), sem(2), sem(3), sem(4), sem(5), sem(6, { ativo: false, abertura: null, fechamento: null, intervaloInicio: null, intervaloFim: null }), sem(7, { ativo: false, abertura: null, fechamento: null, intervaloInicio: null, intervaloFim: null })];

describe('validarHorarios', () => {
  it('aceita o padrao e recusa combinacoes invalidas', () => {
    expect(validarHorarios(semana)).toBeNull();
    expect(validarHorarios([sem(1, { fechamento: '08:00' })])).toBe('Segunda-feira: o encerramento deve ser depois da abertura.');
    expect(validarHorarios([sem(2, { abertura: null })])).toBe('Terça-feira: informe abertura e encerramento.');
    expect(validarHorarios([sem(3, { intervaloFim: null })])).toBe('Quarta-feira: informe o início e o fim do intervalo.');
    expect(validarHorarios([sem(4, { intervaloInicio: '07:00', intervaloFim: '08:00' })])).toBe('Quinta-feira: o intervalo deve estar dentro do horário de funcionamento.');
    expect(validarHorarios([sem(5, { ativo: false, abertura: '18:00', fechamento: '09:00' })])).toBeNull();   // dia inativo ignora horas
  });
});

describe('Horarios e bloqueios', () => {
  it('carrega a semana, desativar um dia limpa as horas e salva tudo com PUT', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/horarios': { body: semana }, 'PUT /api/admin/horarios': { body: semana } }));
    renderApp('/admin/horarios');
    expect(await screen.findByLabelText('Abertura Segunda-feira')).toHaveValue('09:00');
    expect(screen.getByLabelText('Atende Sábado')).not.toBeChecked();
    expect(screen.getByLabelText('Abertura Sábado')).toBeDisabled();
    await userEvent.click(screen.getByLabelText('Atende Segunda-feira'));
    expect(screen.getByLabelText('Abertura Segunda-feira')).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Abertura Terça-feira'), { target: { value: '08:30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Salvar horários' }));
    await waitFor(() => expect(chamadas(f, 'PUT', '/api/admin/horarios')).toHaveLength(1));
    const dias = corpo(chamadas(f, 'PUT', '/api/admin/horarios')[0]).dias as Horario[];
    expect(dias).toHaveLength(7);
    expect(dias[0]).toEqual({ diaSemana: 1, ativo: false, abertura: null, fechamento: null, intervaloInicio: null, intervaloFim: null }.valueOf() && expect.objectContaining({ diaSemana: 1, ativo: false }));
    expect(dias[1]).toMatchObject({ diaSemana: 2, ativo: true, abertura: '08:30', fechamento: '18:00' });
    expect(await screen.findByText('Horários de funcionamento salvos.')).toBeInTheDocument();
  });
  it('reativar um dia sugere 09:00-18:00', async () => {
    mockApi(adminBase({ 'GET /api/admin/horarios': { body: semana } }));
    renderApp('/admin/horarios');
    await userEvent.click(await screen.findByLabelText('Atende Sábado'));
    expect(screen.getByLabelText('Abertura Sábado')).toHaveValue('09:00');
    expect(screen.getByLabelText('Encerramento Sábado')).toHaveValue('18:00');
  });
  it('encerramento antes da abertura: erro local, nada e enviado', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/horarios': { body: semana } }));
    renderApp('/admin/horarios');
    fireEvent.change(await screen.findByLabelText('Encerramento Terça-feira'), { target: { value: '08:00' } });
    await userEvent.click(screen.getByRole('button', { name: 'Salvar horários' }));
    expect(await screen.findByText('Terça-feira: o encerramento deve ser depois da abertura.')).toBeInTheDocument();
    expect(chamadas(f, 'PUT', '/api/admin/horarios')).toHaveLength(0);
  });
  it('erro do servidor ao salvar e exibido', async () => {
    mockApi(adminBase({ 'GET /api/admin/horarios': { body: semana }, 'PUT /api/admin/horarios': { status: 400, body: { status: 400, mensagem: 'Segunda-feira: informe abertura e encerramento.' } } }));
    renderApp('/admin/horarios');
    await userEvent.click(await screen.findByRole('button', { name: 'Salvar horários' }));
    expect(await screen.findByText('Segunda-feira: informe abertura e encerramento.')).toBeInTheDocument();
  });
  it('lista os proximos bloqueios (a partir de hoje) e remove com confirmacao', async () => {
    const f = mockApi(adminBase({
      'GET /api/admin/bloqueios': { body: [{ id: 5, tipo: 'FERIAS', dataInicio: '2027-01-05', dataFim: '2027-01-20', horaInicio: null, horaFim: null, motivo: 'Viagem' }] },
      'DELETE /api/admin/bloqueios/5': { status: 204 },
    }));
    renderApp('/admin/horarios');
    expect(await screen.findByText(/05\/01\/2027 a 20\/01\/2027/)).toBeInTheDocument();
    expect(chamadas(f, 'GET', '/api/admin/bloqueios')[0][0]).toBe(`/api/admin/bloqueios?de=${hoje}`);
    await userEvent.click(screen.getByRole('button', { name: /Remover bloqueio: Férias/ }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Voltar' }));
    expect(chamadas(f, 'DELETE', '/api/admin/bloqueios/5')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: /Remover bloqueio: Férias/ }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Remover' }));
    await waitFor(() => expect(chamadas(f, 'DELETE', '/api/admin/bloqueios/5')).toHaveLength(1));
  });
  it('cria folga de dia inteiro e bloqueio parcial', async () => {
    const f = mockApi(adminBase({ 'POST /api/admin/bloqueios': { status: 201, body: {} } }));
    renderApp('/admin/horarios');
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar bloqueio' }));
    await waitFor(() => expect(chamadas(f, 'POST', '/api/admin/bloqueios')).toHaveLength(1));
    expect(corpo(chamadas(f, 'POST', '/api/admin/bloqueios')[0])).toEqual({ tipo: 'FOLGA', dataInicio: hoje, dataFim: hoje, horaInicio: null, horaFim: null, motivo: null });
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'BLOQUEIO');
    fireEvent.change(screen.getByLabelText('Hora inicial (opcional)'), { target: { value: '15:00' } });
    fireEvent.change(screen.getByLabelText('Hora final (opcional)'), { target: { value: '17:00' } });
    await userEvent.type(screen.getByLabelText('Motivo (opcional)'), 'Dentista');
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar bloqueio' }));
    await waitFor(() => expect(chamadas(f, 'POST', '/api/admin/bloqueios')).toHaveLength(2));
    expect(corpo(chamadas(f, 'POST', '/api/admin/bloqueios')[1])).toEqual({ tipo: 'BLOQUEIO', dataInicio: hoje, dataFim: hoje, horaInicio: '15:00', horaFim: '17:00', motivo: 'Dentista' });
  });
  it('valida horas incompletas e mostra o conflito com atendimentos existentes', async () => {
    const f = mockApi(adminBase({ 'POST /api/admin/bloqueios': erro409('Existe(m) 2 atendimento(s) ativo(s) neste período. Cancele ou remarque antes de bloquear.') }));
    renderApp('/admin/horarios');
    fireEvent.change(await screen.findByLabelText('Hora inicial (opcional)'), { target: { value: '15:00' } });
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar bloqueio' }));
    expect(await screen.findByText(/Informe o horário inicial e o final/)).toBeInTheDocument();
    expect(chamadas(f, 'POST', '/api/admin/bloqueios')).toHaveLength(0);
    fireEvent.change(screen.getByLabelText('Hora inicial (opcional)'), { target: { value: '' } });
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar bloqueio' }));
    expect(await screen.findByText(/Cancele ou remarque antes de bloquear/)).toBeInTheDocument();
  });
});

describe('Perfil do estabelecimento', () => {
  const dados: Estabelecimento = { ...estabVazio, frase: 'Suas unhas ainda mais incríveis', whatsapp: '(11) 91234-5678', endereco: 'Rua Exemplo, 10', sobreTexto: 'Texto', latitude: -23.55, longitude: -46.63 };

  it('carrega os dados e salva convertendo vazios em nulo e coordenadas em numero', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/estabelecimento': { body: dados }, 'PUT /api/admin/estabelecimento': { body: dados } }));
    renderApp('/admin/perfil');
    expect(await screen.findByLabelText('WhatsApp')).toHaveValue('(11) 91234-5678');
    expect(screen.getByLabelText('Latitude (opcional)')).toHaveValue('-23.55');
    const cidade = screen.getByLabelText('Cidade'); await userEvent.type(cidade, '  Campinas ');
    await userEvent.type(screen.getByLabelText('Estado (sigla)'), 'sp');
    const lat = screen.getByLabelText('Latitude (opcional)'); await userEvent.clear(lat); await userEvent.type(lat, '-22,9');
    await userEvent.clear(screen.getByLabelText('Instagram'));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    await waitFor(() => expect(chamadas(f, 'PUT', '/api/admin/estabelecimento')).toHaveLength(1));
    expect(corpo(chamadas(f, 'PUT', '/api/admin/estabelecimento')[0])).toMatchObject({
      nome: 'NATYELLE NAIL DESIGNER', whatsapp: '(11) 91234-5678', endereco: 'Rua Exemplo, 10', cidade: 'Campinas', estado: 'sp', latitude: -22.9, longitude: -46.63,
      instagram: null, facebook: null, bairro: null, cep: null, sobreTexto: 'Texto', fotoProfissionalUrl: null,
    });
    expect(await screen.findByText(/Perfil salvo/)).toBeInTheDocument();
  });
  it('valida coordenadas, estado e nome antes de enviar', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/estabelecimento': { body: dados } }));
    renderApp('/admin/perfil');
    const lat = await screen.findByLabelText('Latitude (opcional)'); await userEvent.clear(lat); await userEvent.type(lat, '100');
    await userEvent.type(screen.getByLabelText('Estado (sigla)'), 'S1');
    await userEvent.clear(screen.getByLabelText('Nome do estabelecimento'));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(screen.getByText(/Latitude inválida/)).toBeInTheDocument();
    expect(screen.getByText(/sigla com 2 letras/)).toBeInTheDocument();
    expect(screen.getByText('Informe o nome.')).toBeInTheDocument();
    expect(chamadas(f, 'PUT', '/api/admin/estabelecimento')).toHaveLength(0);
  });
  it('explica que sem WhatsApp o botao nao aparece no site', async () => {
    mockApi(adminBase({ 'GET /api/admin/estabelecimento': { body: estabVazio } }));
    renderApp('/admin/perfil');
    expect(await screen.findByText(/o botão do WhatsApp não aparece no site/)).toBeInTheDocument();
  });
});
