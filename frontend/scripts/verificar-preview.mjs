// Abre o HTML unico num DOM simulado (file://) e confere cada pagina. Uso: node scripts/verificar-preview.mjs
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const arquivo = '../visualizar/site-natyelle.html';
const html = readFileSync(arquivo, 'utf8');
let falhas = 0;
const ok = (c, msg) => { console.log((c ? '  OK    ' : '  FALHA ') + msg); if (!c) falhas++; };

// 1. Sem dependencias externas
const externas = [...html.matchAll(/(?:src|href)=["']([^"'#][^"']*)["']/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
ok(externas.length === 0, `sem arquivos externos (src/href): ${externas.length ? externas.join(', ') : 'nenhum'}`);
ok(!/<script[^>]*src=/.test(html) && !/<link[^>]*stylesheet/.test(html), 'sem <script src> nem <link stylesheet>');
ok(html.includes('@font-face') && html.includes('data:font/woff2'), 'fontes embutidas (data URI)');

const erros = [];
const dom = new JSDOM(html, {
  url: 'file:///C:/projeto/visualizar/site-natyelle.html', runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) { w.scrollTo = () => {}; w.addEventListener('error', (e) => erros.push(e.message)); },
});
const w = dom.window;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// Texto VISIVEL: ignora <script> e <style> (o bundle embutido contem todas as frases como literais e geraria falsos positivos)
const texto = () => { const c = w.document.body.cloneNode(true); c.querySelectorAll('script,style').forEach((e) => e.remove()); return c.textContent.replace(/\s+/g, ' '); };

async function ir(hash, esperado, nome) {
  w.location.hash = hash; await espera(250);
  ok(esperado.every((t) => texto().includes(t)), `${nome} (${hash}) mostra: ${esperado.join(' | ')}`);
}

await espera(400);
ok(erros.length === 0, `sem erros de JavaScript${erros.length ? ': ' + erros.join('; ') : ''}`);
ok(!!w.document.querySelector('.cabecalho') && !!w.document.querySelector('.rodape'), 'cabeçalho e rodapé renderizados');
ok(texto().includes('Versão de demonstração'), 'aviso de demonstração visível');
await ir('#/', ['Suas unhas ainda mais incríveis', 'Manicure em Gel (exemplo)', 'R$', 'Foto de exemplo 1', 'Onde estamos'], 'Home');
await ir('#/servicos', ['Alongamento (exemplo)', '2h30'], 'Serviços');
await ir('#/portfolio', ['Todas', 'Alongamento', 'Nail Art'], 'Portfólio');
await ir('#/portfolio/2', ['Foto de exemplo 2', 'Gel'], 'Detalhe do portfólio');
await ir('#/sobre', ['Sobre a Natyelle', 'Especialidade de exemplo 1', 'Diferencial de exemplo 2'], 'Sobre');
await ir('#/localizacao', ['endereço será informado em breve'], 'Localização');
await ir('#/login', ['Área da profissional'], 'Login');
await ir('#/admin', ['Área da profissional'], 'Admin sem login redireciona ao login');
await ir('#/nada', ['Página não encontrada'], '404');
ok(!w.document.querySelector('a[href*="wa.me"]'), 'nenhum WhatsApp/telefone inventado');
ok(!/agendar/i.test(texto()), 'sem agendamento online');
ok(!!w.document.querySelector('style') && w.document.querySelector('style').textContent.includes('--rose'), 'CSS embutido com a paleta');
const links = [...w.document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
ok(links.every((h) => h.startsWith('#/') || h.startsWith('http') || h === '#conteudo'), 'links internos usam #/ (funcionam em nova aba, sem servidor)');

// 2b. Link 'pular para o conteudo' nao pode mexer na rota
w.location.hash = '#/servicos'; await espera(250);
w.document.querySelector('.pular-conteudo').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); await espera(250);
ok(w.location.hash === '#/servicos' && !texto().includes('Página não encontrada'), '"Pular para o conteúdo" move o foco sem trocar de página');

// 3. Navegacao por clique e botao voltar (sem servidor)
w.location.hash = '#/'; await espera(250);
const clicar = async (nome) => {
  const a = [...w.document.querySelectorAll('a')].find((x) => x.textContent.trim() === nome);
  a.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); await espera(250);
};
await clicar('Serviços');
ok(w.location.hash === '#/servicos' && texto().includes('Alongamento (exemplo)'), 'clicar em "Serviços" abre a página e atualiza o #');
await clicar('Portfólio');
ok(w.location.hash === '#/portfolio', 'clicar em "Portfólio" abre a página');
const botao = [...w.document.querySelectorAll('.filtro')].find((b) => b.textContent === 'Nail Art');
botao.click(); await espera(150);
ok(w.document.querySelectorAll('.portfolio-card').length === 5, 'filtro "Nail Art" mostra os 5 trabalhos da categoria');
w.document.querySelector('.portfolio-card').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); await espera(250);
ok(/^#\/portfolio\/\d+$/.test(w.location.hash) && !!w.document.querySelector('.detalhe'), 'clicar num trabalho abre o detalhe');
w.history.back(); await espera(300);
ok(w.location.hash === '#/portfolio' && w.document.querySelectorAll('.portfolio-card').length > 0, 'botão voltar do navegador retorna ao portfólio');
w.location.hash = '#/login'; await espera(250);
const inputs = w.document.querySelectorAll('input');
ok(inputs.length === 2, 'tela de login tem campos de e-mail e senha');
w.document.querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await espera(250);
ok(texto().includes('Informe o e-mail.'), 'login valida campos vazios');

// 4. Portfolio: 5 em destaque na Home e 5 por categoria
w.location.hash = '#/'; await espera(300);
ok(w.document.querySelectorAll('.grade-portfolio .portfolio-card').length === 5, 'Home mostra 5 trabalhos em destaque');
w.location.hash = '#/portfolio'; await espera(300);
ok(w.document.querySelectorAll('.portfolio-card').length === 15, 'Portfólio lista 15 espaços reservados no total');
for (const cat of ['Gel', 'Alongamento', 'Nail Art']) {
  [...w.document.querySelectorAll('.filtro')].find((b) => b.textContent === cat).click(); await espera(150);
  const cards = [...w.document.querySelectorAll('.portfolio-card')];
  ok(cards.length === 5 && cards.every((c) => c.textContent.includes(cat)), `categoria "${cat}" tem exatamente 5 trabalhos`);
}

// 5. Painel administrativo na demonstracao (dados em memoria), usando a interface como a profissional usaria
const setar = (el, valor) => {
  const proto = el.tagName === 'SELECT' ? w.HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, valor);
  el.dispatchEvent(new w.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
};
const achar = (sel, txt) => [...w.document.querySelectorAll(sel)].find((e) => e.textContent.trim() === txt || e.getAttribute('aria-label') === txt);
const clicarEl = async (el, ms = 300) => { el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); await espera(ms); };

w.location.hash = '#/login'; await espera(300);
ok(texto().includes('Demonstração: entre com qualquer e-mail e senha'), 'login da demonstração explica que aceita qualquer e-mail');
const [campoEmail, campoSenha] = w.document.querySelectorAll('.login-cartao input');
setar(campoEmail, 'natyelle@exemplo.com'); setar(campoSenha, 'qualquer');
w.document.querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await espera(600);
ok(w.location.hash === '#/admin' && texto().includes('Olá, Natyelle'), 'login de demonstração entra no painel ("Olá, Natyelle")');
ok(w.document.querySelectorAll('.cartao-resumo').length === 5, 'dashboard mostra os 5 cartões de resumo');
ok(w.document.querySelectorAll('.lista-proximos li').length >= 1, 'dashboard lista próximos atendimentos');
const menu = [...w.document.querySelectorAll('.admin-link')].map((a) => a.textContent.trim());
ok(['Dashboard', 'Agendamentos', 'Calendário', 'Clientes', 'Serviços', 'Portfólio', 'Horários', 'Meu perfil', 'Sair'].every((m) => menu.includes(m)), 'menu lateral completo');

for (const [hash, esperado, nome] of [
  ['#/admin/agendamentos', ['Agendamentos', 'Próximos'], 'Agendamentos'], ['#/admin/clientes', ['Clientes', 'Cliente exemplo'], 'Clientes'],
  ['#/admin/servicos', ['Serviços', 'Manicure em Gel (exemplo)'], 'Serviços'], ['#/admin/portfolio', ['Portfólio', 'Foto de exemplo 1'], 'Portfólio'],
  ['#/admin/horarios', ['Dias e horários de atendimento', 'Segunda-feira', 'Folgas, férias e bloqueios'], 'Horários'], ['#/admin/perfil', ['Meu perfil', 'WhatsApp'], 'Perfil'],
]) { w.location.hash = hash; await espera(500); ok(esperado.every((t) => texto().includes(t)), `painel · ${nome} (${hash}) renderiza`); }

w.location.hash = '#/admin/calendario'; await espera(500);
ok(w.document.querySelectorAll('.gt-slot').length > 0 && w.document.querySelectorAll('.gt-cabecalho').length === 7, 'calendário · semana com 7 colunas e horários clicáveis');
await clicarEl(achar('button.filtro', 'Dia')); ok(w.document.querySelectorAll('.gt-cabecalho').length === 1, 'calendário · visão do dia');
await clicarEl(achar('button.filtro', 'Mês')); ok(w.document.querySelectorAll('[role="gridcell"]').length >= 28, 'calendário · visão do mês');

// cadastrar um atendimento pelo formulario (cliente nova, dia util, horario livre) e ve-lo na lista
let segunda = new w.Date(); segunda.setDate(segunda.getDate() + 1); while (segunda.getDay() !== 1) segunda.setDate(segunda.getDate() + 1);
const iso = `${segunda.getFullYear()}-${String(segunda.getMonth() + 1).padStart(2, '0')}-${String(segunda.getDate()).padStart(2, '0')}`;
w.location.hash = '#/admin/agendamentos'; await espera(500);
await clicarEl(achar('button.btn-principal', 'Novo agendamento'), 500);
const dlg = () => w.document.querySelector('[role="dialog"]');
ok(!!dlg(), 'formulário de novo agendamento abre');
const campo = (rot) => { const l = [...dlg().querySelectorAll('label')].find((x) => x.textContent.trim() === rot); return dlg().querySelector(`[id="${l.getAttribute('for')}"]`); };
setar(campo('Cliente'), 'Cliente do teste'); setar(campo('Serviço'), '3'); await espera(200); setar(campo('Data'), iso); await espera(500);
const horas = [...campo('Horário de início').querySelectorAll('option')].map((o) => o.value).filter(Boolean);
ok(horas.includes('09:00') && !horas.includes('12:00'), 'formulário oferece horários livres (sem o intervalo de almoço)');
setar(campo('Horário de início'), '09:00'); await espera(200);
ok(dlg().querySelector('output').textContent.trim() === '10:00', 'horário de término calculado automaticamente (09:00 + 1h = 10:00)');
ok(campo('Valor (R$)').value === '40,00', 'valor já vem com o preço do serviço');
dlg().querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await espera(700);
ok(!dlg() && texto().includes('Agendamento cadastrado.'), 'atendimento salvo, formulário fecha e aparece o aviso de sucesso');
await clicarEl(achar('button.filtro', 'Todos'), 500);
ok(texto().includes('Cliente do teste') && texto().includes('09:00–10:00'), 'novo atendimento aparece na lista com o horário calculado');
// o horario ocupado deixa de ser oferecido
await clicarEl(achar('button.btn-principal', 'Novo agendamento'), 500);
setar(campo('Serviço'), '3'); await espera(200); setar(campo('Data'), iso); await espera(500);
ok(![...campo('Horário de início').querySelectorAll('option')].some((o) => o.value === '09:00'), 'horário já ocupado não é mais oferecido');
await clicarEl(achar('button.modal-x', '×') ?? dlg().querySelector('.modal-x'), 300);

// cancelar com confirmacao
const botaoCancelar = [...w.document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Cancelar agendamento de Cliente do teste'));
await clicarEl(botaoCancelar, 400);
ok(texto().includes('Cancelar este agendamento?'), 'cancelar pede confirmação');
await clicarEl([...w.document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.trim() === 'Cancelar agendamento'), 600);
ok(texto().includes('O horário foi liberado'), 'cancelamento libera o horário e avisa');

// sair
await clicarEl(achar('button.admin-sair', 'Sair'), 500);
ok(w.location.hash === '#/login', 'sair volta ao login');
w.location.hash = '#/admin'; await espera(400);
ok(w.location.hash === '#/login' && !texto().includes('Olá, Natyelle'), 'depois de sair, o painel volta a ser protegido');

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO OK');
process.exit(falhas ? 1 : 0);
