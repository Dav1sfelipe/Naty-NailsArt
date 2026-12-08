export function formatPreco(valor: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
}

/** 90 -> "1h30", 60 -> "1h", 45 -> "45 min" */
export function formatDuracao(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

/** Texto com itens separados por quebra de linha ou ponto e virgula -> lista limpa. */
export function paraLista(texto: string | null | undefined): string[] {
  if (!texto) return [];
  return texto.split(/\r?\n|;/).map((s) => s.trim()).filter(Boolean);
}

export function temTexto(v: string | null | undefined): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}
