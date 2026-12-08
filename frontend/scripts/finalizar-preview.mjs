// Ajusta o HTML gerado para abrir direto do disco (file://): script classico no fim do <body>.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const entrada = 'preview-dist/index.html';
const saida = '../visualizar/site-natyelle.html';
let html = readFileSync(entrada, 'utf8');

const ini = html.search(/<script type="module"[^>]*>/);
if (ini < 0) throw new Error('script do bundle nao encontrado');
const abre = html.slice(ini).match(/^<script type="module"[^>]*>/)[0];
const fim = html.indexOf('</script>', ini);
const codigo = html.slice(ini + abre.length, fim);
html = html.slice(0, ini) + html.slice(fim + '</script>'.length);
html = html.replace('</body>', () => `<script>${codigo}</script>\n</body>`);
html = html.replace(/<link rel="icon"[^>]*>/, '');          // favicon externo nao existe em arquivo unico

mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, html);
console.log('gerado:', saida, Math.round(html.length / 1024) + ' KB');
