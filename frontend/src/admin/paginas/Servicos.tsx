import { useState, type FormEvent } from 'react';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { lerValor, valorParaCampo } from '../../lib/datas';
import { formatDuracao, formatPreco } from '../../lib/format';
import { ApiError, adminApi } from '../../services/admin';
import type { ServicoAdmin, ServicoEnvio } from '../../services/types';
import { Alerta, Campo, CampoImagem, Modal, mensagemDeErro, useConfirmar, useToast } from '../ui';

function ServicoForm({ inicial, onSalvo, onFechar }: { inicial: ServicoAdmin | null; onSalvo: () => void; onFechar: () => void }) {
  const notificar = useToast();
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [preco, setPreco] = useState(inicial ? valorParaCampo(inicial.preco) : '');
  const [duracao, setDuracao] = useState(inicial ? String(inicial.duracaoMinutos) : '60');
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true);
  const [imagem, setImagem] = useState<string | null>(inicial?.imagemUrl ?? null);
  const [erros, setErros] = useState<Partial<Record<'nome' | 'preco' | 'duracao', string>>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: FormEvent) {
    e.preventDefault(); setGeral(null);
    const novos: typeof erros = {};
    const p = lerValor(preco), d = Number(duracao);
    if (!nome.trim()) novos.nome = 'Informe o nome do serviço.';
    if (Number.isNaN(p) || p < 0 || p > 99999.99) novos.preco = 'Informe um preço válido, por exemplo 80,00.';
    if (!Number.isInteger(d) || d < 5 || d > 720) novos.duracao = 'A duração deve ser de 5 a 720 minutos.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    const corpo: ServicoEnvio = { nome: nome.trim(), descricao: descricao.trim() || null, imagemUrl: imagem, preco: p, duracaoMinutos: d, ativo };
    setEnviando(true);
    try {
      if (inicial) await adminApi.atualizarServico(inicial.id, corpo); else await adminApi.criarServico(corpo);
      notificar(inicial ? 'Serviço atualizado.' : 'Serviço cadastrado.'); onSalvo();
    } catch (err) {
      setGeral(mensagemDeErro(err));
      if (err instanceof ApiError && err.campos) setErros({ nome: err.campos.nome, preco: err.campos.preco, duracao: err.campos.duracaoMinutos });
    } finally { setEnviando(false); }
  }

  return (
    <Modal titulo={inicial ? 'Editar serviço' : 'Novo serviço'} onFechar={onFechar} largo>
      <form className="formulario" onSubmit={salvar} noValidate>
        <Alerta texto={geral} />
        <div className="formulario-grade">
          <Campo rotulo="Nome" erro={erros.nome}>{(id, d) => <input id={id} aria-describedby={d} value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erros.nome} />}</Campo>
          <Campo rotulo="Preço (R$)" erro={erros.preco}>{(id, d) => <input id={id} aria-describedby={d} inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} aria-invalid={!!erros.preco} />}</Campo>
          <Campo rotulo="Duração (minutos)" erro={erros.duracao}>{(id, d) => <input id={id} aria-describedby={d} type="number" min={5} max={720} step={5} value={duracao} onChange={(e) => setDuracao(e.target.value)} aria-invalid={!!erros.duracao} />}</Campo>
          <div className="campo campo-check"><label><input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Serviço ativo (aparece no site e nos novos agendamentos)</label></div>
          <div className="span-2"><Campo rotulo="Descrição">{(id) => <textarea id={id} rows={3} maxLength={2000} value={descricao} onChange={(e) => setDescricao(e.target.value)} />}</Campo></div>
          <div className="span-2"><CampoImagem rotulo="Foto do serviço" valor={imagem} onMudar={setImagem} /></div>
        </div>
        <div className="modal-acoes">
          <button type="button" className="btn btn-contorno" onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Servicos() {
  usePageTitle('Serviços');
  const notificar = useToast();
  const confirmar = useConfirmar();
  const { data, loading, error, reload } = useFetch(adminApi.servicos);
  const [edicao, setEdicao] = useState<ServicoAdmin | 'novo' | null>(null);

  async function alternar(s: ServicoAdmin) {
    try {
      await adminApi.atualizarServico(s.id, { nome: s.nome, descricao: s.descricao, imagemUrl: s.imagemUrl, preco: s.preco, duracaoMinutos: s.duracaoMinutos, ativo: !s.ativo });
      notificar(s.ativo ? 'Serviço desativado: some do site e dos novos agendamentos.' : 'Serviço ativado.');
    } catch (e) { notificar(mensagemDeErro(e), 'erro'); }
    reload();
  }
  async function excluir(s: ServicoAdmin) {
    if (!(await confirmar({ titulo: 'Excluir este serviço?', texto: `"${s.nome}" será removido. Se já houver atendimentos com ele, desative em vez de excluir.`, confirmar: 'Excluir', perigo: true }))) return;
    try { await adminApi.excluirServico(s.id); notificar('Serviço excluído.'); } catch (e) { notificar(mensagemDeErro(e), 'erro'); }
    reload();
  }

  return (
    <>
      <header className="admin-topo">
        <div><h1>Serviços</h1><p className="texto-suave">As alterações aparecem automaticamente no site.</p></div>
        <button type="button" className="btn btn-principal" onClick={() => setEdicao('novo')}>Novo serviço</button>
      </header>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && data.length === 0 && <Vazio titulo="Nenhum serviço cadastrado.">Cadastre o primeiro para poder agendar atendimentos.</Vazio>}
      {data && data.length > 0 && (
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="sr-only">Lista de serviços</caption>
            <thead><tr><th>Serviço</th><th>Preço</th><th>Duração</th><th>Situação</th><th><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id} className={s.ativo ? undefined : 'linha-cancelada'}>
                  <td><strong>{s.nome}</strong>{s.descricao && <small className="texto-suave obs">{s.descricao}</small>}</td>
                  <td>{formatPreco(s.preco)}</td><td>{formatDuracao(s.duracaoMinutos)}</td>
                  <td><span className={`selo ${s.ativo ? 'selo-confirmado' : 'selo-cancelado'}`}>{s.ativo ? 'Ativo' : 'Desativado'}</span></td>
                  <td className="acoes">
                    <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => setEdicao(s)} aria-label={`Editar ${s.nome}`}>Editar</button>
                    <button type="button" className="btn btn-texto btn-pequeno" onClick={() => void alternar(s)} aria-label={`${s.ativo ? 'Desativar' : 'Ativar'} ${s.nome}`}>{s.ativo ? 'Desativar' : 'Ativar'}</button>
                    <button type="button" className="btn btn-texto btn-pequeno btn-texto-perigo" onClick={() => void excluir(s)} aria-label={`Excluir ${s.nome}`}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edicao && <ServicoForm inicial={edicao === 'novo' ? null : edicao} onFechar={() => setEdicao(null)} onSalvo={() => { setEdicao(null); reload(); }} />}
    </>
  );
}
