#!/usr/bin/env node
/* buscador.js — entra no site de cada casa de arte do Brasil e acha as exposições em cartaz. Só regra, sem IA.
   Para cada site: abre a home, acha a página de exposições pelo menu, abre cada mostra e lê título, período e foto.
   Lê também o que o site já entrega organizado (JSON-LD de evento e a agenda do WordPress).
   Não publica: grava um JSON com o que achou e quanto confia. Quem decide o que entra é o importa.js.
   Respeita o robots.txt, se apresenta com nome e endereço, abre uma página por vez em cada site e não insiste em quem recusa.
   As regras de data e de título são as do sites-mostras.js, do vernissages-sp (pasta em SP_LOCAL).
   Uso: node buscador.js <casas.json> <saida.json> [segundos] [de] [ate]    casas: [{n, site, c, uf}] */
'use strict';
const fs = require('fs'), path = require('path');
const R = require(path.join(process.env.SP_LOCAL || path.join(__dirname, '../VernissagesSP'), 'sites-mostras.js'));
const { AVISO, norm, itens, detalhe, vale, limpa, titulavel, nome, passou } = require('./leitor.js');
const UA = 'vernissages-sp/1.0 (+https://vernissagessp.com.br/robo.html)', HOJE = process.env.HOJE || new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const [, , ENTRA, SAI, SEG = 55, DE = 0, ATE = 1e9] = process.argv, FIM = Date.now() + SEG * 1000, JUNTOS = 36, MAXP = 16;
const dom = u => new URL(u).hostname.replace(/^www\./, '');
const GUARDA = process.env.GARIMPO_CACHE, chave = u => path.join(GUARDA, require('crypto').createHash('md5').update(u).digest('hex'));
async function pega(u) { // GARIMPO_CACHE guarda as páginas no disco: serve para testar a regra sem bater de novo no site
  if (!GUARDA) return baixa(u);
  const f = chave(u); try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.e) throw new Error(j.e); return j; } catch (e) { if (e.code !== 'ENOENT') throw e; }
  try { const p = await baixa(u); fs.writeFileSync(f, JSON.stringify(p)); return p; } catch (e) { const m = String(e.message || e.name); if (!/tempo/.test(m)) fs.writeFileSync(f, JSON.stringify({ e: m })); throw e; }
}
async function baixa(u) {
  if (Date.now() > FIM) throw new Error('tempo');
  if (!await R.permitido(u)) throw new Error('robots');
  const r = await fetch(u, { headers: { 'user-agent': UA, 'accept-language': 'pt-BR,pt;q=0.9' }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!/html|json|xml/i.test(r.headers.get('content-type') || 'html')) throw new Error('não é página');
  return { h: (await r.text()).slice(0, 1.5e6), u: r.url };
}
/* menu: o quanto o link parece levar à lista de exposições */
const nota = l => { const t = R.norm(l.t), p = R.norm(decodeURI(new URL(l.u).pathname));
  if (/passad|anterior|encerrad|arquivo|past|virtua|online|permanente|acervo|loja|curso|edital|visita|imprensa/.test(t + ' ' + p)) return 0;
  if (/^(em cartaz|exposicoes atuais|exposicoes em cartaz|exposicao atual|exposicoes temporarias|current|mostras em cartaz|exposicoes de curta duracao)$/.test(t)) return 9;
  if (/^(exposicoes|exposicao|exhibitions?|mostras?|exposiciones)$/.test(t)) return 8;
  if (/exposic|exhibition|mostras|em-cartaz/.test(p.split('/').filter(Boolean).pop() || '') && p.split('/').filter(Boolean).length < 4) return 6;
  if (/^(programacao|agenda|eventos|programme|calendario|o que fazer)$/.test(t)) return 4; return 0; };
const CAPITAIS = ['sao-paulo', 'rio-de-janeiro', 'belo-horizonte', 'brasilia', 'salvador', 'curitiba', 'porto-alegre', 'recife', 'fortaleza', 'new-york', 'lisboa', 'paris'];
const EXPO = /exposi|exhibit|mostra|em-?cartaz|expo\b|programac|evento|agenda|event/i, NADA = /passad|anterior|encerrad|\/page\/|categor|\/tag\/|\.pdf|\.jpe?g|\.png|mailto:|feed|wp-json|login|carrinho|#/i;
const RUIM = /^(programacao|agenda|servico|eventos?|permanentes?|vem ai|informac|arquivo|exposic(ao|oes)( coletiva| de longa duracao| permanente)?$|de longa duracao|clube de|curso|oficina|visita|horario|ingresso|noticias?|home|inicio)|\bteatro\b|^cinema|cineclube|mostra de cinema|show\b|concerto|espetaculo|inscric|edital|workshop|palestra|seminario|feira de|colonia de ferias/;
const fechado = p => vale(p, HOJE);
function ld(h, u) { const o = []; for (const m of h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) { let j; try { j = JSON.parse(m[1]); } catch (e) { continue; }
  const anda = x => { if (Array.isArray(x)) return x.forEach(anda); if (!x || typeof x !== 'object') return; if (/event|exhibition/i.test(String(x['@type'])) && x.name && x.startDate && x.endDate) o.push({ t: R.decodifica(String(x.name)).trim(), ini: String(x.startDate).slice(0, 10), fim: String(x.endDate).slice(0, 10), u: x.url || u, tipo: String(x['@type']), img: [].concat(x.image || [])[0] }); Object.values(x).forEach(anda); }; anda(j); } return o; }
/* o mapa que o site entrega ao Google: só endereço de exposição, do mexido mais recente para trás */
async function mapa(base) { const O = new URL(base).origin, vi = new Set(), E = []; let f = []; for (const s of ['/sitemap.xml', '/wp-sitemap.xml', '/sitemap_index.xml']) { try { const p = await pega(O + s); if (/<(urlset|sitemapindex)/.test(p.h)) { f = [p]; break; } } catch (e) { if (/tempo/.test(e.message)) throw e; } }
  const le = p => [...p.h.matchAll(/<(url|sitemap)>([\s\S]*?)<\/\1>/g)].map(m => ({ k: m[1], u: R.decodifica((m[2].match(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+)/) || [])[1] || '').trim(), d: (m[2].match(/<lastmod>([^<]+)/) || [])[1] || '' }));
  if (!f.length) return []; let L = le(f[0]); const subs = L.filter(x => x.k === 'sitemap').sort((a, b) => /expos|exhib|mostra|event|program/i.test(b.u) - /expos|exhib|mostra|event|program/i.test(a.u)).slice(0, 4); for (const s of subs) { try { L = L.concat(le(await pega(s.u))); } catch (e) { if (/tempo/.test(e.message)) throw e; } }
  L.forEach(x => { if (x.k !== 'url' || vi.has(x.u) || NADA.test(x.u)) return; vi.add(x.u); let q; try { q = new URL(x.u).pathname; } catch (e) { return; } if (/exposi[cç]|exhibition|mostras?\b|\/em-cartaz/i.test(decodeURI(q)) && q.split('/').filter(Boolean).length > 1) E.push(x); }); const V = new Date(Date.parse(HOJE) - 400 * 864e5).toISOString(); return E.filter(x => !x.d || x.d > V).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 12).map(x => x.u); }
/* página achada pelo caminho: tem de falar de exposição, e não ser peça, filme ou notícia da casa */
const outra = (h, t, u) => { const x = R.norm(R.semTags(h.replace(/<(nav|header|footer)\b[\s\S]*?<\/\1>/gi, ' '))), i = Math.max(0, x.indexOf(R.norm(t).slice(0, 22))), p = x.slice(Math.max(0, i - 160), i + 1600), q = x.slice(Math.max(0, i - 90), i + 260);
  if (/exposic|exhibition|\bmostra\b/i.test(u)) return !/^\W*(teatro|cinema|danca|musica|show|palestra|oficina)\b/.test(q); return /exposic|exhibition|\bmostra (?:de|do|da|que|reune|apresenta|individual|coletiva|fotografica)|individual d|coletiva|curadori/.test(p) && !/\b(teatro|cinema|danca|musica|espetaculo|concerto|filmes|dramaturgia|elenco|oficina)\b/.test(q); };
/* o endereço da página costuma ser o nome da mostra: conta quanto do título está nele, a partir da primeira palavra */
const noEnd = (t, u) => { let p = ''; try { p = R.norm(decodeURI(new URL(u).pathname)).split('/').filter(Boolean).pop() || ''; } catch (e) { return 0; } const w = R.norm(t).split(/[^a-z0-9]+/).filter(Boolean); if (!w.length || !p.startsWith(w[0])) return 0; let n = 0; for (const x of w) if (p.includes(x)) n += x.length; return n; };
async function casa(c) {
  const o = { ix: [], k: c.k, n: c.n, c: c.c, uf: c.uf, site: c.site, ll: c.ll, ig: c.ig, m: [] }, poe = (m, via) => { const cru = rabo(String(m.t || '')), cl = limpa(cru); m = { ...m, t: cru.length < 90 && noEnd(cru, m.u) > noEnd(cl, m.u) ? cru : cl }; const k = R.norm(m.t); if (m.t.length < 2 || m.t.length > 130 || RUIM.test(k) || donoDoSite(k) || !titulavel(m.t) || /\b(?:lisboa|new york|nova york|miami|londres|paris)\b/.test(k) && k.length < 60 && /\b(?:em|in)\b/.test(k) || longe(m) || (!m.sd && !fechado(m))) return;
    /* a mesma mostra vista duas vezes: fica a versão com mais data, e a página própria ganha da lista */
    const x = o.m.find(x => R.norm(x.t) === k || (m.u && x.u === m.u && !o.ix.includes(m.u) && x.fim === m.fim) || (R.mesmoTitulo(x.t, m.t) && (x.sd || m.sd || x.fim === m.fim || x.u === m.u))); if (!x) { o.m.push({ ...m, via }); return; } if (x.u === m.u && m.t.length < 90 && noEnd(m.t, m.u) > noEnd(x.t, m.u)) { x.a = x.a || x.t; x.t = m.t; } else if (R.norm(x.t) !== k && !R.mesmoTitulo(x.t, m.t) && !x.a) x.a = m.t; const p = y => (y.fim ? 2 : 0) + (y.ini ? 1 : 0) - (y.ded ? .5 : 0); if (p(m) > p(x)) { x.ini = m.ini; x.fim = m.fim; x.ded = m.ded; delete x.sd; } if (via === 'página' && x.via !== 'página') { x.u = m.u; x.via = via; if (m.perto) x.perto = m.perto; } x.img = x.img || m.img; if (m.imgs && !x.imgs) x.imgs = m.imgs; };
  /* a própria página diz que é em outra cidade, e não fala da nossa */
  const cid = R.norm(String(c.c || '')).replace(/-/g, ' '), foraDaqui = x => { x = R.norm(x).slice(0, 330); const f = ['sao paulo', 'rio de janeiro', 'belo horizonte', 'brasilia', 'salvador', 'curitiba', 'porto alegre', 'recife', 'fortaleza', 'new york', 'nova york', 'lisboa', 'comporta'].filter(y => new RegExp('(?:\\||,|-|–|·|em|galeria|nara roesler|carioca)\\s*' + y).test(x)); return f.length > 0 && !!cid && !x.includes(cid); };
  /* rede com várias sedes: endereço de outra cidade não é desta casa */
  const aqui = R.norm(String(c.c || '')).replace(/[^a-z]+/g, '-'), longe = m => { let q = ''; try { q = R.norm(decodeURI(new URL(m.u).pathname)); } catch (e) { return false; } const f = CAPITAIS.filter(x => q.includes('/' + x + '/') || q.includes('/' + x + '-')); return f.length > 0 && !!aqui && !f.some(x => x === aqui); };
  const donoDoSite = k => { const s = R.norm(o.tit || ''), n = R.norm(c.n); return k === n || n.includes(k) && k.length > 5 || k.includes(n) && k.length < n.length + 14 || s.split(/ [|–—-] /).some(x => x.trim() === k) && !/exposi|mostra/.test(k) && k.length < 40; };
  const rabo = s => { const p = s.split(' | '); return p.length > 1 && (/^[A-ZÀ-Ú0-9 &]{2,8}$/.test(p[p.length - 1]) || R.norm(o.tit || '').includes(R.norm(p[p.length - 1]))) ? p.slice(0, -1).join(' | ') : s; };
  let H; try { H = await pega(c.site); } catch (e) { try { if (/tempo|robots/.test(e.message)) throw e; H = await pega(c.site.replace(/^https:/, 'http:')); } catch (f) { o.e = String(f.message || f.name).slice(0, 40); return o; } }
  const tx = R.semTags(H.h); o.tit = R.semTags((H.h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').slice(0, 90); o.arte = (R.norm(o.tit + ' ' + tx).match(/exposic|galeria|obras|artista|arte contemp|artes visuais|museu/g) || []).length;
  const igs = [...H.h.matchAll(/instagram\.com\/([A-Za-z0-9._]{3,30})/g)].map(m => m[1]).filter(x => !/^(p|reel|explore|accounts|stories|tv)$/.test(x)); if (!o.ig && igs.length) o.ig = igs[0];
  const cep = tx.match(/((?:R(?:ua|\.)|Av(?:enida|\.)|Al(?:ameda|\.)|Pra[çc]a|P[çc]a\.|Rodovia|Travessa|Ladeira|Largo|Estrada)\s[^|©]{4,90}?\d{5}-?\d{3})/); if (cep) o.end = cep[1].slice(0, 140);
  ld(H.h, H.u).forEach(m => poe(m, 'dado'));
  const L = R.links(H.h, H.u).filter(l => { try { return dom(l.u) === dom(H.u); } catch (e) { return false; } });
  const ix = L.map(l => ({ ...l, z: (() => { try { return nota(l); } catch (e) { return 0; } })() })).filter(l => l.z).sort((a, b) => b.z - a.z).filter((l, i, a) => a.findIndex(x => x.u.replace(/\/$/, '') === l.u.replace(/\/$/, '')) === i && new URL(l.u).pathname !== '/').slice(0, 3);
  if (c.ler && !ix.some(x => x.u === c.ler)) ix.unshift({ u: c.ler, z: 9 });
  if (!ix.some(x => x.z >= 6)) for (const g of ['/exposicoes/', '/programacao/', '/exhibitions/']) { try { const p = await pega(new URL(g, H.u).href); if (new URL(p.u).pathname !== '/') { ix.push({ u: p.u, z: 6 }); break; } } catch (e) { if (/tempo/.test(e.message)) { o.e = 'tempo'; return o; } } }
  o.ix = ix.map(x => x.u); const pags = [H], fila = new Map();
  for (const x of ix) { try { pags.push(await pega(x.u)); } catch (e) { if (/tempo/.test(e.message)) { o.e = 'tempo'; return o; } } await new Promise(r => setTimeout(r, 200)); }
  /* a página de exposições às vezes só leva a outra: "Atuais", "Em cartaz" */
  { const mais = []; for (const p of pags.slice(1)) for (const l of R.links(p.h, p.u)) { try { if (dom(l.u) !== dom(H.u) || nota(l) < 8 || o.ix.includes(l.u) || mais.includes(l.u) || pags.some(q => q.u === l.u)) continue; mais.push(l.u); } catch (e) { /* link torto */ } } for (const u of mais.slice(0, 2)) { try { pags.push(await pega(u)); o.ix.push(u); } catch (e) { if (/tempo/.test(e.message)) { o.e = 'tempo'; return o; } } } }
  if (/wp-content/.test(H.h) && /tribe|events-calendar/.test(H.h)) { try { const j = JSON.parse((await pega(new URL('/wp-json/tribe/events/v1/events?per_page=30&start_date=' + HOJE, H.u).href)).h); (j.events || []).forEach(e => poe({ t: R.semTags(e.title), ini: e.start_date.slice(0, 10), fim: e.end_date.slice(0, 10), u: e.url, img: e.image && e.image.url, tipo: (e.categories || []).map(x => x.name).join(',') }, 'agenda')); } catch (e) { /* sem agenda aberta */ } }
  pags.forEach((p, i) => { ld(p.h, p.u).forEach(m => poe(m, 'dado')); const base = i ? new URL(p.u).pathname.replace(/\/$/, '') : null;
    for (const l of R.links(p.h, p.u)) { let q; try { if (dom(l.u) !== dom(H.u)) continue; q = new URL(l.u).pathname; } catch (e) { continue; } if (NADA.test(l.u) || o.ix.includes(l.u) || q === '/' || q.split('/').filter(Boolean).length < 1) continue;
      const v = (base && q.startsWith(base + '/') ? 3 : 0) + (EXPO.test(q) ? 2 : 0) + (R.periodos(l.t).some(fechado) ? 5 : 0) + (i && !L.some(x => x.u === l.u) ? 2 : 0) + (i === 1 ? 1 : 0); if (v > 2 && v > (fila.get(l.u) || 0)) fila.set(l.u, v); } });
  try { (await mapa(H.u)).forEach((u, i) => { if (!o.ix.includes(u)) fila.set(u, Math.max(fila.get(u) || 0, 4.5 - i / 10)); }); } catch (e) { o.e = 'tempo'; return o; }
  /* as mostras de cada página de lista; a home só vale com período inteiro */
  const sem = new Map(), dl = new Map(); pags.forEach((p, i) => { let r; try { r = itens(p.h, p.u, HOJE); } catch (e) { return; } r.com.forEach(m => { if (!i && !(m.ini && m.fim) && !(m.ini && !m.ded)) return; poe(m, 'lista'); if (m.u && m.u !== p.u) { try { if (dom(m.u) === dom(H.u) && !NADA.test(m.u)) { fila.set(m.u, 9); dl.set(m.u, m); } } catch (e) { /* link torto */ } } }); if (i) r.cabeca.forEach((u, j) => { try { if (dom(u) === dom(H.u) && !NADA.test(u)) fila.set(u, Math.max(fila.get(u) || 0, 7 - j / 10)); } catch (e) { /* link torto */ } });
    /* manchete da casa: "Museu inaugura “Tal”" */
    for (const l of R.links(p.h, p.u)) { try { if (dom(l.u) === dom(H.u) && !NADA.test(l.u) && /[“"«].{4,}[”"»]/.test(l.t) && /exposi|mostra|inaugura|individual/i.test(l.t)) fila.set(l.u, Math.max(fila.get(l.u) || 0, 5)); } catch (e) { /* link torto */ } } r.sem.forEach(m => { if (NADA.test(m.u)) return; if (!sem.has(m.u)) sem.set(m.u, m); fila.set(m.u, Math.max(fila.get(m.u) || 0, 8)); }); });
  const vistas = pags.slice();
  for (const [u] of [...fila].sort((a, b) => b[1] - a[1]).slice(0, MAXP)) { try { const p = await pega(u); vistas.push(p); const e = R.lerPagina(p.h, p.u, { v: c.n }, ''), s = sem.get(u), l = dl.get(u); let t = nome(p.h, c.n), y = l || s; if (y && (y.forte || (l && l.ini && l.fim && l.t.length > 3 && l.t.length < 80 && !R.mesmoTitulo(t || '', l.t)))) t = y.t; else if (!t || donoDoSite(R.norm(t)) || !titulavel(t)) t = (y || {}).t || (e.titulo && limpa(rabo(e.titulo))); if (t) { const d = e.duvida ? detalhe(p.h, HOJE, t) : { ini: e.ini, fim: e.fim, perto: e.perto };
      const img = (e.imgs || [])[0] || R.meta(p.h, 'og:image'), base = { t, u: p.u, img, imgs: (e.imgs || []).slice(0, 6) }; if (d && fechado(d) && foraDaqui(d.perto || '')) o.fora = (o.fora || []).concat({ t, u: p.u, ini: d.ini, fim: d.fim }); else if (d && fechado(d) && AVISO.test(norm((d.perto || '').slice(0, 260)))) { /* recesso ou inscrição */ } else if (d && fechado(d) && outra(p.h, t, u)) poe({ ...base, ...d, perto: (d.perto || '').slice(0, 320) }, 'página'); else if (s && !d && !passou(p.h, HOJE) && !/virtual|digital|\btour\b/i.test(u)) poe({ ...base, t: s.t.length < 90 ? s.t : t, sd: 1 }, 'página'); } ld(p.h, p.u).forEach(m => poe(m, 'dado')); } catch (e) { if (/tempo/.test(e.message)) { o.e = 'tempo'; break; } } await new Promise(r => setTimeout(r, 200)); }
  if (process.env.GARIMPO_TXT) o.txt = R.norm(vistas.map(p => R.semTags(p.h)).join(' ')).split(/[^a-z0-9]+/).filter(x => x.length > 2).join(' ').slice(0, 4e5);
  return o;
}
(async () => {
  const l = JSON.parse(fs.readFileSync(ENTRA, 'utf8')).slice(+DE, +ATE), sai = []; let i = 0;
  await Promise.all(Array.from({ length: JUNTOS }, async () => { while (i < l.length && Date.now() < FIM) { const c = l[i++]; try { sai.push(await casa(c)); } catch (e) { sai.push({ k: c.k, n: c.n, site: c.site, e: String(e.message).slice(0, 60), m: [] }); } } }));
  fs.writeFileSync(SAI, JSON.stringify(sai)); const ok = sai.filter(x => !x.e);
  console.log(`${sai.length} de ${l.length} sites; ${ok.length} abriram; ${sai.filter(x => x.ix && x.ix.length).length} com página de exposições; ${sai.filter(x => x.m.length).length} com mostra em cartaz; ${sai.reduce((a, x) => a + x.m.length, 0)} mostras`);
  process.exit(0);
})();
