import { useEffect, useState, type FormEvent } from 'react';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { DIAS_LONGOS, formatarData, hojeISO, minutos } from '../../lib/datas';
import { adminApi } from '../../services/admin';
import { TIPO_BLOQUEIO_ROTULO, type Horario, type TipoBloqueio } from '../../services/types';
import { Alerta, Campo, mensagemDeErro, useConfirmar, useToast } from '../ui';

/** Confere o mesmo que o backend (que valida de novo): retorna a primeira mensagem de erro ou null. */
export function validarHorarios(dias: Horario[]): string | null {
  for (const d of dias) {
    if (!d.ativo) continue;
    const nome = DIAS_LONGOS[d.diaSemana - 1];
    if (!d.abertura || !d.fechamento) return `${nome}: informe abertura e encerramento.`;
    if (minutos(d.fechamento) <= minutos(d.abertura)) return `${nome}: o encerramento deve ser depois da abertura.`;
    if (!!d.intervaloInicio !== !!d.intervaloFim) return `${nome}: informe o início e o fim do intervalo.`;
    if (d.intervaloInicio && d.intervaloFim && (minutos(d.intervaloFim) <= minutos(d.intervaloInicio) || minutos(d.intervaloInicio) < minutos(d.abertura) || minutos(d.intervaloFim) > minutos(d.fechamento))) {
      return `${nome}: o intervalo deve estar dentro do horário de funcionamento.`;
    }
  }
  return null;
}

function Expediente() {
  const notificar = useToast();
  const { data, loading, error, reload } = useFetch(adminApi.horarios);
  const [dias, setDias] = useState<Horario[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { if (data) setDias(data); }, [data]);

  const mudar = (n: number, parte: Partial<Horario>) => setDias((l) => l.map((d) => (d.diaSemana === n ? { ...d, ...parte } : d)));
  const hora = (v: string) => (v === '' ? null : v);

  async function salvar() {
    const problema = validarHorarios(dias);
    setErro(problema);
    if (problema) return;
    setSalvando(true);
    try { setDias(await adminApi.salvarHorarios(dias)); notificar('Horários de funcionamento salvos.'); }
    catch (e) { setErro(mensagemDeErro(e)); }
    finally { setSalvando(false); }
  }

  return (
    <section className="painel" aria-labelledby="expediente">
      <h2 id="expediente">Dias e horários de atendimento</h2>
      <p className="texto-suave">Os agendamentos só podem ser cadastrados dentro destes horários e fora do intervalo.</p>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && (
        <>
          <Alerta texto={erro} />
          <div className="tabela-rolagem">
            <table className="tabela tabela-horarios">
              <thead><tr><th>Dia</th><th>Atende</th><th>Abertura</th><th>Encerramento</th><th>Intervalo (início)</th><th>Intervalo (fim)</th></tr></thead>
              <tbody>
                {dias.map((d) => {
                  const nome = DIAS_LONGOS[d.diaSemana - 1];
                  return (
                    <tr key={d.diaSemana} className={d.ativo ? undefined : 'linha-cancelada'}>
                      <th scope="row">{nome}</th>
                      <td><input type="checkbox" checked={d.ativo} aria-label={`Atende ${nome}`} onChange={(e) => mudar(d.diaSemana, e.target.checked ? { ativo: true, abertura: d.abertura ?? '09:00', fechamento: d.fechamento ?? '18:00' } : { ativo: false })} /></td>
                      <td><input type="time" aria-label={`Abertura ${nome}`} disabled={!d.ativo} value={d.abertura ?? ''} onChange={(e) => mudar(d.diaSemana, { abertura: hora(e.target.value) })} /></td>
                      <td><input type="time" aria-label={`Encerramento ${nome}`} disabled={!d.ativo} value={d.fechamento ?? ''} onChange={(e) => mudar(d.diaSemana, { fechamento: hora(e.target.value) })} /></td>
                      <td><input type="time" aria-label={`Início do intervalo ${nome}`} disabled={!d.ativo} value={d.intervaloInicio ?? ''} onChange={(e) => mudar(d.diaSemana, { intervaloInicio: hora(e.target.value) })} /></td>
                      <td><input type="time" aria-label={`Fim do intervalo ${nome}`} disabled={!d.ativo} value={d.intervaloFim ?? ''} onChange={(e) => mudar(d.diaSemana, { intervaloFim: hora(e.target.value) })} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p><button type="button" className="btn btn-principal" onClick={() => void salvar()} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar horários'}</button></p>
        </>
      )}
    </section>
  );
}

function Bloqueios() {
  const notificar = useToast();
  const confirmar = useConfirmar();
  const { data, loading, error, reload } = useFetch(() => adminApi.bloqueios(hojeISO()));
  const [tipo, setTipo] = useState<TipoBloqueio>('FOLGA');
  const [ini, setIni] = useState(hojeISO());
  const [fim, setFim] = useState(hojeISO());
  const [hi, setHi] = useState('');
  const [hf, setHf] = useState('');
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function criar(e: FormEvent) {
    e.preventDefault(); setErro(null);
    if (!ini || !fim) { setErro('Informe as datas.'); return; }
    if (fim < ini) { setErro('A data final não pode ser anterior à inicial.'); return; }
    if (!!hi !== !!hf) { setErro('Informe o horário inicial e o final, ou deixe ambos vazios para bloquear o dia inteiro.'); return; }
    if (hi && hf && minutos(hf) <= minutos(hi)) { setErro('O horário final deve ser depois do inicial.'); return; }
    setEnviando(true);
    try {
      await adminApi.criarBloqueio({ tipo, dataInicio: ini, dataFim: fim, horaInicio: hi || null, horaFim: hf || null, motivo: motivo.trim() || null });
      notificar('Bloqueio cadastrado. Esse período não aceita novos agendamentos.');
      setMotivo(''); setHi(''); setHf(''); reload();
    } catch (err) { setErro(mensagemDeErro(err)); } finally { setEnviando(false); }
  }
  async function remover(id: number, rotulo: string) {
    if (!(await confirmar({ titulo: 'Remover este bloqueio?', texto: `${rotulo}. O período volta a aceitar agendamentos.`, confirmar: 'Remover', perigo: true }))) return;
    try { await adminApi.removerBloqueio(id); notificar('Bloqueio removido.'); } catch (e) { notificar(mensagemDeErro(e), 'erro'); }
    reload();
  }

  return (
    <section className="painel" aria-labelledby="bloqueios">
      <h2 id="bloqueios">Folgas, férias e bloqueios</h2>
      <p className="texto-suave">Bloqueie datas inteiras ou só um intervalo de horas. Não é possível bloquear um período que já tenha atendimentos: cancele ou remarque antes.</p>
      <form className="formulario" onSubmit={criar} noValidate>
        <Alerta texto={erro} />
        <div className="formulario-grade formulario-grade-4">
          <Campo rotulo="Tipo">{(id) => <select id={id} value={tipo} onChange={(e) => setTipo(e.target.value as TipoBloqueio)}>{(Object.keys(TIPO_BLOQUEIO_ROTULO) as TipoBloqueio[]).map((t) => <option key={t} value={t}>{TIPO_BLOQUEIO_ROTULO[t]}</option>)}</select>}</Campo>
          <Campo rotulo="Data inicial">{(id) => <input id={id} type="date" value={ini} onChange={(e) => { setIni(e.target.value); if (fim < e.target.value) setFim(e.target.value); }} />}</Campo>
          <Campo rotulo="Data final">{(id) => <input id={id} type="date" value={fim} min={ini} onChange={(e) => setFim(e.target.value)} />}</Campo>
          <Campo rotulo="Motivo (opcional)">{(id) => <input id={id} value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} />}</Campo>
          <Campo rotulo="Hora inicial (opcional)" dica="Vazio = dia inteiro">{(id, d) => <input id={id} aria-describedby={d} type="time" value={hi} onChange={(e) => setHi(e.target.value)} />}</Campo>
          <Campo rotulo="Hora final (opcional)">{(id) => <input id={id} type="time" value={hf} onChange={(e) => setHf(e.target.value)} />}</Campo>
        </div>
        <p><button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? 'Salvando…' : 'Adicionar bloqueio'}</button></p>
      </form>

      <h3>Próximos bloqueios</h3>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && data.length === 0 && <Vazio titulo="Nenhum bloqueio cadastrado." />}
      {data && data.length > 0 && (
        <ul className="lista-bloqueios lista-limpa">
          {data.map((b) => {
            const periodo = b.dataInicio === b.dataFim ? formatarData(b.dataInicio) : `${formatarData(b.dataInicio)} a ${formatarData(b.dataFim)}`;
            const horas = b.horaInicio && b.horaFim ? ` · ${b.horaInicio} às ${b.horaFim}` : ' · dia inteiro';
            const rotulo = `${TIPO_BLOQUEIO_ROTULO[b.tipo]}, ${periodo}`;
            return (
              <li key={b.id}>
                <span><strong>{TIPO_BLOQUEIO_ROTULO[b.tipo]}</strong> · {periodo}{horas}{b.motivo ? ` · ${b.motivo}` : ''}</span>
                <button type="button" className="btn btn-texto btn-pequeno btn-texto-perigo" onClick={() => void remover(b.id, rotulo)} aria-label={`Remover bloqueio: ${rotulo}`}>Remover</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Horarios() {
  usePageTitle('Horários');
  return (
    <>
      <header className="admin-topo"><div><h1>Horários de funcionamento</h1><p className="texto-suave">Defina quando você atende e bloqueie folgas e férias.</p></div></header>
      <Expediente />
      <Bloqueios />
    </>
  );
}
