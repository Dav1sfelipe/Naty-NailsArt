/** Datas sempre como "AAAA-MM-DD" e horas como "HH:mm" (o mesmo formato da API). Sem fuso: tudo e hora local da profissional. */
const pad = (n: number) => String(n).padStart(2, '0');

export const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const DIAS_LONGOS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const paraISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function deISO(iso: string): Date { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
export const hojeISO = () => paraISO(new Date());
export function addDias(iso: string, n: number): string { const d = deISO(iso); d.setDate(d.getDate() + n); return paraISO(d); }
/** 1 = segunda ... 7 = domingo (igual ao backend). */
export function diaSemanaISO(iso: string): number { const w = deISO(iso).getDay(); return w === 0 ? 7 : w; }
export function inicioSemana(iso: string): string { return addDias(iso, -(diaSemanaISO(iso) - 1)); }
export const fimSemana = (iso: string) => addDias(inicioSemana(iso), 6);
export const inicioMes = (iso: string) => iso.slice(0, 8) + '01';
export function fimMes(iso: string): string { const d = deISO(iso); return paraISO(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
export function addMeses(iso: string, n: number): string { const d = deISO(iso); d.setDate(1); d.setMonth(d.getMonth() + n); return paraISO(d); }
/** Todos os dias exibidos na grade do mes (de segunda a domingo, incluindo dias dos meses vizinhos). */
export function diasDaGradeDoMes(iso: string): string[] {
  const ini = inicioSemana(inicioMes(iso)), fim = fimSemana(fimMes(iso));
  const dias: string[] = [];
  for (let d = ini; d <= fim; d = addDias(d, 1)) dias.push(d);
  return dias;
}
export function formatarData(iso: string): string { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; }
export function rotuloDia(iso: string): string { return `${DIAS_CURTOS[diaSemanaISO(iso) - 1]}, ${iso.slice(8)}/${iso.slice(5, 7)}`; }
export function rotuloDataLonga(iso: string): string { const d = deISO(iso); return `${DIAS_LONGOS[diaSemanaISO(iso) - 1]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`; }
export function rotuloMes(iso: string): string { const d = deISO(iso); return `${MESES[d.getMonth()]} de ${d.getFullYear()}`; }

export function minutos(hhmm: string): number { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
export function deMinutos(min: number): string { return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`; }
/** Soma minutos a um horario. Retorna null se atravessar a meia-noite. */
export function somarMinutos(hhmm: string, min: number): string | null {
  const t = minutos(hhmm) + min;
  return t >= 24 * 60 ? null : deMinutos(t);
}
export const hhmm = (valor: string | null | undefined) => (valor ? valor.slice(0, 5) : '');

/** "80,50", "80.50", "R$ 1.250,90" ou "1.250" (milhar, padrao brasileiro) -> numero. Retorna NaN se invalido. */
export function lerValor(texto: string): number {
  let t = texto.trim().replace(/^R\$\s*/, '').replace(/\s/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return t === '' ? NaN : Number(t);
}
export const valorParaCampo = (n: number) => n.toFixed(2).replace('.', ',');
