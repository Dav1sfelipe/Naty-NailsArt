import { useEffect, useState, type FormEvent } from 'react';
import { useFetch } from '../hooks/useFetch';
import { hojeISO, lerValor, somarMinutos, valorParaCampo } from '../lib/datas';
import { formatDuracao, formatPreco } from '../lib/format';
import { ApiError, adminApi } from '../services/admin';
import { STATUS_LISTA, STATUS_ROTULO, type Agendamento, type HorariosLivres, type StatusAgendamento } from '../services/types';
import { Alerta, Campo, Modal, mensagemDeErro, useToast } from './ui';

interface Props {
  inicial?: Agendamento | null;
  presetData?: string;
  presetHora?: string;
  onSalvo: () => void;
  onFechar: () => void;
}
type Erros = Partial<Record<'cliente' | 'servico' | 'data' | 'hora' | 'valor' | 'observacoes', string>>;

/** Cadastro/edicao manual de agendamento. O horario de termino e calculado (nao digitado); o backend valida tudo de novo. */
export function AgendamentoForm({ inicial, presetData, presetHora, onSalvo, onFechar }: Props) {
  const notificar = useToast();
  const servicos = useFetch(adminApi.servicos);
  const clientes = useFetch(() => adminApi.clientes());

  const [clienteNome, setClienteNome] = useState(inicial?.clienteNome ?? '');
  const [servicoId, setServicoId] = useState(inicial ? String(inicial.servicoId) : '');
  const [data, setData] = useState(inicial?.data ?? presetData ?? hojeISO());
  const [hora, setHora] = useState(inicial?.horaInicio ?? presetHora ?? '');
  const [valor, setValor] = useState(inicial ? valorParaCampo(inicial.valor) : '');
  const [valorTocado, setValorTocado] = useState(!!inicial);
  const [obs, setObs] = useState(inicial?.observacoes ?? '');
  const [status, setStatus] = useState<StatusAgendamento>(inicial?.status ?? 'PENDENTE');
  const [livres, setLivres] = useState<HorariosLivres | null>(null);
  const [carregandoLivres, setCarregandoLivres] = useState(false);
  const [avisoHora, setAvisoHora] = useState<string | null>(null);
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const disponiveis = (servicos.data ?? []).filter((s) => s.ativo || s.id === inicial?.servicoId);
  const servico = disponiveis.find((s) => String(s.id) === servicoId);
  const fim = hora && servico ? somarMinutos(hora, servico.duracaoMinutos) : null;

  // preco do servico como valor padrao (ate a profissional editar o campo)
  useEffect(() => {
    if (servico && !valorTocado) setValor(valorParaCampo(servico.preco));
  }, [servico, valorTocado]);

  // horarios livres para a data + servico (considera expediente, intervalo, bloqueios e outros atendimentos)
  useEffect(() => {
    if (!servicoId || !data) { setLivres(null); return; }
    let vivo = true;
    setCarregandoLivres(true);
    adminApi.horariosLivres(data, Number(servicoId), inicial?.id)
      .then((r) => {
        if (!vivo) return;
        setLivres(r);
        setHora((h) => {
          if (h && !r.inicios.includes(h)) { setAvisoHora(`O horário ${h} não está livre para este serviço. Escolha outro.`); return ''; }
          return h;
        });
      })
      .catch((e) => { if (vivo) { setLivres(null); setErroGeral(mensagemDeErro(e)); } })
      .finally(() => { if (vivo) setCarregandoLivres(false); });
    return () => { vivo = false; };
  }, [servicoId, data, inicial?.id]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErroGeral(null);
    const novos: Erros = {};
    if (!clienteNome.trim()) novos.cliente = 'Informe o nome da cliente.';
    if (!servicoId) novos.servico = 'Escolha o serviço.';
    if (!data) novos.data = 'Informe a data.';
    if (!hora) novos.hora = 'Escolha o horário.';
    let valorNum: number | null = null;
    if (valor.trim()) {
      valorNum = lerValor(valor);
      if (Number.isNaN(valorNum) || valorNum < 0) novos.valor = 'Informe um valor válido, por exemplo 80,00.';
    }
    setErros(novos);
    if (Object.keys(novos).length) return;

    const corpo = { clienteNome: clienteNome.trim(), servicoId: Number(servicoId), data, horaInicio: hora, valor: valorNum, observacoes: obs.trim() || null, status };
    setEnviando(true);
    try {
      if (inicial) await adminApi.atualizarAgendamento(inicial.id, corpo);
      else await adminApi.criarAgendamento(corpo);
      notificar(inicial ? 'Agendamento atualizado.' : 'Agendamento cadastrado.');
      onSalvo();
    } catch (err) {
      setErroGeral(mensagemDeErro(err));
      if (err instanceof ApiError && err.campos) {
        const c = err.campos;
        setErros({ cliente: c.clienteNome, servico: c.servicoId, data: c.data, hora: c.horaInicio, valor: c.valor, observacoes: c.observacoes });
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={inicial ? 'Editar agendamento' : 'Novo agendamento'} onFechar={onFechar} largo>
      <form className="formulario" onSubmit={salvar} noValidate>
        <Alerta texto={erroGeral} />
        <div className="formulario-grade">
          <Campo rotulo="Cliente" erro={erros.cliente} dica="Digite o nome; se a cliente já existir, ela é reaproveitada.">
            {(id, d) => (
              <>
                <input id={id} aria-describedby={d} list={`${id}-lista`} value={clienteNome} maxLength={120} autoComplete="off"
                       onChange={(e) => setClienteNome(e.target.value)} aria-invalid={!!erros.cliente} />
                <datalist id={`${id}-lista`}>{(clientes.data ?? []).map((c) => <option key={c.id} value={c.nome} />)}</datalist>
              </>
            )}
          </Campo>
          <Campo rotulo="Serviço" erro={erros.servico}>
            {(id, d) => (
              <select id={id} aria-describedby={d} value={servicoId} aria-invalid={!!erros.servico}
                      onChange={(e) => { setServicoId(e.target.value); setErros((x) => ({ ...x, servico: undefined })); }}>
                <option value="">{servicos.loading ? 'Carregando…' : 'Escolha o serviço'}</option>
                {disponiveis.map((s) => <option key={s.id} value={s.id}>{s.nome} — {formatPreco(s.preco)} · {formatDuracao(s.duracaoMinutos)}{s.ativo ? '' : ' (desativado)'}</option>)}
              </select>
            )}
          </Campo>
          <Campo rotulo="Data" erro={erros.data}>
            {(id, d) => <input id={id} aria-describedby={d} type="date" value={data} onChange={(e) => { setData(e.target.value); setAvisoHora(null); }} aria-invalid={!!erros.data} />}
          </Campo>
          <Campo rotulo="Horário de início" erro={erros.hora} dica={livres && !livres.atende ? undefined : carregandoLivres ? 'Buscando horários livres…' : !servicoId ? 'Escolha o serviço para ver os horários livres.' : undefined}>
            {(id, d) => (
              <select id={id} aria-describedby={d} value={hora} disabled={!servicoId || carregandoLivres || (livres !== null && livres.inicios.length === 0)}
                      onChange={(e) => { setHora(e.target.value); setAvisoHora(null); }} aria-invalid={!!erros.hora}>
                <option value="">Escolha o horário</option>
                {(livres?.inicios ?? []).map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            )}
          </Campo>
          {livres && !livres.atende && <p className="campo-erro span-2" role="status">Não há atendimento neste dia da semana.</p>}
          {livres && livres.atende && livres.inicios.length === 0 && <p className="campo-erro span-2" role="status">Não há horários livres neste dia para este serviço.</p>}
          {avisoHora && <p className="campo-erro span-2" role="status">{avisoHora}</p>}
          <div className="campo">
            <span className="campo-rotulo">Horário de término</span>
            <output className="saida" aria-live="polite">{fim ?? '—'}</output>
            <small className="campo-dica">Calculado pela duração do serviço{servico ? ` (${formatDuracao(servico.duracaoMinutos)})` : ''}.</small>
          </div>
          <Campo rotulo="Valor (R$)" erro={erros.valor} dica="Já vem com o preço do serviço; altere se precisar.">
            {(id, d) => <input id={id} aria-describedby={d} inputMode="decimal" value={valor} onChange={(e) => { setValor(e.target.value); setValorTocado(true); }} aria-invalid={!!erros.valor} />}
          </Campo>
          <Campo rotulo="Status">
            {(id) => (
              <select id={id} value={status} onChange={(e) => setStatus(e.target.value as StatusAgendamento)}>
                {STATUS_LISTA.map((s) => <option key={s} value={s}>{STATUS_ROTULO[s]}</option>)}
              </select>
            )}
          </Campo>
          <div className="span-2">
            <Campo rotulo="Observações (opcional)" erro={erros.observacoes}>
              {(id, d) => <textarea id={id} aria-describedby={d} rows={3} maxLength={2000} value={obs} onChange={(e) => setObs(e.target.value)} />}
            </Campo>
          </div>
        </div>
        <div className="modal-acoes">
          <button type="button" className="btn btn-contorno" onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
