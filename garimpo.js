#!/usr/bin/env node
/* garimpo.js — a ronda diária por mostra nova fora de São Paulo. Só regra, sem IA.
   1. Lê a agenda da ArtRio (Rio, RS, BA e interior).
   2. Roda o buscador.js nos sites das casas do cadastro e de buscar.json (casas que ainda não temos).
   3. Tira o que já está no ar, aqui ou em São Paulo, e guarda o resto em achados.json, para conferir foto e endereço.
   Entra sozinha no cadastro só a mostra da ArtRio em casa que já temos, no mesmo endereço, com começo e fim. Vai sem foto.
   Uso: node garimpo.js [segundos]     (SP_LOCAL = pasta do vernissages-sp) */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const SP = process.env.SP_LOCAL || path.join(__dirname, '../VernissagesSP'), R = require(path.join(SP, 'sites-mostras.js')), { importa } = require('./importa.js');
const UA = 'vernissages-sp/1.0 (+https://vernissagessp.com.br/robo.html)', HOJE = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const ME = { JAN: 1, FEB: 2, FEV: 2, MAR: 3, APR: 4, ABR: 4, MAY: 5, MAI: 5, JUN: 6, JUL: 7, AUG: 8, AGO: 8, SEP: 9, SET: 9, OCT: 10, OUT: 10, NOV: 11, DEC: 12, DEZ: 12 }, d2 = n => String(n).padStart(2, '0');
/* "15.DEC - 21.FEB" sem ano: o fim é a próxima vez que esse dia chega; o começo é a última antes do fim */
function periodo(s, hoje) {
  const d = s.match(/(\d+)\.([A-Z]{3})\s*-\s*(\d+)\.([A-Z]{3})/); if (!d || !ME[d[2]] || !ME[d[4]]) return null;
  const a = +hoje.slice(0, 4), f = '-' + d2(ME[d[4]]) + '-' + d2(d[3]), i = '-' + d2(ME[d[2]]) + '-' + d2(d[1]), fim = (a + f >= hoje ? a : a + 1) + f, y = +fim.slice(0, 4);
  return { ini: (y + i <= fim ? y : y - 1) + i, fim };
}
function artrio(h, hoje) {
  return h.split('<div class="col-sm-3 mb-5">').slice(1).map(b => {
    const p = periodo((b.match(/mb-2">\s*([^<]*)/) || [])[1] || '', hoje), t = R.semTags((b.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || ''), l = R.semTags((b.match(/<i>([\s\S]*?)<\/i>/) || [])[1] || ''), u = (b.match(/href="([^"]+)"/) || [])[1];
    if (!p || !u || !t.includes('|')) return null; const [casa, ...r] = t.split('|'), x = r.join('|').trim(), m = x.match(/^(.*?),\s*(?:de|do|da)\s+([^,]+)$/);
    return { casa: casa.trim(), t: (m ? m[1] : x).replace(/,\s*coletiva$/i, '').trim(), a: m ? m[2].trim() : '', onde: l, ...p, u: new URL(u, 'https://artrio.com').href };
  }).filter(Boolean);
}
/* mesma casa: a rua e o número do nosso cadastro aparecem no endereço da ArtRio */
const mesma = (k, onde) => { const e = R.norm(k.end).match(/^(?:rua|avenida|av|praca|estrada|largo)\.?\s+(.+?),\s*(\d+)/), o = R.norm(onde).replace(/[.,]/g, ' ').replace(/\s+/g, ' '); return !!e && o.includes(e[1].split(' ').slice(-1)[0]) && new RegExp('\\b' + e[2] + '\\b').test(o); };
module.exports = { periodo, artrio, mesma };
if (require.main === module) (async () => {
  const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), tudo = D.mostras.map(m => m.t); try { tudo.push(...JSON.parse(fs.readFileSync('sp.json', 'utf8')).l.map(m => m.t)); } catch (e) { /* sem SP hoje */ }
  const tem = t => tudo.some(x => R.mesmoTitulo(x, t)), achados = [], lote = { mostras: [] };
  const m0 = new Date(HOJE + 'T12:00:00Z'), m1 = new Date(m0); m1.setUTCMonth(m1.getUTCMonth() + 1, 1); const vi = new Set();
  for (const d of [m0, m1]) for (const uf of ['', '&cf_newsletter_local=RJ']) { try {
    const u = `https://artrio.com/agenda-cultural?year=${d.getUTCFullYear()}&month=${d.getUTCMonth() + 1}${uf}`; if (!await R.permitido(u)) break;
    const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    for (const m of artrio(await r.text(), HOJE)) { if (vi.has(m.u) || tem(m.t)) continue; vi.add(m.u); if (/s[aã]o paulo/i.test(m.onde)) continue;
      const k = D.casas.find(k => mesma(k, m.onde)); if (k) lote.mostras.push({ v: k.id, t: m.t, a: m.a, ini: m.ini, fim: m.fim, u: m.u }); else achados.push({ de: 'ArtRio', ...m }); }
  } catch (e) { console.log('ArtRio:', e.message); } }
  const doms = new Set(), casas = [...D.casas.map(c => ({ k: c.id, n: c.n, c: c.c, site: c.site, ler: c.ler })), ...JSON.parse(fs.readFileSync('buscar.json', 'utf8'))].filter(c => { if (!c.site || /instagram|linktr|facebook/.test(c.site)) return false; const d = c.ler || new URL(c.site).hostname; return !doms.has(d) && doms.add(d); });
  const tmp = path.join(require('os').tmpdir(), 'garimpo-' + process.pid); fs.writeFileSync(tmp + '-e.json', JSON.stringify(casas));
  try { console.log(execFileSync(process.execPath, [path.join(__dirname, 'buscador.js'), tmp + '-e.json', tmp + '-s.json', process.argv[2] || '240'], { env: { ...process.env, SP_LOCAL: SP } }).toString().trim());
    for (const c of JSON.parse(fs.readFileSync(tmp + '-s.json', 'utf8'))) for (const m of c.m) if (m.t && !tem(m.t) && !achados.some(x => R.mesmoTitulo(x.t, m.t))) achados.push({ de: c.n, cidade: c.c, t: m.t, ini: m.ini, fim: m.fim, u: m.u, ...(m.a ? { a: m.a } : {}), ...(m.ini && m.fim && !m.ded ? { certo: 1 } : {}), ...(m.sd ? { semdata: 1 } : {}), ...(m.ded ? { ano: 'deduzido' } : {}) }); } catch (e) { console.log('buscador:', e.message.slice(0, 200)); }
  const r = importa(D, lote, HOJE), lin = l => l.map(x => JSON.stringify(x)).join(',\n');
  if (r.mostras) fs.writeFileSync('dados.json', `{\n"cidades":[\n${lin(D.cidades)}\n],\n"casas":[\n${lin(D.casas)}\n],\n"mostras":[\n${lin(D.mostras)}\n]}\n`);
  let V = []; try { V = JSON.parse(fs.readFileSync('achados.json', 'utf8')); } catch (e) { /* primeira ronda */ }
  const velho = new Map(V.map(x => [x.u + x.t, x])), fica = achados.map(x => ({ visto: (velho.get(x.u + x.t) || {}).visto || HOJE, ...((velho.get(x.u + x.t) || {}).nao ? { nao: 1 } : {}), ...x }));
  /* o que um site não respondeu hoje continua na lista até vencer; "nao": 1 marca o que já foi conferido e recusado */
  V.forEach(x => { if (!fica.some(y => y.u === x.u && y.t === x.t) && (!x.fim || x.fim >= HOJE) && !tem(x.t)) fica.push(x); });
  /* primeiro o que tem começo e fim escritos na página; por último o que veio sem data */
  const peso = x => (x.nao ? 9 : 0) + (x.certo ? 0 : x.semdata ? 2 : 1); fica.sort((x, y) => peso(x) - peso(y) || String(x.cidade || '').localeCompare(String(y.cidade || '')));
  fs.writeFileSync('achados.json', '[\n' + fica.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  console.log(`${r.mostras} entraram sozinhas; ${fica.filter(x => !x.nao).length} para conferir em achados.json, ${fica.filter(x => !x.nao && x.certo).length} com começo e fim`); process.exit(0);
})();
