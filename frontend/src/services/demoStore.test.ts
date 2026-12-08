import { beforeEach, describe, expect, it } from 'vitest';
import { addDias, diaSemanaISO, hojeISO } from '../lib/datas';
import { demoAdminApi as api, demoEntrar, demoPortfolioPublico, demoSair, demoServicosPublicos, demoUsuario, resetarDemo } from './demoStore';
import type { AgendamentoEnvio } from './types';

/** A demonstracao reimplementa as regras do backend em memoria: estes testes espelham os da agenda real. */
let seg = '';
beforeEach(() => {
  resetarDemo();
  seg = addDias(hojeISO(), 1);
  while (diaSemanaISO(seg) !== 1) seg = addDias(seg, 1);        // proxima segunda-feira (dia util, 09-18, intervalo 12-13)
});
const env = (o: Partial<AgendamentoEnvio> = {}): AgendamentoEnvio => ({ clienteNome: 'Ana', servicoId: 3, data: seg, horaInicio: '10:00', valor: null, observacoes: null, status: 'PENDENTE', ...o });
const rejeita = async (p: Promise<unknown>, status: number, trecho: string) => {
  await expect(p).rejects.toMatchObject({ status, message: expect.stringContaining(trecho) });
};
const SEXTA = () => addDias(seg, 4), SABADO = () => addDias(seg, 5);

describe('demonstracao: agendamentos', () => {
  it('calcula o fim pela duracao e usa o preco do servico', async () => {
    const a = await api.criarAgendamento(env({ servicoId: 1, horaInicio: '14:00' }));      // servico 1: 90 min, R$ 80
    expect(a).toMatchObject({ horaInicio: '14:00', horaFim: '15:30', valor: 80, status: 'PENDENTE' });
    expect((await api.criarAgendamento(env({ horaInicio: '09:00', valor: 65.5 }))).valor).toBe(65.5);
  });
  it('impede conflitos (total, parcial, contido) mas aceita horarios encostados', async () => {
    await api.criarAgendamento(env({ servicoId: 1, horaInicio: '14:00' }));                // 14:00-15:30
    await rejeita(api.criarAgendamento(env({ clienteNome: 'B', servicoId: 1, horaInicio: '14:00' })), 409, 'Horário ocupado');
    await rejeita(api.criarAgendamento(env({ clienteNome: 'B', horaInicio: '15:00' })), 409, 'Horário ocupado');   // servico 3 = 60 min
    await rejeita(api.criarAgendamento(env({ clienteNome: 'B', horaInicio: '13:30' })), 409, 'Horário ocupado');
    await api.criarAgendamento(env({ clienteNome: 'B', horaInicio: '13:00' }));            // 13:00-14:00 encosta
    await api.criarAgendamento(env({ clienteNome: 'C', horaInicio: '15:30' }));            // 15:30-16:30 encosta
  });
  it('cancelar libera o horario e reativar em conflito e recusado', async () => {
    const a = await api.criarAgendamento(env());
    await api.mudarStatus(a.id, 'CANCELADO');
    await api.criarAgendamento(env({ clienteNome: 'B' }));
    await rejeita(api.mudarStatus(a.id, 'CONFIRMADO'), 409, 'Horário ocupado');
  });
  it('respeita expediente, dias sem atendimento e intervalo', async () => {
    await rejeita(api.criarAgendamento(env({ horaInicio: '08:00' })), 400, 'Fora do horário');
    await rejeita(api.criarAgendamento(env({ servicoId: 1, horaInicio: '17:30' })), 400, 'Fora do horário');
    await api.criarAgendamento(env({ horaInicio: '17:00' }));                              // termina 18:00 exato
    await rejeita(api.criarAgendamento(env({ data: SABADO() })), 400, 'não atende');
    await rejeita(api.criarAgendamento(env({ data: addDias(seg, 1), horaInicio: '11:30' })), 400, 'intervalo');
    await api.criarAgendamento(env({ data: addDias(seg, 1), horaInicio: '11:00' }));
    await api.criarAgendamento(env({ data: addDias(seg, 1), horaInicio: '13:00' }));
  });
  it('servico desativado ou inexistente nao pode ser agendado', async () => {
    await api.atualizarServico(3, { nome: 'x', descricao: null, imagemUrl: null, preco: 40, duracaoMinutos: 60, ativo: false });
    await rejeita(api.criarAgendamento(env()), 400, 'desativado');
    await rejeita(api.criarAgendamento(env({ servicoId: 999 })), 400, 'não encontrado');
  });
  it('nome da cliente obrigatorio; reaproveita cliente ignorando maiusculas e espacos', async () => {
    await rejeita(api.criarAgendamento(env({ clienteNome: '   ' })), 400, 'nome da cliente');
    const a = await api.criarAgendamento(env({ clienteNome: 'Juliana Nova', horaInicio: '09:00' }));
    const b = await api.criarAgendamento(env({ clienteNome: '  JULIANA nova ', horaInicio: '10:00' }));
    expect(b.clienteId).toBe(a.clienteId);
    expect((await api.clientes('juliana nova'))).toHaveLength(1);
  });
  it('editar recalcula o fim, ignora o proprio atendimento e so revalida quando a agenda muda', async () => {
    const a = await api.criarAgendamento(env({ horaInicio: '14:00' }));
    await api.criarAgendamento(env({ clienteNome: 'B', horaInicio: '16:00' }));
    expect(await api.atualizarAgendamento(a.id, env({ servicoId: 1, horaInicio: '14:00' }))).toMatchObject({ horaFim: '15:30' });
    await rejeita(api.atualizarAgendamento(a.id, env({ servicoId: 1, horaInicio: '15:30' })), 409, 'Horário ocupado');
    await api.atualizarAgendamento(a.id, env({ servicoId: 1, horaInicio: '14:00', observacoes: 'ok', status: 'CONFIRMADO' }));
    await api.salvarHorarios([{ diaSemana: 1, ativo: false, abertura: null, fechamento: null, intervaloInicio: null, intervaloFim: null }]);
    await api.atualizarAgendamento(a.id, env({ servicoId: 1, horaInicio: '14:00', observacoes: 'segue editavel', status: 'CONCLUIDO' }));   // nao muda a agenda
    await rejeita(api.atualizarAgendamento(a.id, env({ servicoId: 1, horaInicio: '15:00' })), 400, 'não atende');
  });
  it('horarios livres consideram expediente, intervalo e ocupados', async () => {
    await api.criarAgendamento(env({ horaInicio: '10:00' }));                              // 10:00-11:00
    const r = await api.horariosLivres(seg, 3);
    expect(r.atende).toBe(true);
    for (const ok of ['09:00', '11:00', '13:00', '17:00']) expect(r.inicios).toContain(ok);
    for (const no of ['09:15', '10:00', '10:45', '11:15', '12:00', '12:45', '17:15']) expect(r.inicios).not.toContain(no);
    expect(await api.horariosLivres(SABADO(), 3)).toEqual({ data: SABADO(), atende: false, inicios: [] });
  });
});

describe('demonstracao: bloqueios, cadastros e painel', () => {
  it('bloqueio de dia inteiro e parcial impedem agendar e nao cobrem atendimentos existentes', async () => {
    const dia = addDias(seg, 2);
    const b = await api.criarBloqueio({ tipo: 'FOLGA', dataInicio: dia, dataFim: dia, horaInicio: null, horaFim: null, motivo: 'Consulta' });
    await rejeita(api.criarAgendamento(env({ data: dia })), 409, 'Consulta');
    await api.removerBloqueio(b.id);
    await api.criarAgendamento(env({ data: dia }));
    await rejeita(api.criarBloqueio({ tipo: 'FOLGA', dataInicio: dia, dataFim: dia, horaInicio: null, horaFim: null, motivo: null }), 409, 'atendimento');
    await api.criarBloqueio({ tipo: 'BLOQUEIO', dataInicio: dia, dataFim: dia, horaInicio: '15:00', horaFim: '16:00', motivo: null });   // nao atinge 10:00
    await rejeita(api.criarAgendamento(env({ data: dia, clienteNome: 'Z', horaInicio: '15:30' })), 409, 'bloqueado');
  });
  it('servico com atendimentos nao e excluido; cliente com historico idem', async () => {
    const a = await api.criarAgendamento(env());
    await rejeita(api.excluirServico(3), 409, 'Desative-o');
    await rejeita(api.excluirCliente(a.clienteId), 409, 'atendimentos registrados');
    const nova = await api.criarCliente('Sem Historico');
    await api.excluirCliente(nova.id);
    await rejeita(api.criarCliente('ana'), 409, 'Já existe');
  });
  it('detalhe da cliente conta servicos concluidos', async () => {
    const a = await api.criarAgendamento(env({ clienteNome: 'Rita', horaInicio: '09:00' }));
    await api.mudarStatus(a.id, 'CONCLUIDO');
    const d = await api.cliente(a.clienteId);
    expect(d.servicosRealizados).toEqual([{ servico: a.servicoNome, quantidade: 1 }]);
  });
  it('dashboard nao conta cancelados em hoje/semana e lista so pendentes e confirmados', async () => {
    const d = await api.dashboard();
    expect(d.proximos.every((p) => p.status === 'PENDENTE' || p.status === 'CONFIRMADO')).toBe(true);
    expect(d.agendamentosSemana).toBeGreaterThanOrEqual(d.confirmados + d.pendentes);
  });
  it('mudancas do painel refletem no site publico da demonstracao', async () => {
    expect(demoServicosPublicos().map((s) => s.nome)).toContain('Nail Art (exemplo)');
    await api.atualizarServico(4, { nome: 'Nail Art (exemplo)', descricao: null, imagemUrl: null, preco: 30, duracaoMinutos: 45, ativo: false });
    expect(demoServicosPublicos().map((s) => s.nome)).not.toContain('Nail Art (exemplo)');
    expect(demoServicosPublicos()[0]).not.toHaveProperty('ativo');
    const antes = demoPortfolioPublico().length;
    await api.criarPortfolio({ titulo: 'Novo', categoria: 'Gel', descricao: null, imagemUrl: null, ordem: 0 });
    expect(demoPortfolioPublico()).toHaveLength(antes + 1);
    expect(demoPortfolioPublico()[0].titulo).toBe('Novo');
  });
  it('login de demonstracao aceita qualquer e-mail e sair encerra a sessao', () => {
    expect(demoUsuario()).toBeNull();
    expect(demoEntrar('  qualquer@x.com ')).toEqual({ nome: 'Natyelle', email: 'qualquer@x.com' });
    expect(demoUsuario()).not.toBeNull();
    demoSair();
    expect(demoUsuario()).toBeNull();
  });
  it('upload recusa o que nao e imagem', async () => {
    await rejeita(api.upload(new File(['x'], 'a.txt', { type: 'text/plain' })), 400, 'Formato não suportado');
  });
  it('sexta-feira tambem atende e o fim de semana nao (padrao de exemplo)', async () => {
    await api.criarAgendamento(env({ data: SEXTA() }));
    await rejeita(api.criarAgendamento(env({ data: addDias(seg, 6) })), 400, 'não atende');
  });
});
