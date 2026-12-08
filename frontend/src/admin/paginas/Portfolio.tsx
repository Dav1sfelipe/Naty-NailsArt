import { useState, type FormEvent } from 'react';
import { Carregando, ErroCarregamento, Vazio } from '../../components/Estados';
import { Foto } from '../../components/Foto';
import { useFetch } from '../../hooks/useFetch';
import { usePageTitle } from '../../hooks/usePageTitle';
import { ApiError, adminApi } from '../../services/admin';
import type { PortfolioAdmin } from '../../services/types';
import { Alerta, Campo, CampoImagem, Modal, mensagemDeErro, useConfirmar, useToast } from '../ui';

function PortfolioForm({ inicial, categorias, proximaOrdem, onSalvo, onFechar }: { inicial: PortfolioAdmin | null; categorias: string[]; proximaOrdem: number; onSalvo: () => void; onFechar: () => void }) {
  const notificar = useToast();
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [categoria, setCategoria] = useState(inicial?.categoria ?? '');
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [ordem, setOrdem] = useState(String(inicial?.ordem ?? proximaOrdem));
  const [imagem, setImagem] = useState<string | null>(inicial?.imagemUrl ?? null);
  const [erros, setErros] = useState<Partial<Record<'titulo' | 'categoria' | 'ordem', string>>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: FormEvent) {
    e.preventDefault(); setGeral(null);
    const novos: typeof erros = {};
    const o = Number(ordem);
    if (!titulo.trim()) novos.titulo = 'Informe o título.';
    if (!categoria.trim()) novos.categoria = 'Informe a categoria.';
    if (!Number.isInteger(o) || o < 0) novos.ordem = 'Use um número inteiro maior ou igual a zero.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    const corpo = { titulo: titulo.trim(), categoria: categoria.trim(), descricao: descricao.trim() || null, imagemUrl: imagem, ordem: o };
    setEnviando(true);
    try {
      if (inicial) await adminApi.atualizarPortfolio(inicial.id, corpo); else await adminApi.criarPortfolio(corpo);
      notificar(inicial ? 'Trabalho atualizado.' : 'Trabalho adicionado ao portfólio.'); onSalvo();
    } catch (err) {
      setGeral(mensagemDeErro(err));
      if (err instanceof ApiError && err.campos) setErros({ titulo: err.campos.titulo, categoria: err.campos.categoria, ordem: err.campos.ordem });
    } finally { setEnviando(false); }
  }

  return (
    <Modal titulo={inicial ? 'Editar trabalho' : 'Novo trabalho'} onFechar={onFechar} largo>
      <form className="formulario" onSubmit={salvar} noValidate>
        <Alerta texto={geral} />
        <div className="formulario-grade">
          <Campo rotulo="Título" erro={erros.titulo}>{(id, d) => <input id={id} aria-describedby={d} value={titulo} maxLength={120} onChange={(e) => setTitulo(e.target.value)} aria-invalid={!!erros.titulo} />}</Campo>
          <Campo rotulo="Categoria" erro={erros.categoria} dica="Escolha uma existente ou digite uma nova.">
            {(id, d) => (<><input id={id} aria-describedby={d} list={`${id}-cats`} value={categoria} maxLength={80} onChange={(e) => setCategoria(e.target.value)} aria-invalid={!!erros.categoria} />
              <datalist id={`${id}-cats`}>{categorias.map((c) => <option key={c} value={c} />)}</datalist></>)}
          </Campo>
          <Campo rotulo="Ordem de exibição" erro={erros.ordem} dica="Números menores aparecem primeiro.">{(id, d) => <input id={id} aria-describedby={d} type="number" min={0} value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-invalid={!!erros.ordem} />}</Campo>
          <div className="span-2"><Campo rotulo="Descrição">{(id) => <textarea id={id} rows={3} maxLength={2000} value={descricao} onChange={(e) => setDescricao(e.target.value)} />}</Campo></div>
          <div className="span-2"><CampoImagem rotulo="Foto do trabalho" valor={imagem} onMudar={setImagem} /></div>
        </div>
        <div className="modal-acoes">
          <button type="button" className="btn btn-contorno" onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function PortfolioAdminPagina() {
  usePageTitle('Portfólio');
  const notificar = useToast();
  const confirmar = useConfirmar();
  const { data, loading, error, reload } = useFetch(adminApi.portfolio);
  const [edicao, setEdicao] = useState<PortfolioAdmin | 'novo' | null>(null);
  const categorias = Array.from(new Set((data ?? []).map((i) => i.categoria))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const proximaOrdem = (data ?? []).reduce((m, i) => Math.max(m, i.ordem), 0) + 1;

  async function excluir(i: PortfolioAdmin) {
    if (!(await confirmar({ titulo: 'Excluir este trabalho?', texto: `"${i.titulo}" e a foto enviada serão removidos do site. Esta ação não pode ser desfeita.`, confirmar: 'Excluir', perigo: true }))) return;
    try { await adminApi.excluirPortfolio(i.id); notificar('Trabalho excluído.'); } catch (e) { notificar(mensagemDeErro(e), 'erro'); }
    reload();
  }

  return (
    <>
      <header className="admin-topo">
        <div><h1>Portfólio</h1><p className="texto-suave">Fotos dos seus trabalhos, exibidas no site.</p></div>
        <button type="button" className="btn btn-principal" onClick={() => setEdicao('novo')}>Novo trabalho</button>
      </header>
      {loading && <Carregando />}
      {error && <ErroCarregamento mensagem={error} onTentar={reload} />}
      {data && data.length === 0 && <Vazio titulo="Seu portfólio está vazio.">Adicione a primeira foto para começar.</Vazio>}
      {data && data.length > 0 && (
        <ul className="grade-admin-portfolio lista-limpa">
          {data.map((i) => (
            <li key={i.id} className="cartao-admin">
              <Foto src={i.imagemUrl} alt={i.titulo} className="foto-portfolio" />
              <div className="cartao-admin-corpo">
                <strong>{i.titulo}</strong>
                <span className="texto-suave">{i.categoria} · ordem {i.ordem}</span>
                <div className="acoes">
                  <button type="button" className="btn btn-contorno btn-pequeno" onClick={() => setEdicao(i)} aria-label={`Editar ${i.titulo}`}>Editar</button>
                  <button type="button" className="btn btn-texto btn-pequeno btn-texto-perigo" onClick={() => void excluir(i)} aria-label={`Excluir ${i.titulo}`}>Excluir</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {edicao && <PortfolioForm inicial={edicao === 'novo' ? null : edicao} categorias={categorias} proximaOrdem={proximaOrdem} onFechar={() => setEdicao(null)} onSalvo={() => { setEdicao(null); reload(); }} />}
    </>
  );
}
