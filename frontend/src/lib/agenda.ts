import type { Bloqueio, Horario, StatusAgendamento } from '../services/types';
import { TIPO_BLOQUEIO_ROTULO } from '../services/types';
import { diaSemanaISO, minutos } from './datas';

/** Faixa em minutos desde 00:00 em que a profissional NAO atende (ou nao pode agendar). */
export interface Faixa { de: number; ate: number; rotulo: string }

const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Faixas fechadas de um dia dentro da grade [gradeIni, gradeFim]: dia sem atendimento, fora do expediente, intervalo e bloqueios. */
export function faixasFechadas(dia: string, horarios: Horario[], bloqueios: Bloqueio[], gradeIni: number, gradeFim: number): Faixa[] {
  const faixas: Faixa[] = [];
  const h = horarios.find((x) => x.diaSemana === diaSemanaISO(dia));
  if (!h || !h.ativo || !h.abertura || !h.fechamento) {
    faixas.push({ de: gradeIni, ate: gradeFim, rotulo: 'Sem atendimento' });
  } else {
    const ab = minutos(h.abertura), fe = minutos(h.fechamento);
    if (ab > gradeIni) faixas.push({ de: gradeIni, ate: Math.min(ab, gradeFim), rotulo: 'Fechado' });
    if (fe < gradeFim) faixas.push({ de: Math.max(fe, gradeIni), ate: gradeFim, rotulo: 'Fechado' });
    if (h.intervaloInicio && h.intervaloFim) {
      faixas.push({ de: limitar(minutos(h.intervaloInicio), gradeIni, gradeFim), ate: limitar(minutos(h.intervaloFim), gradeIni, gradeFim), rotulo: 'Intervalo' });
    }
  }
  for (const b of bloqueios) {
    if (dia < b.dataInicio || dia > b.dataFim) continue;
    const rotulo = b.motivo || TIPO_BLOQUEIO_ROTULO[b.tipo];
    if (!b.horaInicio || !b.horaFim) faixas.push({ de: gradeIni, ate: gradeFim, rotulo });
    else faixas.push({ de: limitar(minutos(b.horaInicio), gradeIni, gradeFim), ate: limitar(minutos(b.horaFim), gradeIni, gradeFim), rotulo });
  }
  return faixas.filter((f) => f.ate > f.de);
}

/** O intervalo [de, ate) toca alguma faixa fechada? */
export function tocaFaixa(faixas: Faixa[], de: number, ate: number): Faixa | undefined {
  return faixas.find((f) => de < f.ate && ate > f.de);
}

/** Grade da agenda: do menor horario de abertura ao maior de encerramento (padrao 08:00-19:00), arredondado para horas cheias. */
export function gradeDosHorarios(horarios: Horario[]): { ini: number; fim: number } {
  const ativos = horarios.filter((h) => h.ativo && h.abertura && h.fechamento);
  if (ativos.length === 0) return { ini: 8 * 60, fim: 19 * 60 };
  const ini = Math.min(...ativos.map((h) => minutos(h.abertura!)));
  const fim = Math.max(...ativos.map((h) => minutos(h.fechamento!)));
  return { ini: Math.floor(ini / 60) * 60, fim: Math.ceil(fim / 60) * 60 };
}

export const ocupaHorario = (s: StatusAgendamento) => s !== 'CANCELADO';
