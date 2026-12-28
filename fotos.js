/* Uso: node fotos.js <pasta-das-originais> <pasta-do-sharp>. Gera img/<nome>.webp (2000) e img/<nome>-p.webp (760) e anota largura e altura em dados.json. */
const fs = require('fs'), path = require('path'), sharp = require(process.argv[3]); sharp.concurrency(2);
const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
(async () => {
  for (const m of D.mostras) {
    if (!m.f) continue;
    const nome = slug(m.t) + '-' + m.v, b = await sharp(path.resolve(process.argv[2], m.f)).rotate().toBuffer();
    const g = await sharp(b).resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(`img/${nome}.webp`);
    await sharp(b).resize({ width: 760, height: 760, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`img/${nome}-p.webp`);
    m.img = nome; m.w = g.width; m.h = g.height; delete m.f;
  }
  const lin = l => l.map(x => JSON.stringify(x)).join(',\n');
  fs.writeFileSync('dados.json', `{\n"cidades":[\n${lin(D.cidades)}\n],\n"casas":[\n${lin(D.casas)}\n],\n"mostras":[\n${lin(D.mostras)}\n]}\n`);
})();
