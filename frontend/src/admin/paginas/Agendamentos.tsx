import { useState } from 'react';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { addDias, formatarData, hojeISO } from '../../lib/datas';
import { formatPreco } from '../../lib/format';
import { adminApi } from '../../services/admin';
import { STATUS_LISTA, STATUS_ROTULO, type Agendamento, type StatusAgendamento } from '../../services/types';
import { AgendamentoForm } from '../AgendamentoForm';
import { StatusBadge, mensagemDeErro, useConfirmar, useToast } from '../ui';

interface Filtro { de: string; ate: string; status: StatusAgendamento | '' }
const PRESETS: { id: string; rotulo: string; f: () => Pick<Filtro, 'de' | 'ate'> }[] = [
  { id: 'proximos', rotulo: 'Próximos', f: () => ({ de: hojeISO(), ate: '' }) },
  { id: 'hoje', rotulo: 'Hoje', f: () => ({ de: hojeISO(), ate: hojeISO() }) },
  { id: 'anteriores', rotulo: 'Anteriores', f: () => ({ de: '', ate: addDias(hojeISO(), -1) }) },
  { id: 'todos', rotulo: 'Todos', f: () => ({ de: '', ate: '' }) },
];

export default function Agendamentos() {
  usePageTitle('Agendamentos');
  const notificar = useToast();
  const confirmar = useConfirmar();
  const [filtro, setFiltro] = useState<Filtro>({ ...PRESETS[0].f(), status: '' });
  const [edicao, setEdicao] = useState<Agendamento | 'novo' | null>(null);
  const { data, loading, error, reload } = useFetch(
    () => adminApi.agendamentos({ de: filtro.de || undefined, ate: filtro.ate || undefined, status: filtro.status }),
    [filtro.de, filtro.ate, filtro.status],
  );
  const anteriores = filtro.de === '' && filtro.ate !== '';
  const lista = data ? (anteriores ? [...data].reverse() : data) : [];
  const total = lista.filter((a) => a.status !== 'CANCELADO').reduce((s, a) => s + a.valor, 0);
  const presetAtivo = PRESETS.find((p) => { const v = p.f(); return v.de === filtro.de && v.ate === filtro.ate; })?.id;

  async function trocarStatus(a: Agendamento, novo: StatusAgendamento) {
    if (novo === a.status) return;
    if (novo === 'CANCELADO' && !(await confirmar({
      titulo: 'Cancelar este agendamento?', texto: `${a.clienteNome}, ${formatarData(a.data)} às ${a.horaInicio}. O horário será liberado e o registro continua no histórico.`,
      confirmar: 'Cancelar agendamento', perigo: true,
    }))) return;
    try {
      await adminApi.mudarStatus(a.id, novo);
      notificar(novo === 'CANCELADO' ? 'Agendamento cancelado. O horário foi liberado.' : `Status alterado para ${STATUS_ROTULO[novo].toLowerCase()}.`);
    } catch (e) {
      notificar(mensagemDeErro(e), 'erro');
    }
    reload();
  }

  return (
    <>
      <header className="admin-topo">
        <div><h1>Agendamentos</h1><p className="texto-suave">Todos os atendimentos são cadastrados por você.</p></div>
        <button type="button" className="btn btn-principal" onClick={() => setEdicao('novo')}>Novo agendamento</button>
      </header>

      <section className="filtros-admin" aria-label="Filtros">
        <div className="filtros" role="group" aria-label="Período">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="filtro" aria-pressed={presetAtivo === p.id} onClick={() => setFiltro((f) => ({ ...f, ...p.f() }))}>{p.rotulo}</button>
          ))}
        </div>
        <div className="filtros-campos">
          <label>De <input type="date" value={filtro.de} onChange={(e) => setFiltro((f) => ({ ...f, de: e.target.value }))} /></label>
          <label>Até <input type="date" value={filtro.ate} onChange={(e) => setFiltro((f) => ({ ...f, ate: e.target.value }))} /></label>
          <label>Status
            <select value={filtro.status} onChange={(e) => setFiltro((f) => ({ ...f, status: e.target.value as StatusAgendamento | '' }))}>
              <option value="">Todos</option>
              {STATUS_LISTA.map((s) => <option key={s} value={s}>{STATUS_ROTULO[s]}</option>)}
            </select>
          </label>
        </div>
      </section>

      {loading && <Carregando texto="Carregando agendamentos…" />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && lista.length === 0 && <Vazio titulo="Nenhum agendamento encontrado.">Ajuste os filtros ou cadastre um novo atendimento.</Vazio>}
      {data && lista.length > 0 && (
        <>
          <div className="tabela-rolagem">
            <table className="tabela">
              <caption className="sr-only">Lista de agendamentos</caption>
              <thead><tr><th>Data</th><th>Horário</th><th>Cliente</th><th>Serviço</th><th>Valor</th><th>Status</th><th><span className="sr-only">Ações</span></th></tr></thead>
              <tbody>
                {lista.map((a) => (
                  <tr key={a.id} className={a.status === 'CANCELADO' ? 'linha-cancelada' : undefined}>
                    <td>{formatarData(a.data)}</td>
                    <td>{a.horaInicio}–{a.horaFim}</td>
                    <td><strong>{a.clienteNome}</strong>{a.observacoes && <small className="texto-suave obs" title={a.observacoes}>{a.observacoes}</small>}</td>
                    <td>{a.servicoNome}</td>
                    <td>{formatPreco(a.valor)}</td>
                    <td>
                      <StatusBadge status={a.status} />
                      <select className="select-status" aria-label={`Alterar status de ${a.clienteNome}, ${formatarData(a.data)} às ${a.horaInicio}`} value={a.status} onChange={(e) => void trocarStatus(a, e.target.value as StatusAgendamento)}>
                        {STATUS_LISTA.map((s) => <option key={s} value={s}>{STATUS_ROTULO[s]}</option>)}
                      </select>
                    </td>
                    <td className="acoes">
                      <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => setEdicao(a)} aria-label={`Editar agendamento de ${a.clienteNome}, ${formatarData(a.data)} às ${a.horaInicio}`}>Editar</button>
                      {a.status !== 'CANCELADO' && (
                        <button type="button" className="btn btn-texto btn-pequeno" onClick={() => void trocarStatus(a, 'CANCELADO')} aria-label={`Cancelar agendamento de ${a.clienteNome}, ${formatarData(a.data)} às ${a.horaInicio}`}>Cancelar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="texto-suave rodape-tabela">{lista.length} {lista.length === 1 ? 'agendamento' : 'agendamentos'} · valor total sem cancelados: <strong>{formatPreco(total)}</strong></p>
        </>
      )}
      {edicao && <AgendamentoForm inicial={edicao === 'novo' ? null : edicao} onFechar={() => setEdicao(null)} onSalvo={() => { setEdicao(null); reload(); }} />}
    </>
  );
}
