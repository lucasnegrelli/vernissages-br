/* Uma vez só: transforma o contorno do IBGE (br.geo) em caminho SVG na projeção de Mercator, sem as ilhas oceânicas. */
const fs = require('fs'), g = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).features[0].geometry;
const my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
const P = g.coordinates.map(p => p[0]).filter(r => r.every(([x]) => x < -34)).map(r => r.map(([x, y]) => [x, -my(y)]));
let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; P.flat().forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
const k = 1000 / (x1 - x0), d = P.map(r => 'M' + r.map(([x, y]) => ((x - x0) * k).toFixed(1) + ' ' + ((y - y0) * k).toFixed(1)).join('L') + 'Z').join('');
fs.writeFileSync('brasil.json', JSON.stringify({ x0, y0, k, w: 1000, h: +((y1 - y0) * k).toFixed(1), d }));
