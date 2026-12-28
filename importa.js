#!/usr/bin/env node
/* importa.js — põe um lote conferido no cadastro, sem repetir o que já existe. Sem IA.
   Uso: node importa.js <lote.json>
   lote: { cidades:[{s,n,uf,ll,z}], casas:[{id,c,n,end,ll,site,gal?}], mostras:[{v,t,a?,ini?,fim?,u,f?}], corrige:[{v,t,...campos}] }
   f = nome do arquivo da foto original; depois rode fotos.js, cores.js e paleta.js. */
const fs = require('fs'), D = JSON.parse(fs.readFileSync('dados.json', 'utf8'));
const liso = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const igual = (a, b) => { const x = liso(a), y = liso(b); return x === y || (Math.min(x.length, y.length) > 7 && (x.startsWith(y) || y.startsWith(x))); };
const iso = d => !d || (/^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d)));
/* recusadas.json: mostras já conferidas e tiradas (ano errado, lugar errado). Não voltam. */
const RECUSADAS = fs.existsSync(__dirname + '/recusadas.json') ? JSON.parse(fs.readFileSync(__dirname + '/recusadas.json', 'utf8')) : [];
function importa(D, L, hoje = new Date().toISOString().slice(0, 10)) {
  const r = { cidades: 0, casas: 0, mostras: 0, corrigidas: 0, fora: [] };
  for (const c of L.cidades || []) if (!D.cidades.some(x => x.s === c.s)) { D.cidades.push(c); r.cidades++; }
  for (const k of L.casas || []) {
    if (D.casas.some(x => x.id === k.id || (x.c === k.c && liso(x.n) === liso(k.n)))) { r.fora.push('casa repetida: ' + k.n); continue; }
    if (!D.cidades.some(x => x.s === k.c) || !Array.isArray(k.ll)) { r.fora.push('casa sem cidade ou sem ponto no mapa: ' + k.n); continue; }
    D.casas.push(k); r.casas++;
  }
  for (const m of L.mostras || []) {
    const porque = !D.casas.some(x => x.id === m.v) ? 'casa desconhecida' : !m.t || !m.u ? 'sem título ou fonte' : !iso(m.ini) || !iso(m.fim) || (m.ini && m.fim && m.ini > m.fim) ? 'data errada' : m.fim && m.fim < hoje ? 'encerrada' : RECUSADAS.some(x => x.v === m.v && igual(x.t, m.t)) ? 'já recusada' : D.mostras.some(x => x.v === m.v && igual(x.t, m.t)) ? 'já está' : '';
    if (porque) { r.fora.push(porque + ': ' + m.t); continue; }
    const n = {}; for (const c in m) if (m[c] !== '' && m[c] != null) n[c] = m[c];
    D.mostras.push(n); r.mostras++;
  }
  for (const m of L.corrige || []) { const x = D.mostras.find(x => x.v === m.v && igual(x.t, m.t)); if (!x) { r.fora.push('não achei para corrigir: ' + m.t); continue; } const { v, t, ...resto } = m; Object.assign(x, resto); r.corrigidas++; }
  return r;
}
module.exports = { importa, igual };
if (require.main === module) {
  const r = importa(D, JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))), lin = l => l.map(x => JSON.stringify(x)).join(',\n');
  fs.writeFileSync('dados.json', `{\n"cidades":[\n${lin(D.cidades)}\n],\n"casas":[\n${lin(D.casas)}\n],\n"mostras":[\n${lin(D.mostras)}\n]}\n`);
  console.log(`${r.cidades} cidades, ${r.casas} casas, ${r.mostras} mostras novas, ${r.corrigidas} corrigidas`); r.fora.forEach(x => console.log('  fora:', x));
}
