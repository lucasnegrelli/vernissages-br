#!/usr/bin/env node
/* melhora.js — troca foto em baixa pela mesma foto maior, quando a casa publicou uma. Sem IA; quem procura é o alta.js.
   Pega as mostras com foto abaixo de 1400 px e página fora do Instagram, procura e regrava img/<nome>.webp e -p.webp.
   Foto grande demais só no tamanho (esticada, sem detalhe novo) não entra.
   Uso: node melhora.js [sharp] [segundos]    ou    node melhora.js <sharp> 0 <achados.json> para aplicar uma busca já feita */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const X = process.argv[2] || 'sharp', seg = +process.argv[3] || 240, sharp = require(X); sharp.concurrency(2);
const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), casa = Object.fromEntries(D.casas.map(c => [c.id, c])), fora = u => u && !/instagram\.com/.test(u);
async function detalhe(f, antes) { /* o que some ao reduzir a nova para o tamanho da antiga: perto de zero é foto esticada */
  const m = await sharp(f).metadata(), g = await sharp(f).greyscale().raw().toBuffer(), r = await sharp(await sharp(f).resize(antes).png().toBuffer()).resize(m.width, m.height, { fit: 'fill' }).greyscale().raw().toBuffer();
  let e = 0, n = 0; for (let k = 0; k < Math.min(g.length, r.length); k += 7, n++) e += Math.abs(g[k] - r[k]); return e / n;
}
(async () => {
  let A;
  if (process.argv[4]) A = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  else {
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'alta-')), L = D.mostras.filter(m => m.img && Math.max(m.w, m.h) < 1400).map(m => ({ arq: path.resolve('img', m.img + '.webp'), t: m.t, a: m.a || '', urls: [...new Set([m.u, casa[m.v].site].filter(fora))] })).filter(x => x.urls.length);
    fs.writeFileSync(path.join(T, 'lista.json'), JSON.stringify(L));
    execFileSync(process.execPath, [path.join(__dirname, 'alta.js'), path.join(T, 'lista.json'), T, X, String(seg)], { stdio: 'inherit' });
    A = JSON.parse(fs.readFileSync(path.join(T, 'achados.json'), 'utf8'));
  }
  let n = 0;
  for (const a of A) {
    const nome = path.basename(a.arq, '.webp'), m = D.mostras.find(m => m.img === nome); if (!m) { console.log('sem mostra', nome); continue; }
    const d = await detalhe(a.novo, m.w); if (d < .5) { console.log('esticada, fica a antiga:', m.t, d.toFixed(2)); continue; }
    const b = fs.readFileSync(a.novo), g = await sharp(b).resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    if (g.info.width <= m.w) continue;
    fs.writeFileSync(`img/${nome}.webp`, g.data); await sharp(b).resize({ width: 760, height: 760, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`img/${nome}-p.webp`);
    console.log('trocada', m.t, m.w + 'x' + m.h, '->', g.info.width + 'x' + g.info.height, Math.round(g.data.length / 1024) + ' KB'); m.w = g.info.width; m.h = g.info.height; n++;
  }
  const lin = l => l.map(x => JSON.stringify(x)).join(',\n');
  if (n) fs.writeFileSync('dados.json', `{\n"cidades":[\n${lin(D.cidades)}\n],\n"casas":[\n${lin(D.casas)}\n],\n"mostras":[\n${lin(D.mostras)}\n]}\n`);
  console.log(n + ' foto(s) trocada(s) por versão maior');
})();
