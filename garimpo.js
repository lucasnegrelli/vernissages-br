#!/usr/bin/env node
/* garimpo.js — a ronda diária por mostra nova fora de São Paulo. Só regra, sem IA.
   1. Lê a agenda da ArtRio (Rio, RS, BA e interior).
   2. Roda o buscador.js nos sites das casas do cadastro e de buscar.json (casas que ainda não temos).
   3. Lê a agenda da Dasartes (uma página só por dia: o site pede um minuto entre leituras) e as notícias de jornais.json.
   4. Tira o que já está no ar, aqui ou em São Paulo, e guarda o resto em achados.json, para conferir foto e endereço.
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
/* agenda da Dasartes: cada cartão traz "Mostra | Casa", as datas e o estado. Às vezes a "mostra" é só o nome do artista. */
function dasartes(h) {
  const dec = s => s.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim(), iso = s => { const m = (s || '').match(/(\d\d)\/(\d\d)\/(\d\d)/); return m ? `20${m[3]}-${m[2]}-${m[1]}` : ''; };
  const uf = [...h.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => [m.index, m[1].replace(/<[^>]+>/g, '').trim()]), vi = new Set();
  return [...h.matchAll(/<div class="post-box[^"]*">\s*<a href="([^"]+\/agenda\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => {
    const p = dec((m[2].match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || '').split('|'), d = ((m[2].match(/<strong>([^<]+)/) || [])[1] || '').split('à');
    return { casa: p.slice(1).join('|').trim(), t: p[0].trim(), onde: (uf.filter(x => x[0] < m.index).at(-1) || [])[1] || '', ini: iso(d[0]), fim: iso(d[1]), u: m[1] };
  }).filter(m => m.t && m.fim && !vi.has(m.u) && vi.add(m.u));
}
/* agenda da ARTE!Brasileiros: cada evento traz um bloco de dados com nome, começo, fim, endereço e foto */
const COMECO = /^(?:exposi[çc][ãa]o|mostra|instala[çc][ãa]o)(?: individual| coletiva| permanente| imersiva)?\s*[:"“]?\s*/i;
const doBrasil = o => / - [A-Z]{2}\b|— [A-Z]{2}\b|, [A-Z]{2}\b|\bbrasil\b/i.test(o) && !/m[ée]xico|germany|portugal|usa|france|italia/i.test(o);
function brasileiros(h) {
  const dec = s => s.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&amp;/g, '&'), vi = new Set(), L = [];
  for (const m of h.matchAll(/"@id": "event_\d+_\d+",([\s\S]*?)<\/script>/g)) {
    const b = m[1], g = (k, x = b) => dec((x.match(new RegExp('"' + k + '":\\s*"([^"]*)"')) || [])[1] || '').trim(), iso = s => { const x = s.match(/(\d{4})-(\d+)-(\d+)/); return x ? x[1] + '-' + x[2].padStart(2, '0') + '-' + x[3].padStart(2, '0') : ''; };
    const l = b.slice(b.indexOf('"location"')), u = g('url'); if (!u || vi.has(u)) continue; vi.add(u);
    const nome = g('name').replace(COMECO, ''), q = nome.match(/^(.+?)["”]\s*,?\s*de (.+)$/);
    L.push({ casa: g('name', l), t: (q ? q[1] : nome).replace(/["”]\s*$/, '').replace(/^["“]/, '').trim(), ...(q ? { a: q[2].trim() } : {}), onde: g('streetAddress', l), ini: iso(g('startDate')), fim: iso(g('endDate')), u, img: g('image') });
  }
  return L.filter(m => m.t && m.fim && doBrasil(m.onde));
}
/* exposições que os expositores da SP-Arte publicam no site da feira */
const sparte = j => (j.exhibitions || []).map(m => { const iso = s => (s || '').split('/').reverse().join('-'), p = (m.name_pt || '').split(/:\s+/); return { casa: (m.local || '').split(/ — |, /)[0], t: m.name_pt || '', ...(p.length === 2 ? { a: p[0] } : {}), onde: m.local || '', ini: iso(m.date_init), fim: iso(m.date_end), u: 'https://www.sp-arte.com/exposicoes/' + m.slug_pt }; }).filter(m => m.t && /^\d{4}-/.test(m.fim));
/* já temos: título parecido na mesma cidade, ou o nome do artista numa mostra que acaba no mesmo dia */
const lso = s => R.norm(s || '').replace(/[^a-z0-9]+/g, ' ').trim();
function temos(base, m, cidade) {
  const n = lso(m.t); return base.some(x => (!cidade || !x.c || x.c === cidade) && (R.mesmoTitulo(x.t, m.t) && (cidade && x.c || !m.fim || !x.fim || x.fim === m.fim) || m.fim && x.fim === m.fim && n.length > 5 && (' ' + lso(x.t + ' ' + (x.a || '')) + ' ').includes(' ' + n + ' ')));
}
/* o que o buscador traz e não é mostra: palco, cinema, sobra de página, endereço no lugar do nome */
const LIXO = /\b(?:teatr|cinema|filmes?\b|espet[áa]cul|m[úu]sica no museu|oficina|curso|palestra|recesso|calend[áa]rio|selecione|fornecido por|f[óo]rum|visita mediada|educativo|pres[ée]pio)|^(?:rua|avenida|av\.|pra[çc]a) .*\d|^(?:google|window|the other|artistas?|exposi[çc](?:ão|ões)|\d+ obras)$/i, SITELIXO = /google\.com|joomlic|ingressosccbb|\/(?:cinema|teatro|cenicas|musica)-|\/wp-content\//i;
const lixo = m => LIXO.test(m.t) || SITELIXO.test(m.u);
module.exports = { brasileiros, sparte, periodo, artrio, mesma, dasartes, temos, lixo };
if (require.main === module) (async () => {
  const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), cid = Object.fromEntries(D.casas.map(k => [k.id, k.c])), tudo = D.mostras.map(m => ({ t: m.t, a: [m.a, m.ar].filter(Boolean).join(' '), fim: m.fim, c: cid[m.v] })); try { tudo.push(...JSON.parse(fs.readFileSync('sp.json', 'utf8')).l.map(m => ({ t: m.t, a: m.a, fim: m.fim, c: 'sao-paulo' }))); } catch (e) { /* sem SP hoje */ }
  const tem = (m, c) => temos(tudo, m, c), achados = [], lote = { mostras: [] };
  const m0 = new Date(HOJE + 'T12:00:00Z'), m1 = new Date(m0); m1.setUTCMonth(m1.getUTCMonth() + 1, 1); const vi = new Set();
  for (const d of [m0, m1]) for (const uf of ['', '&cf_newsletter_local=RJ']) { try {
    const u = `https://artrio.com/agenda-cultural?year=${d.getUTCFullYear()}&month=${d.getUTCMonth() + 1}${uf}`; if (!await R.permitido(u)) break;
    const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    for (const m of artrio(await r.text(), HOJE)) { if (vi.has(m.u) || tem(m)) continue; vi.add(m.u); if (/s[aã]o paulo/i.test(m.onde)) continue;
      const k = D.casas.find(k => mesma(k, m.onde)); if (k) lote.mostras.push({ v: k.id, t: m.t, a: m.a, ini: m.ini, fim: m.fim, u: m.u }); else achados.push({ de: 'ArtRio', ...m }); }
  } catch (e) { console.log('ArtRio:', e.message); } }
  for (const [de, u, le] of [['Dasartes', 'https://dasartes.com.br/agenda/', dasartes], ['ARTE!Brasileiros', 'https://artebrasileiros.com.br/agenda/', brasileiros], ['SP-Arte', 'https://www.sp-arte.com/get/exhibition', x => sparte(JSON.parse(x))]]) try {
    if (!await R.permitido(u)) throw new Error('robots.txt não deixa');
    const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const l = le(await r.text()), novas = l.filter(m => m.fim >= HOJE && !tem(m) && !lixo(m) && !achados.some(x => R.mesmoTitulo(x.t, m.t) && x.fim === m.fim)); novas.forEach(m => achados.push({ de, certo: 1, ...m })); console.log(de + ': ' + l.length + ' na agenda, ' + novas.length + ' que não temos');
  } catch (e) { console.log(de + ':', e.message); }
  const jor = path.join(require('os').tmpdir(), 'jornais-' + process.pid + '.json');
  try { console.log(execFileSync(process.execPath, [path.join(__dirname, 'jornais.js'), jor, '60'], { env: { ...process.env, SP_LOCAL: SP } }).toString().trim());
    for (const m of JSON.parse(fs.readFileSync(jor, 'utf8'))) if (!tem(m, m.cidade) && !lixo(m) && !achados.some(x => R.mesmoTitulo(x.t, m.t))) achados.push(m);
  } catch (e) { console.log('jornais:', e.message.split('\n')[0]); }
  const doms = new Set(), casas = [...D.casas.map(c => ({ k: c.id, n: c.n, c: c.c, site: c.site, ler: c.ler })), ...JSON.parse(fs.readFileSync('buscar.json', 'utf8'))].filter(c => { if (!c.site || /instagram|linktr|facebook/.test(c.site)) return false; const d = c.ler || new URL(c.site).hostname; return !doms.has(d) && doms.add(d); });
  const tmp = path.join(require('os').tmpdir(), 'garimpo-' + process.pid); fs.writeFileSync(tmp + '-e.json', JSON.stringify(casas));
  try { console.log(execFileSync(process.execPath, [path.join(__dirname, 'buscador.js'), tmp + '-e.json', tmp + '-s.json', process.argv[2] || '240'], { env: { ...process.env, SP_LOCAL: SP } }).toString().trim());
    for (const c of JSON.parse(fs.readFileSync(tmp + '-s.json', 'utf8'))) for (const m of c.m) if (m.t && !lixo(m) && !tem(m, c.c) && !achados.some(x => R.mesmoTitulo(x.t, m.t))) achados.push({ de: c.n, cidade: c.c, t: m.t, ini: m.ini, fim: m.fim, u: m.u, ...(m.a ? { a: m.a } : {}), ...(m.ini && m.fim && !m.ded ? { certo: 1 } : {}), ...(m.sd ? { semdata: 1 } : {}), ...(m.ded ? { ano: 'deduzido' } : {}) }); } catch (e) { console.log('buscador:', e.message.slice(0, 200)); }
  const r = importa(D, lote, HOJE), lin = l => l.map(x => JSON.stringify(x)).join(',\n');
  if (r.mostras) fs.writeFileSync('dados.json', `{\n"cidades":[\n${lin(D.cidades)}\n],\n"casas":[\n${lin(D.casas)}\n],\n"mostras":[\n${lin(D.mostras)}\n]}\n`);
  let V = []; try { V = JSON.parse(fs.readFileSync('achados.json', 'utf8')); } catch (e) { /* primeira ronda */ }
  const velho = new Map(V.map(x => [x.u + x.t, x])), fica = achados.map(x => ({ visto: (velho.get(x.u + x.t) || {}).visto || HOJE, ...((velho.get(x.u + x.t) || {}).nao ? { nao: 1 } : {}), ...x }));
  /* o que um site não respondeu hoje continua na lista até vencer; "nao": 1 marca o que já foi conferido e recusado */
  V.forEach(x => { if (!fica.some(y => y.u === x.u && y.t === x.t) && (!x.fim || x.fim >= HOJE) && !tem(x, x.cidade) && !lixo(x)) fica.push(x); });
  /* primeiro o que tem começo e fim escritos na página; por último o que veio sem data */
  const peso = x => (x.nao ? 9 : 0) + (x.certo ? 0 : x.semdata ? 2 : 1); fica.sort((x, y) => peso(x) - peso(y) || String(x.cidade || '').localeCompare(String(y.cidade || '')));
  fs.writeFileSync('achados.json', '[\n' + fica.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  console.log(`${r.mostras} entraram sozinhas; ${fica.filter(x => !x.nao).length} para conferir em achados.json, ${fica.filter(x => !x.nao && x.certo).length} com começo e fim`); process.exit(0);
})();
