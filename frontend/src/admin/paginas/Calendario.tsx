import { useState } from 'react';
import { Carregando, ErroCarregamento } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { DIAS_CURTOS, addDias, addMeses, deMinutos, diaSemanaISO, diasDaGradeDoMes, fimSemana, formatarData, hojeISO, inicioSemana, minutos, rotuloDataLonga, rotuloDia, rotuloMes } from '../../lib/datas';
import { faixasFechadas, gradeDosHorarios, tocaFaixa } from '../../lib/agenda';
import { adminApi } from '../../services/admin';
import { STATUS_LISTA, STATUS_ROTULO, type Agendamento, type Bloqueio, type Horario } from '../../services/types';
import { AgendamentoForm } from '../AgendamentoForm';

type Visao = 'dia' | 'semana' | 'mes';
const PX_POR_MIN = 1.2;
const PASSO = 30;

function intervalo(visao: Visao, cursor: string): { de: string; ate: string; dias: string[] } {
  if (visao === 'dia') return { de: cursor, ate: cursor, dias: [cursor] };
  if (visao === 'semana') { const de = inicioSemana(cursor); return { de, ate: fimSemana(cursor), dias: Array.from({ length: 7 }, (_, i) => addDias(de, i)) }; }
  const dias = diasDaGradeDoMes(cursor);
  return { de: dias[0], ate: dias[dias.length - 1], dias };
}

function GradeTempo({ dias, ags, horarios, bloqueios, onSlot, onAg }: {
  dias: string[]; ags: Agendamento[]; horarios: Horario[]; bloqueios: Bloqueio[]; onSlot: (dia: string, hora: string) => void; onAg: (a: Agendamento) => void;
}) {
  const { ini, fim } = gradeDosHorarios(horarios);
  const altura = (fim - ini) * PX_POR_MIN;
  const hoje = hojeISO();
  const slots: number[] = [];
  for (let m = ini; m < fim; m += PASSO) slots.push(m);
  const horas: number[] = [];
  for (let m = ini; m < fim; m += 60) horas.push(m);

  return (
    <div className="gt-rolagem">
      <div className="gt" style={{ gridTemplateColumns: `56px repeat(${dias.length}, minmax(${dias.length > 1 ? 112 : 240}px, 1fr))` }}>
        <div className="gt-canto" />
        {dias.map((d) => <div key={d} className={`gt-cabecalho ${d === hoje ? 'gt-hoje' : ''}`}>{rotuloDia(d)}</div>)}
        <div className="gt-horas" style={{ height: altura }} aria-hidden="true">
          {horas.map((m) => <span key={m} style={{ top: (m - ini) * PX_POR_MIN }}>{deMinutos(m)}</span>)}
        </div>
        {dias.map((d) => {
          const faixas = faixasFechadas(d, horarios, bloqueios, ini, fim);
          return (
            <div key={d} className="gt-coluna" style={{ height: altura }} data-dia={d}>
              {slots.map((m) => {
                const fechado = tocaFaixa(faixas, m, m + PASSO);
                return (
                  <button key={m} type="button" className="gt-slot" style={{ top: (m - ini) * PX_POR_MIN, height: PASSO * PX_POR_MIN }} disabled={!!fechado}
                          aria-label={fechado ? `${rotuloDia(d)}, ${deMinutos(m)}: ${fechado.rotulo}` : `Novo agendamento em ${rotuloDia(d)} às ${deMinutos(m)}`}
                          onClick={() => onSlot(d, deMinutos(m))} />
                );
              })}
              {faixas.map((f, i) => (
                <div key={i} className="gt-faixa" style={{ top: (f.de - ini) * PX_POR_MIN, height: (f.ate - f.de) * PX_POR_MIN }} title={f.rotulo}>
                  {(f.ate - f.de) * PX_POR_MIN >= 28 && <span>{f.rotulo}</span>}
                </div>
              ))}
              {ags.filter((a) => a.data === d).map((a) => {
                const topo = (minutos(a.horaInicio) - ini) * PX_POR_MIN, alt = (minutos(a.horaFim) - minutos(a.horaInicio)) * PX_POR_MIN;
                return (
                  <button key={a.id} type="button" className={`gt-ag gt-${a.status.toLowerCase()}`} style={{ top: topo, height: Math.max(alt - 2, 22) }} onClick={() => onAg(a)}
                          aria-label={`${a.clienteNome}, ${a.servicoNome}, ${a.horaInicio} às ${a.horaFim}, ${STATUS_ROTULO[a.status]}`}>
                    <strong>{a.clienteNome}</strong>
                    <span>{a.servicoNome}</span>
                    <span>{a.horaInicio}–{a.horaFim}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GradeMes({ cursor, dias, ags, horarios, onDia }: { cursor: string; dias: string[]; ags: Agendamento[]; horarios: Horario[]; onDia: (d: string) => void }) {
  const hoje = hojeISO();
  return (
    <div className="mes" role="grid" aria-label={rotuloMes(cursor)}>
      {DIAS_CURTOS.map((d) => <div key={d} className="mes-cab" role="columnheader">{d}</div>)}
      {dias.map((d) => {
        const doDia = ags.filter((a) => a.data === d);
        const atende = horarios.find((h) => h.diaSemana === diaSemanaISO(d))?.ativo;
        return (
          <button key={d} type="button" role="gridcell" className={`mes-dia ${d.slice(0, 7) !== cursor.slice(0, 7) ? 'fora' : ''} ${atende ? '' : 'sem-atendimento'} ${d === hoje ? 'hoje' : ''}`}
                  onClick={() => onDia(d)} aria-label={`${formatarData(d)}: ${doDia.length === 0 ? 'sem agendamentos' : `${doDia.length} ${doDia.length === 1 ? 'agendamento' : 'agendamentos'}`}`}>
            <span className="mes-num">{Number(d.slice(8))}</span>
            {doDia.slice(0, 3).map((a) => <span key={a.id} className={`pilula gt-${a.status.toLowerCase()}`}>{a.horaInicio} {a.clienteNome}</span>)}
            {doDia.length > 3 && <span className="mes-mais">+{doDia.length - 3} mais</span>}
          </button>
        );
      })}
    </div>
  );
}

export default function Calendario() {
  usePageTitle('Calendário');
  const [visao, setVisao] = useState<Visao>('semana');
  const [cursor, setCursor] = useState(hojeISO());
  const [cancelados, setCancelados] = useState(false);
  const [modal, setModal] = useState<{ ag?: Agendamento; data?: string; hora?: string } | null>(null);
  const { de, ate, dias } = intervalo(visao, cursor);
  const { data, loading, error, reload } = useFetch(
    () => Promise.all([adminApi.agendamentos({ de, ate }), adminApi.bloqueios(de, ate), adminApi.horarios()]),
    [de, ate],
  );

  const passo = visao === 'dia' ? 1 : visao === 'semana' ? 7 : 0;
  const mover = (n: number) => setCursor((c) => (visao === 'mes' ? addMeses(c, n) : addDias(c, n * passo)));
  const titulo = visao === 'dia' ? rotuloDataLonga(cursor) : visao === 'semana' ? `${formatarData(de)} a ${formatarData(ate)}` : rotuloMes(cursor);
  const [ags, bloqueios, horarios] = data ?? [[], [], []];
  const visiveis = ags.filter((a) => cancelados || a.status !== 'CANCELADO');

  return (
    <>
      <header className="admin-topo">
        <div><h1>Calendário</h1><p className="texto-suave">Clique num horário livre para cadastrar um atendimento.</p></div>
        <button type="button" className="btn btn-principal" onClick={() => setModal({ data: cursor })}>Novo agendamento</button>
      </header>

      <div className="cal-barra">
        <div className="cal-nav" role="group" aria-label="Navegação">
          <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => mover(-1)} aria-label="Período anterior">‹</button>
          <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => setCursor(hojeISO())}>Hoje</button>
          <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => mover(1)} aria-label="Próximo período">›</button>
          <h2 className="cal-titulo" aria-live="polite">{titulo}</h2>
        </div>
        <div className="filtros" role="group" aria-label="Visualização">
          {(['dia', 'semana', 'mes'] as Visao[]).map((v) => (
            <button key={v} type="button" className="filtro" aria-pressed={visao === v} onClick={() => setVisao(v)}>{v === 'mes' ? 'Mês' : v === 'dia' ? 'Dia' : 'Semana'}</button>
          ))}
        </div>
      </div>

      <div className="cal-legenda">
        {STATUS_LISTA.filter((s) => s !== 'CANCELADO' || cancelados).map((s) => <span key={s} className="legenda-item"><i className={`legenda-cor gt-${s.toLowerCase()}`} />{STATUS_ROTULO[s]}</span>)}
        <span className="legenda-item"><i className="legenda-cor legenda-fechado" />Fechado / bloqueado</span>
        <label className="legenda-item"><input type="checkbox" checked={cancelados} onChange={(e) => setCancelados(e.target.checked)} /> Mostrar cancelados</label>
      </div>

      {loading && <Carregando texto="Carregando agenda…" />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && visao !== 'mes' && <GradeTempo dias={dias} ags={visiveis} horarios={horarios} bloqueios={bloqueios} onSlot={(d, h) => setModal({ data: d, hora: h })} onAg={(a) => setModal({ ag: a })} />}
      {data && visao === 'mes' && <GradeMes cursor={cursor} dias={dias} ags={visiveis} horarios={horarios} onDia={(d) => { setCursor(d); setVisao('dia'); }} />}

      {modal && <AgendamentoForm inicial={modal.ag ?? null} presetData={modal.data} presetHora={modal.hora} onFechar={() => setModal(null)} onSalvo={() => { setModal(null); reload(); }} />}
    </>
  );
}
