#!/usr/bin/env node
/* jornais.js — acha mostra pela notícia. Só regra, sem IA.
   Lê a etiqueta "exposição" e a editoria de cultura dos jornais e secretarias de jornais.json (feed ou página comum),
   abre as notícias de arte dos últimos 120 dias e tira nome da mostra, fim e casa, quando a casa é do cadastro.
   Nada entra no site por aqui: o garimpo.js põe o resultado em achados.json, para conferir.
   Uso: node jornais.js [saida.json] [segundos]     (SP_LOCAL = pasta do vernissages-sp) */
'use strict';
const fs = require('fs'), path = require('path');
const R = require(path.join(process.env.SP_LOCAL || path.join(__dirname, '../VernissagesSP'), 'sites-mostras.js'));
const UA = 'vernissages-sp/1.0 (+https://vernissagessp.com.br/robo.html)', DIA = 864e5;
const MES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], d2 = n => String(n).padStart(2, '0');
const ENT = { nbsp: ' ', amp: '&', quot: '"', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', atilde: 'ã', otilde: 'õ', acirc: 'â', ecirc: 'ê', ocirc: 'ô', agrave: 'à', ccedil: 'ç', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Atilde: 'Ã', Acirc: 'Â', Ecirc: 'Ê', Ocirc: 'Ô', Ccedil: 'Ç', ordm: 'º', ordf: 'ª' };
const ent = s => s.replace(/&(\w+);/g, (m, n) => ENT[n] || m).replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)));
const texto = h => ent(ent(h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|nav|header|footer|aside|form|svg|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<(em|i)\b[^>]*>([^<]{4,110})<\/\1>/gi, ' “$2” ').replace(/<\/(p|div|li|h\d|br|tr)>|<br\s*\/?>/gi, ' \n ').replace(/<[^>]+>/g, ' '))).replace(/[ \t\r]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
/* título de notícia que fala de mostra de arte; palco, cinema, feira e curso ficam de fora */
const ARTE = /exposi[çc]|\bmostras?\b|vernissage|artes? visuais|\bmuseus?\b|galeria de arte|\bpinturas?\b|gravuras?|esculturas?|fotografias?/i;
const NAO = /\bfilmes?\b|cinema|teatr|espet[áa]culo|\bdan[çc]a\b|\bshows?\b|festival|\bcurso|oficina|edital|inscri[çc]|concurso|leil[ãa]o|agropecu|gado|ve[íi]culos|\bcarros?\b|motos?\b|cachorr|\bc[ãa]es\b|noivas|morre|furto|roub|inc[êe]ndi|assalt|obras? (?:de|da|do) (?:rua|avenida|ponte|reforma)|encerrou|encerrad/i;
const deArte = t => ARTE.test(t) && !NAO.test(t);
/* último dia da mostra, contado a partir do dia da notícia: "até 4 de abril" numa notícia de novembro é do ano seguinte */
function fimDe(t, pub, hoje) {
  const semPub = !pub; pub = pub || hoje; /* sem a data da notícia, só vale fim com o ano escrito */
  const n = R.norm(t), a0 = +pub.slice(0, 4), v = [];
  const poe = (d, m, a) => { if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31) || semPub && !a) return; let f = `${a || a0}-${d2(m)}-${d2(d)}`; if (!a && f < pub) f = `${a0 + 1}-${d2(m)}-${d2(d)}`; if (f >= pub && Date.parse(f) - Date.parse(pub) < 420 * DIA) v.push(f); };
  for (const m of n.matchAll(/\bate\s+(?:o\s+)?(?:proximo\s+)?(?:dia\s+)?(?:(?:segunda|terca|quarta|quinta|sexta)(?:-feira)?,?\s*|sabado,?\s*|domingo,?\s*)?\(?(\d{1,2})[ºo°]?\s+de\s+([a-z]+)(?:\s+de\s+(20\d\d))?/g)) poe(+m[1], MES.indexOf(m[2]) + 1, m[3]);
  for (const m of n.matchAll(/\b(?:ate|a)\s+(?:o\s+)?(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(20\d\d|\d\d))?\b/g)) poe(+m[1], +m[2], m[3] && (m[3].length === 2 ? '20' + m[3] : m[3]));
  for (const m of n.matchAll(/\bde\s+\d{1,2}[ºo°]?(?:\s+de\s+[a-z]+(?:\s+de\s+20\d\d)?)?\s+a\s+(\d{1,2})\s+de\s+([a-z]+)(?:\s+de\s+(20\d\d))?/g)) poe(+m[1], MES.indexOf(m[2]) + 1, m[3]);
  if (!v.length) return ''; const c = {}; v.forEach(x => c[x] = (c[x] || 0) + 1); return Object.keys(c).sort((x, y) => c[y] - c[x] || (x < y ? 1 : -1))[0];
}
/* nome da mostra: entre aspas, logo depois de "exposição", "mostra", "individual" ou "coletiva"; ganha o que mais aparece */
function nomeDe(t) {
  const c = new Map(), soma = (x, p) => { x = x.replace(/\s+/g, ' ').replace(/^[\s,.:;–-]+|[\s,.;:]+$/g, ''); if (x.length < 3 || x.length > 110 || /^(exposi|mostra)/i.test(x) && x.length < 12) return; c.set(x, (c.get(x) || 0) + p); };
  for (const m of t.matchAll(/(?:exposi[çc](?:ão|ões)|mostras?|individual|coletiva|retrospectiva|instala[çc]ão)[^“”"‘’'\n.]{0,60}[“"‘']([^“”"\n]{3,110}?)[”"’'](?=[\s,.;:)!?–-]|$)/gi)) soma(m[1], 3);
  for (const m of t.matchAll(/[“"]([^“”"\n]{3,110}?)[”"]/g)) if (c.has(m[1].trim())) soma(m[1], 1);
  return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}
/* casa do cadastro citada na notícia; nome genérico demais não conta */
function casaDe(t, casas) {
  const n = ' ' + R.norm(t).replace(/[^a-z0-9]+/g, ' ') + ' ', v = casas.map(k => { const x = R.norm(k.n).replace(/[^a-z0-9]+/g, ' ').trim(); return x.length < 5 ? null : { k, q: n.split(' ' + x + ' ').length - 1 }; }).filter(x => x && x.q).sort((a, b) => b.q - a.q);
  return v[0]?.k || null;
}
function links(h, base) {
  const it = h.split(/<(?:item|entry)[ >]/).slice(1), L = [];
  if (it.length) { for (const i of it) { const g = r => ent(((i.match(r) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '')).trim(), u = g(/<link>([\s\S]*?)<\/link>/) || (i.match(/<link[^>]+href="([^"]+)"/) || [])[1], d = new Date(g(/<(?:pubDate|published|dc:date|updated)>([^<]+)/)); if (u) L.push({ u, t: g(/<title[^>]*>([\s\S]*?)<\/title>/), pub: isNaN(d) ? '' : d.toISOString().slice(0, 10) }); } return L; }
  const m = new Map(), o = new URL(base).origin;
  for (const a of h.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) { let u; try { u = new URL(ent(a[1]), base); } catch (e) { continue; } if (u.origin !== o || u.pathname.split('/').pop().length < 18 && u.pathname.length < 40) continue; const t = texto(a[2]).replace(/\n/g, ' ') || ((a[0].match(/title="([^"]+)"/) || [])[1] || ''); if ((m.get(u.href) || '').length < t.length) m.set(u.href, t); }
  return [...m].map(([u, t]) => ({ u, t: t || decodeURIComponent(u.split('/').filter(Boolean).pop()).replace(/-/g, ' '), pub: '' }));
}
const publicada = h => { const m = h.match(/(?:article:published_time|datePublished|publish-date|date_published)["'][^>]{0,30}?["'](\d{4}-\d\d-\d\d)/i) || h.match(/"datePublished"\s*:\s*"(\d{4}-\d\d-\d\d)/) || h.match(/<time[^>]+datetime=["'](\d{4}-\d\d-\d\d)/i); if (m) return m[1]; const p = texto(h.slice(0, 200000)).match(/(?:publicad[oa]|postad[oa]|atualizad[oa])[^\d\n]{0,24}(\d\d)\/(\d\d)\/(20\d\d)/i); return p ? `${p[3]}-${p[2]}-${p[1]}` : ''; };
/* uma notícia lida: devolve a mostra ou null */
function noticia(h, x, casas, hoje) {
  const pub = publicada(h) || x.pub; if (pub && (pub > hoje || Date.parse(hoje) - Date.parse(pub) > 120 * DIA)) return null;
  const art = (h.match(/<article\b[\s\S]*<\/article>/i) || [h])[0], tit = ent((h.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"]*?)["']\s*\/?>/i) || [])[1] || x.t), corpo = tit + '\n' + texto(art).slice(0, 9000), n = nomeDe(corpo), t = n || (ARTE.test(tit) || !ARTE.test(x.t) ? tit.split(/\s+[|–-]\s+/)[0] : x.t.replace(/^exposi[çc][ãa]o\s*[:–-]\s*/i, '')).trim(), /* título da página às vezes é só o nome do site */ fim = fimDe(corpo, pub, hoje);
  if (!t || !fim || fim < hoje) return null; const k = casaDe(corpo, casas); return { t, fim, ...(pub ? { pub } : {}), u: x.u, ...(n ? {} : { semnome: 1 }), ...(k ? { v: k.id, casa: k.n } : {}) };
}
/* o intervalo que o site pede no robots.txt, em segundos */
const intervalo = t => { let vale = false, v = 0; for (const l of t.split(/\r?\n/)) { const m = l.match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue; if (/^user-agent$/i.test(m[1])) vale = m[2] === '*'; else if (vale && /^crawl-delay$/i.test(m[1])) v = Math.max(v, +m[2] || 0); } return v; };
module.exports = { intervalo, deArte, fimDe, nomeDe, casaDe, links, noticia, texto };
if (require.main === module) (async () => {
  const ate = Date.now() + (+process.argv[3] || 60) * 1000, hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), F = JSON.parse(fs.readFileSync('jornais.json', 'utf8')), S = [], rel = [];
  const pega = async u => { if (Date.now() > ate) throw new Error('sem tempo'); if (!await R.permitido(u)) throw new Error('robots'); const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); };
  /* um site por vez em cada fila, com respiro entre as páginas do mesmo jornal */
  const ritmo = async o => { try { const r = await fetch(o + '/robots.txt', { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(8000) }); return r.ok ? intervalo(await r.text()) : 0; } catch (e) { return 0; } };
  const porSite = {}; for (const f of F) (porSite[new URL(f.u).hostname] ||= []).push(f);
  const fila = Object.values(porSite); await Promise.all([...Array(12)].map(async () => { for (let s; (s = fila.shift());) { const vi = new Set(), espera = Math.max(400, 1000 * await ritmo(new URL(s[0].u).origin)); for (const f of s) { let l = [], n = 0, e = ''; try { l = links(await pega(f.u), f.u).filter(x => deArte(x.t) && !vi.has(x.u) && (!x.pub || Date.parse(hoje) - Date.parse(x.pub) < 120 * DIA)).slice(0, 14); } catch (x) { e = x.message; }
    const casas = D.casas.filter(k => !f.c || k.c === f.c);
    for (const x of l) { vi.add(x.u); if (espera > 400) { if (Date.now() + espera > ate) break; await new Promise(r => setTimeout(r, espera)); } try { const m = noticia(await pega(x.u), x, casas, hoje); if (m) { S.push({ de: new URL(f.u).hostname.replace(/^www\./, ''), cidade: f.c || (D.casas.find(k => k.id === m.v) || {}).c || '', ...m }); n++; } } catch (z) { e ||= z.message; if (/HTTP (403|429)|robots|sem tempo/.test(z.message)) break; } if (espera === 400) await new Promise(r => setTimeout(r, espera)); }
    rel.push([f.u, l.length, n, e]); } } }));
  const U = []; for (const m of S.sort((a, b) => (b.v ? 1 : 0) - (a.v ? 1 : 0))) if (!U.some(x => R.mesmoTitulo(x.t, m.t))) U.push(m);
  fs.writeFileSync(process.argv[2] || 'jornais-saida.json', JSON.stringify(U, null, 1)); if (process.env.VER) rel.sort((a, b) => b[2] - a[2]).forEach(r => console.log(r.join(' | '))); console.log(`jornais: ${F.length} fontes, ${rel.reduce((s, r) => s + r[1], 0)} notícias de arte, ${U.length} mostras`); process.exit(0);
})();
