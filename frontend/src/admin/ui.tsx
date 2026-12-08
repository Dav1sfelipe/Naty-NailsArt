import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Foto } from '../components/Foto';
import { ApiError, TAMANHO_MAX_IMAGEM, TIPOS_IMAGEM, adminApi } from '../services/admin';
import { STATUS_ROTULO, type StatusAgendamento } from '../services/types';

/* ---------- Modal acessivel (Esc fecha, foco preso, foco volta ao botao de origem) ---------- */
const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ titulo, onFechar, children, largo = false }: { titulo: string; onFechar: () => void; children: ReactNode; largo?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const tituloId = useId();
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    const primeiro = ref.current?.querySelector<HTMLElement>('input, select, textarea') ?? ref.current;
    primeiro?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); fechar.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const itens = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCAVEIS));
      if (itens.length === 0) return;
      const a = itens[0], z = itens[itens.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', aoTeclar);
    document.body.classList.add('modal-aberto');
    return () => { document.removeEventListener('keydown', aoTeclar); document.body.classList.remove('modal-aberto'); anterior?.focus?.(); };
  }, []);

  return createPortal(
    <div className="modal-fundo" onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className={`modal ${largo ? 'modal-largo' : ''}`} role="dialog" aria-modal="true" aria-labelledby={tituloId} ref={ref} tabIndex={-1}>
        <header className="modal-topo">
          <h2 id={tituloId}>{titulo}</h2>
          <button type="button" className="modal-x" onClick={onFechar} aria-label="Fechar">×</button>
        </header>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Confirmacao antes de acoes destrutivas ---------- */
interface OpcoesConfirmar { titulo: string; texto?: string; confirmar?: string; perigo?: boolean }
const ConfirmCtx = createContext<(o: OpcoesConfirmar) => Promise<boolean>>(async () => false);
export const useConfirmar = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<{ o: OpcoesConfirmar; resolver: (v: boolean) => void } | null>(null);
  const confirmar = useCallback((o: OpcoesConfirmar) => new Promise<boolean>((resolver) => setEstado({ o, resolver })), []);
  const responder = (v: boolean) => { estado?.resolver(v); setEstado(null); };
  return (
    <ConfirmCtx.Provider value={confirmar}>
      {children}
      {estado && (
        <Modal titulo={estado.o.titulo} onFechar={() => responder(false)}>
          {estado.o.texto && <p>{estado.o.texto}</p>}
          <div className="modal-acoes">
            <button type="button" className="btn btn-contorno" onClick={() => responder(false)}>Voltar</button>
            <button type="button" className={`btn ${estado.o.perigo ? 'btn-perigo' : 'btn-principal'}`} onClick={() => responder(true)}>{estado.o.confirmar ?? 'Confirmar'}</button>
          </div>
        </Modal>
      )}
    </ConfirmCtx.Provider>
  );
}

/* ---------- Avisos (toasts) ---------- */
interface Aviso { id: number; texto: string; tipo: 'ok' | 'erro' }
const ToastCtx = createContext<(texto: string, tipo?: 'ok' | 'erro') => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const seq = useRef(0);
  const notificar = useCallback((texto: string, tipo: 'ok' | 'erro' = 'ok') => {
    const id = ++seq.current;
    setAvisos((a) => [...a, { id, texto, tipo }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === 'erro' ? 8000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={notificar}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso aviso-${a.tipo}`}>
            <span>{a.texto}</span>
            <button type="button" aria-label="Dispensar aviso" onClick={() => setAvisos((l) => l.filter((x) => x.id !== a.id))}>×</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const mensagemDeErro = (e: unknown) => (e instanceof ApiError ? e.message : 'Algo deu errado. Tente novamente.');

/* ---------- Pequenos componentes ---------- */
export function StatusBadge({ status }: { status: StatusAgendamento }) {
  return <span className={`selo selo-${status.toLowerCase()}`}>{STATUS_ROTULO[status]}</span>;
}

/** Campo com rotulo ligado ao controle e mensagem de erro fora do <label> (nao polui o nome acessivel). */
export function Campo({ rotulo, erro, dica, children }: { rotulo: string; erro?: string; dica?: string; children: (id: string, descritoPor?: string) => ReactNode }) {
  const id = useId();
  const extra = erro ? `${id}-erro` : dica ? `${id}-dica` : undefined;
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children(id, extra)}
      {dica && !erro && <small id={`${id}-dica`} className="campo-dica">{dica}</small>}
      {erro && <small id={`${id}-erro`} className="campo-erro">{erro}</small>}
    </div>
  );
}

export function Alerta({ texto }: { texto?: string | null }) {
  return texto ? <p className="alerta" role="alert">{texto}</p> : null;
}

/** Envia a imagem ao servidor assim que escolhida e devolve o endereco gravado. */
export function CampoImagem({ rotulo, valor, onMudar }: { rotulo: string; valor: string | null; onMudar: (url: string | null) => void }) {
  const id = useId();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    if (!TIPOS_IMAGEM.includes(arquivo.type)) { setErro('Use uma imagem JPG, PNG ou WebP.'); return; }
    if (arquivo.size > TAMANHO_MAX_IMAGEM) { setErro('A imagem é grande demais. O limite é 5 MB.'); return; }
    setEnviando(true);
    try { onMudar((await adminApi.upload(arquivo)).url); }
    catch (e) { setErro(mensagemDeErro(e)); }
    finally { setEnviando(false); }
  }

  return (
    <div className="campo campo-imagem">
      <span className="campo-rotulo">{rotulo}</span>
      <div className="imagem-previa"><Foto src={valor} alt={`Prévia: ${rotulo}`} rotulo="Sem imagem" /></div>
      <div className="imagem-acoes">
        <label className="btn btn-contorno btn-pequeno" htmlFor={id}>{enviando ? 'Enviando…' : valor ? 'Trocar imagem' : 'Escolher imagem'}</label>
        <input id={id} className="sr-only" type="file" accept={TIPOS_IMAGEM.join(',')} disabled={enviando} onChange={(e) => { void escolher(e.target.files?.[0]); e.target.value = ''; }} />
        {valor && !enviando && <button type="button" className="btn btn-texto btn-pequeno" onClick={() => onMudar(null)}>Remover</button>}
      </div>
      {erro && <small className="campo-erro" role="alert">{erro}</small>}
    </div>
  );
}

export function useDebounce<T>(valor: T, ms = 300): T {
  const [v, setV] = useState(valor);
  useEffect(() => { const t = setTimeout(() => setV(valor), ms); return () => clearTimeout(t); }, [valor, ms]);
  return v;
}
