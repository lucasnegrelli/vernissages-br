/* Qual edital vira a chamada da home hoje, e o aviso quando estão acabando (Lucas, 31/12/2026). Sem IA.
   Primeiro o que nunca apareceu e fecha antes; depois o que apareceu há mais tempo. Só entra com FOLGA dias
   para a pessoa se inscrever; se nenhum tiver folga, vale o que ainda está aberto.
   O que já apareceu fica em chamadas.json { edital: último dia }, que o robô publica junto com o site.
   node chamadas.js escreve CHAMADAS.md quando restam menos de MINIMO. */
const fs = require('fs'), ARQ = 'chamadas.json', FOLGA = 3, MINIMO = 4;
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), nome = d => d[0].source;
const comFolga = (l, hoje) => l.filter(([, e]) => !e.p || dias(hoje, e.p) >= FOLGA);
/* l: [[destaque, edital aberto]]; devolve o do dia, o mesmo se o site for gerado de novo no mesmo dia */
function escolhe(l, hoje, vistas) {
  const ja = l.find(([d]) => vistas[nome(d)] === hoje); if (ja) return ja;
  const c = comFolga(l, hoje), v = x => vistas[nome(x[0])] || '';
  const r = (c.length ? c : l).slice().sort((a, b) => v(a) < v(b) ? -1 : v(a) > v(b) ? 1 : (a[1].p || '9') < (b[1].p || '9') ? -1 : 1)[0];
  if (r) vistas[nome(r[0])] = hoje;
  return r;
}
const le = () => { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { return {}; } };
/* com poucas chamadas escritas, a contagem de editais abertos entra no rodízio: a home não fica presa num edital só */
const GERAL = [[/todos os editais/]];
function doDia(l, hoje) { const v = le(); if (comFolga(l, hoje).length < MINIMO) l = [...l, [GERAL[0], { p: '' }]]; const r = escolhe(l, hoje, v); if (r) fs.writeFileSync(ARQ, JSON.stringify(v, null, 1) + '\n'); return !r || r[0] === GERAL[0] ? [] : r; }
const abertas = (DESTAQUE, editais) => DESTAQUE.map(d => [d, editais.find(e => d[0].test(e.t))]).filter(x => x[1]);
function aviso(DESTAQUE, editais, hoje) {
  const c = comFolga(abertas(DESTAQUE, editais), hoje); if (c.length >= MINIMO) return '';
  const br = p => p ? p.split('-').reverse().join('/') : 'o ano inteiro';
  const novos = editais.filter(e => (e.g || e.br) && e.p && dias(hoje, e.p) >= 7 && !DESTAQUE.some(d => d[0].test(e.t))).sort((a, b) => (b.g - a.g) || (a.p < b.p ? -1 : 1)).slice(0, 12);
  return `A home do vernissages.com.br só tem mais ${c.length} chamada${c.length === 1 ? '' : 's'} de edital para mostrar:\n\n${c.map(([, e]) => `- ${e.t} (${br(e.p)})`).join('\n') || '- nenhuma'}\n\n**O que fazer:** abra o Claude e diga "repõe as chamadas de edital da home". Ele confere na página oficial e escreve.\n\nCandidatos abertos agora, ainda sem conferir:\n\n${novos.map(e => `- [${e.t.replace(/[[\]]/g, '')}](${e.u}) (${br(e.p)})`).join('\n') || '- nenhum com prazo folgado na lista de hoje'}\n`;
}
module.exports = { escolhe, doDia, abertas, aviso, FOLGA };
if (require.main === module) {
  const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), t = aviso(require('./home.js').DESTAQUE, JSON.parse(fs.readFileSync('abertos.json', 'utf8')).filter(e => !e.p || e.p >= hoje), hoje);
  if (t) fs.writeFileSync('CHAMADAS.md', t); console.log(t || 'chamadas de edital: tem o bastante');
}
