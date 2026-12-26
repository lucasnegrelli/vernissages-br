#!/usr/bin/env node
/* letra.js — prepara a obra que veste a palavra na abertura. Recorta por dentro da moldura (canto de parede e de quadro
   não entra na letra) e grava img/letra/<cidade>.webp com pelo menos 2000 px. Obra menor que isso é ampliada aqui, com
   filtro melhor que o do navegador, e anotada como tal em letra.json. Sem IA.
   Uso: node letra.js <sharp> <lista.json>   lista: [{c, img, de, x, y, w, h}] em frações da foto */
const fs = require('fs'), sharp = require(process.argv[2]); sharp.concurrency(2);
(async () => {
  const L = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')); fs.mkdirSync('img/letra', { recursive: true });
  let A = {}; try { A = JSON.parse(fs.readFileSync('letra.json', 'utf8')); } catch (e) { /* primeira vez */ }
  for (const o of L) {
    const m = await sharp(o.de).rotate().toBuffer({ resolveWithObject: true }), W = m.info.width, H = m.info.height;
    const r = { left: Math.round((o.x || 0) * W), top: Math.round((o.y || 0) * H), width: Math.round((o.w || 1) * W), height: Math.round((o.h || 1) * H) };
    r.width = Math.min(r.width, W - r.left); r.height = Math.min(r.height, H - r.top);
    const alvo = Math.min(2400, Math.max(2000, r.width)), amp = alvo / r.width;
    let s = sharp(m.data).extract(r).resize({ width: alvo, kernel: 'lanczos3' }); if (amp > 1.05) s = s.sharpen({ sigma: Math.min(2, .7 * amp), m1: .4, m2: 1.6 });
    const g = await s.webp({ quality: 72 }).toFile(`img/letra/${o.c}.webp`);
    A[o.c] = { img: o.img, w: g.width, h: g.height, orig: r.width }; console.log(o.c.padEnd(16), 'recorte', r.width + 'x' + r.height, amp > 1.05 ? 'ampliada x' + amp.toFixed(2) : 'inteira', Math.round(g.size / 1024) + ' KB');
  }
  fs.writeFileSync('letra.json', JSON.stringify(A, null, 1) + '\n');
})();
