/** Extracto corto alrededor de `index`, para los mensajes. */
export function excerpt(s: string, index = 0, len = 44): string {
  const from = Math.max(0, index - 12);
  const cut = s.slice(from, from + len).replace(/\n/g, '↵');
  return `${from > 0 ? '…' : ''}${cut}${from + len < s.length ? '…' : ''}`;
}
