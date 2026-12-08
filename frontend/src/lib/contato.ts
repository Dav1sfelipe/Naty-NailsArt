import type { Estabelecimento } from '../services/types';
import { temTexto } from './format';

/** Mantem so digitos. Numeros com 10 ou 11 digitos (DDD + numero) ganham o prefixo 55 do Brasil. */
export function normalizarWhatsapp(numero: string | null | undefined): string | null {
  if (!temTexto(numero)) return null;
  let d = numero.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d.length >= 12 && d.length <= 15 ? d : null;
}

export function linkWhatsapp(numero: string | null | undefined, mensagem?: string): string | null {
  const n = normalizarWhatsapp(numero);
  if (!n) return null;
  return `https://wa.me/${n}` + (mensagem ? `?text=${encodeURIComponent(mensagem)}` : '');
}

/** Aceita URL completa ou @usuario. Retorna null se vazio ou se o protocolo nao for http(s). */
export function linkSocial(valor: string | null | undefined, base: string): string | null {
  if (!temTexto(valor)) return null;
  const v = valor.trim();
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return null;           // bloqueia javascript:, data: etc.
  return base + v.replace(/^@/, '').replace(/^\/+/, '');
}

export function enderecoCompleto(e: Estabelecimento | null): string | null {
  if (!e || !temTexto(e.endereco)) return null;
  const cidadeUf = [e.cidade, e.estado].filter(temTexto).join(' - ');
  return [e.endereco, e.bairro, cidadeUf, e.cep].filter(temTexto).join(', ');
}

/** Consulta para o Google Maps: coordenadas (mais precisas) ou, na falta delas, o endereco. */
function consulta(e: Estabelecimento | null): string | null {
  if (!e) return null;
  if (e.latitude != null && e.longitude != null) return `${e.latitude},${e.longitude}`;
  return enderecoCompleto(e);
}

export interface LinksMapa { embed: string; abrir: string; rota: string }

export function linksMapa(e: Estabelecimento | null): LinksMapa | null {
  const q = consulta(e);
  if (!q) return null;
  const enc = encodeURIComponent(q);
  return {
    embed: `https://www.google.com/maps?q=${enc}&output=embed`,
    abrir: `https://www.google.com/maps/search/?api=1&query=${enc}`,
    rota: `https://www.google.com/maps/dir/?api=1&destination=${enc}`,
  };
}
