import { useEstabelecimento } from '../hooks/EstabelecimentoContext';
import { linkWhatsapp } from '../lib/contato';

export function WhatsAppIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.5A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.3 15l-.3-.2-3.1.9.9-3-.2-.3A8.1 8.1 0 0 1 12.04 3.8Zm-3.1 3.9c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4.9 2.9.7 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4l-.5-.3-1.7-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.5-1.4-1.8-.2-.3 0-.4.1-.5l.4-.5c.1-.1.2-.3.3-.4.1-.2 0-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4Z" />
    </svg>
  );
}

/** Botao flutuante. So aparece quando o numero estiver configurado (nunca um botao sem destino). */
export function WhatsAppButton() {
  const { dados } = useEstabelecimento();
  const link = linkWhatsapp(dados?.whatsapp, 'Olá! Vim pelo site e gostaria de mais informações.');
  if (!link) return null;
  return (
    <a className="whatsapp-flutuante" href={link} target="_blank" rel="noopener noreferrer" aria-label="Conversar com a Natyelle no WhatsApp">
      <WhatsAppIcon />
    </a>
  );
}
