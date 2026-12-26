#!/usr/bin/env node
/* paleta.js — quanto cada obra tem de cada cor, para o "Cadê aquela azul?" da home. Sem IA: conta pixel.
   Grava paleta.json; só mede o que ainda não está lá. Uso: node paleta.js [sharp] */
const fs = require('fs'), sharp = require(process.argv[2] || 'sharp'); sharp.concurrency(2);
const SP = 'https://vernissagessp.com.br', d = JSON.parse(fs.readFileSync('dados.json', 'utf8')), sp = JSON.parse(fs.readFileSync('sp.json', 'utf8')).l;
let P = {}; try { P = JSON.parse(fs.readFileSync('paleta.json', 'utf8')); } catch (e) { /* primeira vez */ }
const local = i => `img/${i}-p.webp`, remota = i => `${SP}/img/p/${encodeURIComponent(i.replace(/^img\//, ''))}.webp`;
const fila = [...d.mostras.filter(m => m.img).map(m => [m.img, local(m.img)]), ...sp.filter(m => m.img).map(m => [m.img, remota(m.img)])];
const cor = (h, s, v) => v < .2 || s < .28 ? (s < .16 ? 'pb' : '') : h < 14 || h >= 338 ? 'vermelha' : h < 40 ? '' : h < 68 ? 'amarela' : h < 165 ? 'verde' : h < 255 ? 'azul' : '';
(async () => {
  let n = 0; const vivas = new Set(fila.map(f => f[0])); for (const k in P) if (!vivas.has(k)) delete P[k];
  await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) { const [k, u] = fila.shift(); if (P[k]) continue; try {
    const b = /^http/.test(u) ? Buffer.from(await (await fetch(u, { headers: { 'user-agent': 'vernissages-sp/1.0 (+https://vernissagessp.com.br/robo.html)' }, signal: AbortSignal.timeout(15000) })).arrayBuffer()) : fs.readFileSync(u);
    const m = await sharp(b).metadata(), { data, info } = await sharp(b).resize(48, 48, { fit: 'fill' }).flatten({ background: '#fff' }).raw().toBuffer({ resolveWithObject: true }), c = {};
    for (let i = 0; i < data.length; i += info.channels) { const [r, g, z] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255], x = Math.max(r, g, z), y = Math.min(r, g, z), e = x - y; const h = !e ? 0 : x === r ? ((g - z) / e * 60 + 360) % 360 : x === g ? (z - r) / e * 60 + 120 : (r - g) / e * 60 + 240, q = cor(h, x ? e / x : 0, x); if (q) c[q] = (c[q] || 0) + 1; }
    for (const q in c) c[q] = +(c[q] / 2304).toFixed(2); P[k] = { r: +(m.width / m.height).toFixed(3), ...c }; n++; } catch (e) { console.log('  !', k, e.message.slice(0, 60)); } } }));
  fs.writeFileSync('paleta.json', JSON.stringify(Object.fromEntries(Object.entries(P).sort())).replace(/\},"/g, '},\n"')); console.log(`paleta: ${n} medidas novas, ${Object.keys(P).length} no total`);
})();
