import { useState, type FormEvent } from 'react';
import { Alerta, Campo, Modal, mensagemDeErro } from './ui';

export function NomeClienteModal({ titulo, inicial = '', onSalvar, onFechar }: { titulo: string; inicial?: string; onSalvar: (nome: string) => Promise<void>; onFechar: () => void }) {
  const [nome, setNome] = useState(inicial);
  const [erro, setErro] = useState<string | undefined>();
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) { setErro('Informe o nome da cliente.'); return; }
    setErro(undefined); setGeral(null); setEnviando(true);
    try { await onSalvar(nome.trim()); } catch (err) { setGeral(mensagemDeErro(err)); } finally { setEnviando(false); }
  }
  return (
    <Modal titulo={titulo} onFechar={onFechar}>
      <form className="formulario" onSubmit={enviar} noValidate>
        <Alerta texto={geral} />
        <Campo rotulo="Nome da cliente" erro={erro} dica="Telefone e e-mail não são necessários.">
          {(id, d) => <input id={id} aria-describedby={d} value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erro} />}
        </Campo>
        <div className="modal-acoes">
          <button type="button" className="btn btn-contorno" onClick={onFechar}>Cancelar</button>
          <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
