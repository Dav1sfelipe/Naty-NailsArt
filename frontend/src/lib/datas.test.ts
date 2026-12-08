import { describe, expect, it } from 'vitest';
import { addDias, addMeses, deMinutos, diasDaGradeDoMes, diaSemanaISO, fimMes, fimSemana, formatarData, inicioSemana, lerValor, minutos, rotuloDataLonga, somarMinutos, valorParaCampo } from './datas';
import { faixasFechadas, gradeDosHorarios, tocaFaixa } from './agenda';
import type { Bloqueio, Horario } from '../services/types';

describe('datas', () => {
  it('dia da semana ISO (1=segunda, 7=domingo)', () => {
    expect(diaSemanaISO('2026-12-07')).toBe(1);   // segunda
    expect(diaSemanaISO('2026-12-06')).toBe(7);   // domingo
    expect(diaSemanaISO('2026-12-12')).toBe(6);   // sabado
  });
  it('inicio e fim da semana (segunda a domingo), inclusive virando o mes/ano', () => {
    expect(inicioSemana('2026-12-09')).toBe('2026-12-07');
    expect(fimSemana('2026-12-09')).toBe('2026-12-13');
    expect(inicioSemana('2026-12-06')).toBe('2026-11-30');   // domingo pertence a semana que comecou na segunda anterior
    expect(fimSemana('2026-12-30')).toBe('2027-01-03');
  });
  it('somar dias e meses sem estourar (fim de mes, ano bissexto)', () => {
    expect(addDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(addMeses('2026-01-31', 1)).toBe('2026-02-01');
    expect(addMeses('2026-12-15', 1)).toBe('2027-01-01');
    expect(addMeses('2026-01-15', -1)).toBe('2025-12-01');
    expect(fimMes('2028-02-10')).toBe('2028-02-29');
  });
  it('grade do mes cobre semanas completas', () => {
    const g = diasDaGradeDoMes('2026-12-15');
    expect(g[0]).toBe('2026-11-30'); expect(g[g.length - 1]).toBe('2027-01-03'); expect(g.length % 7).toBe(0);
  });
  it('formata datas', () => {
    expect(formatarData('2026-12-01')).toBe('01/12/2026');
    expect(rotuloDataLonga('2026-12-07')).toBe('Segunda-feira, 7 de dezembro de 2026');
  });
  it('horas: somar minutos e recusar meia-noite', () => {
    expect(somarMinutos('14:00', 90)).toBe('15:30');
    expect(somarMinutos('09:15', 45)).toBe('10:00');
    expect(somarMinutos('23:00', 90)).toBeNull();
    expect(minutos('02:30')).toBe(150); expect(deMinutos(150)).toBe('02:30');
  });
  it('valores em reais', () => {
    expect(lerValor('80')).toBe(80); expect(lerValor('80,50')).toBe(80.5); expect(lerValor('80.50')).toBe(80.5);
    expect(lerValor('R$ 1.250,90')).toBe(1250.9); expect(lerValor('1.250')).toBe(1250); expect(lerValor('80.5')).toBe(80.5); expect(lerValor('')).toBeNaN(); expect(lerValor('abc')).toBeNaN();
    expect(valorParaCampo(80)).toBe('80,00');
  });
});

const dia = (n: number, ativo = true, extra: Partial<Horario> = {}): Horario => ({ diaSemana: n, ativo, abertura: ativo ? '09:00' : null, fechamento: ativo ? '18:00' : null, intervaloInicio: ativo ? '12:00' : null, intervaloFim: ativo ? '13:00' : null, ...extra });
const semana = [dia(1), dia(2), dia(3), dia(4), dia(5), dia(6, false), dia(7, false)];
const G = { ini: 8 * 60, fim: 19 * 60 };

describe('agenda: faixas fechadas', () => {
  it('dia util: antes de abrir, intervalo e depois de fechar', () => {
    const f = faixasFechadas('2026-12-07', semana, [], G.ini, G.fim);
    expect(f.map((x) => [x.rotulo, x.de, x.ate])).toEqual([['Fechado', 480, 540], ['Fechado', 1080, 1140], ['Intervalo', 720, 780]]);
  });
  it('dia sem atendimento fecha a grade inteira', () => {
    expect(faixasFechadas('2026-12-12', semana, [], G.ini, G.fim)).toEqual([{ de: G.ini, ate: G.fim, rotulo: 'Sem atendimento' }]);
  });
  it('bloqueio de dia inteiro e parcial (com rotulo pelo motivo ou pelo tipo)', () => {
    const bl: Bloqueio[] = [
      { id: 1, tipo: 'FOLGA', dataInicio: '2026-12-08', dataFim: '2026-12-08', horaInicio: null, horaFim: null, motivo: 'Consulta' },
      { id: 2, tipo: 'BLOQUEIO', dataInicio: '2026-12-09', dataFim: '2026-12-10', horaInicio: '15:00', horaFim: '17:00', motivo: null },
    ];
    expect(faixasFechadas('2026-12-08', semana, bl, G.ini, G.fim).some((x) => x.rotulo === 'Consulta' && x.de === G.ini && x.ate === G.fim)).toBe(true);
    expect(faixasFechadas('2026-12-10', semana, bl, G.ini, G.fim).some((x) => x.rotulo === 'Bloqueio' && x.de === 900 && x.ate === 1020)).toBe(true);
    expect(faixasFechadas('2026-12-11', semana, bl, G.ini, G.fim).some((x) => x.rotulo === 'Bloqueio')).toBe(false);
  });
  it('tocaFaixa: encostar nao conta, sobrepor conta', () => {
    const f = faixasFechadas('2026-12-07', semana, [], G.ini, G.fim);
    expect(tocaFaixa(f, 660, 720)).toBeUndefined();   // 11:00-12:00 encosta no intervalo
    expect(tocaFaixa(f, 690, 750)?.rotulo).toBe('Intervalo');
    expect(tocaFaixa(f, 780, 840)).toBeUndefined();   // 13:00-14:00
  });
  it('grade acompanha o expediente e tem padrao quando nao ha dias ativos', () => {
    expect(gradeDosHorarios(semana)).toEqual({ ini: 540, fim: 1080 });
    expect(gradeDosHorarios([dia(1, true, { abertura: '08:30', fechamento: '19:15' })])).toEqual({ ini: 480, fim: 1200 });
    expect(gradeDosHorarios([dia(1, false)])).toEqual({ ini: 480, fim: 1140 });
  });
});
