#!/usr/bin/env node
/* alta.js — procura a MESMA foto em tamanho maior no site da casa. Sem IA.
   Abre a página da mostra (ou o site da casa), junta as imagens, tenta a versão original de cada uma (WordPress, Wix,
   Squarespace, Shopify, Artlogic guardam a grande ao lado da reduzida) e compara com a que já usamos. Só vale se for a
   mesma foto e pelo menos 25% maior; se a nossa for um recorte, refaz o mesmo recorte na grande. Respeita robots.txt e não insiste em quem recusa.

   Uso: node alta.js <lista.json> <pasta de saída> [sharp] [segundos]
   lista: [{ arq: caminho da foto de hoje, t: título, a: artista, urls: [páginas] }]
   saída: <pasta>/achados.json [{ arq, novo, de, para, fonte }] e as fotos novas */
const fs = require('fs'), path = require('path'), sharp = require(process.argv[4] || 'sharp'); sharp.concurrency(2);
const UA = { 'user-agent': 'vernissages-sp/1.0 (+https://vernissagessp.com.br/robo.html)' }, FIM = Date.now() + (+process.argv[5] || 50) * 1000;
const lista = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), saida = process.argv[3]; fs.mkdirSync(saida, { recursive: true });
const resta = () => FIM - Date.now(), liso = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const get = (u, t = 12000) => fetch(u, { headers: UA, signal: AbortSignal.timeout(Math.max(500, Math.min(t, resta()))), redirect: 'follow' });
const regras = {}, recusou = new Set();
async function pode(u) {
  const o = new URL(u); if (recusou.has(o.origin)) return false;
  regras[o.origin] = regras[o.origin] || get(o.origin + '/robots.txt', 7000).then(r => r.ok ? r.text() : '').catch(() => '');
  let nosso = false, novo = true; const nao = [], sim = [];
  for (const l of (await regras[o.origin]).split(/\r?\n/)) {
    const m = l.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*(#.*)?$/); if (!m) continue; const c = m[1].toLowerCase();
    if (c === 'user-agent') { if (novo) nosso = false; novo = false; if (m[2] === '*' || /vernissages/i.test(m[2])) nosso = true; continue; }
    novo = true; if (nosso && c === 'disallow' && m[2]) nao.push(m[2]); else if (nosso && c === 'allow' && m[2]) sim.push(m[2]);
  }
  const casa = p => { const f = p.endsWith('$'); return new RegExp('^' + (f ? p.slice(0, -1) : p).split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (f ? '$' : '')).test(o.pathname + o.search); };
  const maior = l => Math.max(-1, ...l.filter(casa).map(x => x.length)); return maior(nao) <= maior(sim) || maior(nao) < 0;
}
/* da reduzida para a original */
function grandes(u) {
  const v = new Set(), x = u.replace(/&amp;/g, '&');
  v.add(x.replace(/-\d{2,4}x\d{2,4}(?=\.\w{3,4}(\?|$))/, '').replace(/-scaled(?=\.)/, '').replace(/\?.*$/, ''));
  v.add(x.replace(/-\d{2,4}x\d{2,4}(?=\.\w{3,4}(\?|$))/, ''));
  if (/wixstatic/.test(x)) v.add(x.replace(/\/v1\/.*$/, ''));
  if (/squarespace/.test(x)) v.add(x.replace(/\?.*$/, '') + '?format=2500w');
  if (/artlogic|exhibit-e|\/images\/view\//.test(x)) v.add(x.replace(/\/[wh]_\d+,[^/]*(?=\/)/, '/w_2400,h_2400,c_limit'));
  v.add(x); return [...v];
}
async function digital(e) { return sharp(e, { failOn: 'none' }).resize(24, 24, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer(); }
function igual(a, b) { /* correlação por canal de cor: 1 é a mesma foto */
  let pior = 1; for (let c = 0; c < 3; c++) { let ma = 0, mb = 0, n = a.length / 3; for (let i = c; i < a.length; i += 3) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let s = 0, sa = 0, sb = 0; for (let i = c; i < a.length; i += 3) { const x = a[i] - ma, y = b[i] - mb; s += x * y; sa += x * x; sb += y * y; } pior = Math.min(pior, s / Math.sqrt(sa * sb + 1)); }
  return pior;
}
/* a nossa foto pode ser um recorte da original: procura a posição dela dentro da grande, em cinza e pequena */
async function cinza(e, w, h) { const { data } = await sharp(e, { failOn: 'none' }).resize(w, h, { fit: 'fill' }).greyscale().raw().toBuffer({ resolveWithObject: true }); return data; }
function ncc(G, gw, N, w, h, x, y) { let ma = 0, mb = 0; const n = w * h; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { ma += N[j * w + i]; mb += G[(y + j) * gw + x + i]; } ma /= n; mb /= n; let s = 0, sa = 0, sb = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = N[j * w + i] - ma, b = G[(y + j) * gw + x + i] - mb; s += a * b; sa += a * a; sb += b * b; } return s / Math.sqrt(sa * sb + 1); }
async function dentro(base, raz, f) {
  const gw = f.w >= f.h ? 72 : Math.round(72 * f.w / f.h), gh = Math.round(gw * f.h / f.w), G = await cinza(f.b, gw, gh); let m = { n: 0 };
  for (let k = 1; k >= .42; k -= .035) { let w = Math.round(gw * k), h = Math.round(w / raz); if (h > gh) { h = Math.round(gh * k); w = Math.round(h * raz); } if (w < 20 || h < 14 || w > gw || h > gh) continue; const N = await cinza(base, w, h);
    for (let y = 0; y <= gh - h; y++) for (let x = 0; x <= gw - w; x++) { const n = ncc(G, gw, N, w, h, x, y); if (n > m.n) m = { n, x: x / gw, y: y / gh, w: w / gw, h: h / gh }; } }
  if (m.n < .9) return null;
  /* afina em volta do melhor lugar, com mais pontos */
  const fw = 220, fh = Math.round(fw * f.h / f.w), G2 = await cinza(f.b, fw, fh); let r = { n: 0 };
  for (let k = .95; k <= 1.051; k += .0125) { const w = Math.min(fw, Math.round(m.w * k * fw)), h = Math.min(fh, Math.round(w / raz)); const N = await cinza(base, w, h), cx = Math.round(m.x * fw), cy = Math.round(m.y * fh);
    for (let y = Math.max(0, cy - 6); y <= Math.min(fh - h, cy + 6); y++) for (let x = Math.max(0, cx - 6); x <= Math.min(fw - w, cx + 6); x++) { const n = ncc(G2, fw, N, w, h, x, y); if (n > r.n) r = { n, x: x / fw, y: y / fh, w: w / fw, h: h / fh }; } }
  if (r.n < .965) return null; const c = { left: Math.round(r.x * f.w), top: Math.round(r.y * f.h) }; c.width = Math.min(f.w - c.left, Math.round(r.w * f.w)); c.height = Math.min(f.h - c.top, Math.round(c.width / raz)); return c;
}
const paginas = {};
function pagina(u) {
  return paginas[u] = paginas[u] || (async () => {
    if (resta() < 1500 || !await pode(u)) return null; const r = await get(u); if (r.status === 403 || r.status === 429) { recusou.add(new URL(u).origin); return null; } if (!r.ok) return null;
    const h = await r.text(), im = new Set(), lk = [];
    for (const m of h.matchAll(/["'(=\s,]((?:https?:)?\/\/?[^"'()\s,<>\\]+?\.(?:jpe?g|png|webp)(?:\?[^"'()\s,<>\\]*)?)/gi)) try { im.add(new URL(m[1].replace(/&amp;/g, '&'), r.url).href); } catch (e) { /* endereço torto */ }
    /* com vírgula no endereço (Artlogic, Wix) */
    for (const m of h.matchAll(/["'(]((?:https?:)?\/\/[^"'()\s<>\\]+?\.(?:jpe?g|png|webp)(?:\?[^"'()\s<>\\]*)?)(?=["')\s])/gi)) if (/\/[a-z]+_\d+,/.test(m[1])) try { im.add(new URL(m[1].replace(/&amp;/g, '&'), r.url).href); } catch (e) { /* idem */ }
    for (const m of h.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{0,400}?)<\/a>/gi)) try { lk.push([new URL(m[1].replace(/&amp;/g, '&'), r.url).href, liso(m[2].replace(/<[^>]+>/g, ' ') + ' ' + m[1])]); } catch (e) { /* idem */ }
    return { im: [...im].filter(x => !/logo|icon|sprite|avatar|favicon/i.test(x)), lk };
  })().catch(() => null);
}
const vistas = {};
function foto(u) { return vistas[u] = vistas[u] || (async () => { if (resta() < 1500 || !await pode(u)) return null; const r = await get(u, 15000); if (!r.ok || +r.headers.get('content-length') > 3e7) return null; const b = Buffer.from(await r.arrayBuffer()), m = await sharp(b, { failOn: 'none' }).metadata(); return m.width ? { b, w: m.width, h: m.height, d: await digital(b) } : null; })().catch(() => null); }
async function procura(x) {
  const base = fs.readFileSync(x.arq), m = await sharp(base).metadata(), d = await digital(base), alvo = Math.max(m.width, m.height), raz = m.width / m.height;
  const pal = liso(x.t + ' ' + (x.a || '')).split(/[^a-z0-9]+/).filter(p => p.length > 4), bate = s => pal.filter(p => s.includes(p)).length;
  let fila = x.urls.slice(); const vi = new Set(), im = new Set();
  for (let nivel = 0; nivel < 3 && fila.length; nivel++) {
    const P = (await Promise.all(fila.map(u => { vi.add(u); return pagina(u); }))).filter(Boolean), prox = [];
    for (const p of P) { p.im.forEach(i => im.add(i)); for (const [u, s] of p.lk) if (!vi.has(u) && new URL(u).origin === new URL(x.urls[0]).origin && !/\.(pdf|jpe?g|png|zip)$/i.test(u)) { const n = bate(s); if (n || (nivel < 1 && /exposic|exhibition|programac|mostra|em-cartaz/.test(s))) prox.push([n, u]); } }
    fila = [...new Map(prox.sort((a, b) => b[0] - a[0]).map(q => [q[1], q])).keys()].slice(0, 6);
  }
  /* primeiro as que têm o nome da mostra ou o mesmo arquivo no endereço */
  const ord = [...im].sort((a, b) => bate(liso(b)) - bate(liso(a))).slice(0, 60); let melhor = null, i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < ord.length && resta() > 1500) { const u = ord[i++], pq = await foto(u); if (!pq || pq.w < 120) continue;
      if (Math.abs(pq.w / pq.h / raz - 1) > .03 || igual(d, pq.d) < .97) { /* recorte */
        if (!await dentro(base, raz, pq)) continue;
        for (const g of grandes(u)) { const f = await foto(g), c = f && await dentro(base, raz, f); if (c && Math.max(c.width, c.height) >= alvo * 1.25 && (!melhor || c.width > melhor.w)) melhor = { ...f, w: c.width, h: c.height, c, fonte: g }; } continue; }
      for (const g of grandes(u)) { const f = await foto(g); if (f && Math.abs(f.w / f.h / raz - 1) <= .03 && igual(d, f.d) >= .97 && Math.max(f.w, f.h) >= alvo * 1.25 && (!melhor || f.w > melhor.w)) melhor = { ...f, fonte: g }; } }
  }));
  return { x, lidas: im.size, de: [m.width, m.height], melhor };
}
(async () => {
  const A = []; let i = 0, sem = 0, nada = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { while (i < lista.length && resta() > 3000) { const k = i++, x = lista[k]; let r; try { r = await procura(x); } catch (e) { console.log('erro', x.t, e.message); continue; }
    if (r.melhor) { const novo = path.join(saida, k + '.jpg'); let s = sharp(r.melhor.b, { failOn: 'none' }); s = r.melhor.c ? s.extract(r.melhor.c) : s.rotate(); await s.resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 90 }).toFile(novo); A.push({ arq: x.arq, t: x.t, novo, de: r.de, para: [r.melhor.w, r.melhor.h], fonte: r.melhor.fonte, recorte: !!r.melhor.c }); console.log('MAIOR', r.de.join('x'), '->', r.melhor.w + 'x' + r.melhor.h, x.t); }
    else if (!r.lidas) { sem++; console.log('site não abriu ou não deixa', x.t); } else { nada++; console.log('nada maior', x.t, '(' + r.lidas + ' imagens)'); } } }));
  fs.writeFileSync(path.join(saida, 'achados.json'), JSON.stringify(A, null, 1)); console.log(`alta: ${A.length} maiores, ${nada} sem versão maior, ${sem} sem leitura, ${lista.length - i} não deu tempo`); process.exit();
})();
