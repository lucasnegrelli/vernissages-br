/* Gera o site nacional a partir de dados.json. Sem dependência e sem IA: node gerar.js
   Mostra que passou da data some sozinha. São Paulo vem do acervo público do Vernissages SP. */
const fs = require('fs');
const SITE = 'https://vernissages.com.br', SP = 'https://vernissagessp.com.br';
const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), BR = JSON.parse(fs.readFileSync('brasil.json', 'utf8'));
const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dias = d => Math.round((Date.parse(d) - Date.parse(hoje)) / 864e5);
const dia = d => { const [a, m, x] = d.split('-').map(Number); return (x === 1 ? '1º' : x) + ' de ' + MES[m - 1] + (a !== +hoje.slice(0, 4) && dias(d) > 200 ? ' de ' + a : ''); };
/* sem data de término divulgada, a gente diz isso em vez de inventar; "sai" é só o dia em que a mostra deixa a página se ninguém reconferir */
const quando = m => m.ini && m.ini > hoje ? 'Abre em ' + dia(m.ini) : m.longa ? 'Longa duração' : !m.fim ? 'Término não divulgado' : dias(m.fim) === 0 ? 'Último dia' : m.mes ? 'Até ' + MES[+m.fim.slice(5, 7) - 1] : 'Até ' + dia(m.fim);
const casa = Object.fromEntries(D.casas.map(c => [c.id, c]));
const cidade = Object.fromEntries(D.cidades.map(c => [c.s, c]));
const vivas = D.mostras.filter(m => (m.fim || m.sai || '9') >= hoje).map(m => ({ ...m, k: casa[m.v] })).sort((a, b) => (a.fim || '9') < (b.fim || '9') ? -1 : 1);
const da = s => vivas.filter(m => m.k.c === s);
const my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
const pos = ([la, lo]) => [((lo - BR.x0) * BR.k / BR.w * 100).toFixed(2), ((-my(la) - BR.y0) * BR.k / BR.h * 100).toFixed(2)];
const rota = k => k.end ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(k.n + ', ' + k.end + ', ' + (k.cid || cidade[k.c].n)) : k.site;
const GLOBO = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.8 2.8 2.8 16.2 0 19M12 2.5c-2.8 2.8-2.8 16.2 0 19"/></svg>';

const CSS = fs.readFileSync('estilo.css', 'utf8');
function pagina({ t, desc, url, corpo, og, js = '', cls = '', extra = '' }) {
  const cid = D.cidades.map(c => `<a href="${c.fora || '/' + c.s + '/'}">${c.n}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:type" content="website">${og ? `<meta property="og:image" content="${SITE}/img/${og}.webp"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="/icone.svg" type="image/svg+xml"><link rel="preload" href="/fontes/Switzer-Variable.woff2" as="font" type="font/woff2" crossorigin>${extra}
<style>${CSS}</style></head><body class="${cls}">
<header><a class="lg" href="/">Vernissages</a><nav><a href="/#cidades">Cidades</a><a href="${SP}/editais.html">Editais</a><a href="${SP}/para-galerias.html">Galerias</a><a class="bt" href="${SP}/#divulgue">Divulgue</a></nav></header>
<main>${corpo}</main>
<footer><div class="fl"><p>Exposições pelo Brasil, cidade por cidade.</p><nav>${cid}</nav></div><div class="fg cabe"><a href="/">Vernissages</a></div>
<div class="fp"><small>Datas conforme divulgação das casas. Confirme antes de sair. Imagens: divulgação das casas. Contorno do Brasil: IBGE. <a href="${SP}/robo.html">Fontes e robô</a></small></div></footer>
<script>${CABE}${js}</script><script>window.goatcounter={path:function(p){return '/br'+p}}</script><script data-goatcounter="https://vernissages.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script></body></html>`;
}
/* palavra grande de margem a margem */
const CABE = `(function(){var e=[].slice.call(document.querySelectorAll('.cabe'));function f(){e.forEach(function(x){var i=x.firstElementChild||x;x.style.fontSize='100px';var w=i.getBoundingClientRect().width;if(w)x.style.fontSize=(100*x.clientWidth/w*.992).toFixed(2)+'px'})}f();addEventListener('resize',f);document.fonts&&document.fonts.ready.then(f)})();`;

const obra = (m, cls = '') => `<a class="ob ${cls}" href="${esc(m.u)}"${/^\//.test(m.u) ? '' : ' target="_blank" rel="noopener"'} style="--ar:${(m.w / m.h).toFixed(3)}"><img src="${m.src || '/img/' + m.img + '-p.webp'}"${m.src ? '' : ` srcset="/img/${m.img}-p.webp ${Math.round(m.w >= m.h ? 760 : 760 * m.w / m.h)}w, /img/${m.img}.webp ${m.w}w" sizes="(max-width:700px) 92vw, 46vw"`} width="${m.w}" height="${m.h}" alt="${esc([m.a, m.t].filter(Boolean).join(', '))}, ${esc(m.k.n)}" loading="lazy"><b>${esc(m.t)}</b>${m.a ? `<span>${esc(m.a)}</span>` : ''}<i>${esc(m.k.n)}<br>${quando(m)}</i></a>`;

(async () => {
  /* São Paulo: só o necessário do acervo público; sem rede, usa a última cópia */
  let sp; try { const a = await (await fetch(SP + '/acervo.json', { signal: AbortSignal.timeout(20000) })).json();
    const on = a.expos.filter(e => e.ini && e.ini <= hoje && (e.fim ? e.fim >= hoje : dias(e.ini) > -120));
    sp = { n: on.length, l: on.filter(e => /^img\//.test(e.img) && e.fim && dias(e.fim) > 6).sort((x, y) => x.ini < y.ini ? 1 : -1).slice(0, 12).map(e => ({ t: e.t, a: e.a, v: e.v, ini: e.ini, fim: e.fim, img: e.img, id: e.id })) };
    if (sp.n > 20) fs.writeFileSync('sp.json', JSON.stringify(sp)); else throw 0;
  } catch (e) { sp = JSON.parse(fs.readFileSync('sp.json', 'utf8')); }
  /* tamanho das fotos de São Paulo lido do próprio arquivo webp */
  const medida = async u => { const b = Buffer.from(await (await fetch(u, { signal: AbortSignal.timeout(15000) })).arrayBuffer()), f = b.toString('ascii', 12, 16);
    if (f === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (f === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    if (f === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 16383), 1 + ((n >> 14) & 16383)]; } return null; };
  const spm = []; for (const e of sp.l) { if (spm.length > 4) break; if (spm.some(x => x.k.n === e.v)) continue; const src = `${SP}/img/g/${e.img.slice(4)}.webp`; try { const w = await medida(src); if (w) spm.push({ ...e, src, w: w[0], h: w[1], u: `${SP}/m/${e.id}.html`, k: { n: e.v } }); } catch (x) {} }

  const cids = D.cidades.map(c => { const l = c.fora ? spm : da(c.s), n = c.fora ? sp.n : l.length, f = l.filter(m => m.w);
    return { ...c, l, q: n, f, capa: f.find(m => m.img === c.capa) || f[0] }; }).filter(c => c.q);
  const nT = cids.reduce((s, c) => s + c.q, 0), url = c => c.fora || `/${c.s}/`;

  /* início: o país, as cidades em volta e a obra da cidade escolhida */
  const home = `<section class="br" id="br"><h1>Arte<br>em cartaz<br>no Brasil</h1>
<div class="mp"><svg viewBox="-1 -1 ${BR.w + 2} ${BR.h + 2}" aria-hidden="true"><path d="${BR.d}"/></svg>${cids.map((c, i) => { const [x, y] = pos(c.ll); return `<a class="ct ${c.lado}" href="${url(c)}" data-i="${i}" style="left:${x}%;top:${y}%${c.dx ? `;--dx:${c.dx}em` : ''}"><b>${c.n}</b></a>`; }).join('')}</div>
<div class="vt" aria-live="off">${cids.map((c, i) => `<a class="vi${i ? '' : ' on'}" href="${url(c)}" data-i="${i}"${i ? ' tabindex="-1"' : ''}>${c.capa ? `<img src="${c.capa.src || `/img/${c.capa.img}-p.webp`}" ${c.capa.src ? '' : `srcset="/img/${c.capa.img}-p.webp 1x, /img/${c.capa.img}.webp 2x" `}width="${c.capa.w}" height="${c.capa.h}" alt="${esc(c.capa.t)}"${i ? ' loading="lazy"' : ''}><span>${esc([c.capa.a, c.capa.t].filter(Boolean).join(', '))}<br>${esc(c.capa.k.n)}</span>` : `<em>${esc(c.l[0].t)}</em><span>${esc([c.l[0].a, c.l[0].k.n].filter(Boolean).join(', '))}</span>`}<strong>${c.n}</strong><u>${qtd(c)}</u></a>`).join('')}</div></section>
<section class="cs" id="cidades">${cids.map(c => `<article><h2><a href="${url(c)}">${c.n}</a></h2><p>${qtd(c)} em cartaz</p>${c.f.length ? `<div class="fi">${escolhe(c.f.length > 4 ? c.f.filter(m => m !== c.capa) : c.f, 4).map(m => obra(m)).join('')}</div>` : `<ul class="tx">${c.l.map(linha).join('')}</ul>`}</article>`).join('')}</section>`;
  const HJS = `(function(){var b=document.getElementById('br'),c=[].slice.call(b.querySelectorAll('.ct')),v=[].slice.call(b.querySelectorAll('.vi')),n=0,pa=0,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
function vai(i){n=i;c.forEach(function(x,j){x.classList.toggle('on',j===i)});v.forEach(function(x,j){x.classList.toggle('on',j===i);x.tabIndex=j===i?0:-1;if(j===i||j===(i+1)%v.length){var m=x.querySelector('img');if(m)m.loading='eager'}})}
vai(0);if(!calmo)setInterval(function(){if(!pa&&!document.hidden&&scrollY<innerHeight)vai((n+1)%c.length)},3800);
b.addEventListener('pointerover',function(e){var a=e.target.closest('.ct');if(a){pa=1;vai(+a.dataset.i)}else if(e.target.closest('.vt'))pa=1});b.addEventListener('pointerleave',function(){pa=0});b.addEventListener('focusin',function(e){var a=e.target.closest('.ct');if(a){pa=1;vai(+a.dataset.i)}});
var m=b.querySelector('.mp');m.addEventListener('click',function(e){var a=e.target.closest('.ct');if(!a||calmo||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();m.style.transformOrigin=a.style.left+' '+a.style.top;b.classList.add('vo');setTimeout(function(){location.href=a.href},460)});addEventListener('pageshow',function(){b.classList.remove('vo')})})();`;
  fs.writeFileSync('index.html', pagina({ t: 'Vernissages: exposições de arte em cartaz no Brasil', desc: `Onde ver arte em ${cids.length} cidades brasileiras: ${cids.slice(0, 5).map(c => c.n).join(', ')} e outras. Mostras em cartaz, endereço e data de término.`, url: '/', corpo: home, og: (cids.find(c => c.capa && c.capa.img && !c.capa.src) || { capa: {} }).capa.img, js: HJS, cls: 'h' }));

  for (const c of cids.filter(x => !x.fora)) {
    const cs = D.casas.filter(k => k.c === c.s), tem = k => c.l.filter(m => m.v === k.id), sem = c.l.filter(m => !m.w);
    const pts = cs.map(k => ({ n: k.n, e: k.end, ll: k.ll, r: rota(k), m: tem(k).map(m => m.t) }));
    const corpo = `<h1 class="cabe"><span>${c.n}</span></h1><p class="sb">${qtd(c)} em cartaz${c.nota ? '. ' + c.nota : ''}. Falta alguma? <a href="${SP}/#divulgue">Mande pra gente</a>.</p>
${c.f.length ? `<section class="g">${filas(c.f).map(l => `<div class="fi${l.reduce((s, m) => s + m.w / m.h, 0) < 2 ? ' so' : ''}${l.length === 1 ? ' um' : ''}">${l.map(m => obra(m)).join('')}</div>`).join('')}</section>` : ''}
${sem.length ? `<section class="tb${c.f.length ? '' : ' so'}">${c.f.length ? '<h2>Também em cartaz</h2>' : ''}<ul class="tx">${sem.map(linha).join('')}</ul></section>` : ''}
<section class="pr"><h2>Onde fica</h2><div id="mapa" aria-label="Mapa das casas em ${c.n}"></div><ul>${cs.sort((a, b) => tem(b).length - tem(a).length || a.n.localeCompare(b.n)).map((k, i) => `<li data-id="${k.id}"${tem(k).length ? ' class="on"' : ''}><b>${esc(k.n)} <a href="${esc(k.site)}" target="_blank" rel="noopener" aria-label="Site de ${esc(k.n)}" title="Site">${GLOBO}</a></b>${k.end ? `<a href="${esc(rota(k))}" target="_blank" rel="noopener">${esc(k.end)}</a>` : ''}</li>`).join('')}</ul></section>`;
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Exposições em cartaz em ' + c.n, itemListElement: c.l.map((m, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'ExhibitionEvent', name: m.t, url: m.u, ...(m.ini && !m.mes ? { startDate: m.ini } : {}), ...(m.fim && !m.mes ? { endDate: m.fim } : {}), ...(m.img ? { image: `${SITE}/img/${m.img}.webp` } : {}), location: { '@type': 'Place', name: m.k.n, address: { '@type': 'PostalAddress', streetAddress: m.k.end, addressLocality: m.k.cid || c.n, addressRegion: c.uf, addressCountry: 'BR' } } } })) };
    const js = `var P=${JSON.stringify(pts).replace(/</g, '\\u003c')},Z=${c.z},C=${JSON.stringify([c.ll[1], c.ll[0]])};` + fs.readFileSync('mapa.js', 'utf8');
    fs.mkdirSync(c.s, { recursive: true });
    fs.writeFileSync(`${c.s}/index.html`, pagina({ t: `Exposições em cartaz em ${c.n} | Vernissages`, desc: corta(`${c.l.slice(0, 3).map(m => `${m.t} (${m.k.n})`).join(', ')} e mais. Veja o que está em cartaz em ${c.n}, com endereço e data de término.`), url: `/${c.s}/`, corpo, og: (c.capa || {}).img, js, cls: 'c', extra: `<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` }));
  }
  /* cidade que ficou sem mostra confirmada não some do endereço: avisa e leva para o mapa */
  for (const c of D.cidades.filter(x => !x.fora && !cids.some(y => y.s === x.s))) { fs.mkdirSync(c.s, { recursive: true }); fs.writeFileSync(`${c.s}/index.html`, pagina({ t: `${c.n} | Vernissages`, desc: `Exposições em ${c.n}.`, url: `/${c.s}/`, corpo: `<h1 class="cabe"><span>${c.n}</span></h1><p class="sb">Nenhuma mostra confirmada hoje. <a href="/">Veja as outras cidades</a>.</p>`, cls: 'c' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"')); }
  fs.writeFileSync('404.html', pagina({ t: 'Página não encontrada | Vernissages', desc: 'Exposições em cartaz no Brasil.', url: '/', corpo: `<h1 class="cabe"><span>Não achei</span></h1><p class="sb">Essa página não existe. <a href="/">Veja o mapa</a>.</p>`, cls: 'c' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'));
  fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...cids.filter(c => !c.fora).map(c => `/${c.s}/`)].map(u => `<url><loc>${SITE}${u}</loc><lastmod>${hoje}</lastmod></url>`).join('')}</urlset>\n`);
  fs.writeFileSync('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  fs.writeFileSync('icone.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#fff"/><path d="M7 11h16l9 31 9-31h16L41 55H23z" fill="#0a0a0a"/></svg>');
  console.log(`${cids.length} cidades, ${nT} mostras: ` + cids.map(c => `${c.s} ${c.q}`).join(', '));

  function linha(m) { return `<li><a href="${esc(m.u)}" target="_blank" rel="noopener"><b>${esc(m.t)}</b><span>${esc(m.a || '')}</span><span>${esc(m.k.n)}</span><span>${quando(m)}</span></a></li>`; }
  /* quebra a lista em fileiras que fecham na margem: escolhe os cortes que deixam as alturas mais parecidas */
  function filas(l) {
    const T = 3.1, n = l.length, best = [0], de = [0];
    for (let i = 1; i <= n; i++) { best[i] = 1e9; for (let j = Math.max(0, i - 6); j < i; j++) { const s = l.slice(j, i).reduce((t, m) => t + m.w / m.h, 0), c = best[j] + Math.abs(Math.log(s / T)) ** 2 * (s < 2 ? 3 : 1); if (c < best[i]) { best[i] = c; de[i] = j; } } }
    const r = []; for (let i = n; i > 0; i = de[i]) r.unshift(l.slice(de[i], i)); return r;
  }
  function corta(s) { return s.length < 165 ? s : s.slice(0, 160).replace(/[\s,(]+\S*$/, '') + '…'; }
  /* uma por casa antes de repetir */
  function escolhe(l, n) { const v = new Set(), a = [], b = []; l.forEach(m => (v.has(m.k.n) ? b : (v.add(m.k.n), a)).push(m)); return a.concat(b).slice(0, n); }
  function qtd(c) { return c.q + (c.q === 1 ? ' mostra' : ' mostras'); }
})();
