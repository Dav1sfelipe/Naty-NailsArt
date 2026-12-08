import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDias, fimSemana, inicioSemana, rotuloDia, formatarData } from '../lib/datas';
import { adminBase, ag, hoje, livres, todosAbertos, todosFechados } from './adminHelpers';
import { chamadas, corpo, mockApi, renderApp, type Rotas } from './helpers';

afterEach(() => vi.unstubAllGlobals());

const dialogo = () => screen.getByRole('dialog');

describe('Dashboard', () => {
  const dash = { hoje, semanaInicio: inicioSemana(hoje), semanaFim: fimSemana(hoje), agendamentosHoje: 5, agendamentosSemana: 12, confirmados: 7, pendentes: 4, concluidos: 3, cancelados: 1, proximos: [ag({ id: 9, clienteNome: 'Maria Costa', servicoNome: 'Alongamento', status: 'PENDENTE', data: addDias(hoje, 1) })] };

  it('mostra saudacao, contagens e proximos atendimentos', async () => {
    mockApi(adminBase({ 'GET /api/admin/dashboard': { body: dash } }));
    renderApp('/admin');
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Natyelle' })).toBeInTheDocument();
    const resumo = await screen.findByRole('region', { name: 'Resumo' });
    expect(within(resumo).getByText('Agendamentos hoje').previousSibling).toHaveTextContent('5');
    expect(within(resumo).getByText('Agendamentos na semana').previousSibling).toHaveTextContent('12');
    expect(within(resumo).getByText('Confirmados').previousSibling).toHaveTextContent('7');
    expect(within(resumo).getByText('Pendentes').previousSibling).toHaveTextContent('4');
    expect(within(resumo).getByText('Cancelados').previousSibling).toHaveTextContent('1');
    expect(screen.getByText('Maria Costa')).toBeInTheDocument();
    expect(screen.getByText('Pendente')).toBeInTheDocument();
  });
  it('erro da API: mostra aviso e permite tentar de novo; a saudacao continua', async () => {
    let n = 0;
    mockApi(adminBase({ 'GET /api/admin/dashboard': () => (++n === 1 ? { status: 500, body: { status: 500, mensagem: 'Erro interno. Tente novamente mais tarde.' } } : { body: dash }) }));
    renderApp('/admin');
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno');
    expect(screen.getByRole('heading', { level: 1, name: 'Olá, Natyelle' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('region', { name: 'Resumo' })).toBeInTheDocument();
  });
  it('sem proximos atendimentos mostra mensagem', async () => {
    mockApi(adminBase({ 'GET /api/admin/dashboard': { body: { ...dash, proximos: [] } } }));
    renderApp('/admin');
    expect(await screen.findByText(/Nenhum atendimento pendente ou confirmado/)).toBeInTheDocument();
  });
  it('menu lateral tem todas as areas e navega', async () => {
    mockApi(adminBase({ 'GET /api/admin/dashboard': { body: dash } }));
    renderApp('/admin');
    const menu = await screen.findByRole('navigation', { name: 'Painel' });
    for (const n of ['Dashboard', 'Agendamentos', 'Calendário', 'Clientes', 'Serviços', 'Portfólio', 'Horários', 'Meu perfil', 'Ver o site']) expect(within(menu).getByRole('link', { name: n })).toBeInTheDocument();
    expect(within(menu).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    await userEvent.click(within(menu).getByRole('link', { name: 'Agendamentos' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Agendamentos' })).toBeInTheDocument();
  });
  it('rota inexistente do painel mostra 404 com volta ao painel', async () => {
    mockApi(adminBase());
    renderApp('/admin/nada');
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao painel' })).toHaveAttribute('href', '/admin');
  });
});

describe('Agendamentos: lista e filtros', () => {
  const lista = [ag(), ag({ id: 2, clienteNome: 'Maria Costa', horaInicio: '16:00', horaFim: '17:00', valor: 40, status: 'CANCELADO', servicoNome: 'Esmaltação' })];

  it('lista com horario, valor e status; total ignora cancelados', async () => {
    mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: lista } }));
    renderApp('/admin/agendamentos');
    expect(await screen.findByText('14:00–15:30')).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s80,00/).length).toBeGreaterThan(0);
    expect(screen.getByText(/2 agendamentos · valor total sem cancelados/)).toHaveTextContent(/R\$\s80,00/);
  });
  it('por padrao pede os proximos (de = hoje) e os atalhos mudam o periodo', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: lista } }));
    renderApp('/admin/agendamentos');
    await screen.findByText('14:00–15:30');
    expect(chamadas(f, 'GET', '/api/admin/agendamentos')[0][0]).toBe(`/api/admin/agendamentos?de=${hoje}`);
    await userEvent.click(screen.getByRole('button', { name: 'Todos' }));
    await waitFor(() => expect(chamadas(f, 'GET', '/api/admin/agendamentos').at(-1)![0]).toBe('/api/admin/agendamentos'));
    await userEvent.click(screen.getByRole('button', { name: 'Anteriores' }));
    await waitFor(() => expect(chamadas(f, 'GET', '/api/admin/agendamentos').at(-1)![0]).toBe(`/api/admin/agendamentos?ate=${addDias(hoje, -1)}`));
    await userEvent.click(screen.getByRole('button', { name: 'Hoje' }));
    await waitFor(() => expect(chamadas(f, 'GET', '/api/admin/agendamentos').at(-1)![0]).toBe(`/api/admin/agendamentos?de=${hoje}&ate=${hoje}`));
  });
  it('filtra por status', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: lista } }));
    renderApp('/admin/agendamentos');
    await screen.findByText('14:00–15:30');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'CANCELADO');
    await waitFor(() => expect(chamadas(f, 'GET', '/api/admin/agendamentos').at(-1)![0]).toContain('status=CANCELADO'));
  });
  it('lista vazia mostra orientacao', async () => {
    mockApi(adminBase());
    renderApp('/admin/agendamentos');
    expect(await screen.findByText('Nenhum agendamento encontrado.')).toBeInTheDocument();
  });
  it('cancelar pede confirmacao: "Voltar" nao cancela; "Cancelar agendamento" envia PATCH e libera', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: lista }, 'PATCH /api/admin/agendamentos/1/status': { body: ag({ status: 'CANCELADO' }) } }));
    renderApp('/admin/agendamentos');
    await userEvent.click(await screen.findByRole('button', { name: /^Cancelar agendamento de Juliana Santos/ }));
    expect(within(dialogo()).getByText(/horário será liberado/)).toBeInTheDocument();
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Voltar' }));
    expect(chamadas(f, 'PATCH', '/status')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: /^Cancelar agendamento de Juliana Santos/ }));
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Cancelar agendamento' }));
    await waitFor(() => expect(chamadas(f, 'PATCH', '/status')).toHaveLength(1));
    expect(corpo(chamadas(f, 'PATCH', '/status')[0])).toEqual({ status: 'CANCELADO' });
    expect(await screen.findByText(/Agendamento cancelado\. O horário foi liberado\./)).toBeInTheDocument();
  });
  it('trocar para Confirmado nao pede confirmacao', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: [ag({ status: 'PENDENTE' })] }, 'PATCH /api/admin/agendamentos/1/status': { body: ag() } }));
    renderApp('/admin/agendamentos');
    await userEvent.selectOptions(await screen.findByLabelText(/Alterar status de Juliana Santos/), 'CONFIRMADO');
    await waitFor(() => expect(corpo(chamadas(f, 'PATCH', '/status')[0])).toEqual({ status: 'CONFIRMADO' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('reativar um cancelado em horario ocupado mostra o erro do servidor', async () => {
    mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: [ag({ status: 'CANCELADO' })] }, 'PATCH /api/admin/agendamentos/1/status': { status: 409, body: { status: 409, mensagem: 'Horário ocupado: Ana das 14:00 às 15:00.' } } }));
    renderApp('/admin/agendamentos');
    await userEvent.selectOptions(await screen.findByLabelText(/Alterar status de Juliana Santos/), 'CONFIRMADO');
    expect(await screen.findByText('Horário ocupado: Ana das 14:00 às 15:00.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Alterar status de Juliana Santos/)).toHaveValue('CANCELADO');
  });
});

describe('Formulario de agendamento', () => {
  async function abrirNovo(rotas: Rotas = {}) {
    const f = mockApi(adminBase(rotas));
    renderApp('/admin/agendamentos');
    await userEvent.click(await screen.findByRole('button', { name: 'Novo agendamento' }));
    await screen.findByRole('dialog');
    await screen.findByRole('option', { name: /Manicure em Gel/ });
    return f;
  }
  const escolherServico = (v = '1') => userEvent.selectOptions(within(dialogo()).getByLabelText('Serviço'), v);

  it('fluxo completo: fim e valor calculados, envia POST sem horario de termino', async () => {
    const f = await abrirNovo({ 'POST /api/admin/agendamentos': { status: 201, body: ag() } });
    await userEvent.type(within(dialogo()).getByLabelText('Cliente'), '  Ana Paula ');
    await escolherServico('1');
    expect(within(dialogo()).getByLabelText('Valor (R$)')).toHaveValue('80,00');                    // preco do servico
    await screen.findByRole('option', { name: '14:00' });
    await userEvent.selectOptions(within(dialogo()).getByLabelText('Horário de início'), '14:00');
    expect(dialogo().querySelector('output')).toHaveTextContent('15:30');                          // 14:00 + 1h30
    await userEvent.type(within(dialogo()).getByLabelText('Observações (opcional)'), 'Trazer referência');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(chamadas(f, 'POST', '/api/admin/agendamentos')).toHaveLength(1));
    const c = chamadas(f, 'POST', '/api/admin/agendamentos')[0];
    expect(corpo(c)).toEqual({ clienteNome: 'Ana Paula', servicoId: 1, data: hoje, horaInicio: '14:00', valor: 80, observacoes: 'Trazer referência', status: 'PENDENTE' });
    expect(corpo(c)).not.toHaveProperty('horaFim');
    expect((c[1]!.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Agendamento cadastrado.')).toBeInTheDocument();
  });
  it('valor pode ser alterado e aceita virgula', async () => {
    const f = await abrirNovo({ 'POST /api/admin/agendamentos': { status: 201, body: ag() } });
    await userEvent.type(within(dialogo()).getByLabelText('Cliente'), 'Ana');
    await escolherServico('2');
    const valor = within(dialogo()).getByLabelText('Valor (R$)');
    await userEvent.clear(valor); await userEvent.type(valor, '65,50');
    await screen.findByRole('option', { name: '10:00' });
    await userEvent.selectOptions(within(dialogo()).getByLabelText('Horário de início'), '10:00');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(corpo(chamadas(f, 'POST', '/api/admin/agendamentos')[0]).valor).toBe(65.5));
  });
  it('valida campos obrigatorios sem chamar a API', async () => {
    const f = await abrirNovo();
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(within(dialogo()).getByText('Informe o nome da cliente.')).toBeInTheDocument();
    expect(within(dialogo()).getByText('Escolha o serviço.')).toBeInTheDocument();
    expect(within(dialogo()).getByText('Escolha o horário.')).toBeInTheDocument();
    expect(chamadas(f, 'POST', '/api/admin/agendamentos')).toHaveLength(0);
  });
  it('valor invalido e recusado', async () => {
    const f = await abrirNovo();
    await userEvent.type(within(dialogo()).getByLabelText('Cliente'), 'Ana');
    await escolherServico('1');
    await screen.findByRole('option', { name: '14:00' });
    await userEvent.selectOptions(within(dialogo()).getByLabelText('Horário de início'), '14:00');
    const valor = within(dialogo()).getByLabelText('Valor (R$)');
    await userEvent.clear(valor); await userEvent.type(valor, 'abc');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(within(dialogo()).getByText(/Informe um valor válido/)).toBeInTheDocument();
    expect(chamadas(f, 'POST', '/api/admin/agendamentos')).toHaveLength(0);
  });
  it('conflito de horario no servidor: mostra a mensagem e mantem o formulario aberto', async () => {
    await abrirNovo({ 'POST /api/admin/agendamentos': { status: 409, body: { status: 409, mensagem: 'Este horário acabou de ser ocupado por outro atendimento.' } } });
    await userEvent.type(within(dialogo()).getByLabelText('Cliente'), 'Ana');
    await escolherServico('1');
    await screen.findByRole('option', { name: '14:00' });
    await userEvent.selectOptions(within(dialogo()).getByLabelText('Horário de início'), '14:00');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialogo()).findByRole('alert')).toHaveTextContent('acabou de ser ocupado');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  it('erros de campo vindos do servidor aparecem junto ao campo', async () => {
    await abrirNovo({ 'POST /api/admin/agendamentos': { status: 400, body: { status: 400, mensagem: 'Dados inválidos.', campos: { valor: 'O valor não pode ser negativo' } } } });
    await userEvent.type(within(dialogo()).getByLabelText('Cliente'), 'Ana');
    await escolherServico('1');
    await screen.findByRole('option', { name: '14:00' });
    await userEvent.selectOptions(within(dialogo()).getByLabelText('Horário de início'), '14:00');
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Salvar' }));
    expect(await within(dialogo()).findByText('O valor não pode ser negativo')).toBeInTheDocument();
  });
  it('dia sem atendimento e dia lotado mostram avisos claros', async () => {
    await abrirNovo({ 'GET /api/admin/agenda/horarios-livres': livres([], false) });
    await escolherServico('1');
    expect(await within(dialogo()).findByText('Não há atendimento neste dia da semana.')).toBeInTheDocument();
  });
  it('sem horarios livres no dia', async () => {
    await abrirNovo({ 'GET /api/admin/agenda/horarios-livres': livres([], true) });
    await escolherServico('1');
    expect(await within(dialogo()).findByText('Não há horários livres neste dia para este serviço.')).toBeInTheDocument();
  });
  it('servicos desativados nao aparecem em novos agendamentos', async () => {
    await abrirNovo();
    const sel = within(dialogo()).getByLabelText('Serviço');
    expect(within(sel).queryByRole('option', { name: /Descontinuado/ })).not.toBeInTheDocument();
    expect(within(sel).getByRole('option', { name: /Esmaltação/ })).toBeInTheDocument();
  });
  it('Esc fecha o formulario e devolve o foco ao botao que o abriu', async () => {
    await abrirNovo();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Novo agendamento' })).toHaveFocus();
  });
  it('editar: carrega os dados, consulta horarios ignorando o proprio atendimento e envia PUT', async () => {
    const f = mockApi(adminBase({
      'GET /api/admin/agendamentos': { body: [ag({ servicoId: 3, servicoNome: 'Descontinuado', observacoes: 'antiga' })] },
      'PUT /api/admin/agendamentos/1': { body: ag() },
    }));
    renderApp('/admin/agendamentos');
    await userEvent.click(await screen.findByRole('button', { name: /^Editar agendamento de Juliana Santos/ }));
    const d = await screen.findByRole('dialog');
    expect(within(d).getByRole('heading', { name: 'Editar agendamento' })).toBeInTheDocument();
    expect(within(d).getByLabelText('Cliente')).toHaveValue('Juliana Santos');
    await waitFor(() => expect(within(d).getByLabelText('Serviço')).toHaveValue('3'));            // servico desativado segue visivel na edicao
    expect(within(d).getByLabelText('Observações (opcional)')).toHaveValue('antiga');
    await waitFor(() => expect(chamadas(f, 'GET', '/horarios-livres').some(([u]) => u.includes('ignorarId=1') && u.includes('servicoId=3'))).toBe(true));
    await screen.findByRole('option', { name: '14:00' });
    await userEvent.selectOptions(within(d).getByLabelText('Horário de início'), '10:00');
    await userEvent.click(within(d).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(chamadas(f, 'PUT', '/api/admin/agendamentos/1')).toHaveLength(1));
    expect(corpo(chamadas(f, 'PUT', '/api/admin/agendamentos/1')[0])).toMatchObject({ clienteNome: 'Juliana Santos', servicoId: 3, horaInicio: '10:00', status: 'CONFIRMADO', valor: 80 });
  });
});

describe('Calendario', () => {
  const nasemana = [ag(), ag({ id: 2, clienteNome: 'Maria Costa', horaInicio: '10:00', horaFim: '11:00', servicoNome: 'Esmaltação', status: 'PENDENTE' }), ag({ id: 3, clienteNome: 'Cancelada Silva', horaInicio: '16:00', horaFim: '17:00', status: 'CANCELADO' })];

  it('semana: pede o intervalo segunda-domingo e mostra atendimentos com cores por status; cancelados ocultos', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: nasemana } }));
    renderApp('/admin/calendario');
    expect(await screen.findByRole('button', { name: /Juliana Santos, Manicure em Gel, 14:00 às 15:30, Confirmado/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Maria Costa.*Pendente/ })).toHaveClass('gt-pendente');
    expect(screen.queryByRole('button', { name: /Cancelada Silva/ })).not.toBeInTheDocument();
    expect(chamadas(f, 'GET', '/api/admin/agendamentos')[0][0]).toBe(`/api/admin/agendamentos?de=${inicioSemana(hoje)}&ate=${fimSemana(hoje)}`);
    await userEvent.click(screen.getByLabelText('Mostrar cancelados'));
    expect(screen.getByRole('button', { name: /Cancelada Silva.*Cancelado/ })).toBeInTheDocument();
  });
  it('alterna entre dia, semana e mes e navega entre periodos', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: nasemana } }));
    renderApp('/admin/calendario');
    await screen.findByRole('button', { name: /Juliana Santos/ });
    const ultima = () => chamadas(f, 'GET', '/api/admin/agendamentos').at(-1)![0];

    await userEvent.click(screen.getByRole('button', { name: 'Próximo período' }));
    await waitFor(() => expect(ultima()).toBe(`/api/admin/agendamentos?de=${addDias(inicioSemana(hoje), 7)}&ate=${addDias(fimSemana(hoje), 7)}`));
    await userEvent.click(screen.getByRole('button', { name: 'Hoje' }));
    await waitFor(() => expect(ultima()).toBe(`/api/admin/agendamentos?de=${inicioSemana(hoje)}&ate=${fimSemana(hoje)}`));

    await userEvent.click(screen.getByRole('button', { name: 'Dia' }));
    await waitFor(() => expect(ultima()).toBe(`/api/admin/agendamentos?de=${hoje}&ate=${hoje}`));
    await userEvent.click(screen.getByRole('button', { name: 'Período anterior' }));
    await waitFor(() => expect(ultima()).toBe(`/api/admin/agendamentos?de=${addDias(hoje, -1)}&ate=${addDias(hoje, -1)}`));

    await userEvent.click(screen.getByRole('button', { name: 'Mês' }));
    await waitFor(() => expect(ultima()).toMatch(/de=\d{4}-\d{2}-\d{2}&ate=\d{4}-\d{2}-\d{2}/));
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });
  it('clicar num horario livre abre o formulario com data e horario preenchidos', async () => {
    mockApi(adminBase());
    renderApp('/admin/calendario');
    await userEvent.click(await screen.findByRole('button', { name: `Novo agendamento em ${rotuloDia(hoje)} às 10:00` }));
    const d = await screen.findByRole('dialog');
    expect(within(d).getByLabelText('Data')).toHaveValue(hoje);
    await screen.findByRole('option', { name: /Manicure em Gel/ });
    await userEvent.selectOptions(within(d).getByLabelText('Serviço'), '1');
    await waitFor(() => expect(within(d).getByLabelText('Horário de início')).toHaveValue('10:00'));   // preset mantido por estar livre
  });
  it('horario preenchido que nao esta livre para o servico e descartado com aviso', async () => {
    mockApi(adminBase({ 'GET /api/admin/agenda/horarios-livres': livres(['14:00']) }));
    renderApp('/admin/calendario');
    await userEvent.click(await screen.findByRole('button', { name: `Novo agendamento em ${rotuloDia(hoje)} às 10:00` }));
    await screen.findByRole('option', { name: /Manicure em Gel/ });
    await userEvent.selectOptions(within(screen.getByRole('dialog')).getByLabelText('Serviço'), '1');
    expect(await screen.findByText(/O horário 10:00 não está livre para este serviço/)).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByLabelText('Horário de início')).toHaveValue('');
  });
  it('dias sem atendimento ficam bloqueados para clique', async () => {
    mockApi(adminBase({ 'GET /api/admin/horarios': { body: todosFechados } }));
    renderApp('/admin/calendario');
    const slot = await screen.findByRole('button', { name: `${rotuloDia(hoje)}, 10:00: Sem atendimento` });
    expect(slot).toBeDisabled();
    expect(screen.queryByRole('button', { name: /^Novo agendamento em/ })).not.toBeInTheDocument();
  });
  it('bloqueios e intervalos aparecem como faixas fechadas e travam o clique', async () => {
    mockApi(adminBase({
      'GET /api/admin/horarios': { body: todosAbertos.map((h) => ({ ...h, intervaloInicio: '12:00', intervaloFim: '13:00' })) },
      'GET /api/admin/bloqueios': { body: [{ id: 5, tipo: 'BLOQUEIO', dataInicio: hoje, dataFim: hoje, horaInicio: '15:00', horaFim: '16:00', motivo: 'Dentista' }] },
    }));
    renderApp('/admin/calendario');
    expect(await screen.findByRole('button', { name: `${rotuloDia(hoje)}, 12:00: Intervalo` })).toBeDisabled();
    expect(screen.getByRole('button', { name: `${rotuloDia(hoje)}, 15:00: Dentista` })).toBeDisabled();
    expect(screen.getByRole('button', { name: `Novo agendamento em ${rotuloDia(hoje)} às 13:00` })).toBeEnabled();
    expect(document.querySelector('.gt-faixa[title="Dentista"]')).not.toBeNull();
  });
  it('editar pelo calendario: clicar no atendimento abre o formulario preenchido', async () => {
    mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: nasemana } }));
    renderApp('/admin/calendario');
    await userEvent.click(await screen.findByRole('button', { name: /Juliana Santos, Manicure em Gel/ }));
    const d = await screen.findByRole('dialog');
    expect(within(d).getByRole('heading', { name: 'Editar agendamento' })).toBeInTheDocument();
    expect(within(d).getByLabelText('Cliente')).toHaveValue('Juliana Santos');
  });
  it('mes: celula informa a quantidade e abre o dia ao clicar', async () => {
    const f = mockApi(adminBase({ 'GET /api/admin/agendamentos': { body: nasemana } }));
    renderApp('/admin/calendario');
    await screen.findByRole('button', { name: /Juliana Santos/ });
    await userEvent.click(screen.getByRole('button', { name: 'Mês' }));
    const celula = await screen.findByRole('gridcell', { name: `${formatarData(hoje)}: 2 agendamentos` });   // 3 na lista, 1 cancelado oculto
    await userEvent.click(celula);
    await waitFor(() => expect(chamadas(f, 'GET', '/api/admin/agendamentos').at(-1)![0]).toBe(`/api/admin/agendamentos?de=${hoje}&ate=${hoje}`));
    expect(screen.getByRole('button', { name: 'Dia' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('erro ao carregar a agenda permite tentar de novo', async () => {
    let n = 0;
    mockApi(adminBase({ 'GET /api/admin/agendamentos': () => (++n === 1 ? new Error('rede') : { body: nasemana }) }));
    renderApp('/admin/calendario');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Não foi possível conectar/);
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('button', { name: /Juliana Santos/ })).toBeInTheDocument();
  });
});
