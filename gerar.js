/* Gera o site nacional a partir de dados.json. Sem dependência e sem IA: node gerar.js
   Mostra que passou da data some sozinha. São Paulo vem do acervo público do Vernissages SP. */
const fs = require('fs');
/* formulário abre na própria página: nenhum link dele sai para o site de São Paulo */
const grava = fs.writeFileSync; fs.writeFileSync = (f, h, ...r) => grava(f, /\.html$/.test(f) && typeof h === 'string' ? h.replace(/href="https:\/\/vernissagessp\.com\.br\/(?:en\/|es\/)?#divulgue"/g, 'href="#divulgue"') : h, ...r);
const SITE = 'https://vernissages.com.br', SP = 'https://vernissagessp.com.br';
const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')), J = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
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
const rota = k => k.end ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(k.n + ', ' + k.end + ', ' + (k.cid || cidade[k.c].n)) : k.site || '';
const IGI = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r=".7" fill="currentColor"/></svg>';
const GLOBO = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.8 2.8 2.8 16.2 0 19M12 2.5c-2.8 2.8-2.8 16.2 0 19"/></svg>';

const cidadeSP = require('./cidade.js')({ SITE, SP, hoje, esc, MES });
const CSS = fs.readFileSync('estilo.css', 'utf8'), CSSN = fs.readFileSync('sistema.css', 'utf8');
/* imagem da prévia do link: cartoes.js (igual ao do vernissages-sp) desenha, aqui só se diz o que vai nela */
const { cartao, gravar: gravarCartoes } = require('./cartoes.js'), temFoto = l => l.filter(i => i && fs.existsSync(`img/${i}.webp`)).map(i => `img/${i}.webp`);
const metaOg = u => u ? `<meta property="og:image" content="${SITE}/${u}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : '';
/* topo e rodapé nas tres línguas; só a home e as páginas de serviço existem em inglês e espanhol */
const TOPO = { pt: ['Cidades', 'Artistas', 'Editais', 'Para galerias', 'Para artistas', 'Divulgue', 'Exposições pelo Brasil, cidade por cidade.', 'Datas conforme divulgação das casas. Confirme antes de sair. Imagens: divulgação das casas.', 'Fontes e robô'], en: ['Cities', 'Artists', 'Open calls', 'For galleries', 'For artists', 'Submit', 'Exhibitions across Brazil, city by city.', 'Dates as published by each venue. Check before you go. Images: courtesy of the venues.', 'Sources and bot'], es: ['Ciudades', 'Artistas', 'Convocatorias', 'Para galerías', 'Para artistas', 'Difunde', 'Exposiciones por Brasil, ciudad por ciudad.', 'Fechas según cada espacio. Confirma antes de salir. Imágenes: cortesía de los espacios.', 'Fuentes y robot'] };
const LING = [['pt', '', 'pt-BR', 'Português'], ['en', 'en/', 'en', 'English'], ['es', 'es/', 'es', 'Español']];
const alterna = (rel) => [...LING.map(([l, p]) => [l, p]), ['x-default', 'en/']].map(([h, p]) => `<link rel="alternate" hreflang="${h}" href="${SITE}/${p}${rel}">`).join('');
/* topo e fim de toda página feita aqui. O menu é o mesmo do vernissages-sp (menu.css e menu.js vêm de lá, por br/) */
if (process.env.BR_LOCAL) for (const f of ['menu.css', 'menu.js']) if (fs.existsSync(process.env.BR_LOCAL + '/' + f)) fs.copyFileSync(process.env.BR_LOCAL + '/' + f, f);
const MENU = { pt: ['Menu', 'Agenda', 'Serviços', 'Língua', 'Rodapé'], en: ['Menu', 'Calendar', 'Services', 'Language', 'Footer'], es: ['Menú', 'Agenda', 'Servicios', 'Idioma', 'Pie de página'] };
/* o formulário abre aqui mesmo; as frases dele em inglês e espanhol são as do vernissages-sp */
const FORM = L => `${L === 'pt' ? '' : `<script src="${SP}/${L}/tela.js"></script>`}<script defer src="${SP}/envio.js"></script><script defer src="${SP}/divulgue.js"></script>`;
const CAB = '<link rel="stylesheet" href="/menu.css"><script defer src="/menu.js"></script>';
function moldura(L, { ling = false, marca = true, cid = null, chama = '' } = {}) {
  const px = L === 'pt' ? '' : L + '/', W = TOPO[L], U = MENU[L];
  const li = ling ? `<span class="lg" role="group" aria-label="${U[3]}">${LING.map(([l, p, h, n]) => `<a href="/${p}" hreflang="${h}" lang="${h}" title="${n}"${l === L ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('')}</span>` : '';
  return { topo: `<header class="${marca ? 'topo ' : ''}mg"><div class="m1">${marca ? `<a class="logo" href="/${px}">Vernissages</a>` : ''}<nav aria-label="${U[1]}"><a data-cids href="/${px}#cidades">${W[0]}</a><a href="/${px}artistas/">${W[1]}</a><a href="/${px}editais/">${W[2]}</a></nav></div><div class="m2"><nav aria-label="${U[2]}"><a href="/${px}para-galerias/">${W[3]}</a><a href="/${px}para-artistas/">${W[4]}</a><a data-act="form" href="#divulgue">${W[5]}</a></nav>${li}</div><button type="button" class="mb">${U[0]}</button></header>`,
    fim: `<footer class="fim"><div class="gr">${chama ? `<div class="fd">${chama}</div>` : `<p class="x">${W[6]}</p>`}<nav class="x" aria-label="${U[4]}"><span><a href="/${px}#cidades">${W[0]}</a><a href="/${px}artistas/">${W[1]}</a><a href="/${px}acervo/">${{ pt: 'Acervo', en: 'Archive', es: 'Archivo' }[L]}</a></span><span><a href="/${px}editais/">${W[2]}</a><a href="/${px}para-galerias/">${W[3]}</a><a href="/${px}para-artistas/">${W[4]}</a></span></nav></div><a class="fg cabe" href="/${px}" aria-label="Vernissages"><i>Vernissages</i></a><div class="fp"><small>${W[7].split(/(?<=\.) /).map(x => `<span class="fs">${x}</span>`).join(' ')} <a href="${SP}/${px}robo.html">${W[8]}</a><a class="pp" href="/${px}privacidade/">${{ pt: 'Privacidade e termos', en: 'Privacy and terms', es: 'Privacidad y términos' }[W[0] === 'Cities' ? 'en' : W[0] === 'Ciudades' ? 'es' : 'pt']}</a></small>${li}<div class="visits" id="visits" style="display:none"><b>–</b> ${{ en: 'visits', es: 'visitas' }[L] || 'visitas'}</div><a class="ig" href="https://instagram.com/vernissagessp" target="_blank" rel="noopener" aria-label="Instagram">${IGI}</a></div></footer>` };
}
function pagina({ t, desc, url, corpo, og, js = '', cls = '', extra = '', fim = '', L = 'pt', ling = false, novo = false, aqui = null, chama = '' }) {
  if (novo) { const m = moldura(L, { ling, marca: cls !== 'h', chama }); return `<!DOCTYPE html>
<html lang="${L === 'pt' ? 'pt-BR' : L}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">${ling ? alterna('') : ''}
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:type" content="website">${metaOg(og)}
<link rel="icon" href="/icone.svg" type="image/svg+xml"><link rel="preload" href="/fontes/Switzer-Variable.woff2" as="font" type="font/woff2" crossorigin>${extra}${CAB}
<style>${CSSN}</style></head><body class="${cls}">
${m.topo}
<main>${corpo.replace('<!--FIM-->', m.fim)}</main>
<script>${CABE}${js}</script>${fim}${FORM(L)}<script>window.goatcounter={path:function(p){return '/br'+p}}</script><script data-goatcounter="https://vernissages.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script><script defer src="${SP}/medir.js"></script></body></html>`; }
  const px = L === 'pt' ? '' : L + '/', W = TOPO[L], li = ling ? `<span class="li" role="group" aria-label="Língua">${LING.map(([l, p, h, n]) => `<a href="/${p}" hreflang="${h}" lang="${h}" title="${n}"${l === L ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('')}</span>` : '';
  const cid = D.cidades.map(c => `<a href="${c.fora ? c.fora.replace(/\/$/, '') + '/' + px : '/' + c.s + '/'}">${c.n}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="${L === 'pt' ? 'pt-BR' : L}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">${ling ? alterna('') : ''}
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:type" content="website">${metaOg(og)}
<link rel="icon" href="/icone.svg" type="image/svg+xml"><link rel="preload" href="/fontes/Switzer-Variable.woff2" as="font" type="font/woff2" crossorigin>${extra}${CAB}
<style>${CSS}</style></head><body class="${cls}">
${moldura(L, { ling, cid: aqui }).topo}
<main>${corpo}</main>
<footer><div class="fl"><p>${W[6]}</p><nav>${cid}</nav></div><div class="fg cabe"><a href="/${px}">Vernissages</a></div>
<div class="fp"><small>${W[7].split(/(?<=\.) /).map(x => `<span class="fs">${x}</span>`).join(' ')} <a href="${SP}/${px}robo.html">${W[8]}</a><a class="pp" href="/${px}privacidade/">${{ pt: 'Privacidade e termos', en: 'Privacy and terms', es: 'Privacidad y términos' }[W[0] === 'Cities' ? 'en' : W[0] === 'Ciudades' ? 'es' : 'pt']}</a></small>${li}</div></footer>
<script>${CABE}${js}</script>${fim}${FORM(L)}<script>window.goatcounter={path:function(p){return '/br'+p}}</script><script data-goatcounter="https://vernissages.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script><script defer src="${SP}/medir.js"></script></body></html>`;
}
/* palavra grande de margem a margem */
const CABE = `(function(){var e=[].slice.call(document.querySelectorAll('.cabe'));function f(){e.forEach(function(x){var i=x.firstElementChild||x;x.style.fontSize='100px';var w=i.getBoundingClientRect().width;if(w)x.style.fontSize=(100*x.clientWidth/w*.992).toFixed(2)+'px'})}f();addEventListener('resize',f);document.fonts&&document.fonts.ready.then(f)})();`;

const obra = (m, cls = '', cid) => `<a class="ob ${cls}" id="mostra-${slug(m.t)}" href="${esc(m.u)}"${/^\//.test(m.u) ? '' : ' target="_blank" rel="noopener"'} style="--ar:${(m.w / m.h).toFixed(3)}"><img src="${m.src || '/img/' + m.img + '-p.webp'}"${m.src ? ` srcset="${m.src} 760w, ${m.src2} 1600w" sizes="(max-width:700px) 92vw, 40vw"` : ` srcset="/img/${m.img}-p.webp ${Math.round(m.w >= m.h ? 760 : 760 * m.w / m.h)}w, /img/${m.img}.webp ${m.w}w" sizes="(max-width:700px) 92vw, 46vw"`} width="${m.w}" height="${m.h}" alt="${esc([m.a, m.t].filter(Boolean).join(', '))}, ${esc(m.k.n)}" loading="lazy"><b>${esc(m.t)}</b>${m.a ? `<span>${esc(m.a)}</span>` : ''}<i>${esc(m.k.n)}${cid && !m.k.n.includes(cidade[m.k.c].n) ? ', ' + cidade[m.k.c].n : ''}<br>${quando(m)}</i></a>`;

(async () => {
  /* São Paulo: só o necessário do acervo público; sem rede, usa a última cópia */
  let sp; try { const pega = async f => { const r = await fetch(SP + f, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw 0; return r; };
    const [a, js] = [await (await pega('/acervo.json')).json(), await (await pega('/dados.js')).text()], onde = {};
    for (const x of js.matchAll(/name:"((?:[^"\\]|\\.)*)"([^\n]*?)lat:(-?[\d.]+),\s*lng:(-?[\d.]+)/g)) onde[x[1]] = { ll: [+x[3], +x[4]], end: (x[2].match(/addr:"([^"]*)"/) || [])[1] || '' };
    const l = a.expos.filter(e => e.ini && e.ini <= hoje && (e.fim ? e.fim >= hoje : dias(e.ini) > -120)).filter((e, i, l) => !e.junto || l.findIndex(x => x.junto === e.junto) === i /* uma mostra em duas casas conta uma vez */).map(e => ({ t: e.a ? e.t.replace(/ [—–|] .*$/, '') : e.t, a: e.a, v: e.v, ini: e.ini, fim: e.fim, img: /^img\//.test(e.img || '') ? e.img : '', id: e.junto || e.id }));
    sp = { l, onde, antes: a.expos.filter(e => e.img && e.fim && e.fim < hoje && onde[e.v]).sort((x, y) => x.fim < y.fim ? 1 : -1).map(e => [e.v, e.t, e.a || '', e.img.slice(4)]) }; if (l.length > 20 && Object.keys(onde).length > 40) fs.writeFileSync('sp.json', JSON.stringify(sp)); else throw 0;
  } catch (e) { sp = J('sp.json'); }
  const SC = J('sp-cor.json') || {}, spk = Object.entries(sp.onde).map(([n, k]) => ({ id: 'sp:' + n, c: 'sao-paulo', n, ...k })), spi = Object.fromEntries(spk.map(k => [k.n, k]));
  const spm = sp.l.filter(e => spi[e.v]).map(e => { const s = e.img && SC[e.img]; return { ...e, img: undefined, k: spi[e.v], v: 'sp:' + e.v, u: `${SP}/m/${e.id}.html`, ...(s ? { src: `${SP}/img/p/${e.img.slice(4)}.webp`, src2: `${SP}/img/g/${e.img.slice(4)}.webp`, w: s.w, h: s.h, cor: s.c } : {}) }; }).sort((x, y) => x.ini < y.ini ? 1 : -1);
  /* galerias e mostras para a parede de /para-galerias/a7ma/: a pessoa escreve o nome e as mostras dela aparecem */
  if (fs.existsSync('para-galerias/a7ma/m')) { const P = {}, nc = Object.fromEntries(D.cidades.map(c => [c.s, c.n]));
    for (const m of [...D.mostras].sort((a, b) => (b.ini || '') < (a.ini || '') ? -1 : 1)) if (m.img && !m.fora) (P[m.v] = P[m.v] || []).push([m.t, typeof m.a === 'string' ? m.a : '', `/img/${m.img}-p.webp`]);
    for (const m of [...spm].sort((a, b) => (b.ini || '') < (a.ini || '') ? -1 : 1)) if (m.src) (P[m.v] = P[m.v] || []).push([m.t, typeof m.a === 'string' ? m.a : '', m.src]);
    for (const [v, t, a, i] of sp.antes || []) (P['sp:' + v] = P['sp:' + v] || []).push([t, a, `${SP}/img/p/${i}.webp`]);
    fs.writeFileSync('para-galerias/a7ma/m/casas.json', JSON.stringify([...D.casas, ...spk].filter(k => P[k.id]).map(k => [k.n, nc[k.c] || 'São Paulo', P[k.id].slice(0, 5)]))); }

  /* Casas em /<cidade>/<casa>/ e mostras em /<cidade>/<casa>/<mostra>/. Vêm prontas de br/casas e br/mostras do vernissages-sp, como as
     de artista; sem a pasta, ficam as publicadas. Daqui em diante m.u é a página nossa: o endereço da casa fica no ícone dela */
  const proprias = [];
  for (const [, p] of LING) for (const pasta of ['casas', 'mostras']) {
    const de = process.env.BR_LOCAL ? `${process.env.BR_LOCAL}/${p}${pasta}` : ''; let ruim = 0;
    if (de && fs.existsSync(de)) for (const f of fs.readdirSync(de)) {
      const q = f.replace(/\.html$/, '').split('--'); if (!/^[a-z0-9-]+\.html$/.test(f) || q.length !== (pasta === 'casas' ? 2 : 3) || !D.cidades.some(c => c.s === q[0])) continue;
      const u = p + q.join('/') + '/', h = fs.readFileSync(`${de}/${f}`, 'utf8'); if (!h.includes(`<link rel="canonical" href="${SITE}/${u}">`) || !h.includes('</html>')) { ruim++; continue; }
      fs.mkdirSync(u, { recursive: true }); fs.writeFileSync(u + 'index.html', h);
    }
    if (ruim) console.log(`::warning::${ruim} páginas de ${pasta} com defeito, ficam as anteriores`);
  }
  { const K = {}, tem = u => { if (!fs.existsSync(u + 'index.html')) return false; if (!fs.readFileSync(u + 'index.html', 'utf8').includes('content="noindex')) proprias.push(u); return true; };
    for (const k of D.casas) { K[k.id] = k; const u = `${k.c}/${slug(k.n)}/`; if (tem(u)) k.pag = '/' + u; }
    for (const m of [...D.mostras, ...vivas]) { const k = K[m.v], u = k && `${k.c}/${slug(k.n)}/${slug(m.t)}/`; if (u && tem(u)) m.u = '/' + u; } }

  const cids = D.cidades.map(c => { const l = c.fora ? spm : da(c.s), n = l.length, f = l.filter(m => m.w);
    return { ...c, l, q: n, f, capa: f.find(m => m.img && m.img === c.capa) || f[0] }; }).filter(c => c.q);
  /* lista do menu (menu.js), nos dois sites: mais mostras primeiro */
  fs.writeFileSync('cidades.json', JSON.stringify([...cids].sort((a, b) => b.q - a.q || a.n.localeCompare(b.n, 'pt')).map(c => ({ s: c.s, n: c.n, q: c.q, ...(c.fora ? { f: c.fora } : {}) }))));
  const nT = cids.reduce((s, c) => s + c.q, 0), url = c => c.fora || `/${c.s}/`;

  /* obras escolhidas à mão (home.js), só as que seguem em cartaz */
  const prefs = c => (require('./home.js').PREF[c.s] || []).filter(i => c.l.some(m => m.img === i));
  const curto = require('./cidade.js').CURTO, ogCid = c => cartao(c.s, { nome: 'Vernissages ' + (curto[c.s] || c.n), caixa: 'alta', obra: 1, logo: 'Vernissages', fotos: temFoto([...prefs(c), (c.capa || {}).img, ...c.l.map(m => m.img)]).filter((x, i, a) => a.indexOf(x) === i).slice(0, 6) });
  const ogHome = cartao('home', { nome: 'Vernissages', caixa: 'alta', obra: 1, fotos: temFoto(['rio-de-janeiro', 'recife', 'salvador', 'brasilia', 'belo-horizonte', 'curitiba', 'fortaleza', 'porto-alegre'].map(s => cids.find(c => c.s === s)).filter(Boolean).map(c => prefs(c)[0] || (c.capa || {}).img)).slice(0, 6) });
  /* editais abertos hoje, da mesma lista da página de editais (br/abertos.json do vernissages-sp); sem ela, a cópia de ontem */
  if (process.env.BR_LOCAL && fs.existsSync(process.env.BR_LOCAL + '/abertos.json')) { const l = J(process.env.BR_LOCAL + '/abertos.json'); if (l && l.length > 5) fs.writeFileSync('abertos.json', JSON.stringify(l)); }
  if (process.env.BR_LOCAL && fs.existsSync(process.env.BR_LOCAL + '/nomes.json')) fs.copyFileSync(process.env.BR_LOCAL + '/nomes.json', 'nomes.json');
  const editais = (J('abertos.json') || []).filter(e => !e.p || e.p >= hoje);
  /* home nas tres línguas */
  for (const [L, p] of LING) { if (p) fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(p + 'index.html', pagina({ url: '/' + p, cls: 'h', novo: true, og: ogHome, L, ling: true, ...require('./home.js')({ cids, url: c => c.fora ? c.fora.replace(/\/$/, '') + '/' + p : `/${p}${c.s}/`, esc, SP, nT, hoje, L, editais }) })); }
  /* endereços que só levam a outro: a prévia virou a home, e São Paulo mora no vernissagessp.com.br */
  const atalho = (de, para, nome) => { fs.mkdirSync(de, { recursive: true }); fs.writeFileSync(de + '/index.html', `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${nome}</title><link rel="canonical" href="${para}"><script>location.replace(${JSON.stringify(para)}+location.search+location.hash)</script><meta http-equiv="refresh" content="0; url=${para}"></head><body><a href="${para}">${nome}</a></body></html>\n`); };
  atalho('previa', SITE + '/', 'Vernissages'); for (const s of ['sao-paulo', 'sp']) atalho(s, SP + '/', 'Vernissages SP'); atalho('rj', SITE + '/rio-de-janeiro/', 'Vernissages RJ');

  /* Editais, Para galerias e Para artistas: montadas em vernissages-sp (nacional.js), onde roda o radar. Fora do ar, fica a cópia de ontem.
     BR_LOCAL=<pasta br/> usa arquivos do computador em vez da rede */
  /* Para galerias abre com as obras por cor da home (mesma língua); se a home mudar de desenho, a página sai sem elas e avisa */
  const comCores = (h, p) => { const s = fs.readFileSync(p + 'index.html', 'utf8'), i = s.indexOf('<section id="galerias">'), t = s.slice(i, s.indexOf('</section>', i)), co = (t.match(/<div class="co"[\s\S]*?<\/div>/) || [])[0], fl = t.indexOf('<div class="fl">'), h2 = (t.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1];
    if (i < 0 || !co || fl < 0 || !h2 || !h.includes('<div id="cores"></div>')) { console.log('::warning::Para galerias sem as obras por cor em /' + p); return h; }
    return h.replace(/<h1 id="cad[^>]*>[\s\S]*?<\/h1>/, () => '<h1>' + h2.replace(/<br>/g, ' ') + '</h1>').replace('<div id="cores"></div>', () => co + t.slice(fl)); };
  const SERV = ['editais', 'para-galerias', 'para-artistas', 'privacidade', 'acervo'], servidas = [];
  await Promise.all(LING.flatMap(([, p]) => SERV.map(async q => { const para = p + q + '/index.html', certo = `<link rel="canonical" href="${SITE}/${p}${q}/">`;
    try { const h = process.env.BR_LOCAL ? fs.readFileSync(`${process.env.BR_LOCAL}/${p}${q}.html`, 'utf8') : await (await fetch(`${SP}/br/${p}${q}.html`, { signal: AbortSignal.timeout(20000) })).text(); if (h.length < 6000 || !h.includes(certo) || !h.includes('</html>')) throw 0; fs.mkdirSync(p + q, { recursive: true }); fs.writeFileSync(para, q === 'para-galerias' ? comCores(h, p) : h); } catch (e) { console.log('::warning::fica a cópia anterior de /' + p + q + '/'); }
    if (fs.existsSync(para)) servidas.push(q); })));

  /* Artistas: a lista e uma página por nome, com as mostras de todas as cidades. Vêm prontas da pasta br/artistas do vernissages-sp
     (BR_LOCAL aponta para ela; no GitHub o site.yml baixa antes). Sem a pasta, ficam as páginas já publicadas. */
  const artes = [];
  for (const [, p] of LING) {
    const de = process.env.BR_LOCAL ? `${process.env.BR_LOCAL}/${p}artistas` : ''; let ruim = 0;
    if (de && fs.existsSync(de)) for (const f of fs.readdirSync(de)) {
      if (f === 'base.css') { fs.mkdirSync('artistas', { recursive: true }); fs.copyFileSync(`${de}/${f}`, 'artistas/base.css'); continue; } if (!/^[a-z0-9-]+\.html$/.test(f)) continue;
      const k = f === 'index.html' ? '' : f.slice(0, -5) + '/', h = fs.readFileSync(`${de}/${f}`, 'utf8'); if (!h.includes('<body data-mudou') && !h.includes(`<link rel="canonical" href="${SITE}/${p}artistas/${k}">`) || !h.includes('</html>')) { ruim++; continue; }
      fs.mkdirSync(`${p}artistas/${k}`, { recursive: true }); fs.writeFileSync(`${p}artistas/${k}index.html`, h);
    }
    /* nome que saiu do cadastro (era título de coleção, dupla que virou dois) não deixa página para trás */
    if (de && fs.existsSync(de) && fs.existsSync(`${p}artistas`)) { const ha = new Set(fs.readdirSync(de)); if (ha.size > 500) for (const k of fs.readdirSync(`${p}artistas`)) if (fs.existsSync(`${p}artistas/${k}/index.html`) && !ha.has(k + '.html')) fs.rmSync(`${p}artistas/${k}`, { recursive: true }); }
    if (ruim) console.log(`::warning::${ruim} páginas de artista com defeito, ficam as anteriores`);
  }
  if (fs.existsSync('artistas/index.html')) artes.push('artistas/', ...fs.readdirSync('artistas').filter(k => fs.existsSync(`artistas/${k}/index.html`) && !/content="noindex|<body data-mudou/.test(fs.readFileSync(`artistas/${k}/index.html`, 'utf8'))).map(k => `artistas/${k}/`));

  artes.push(...new Set(proprias));

  /* consulta do aviso por e-mail (google/Avisos.gs) */
  if (process.env.BR_LOCAL && fs.existsSync(process.env.BR_LOCAL + '/agenda.json')) fs.copyFileSync(process.env.BR_LOCAL + '/agenda.json', 'artistas/agenda.json');

  for (const c of cids.filter(x => !x.fora)) {
    const cs = D.casas.filter(k => k.c === c.s), tem = k => c.l.filter(m => m.v === k.id), sem = c.l.filter(m => !m.w);
    /* o nome da cidade veste a mesma obra da abertura da home */
    const [ob] = require('./home.js').ABRE[c.s] || [], ov = ob && c.l.find(m => m.img && m.img.startsWith(ob)), veste = ov ? ` class="ve" style="background-image:url(/img/${(JSON.parse(fs.readFileSync('letra.json', 'utf8'))[c.s] || {}).img === ov.img ? 'letra/' + c.s : ov.img}.webp);background-size:cover;background-position:50% 50%"` : '';
    const corpo = `<h1 class="cabe"><span${veste}>${c.n}</span></h1><p class="sb">${qtd(c)} em cartaz${c.nota ? '. ' + c.nota : ''}. Falta alguma? <a href="${SP}/#divulgue">Mande pra gente</a>.</p>
${c.f.length ? `<section class="g">${filas(c.f).map(l => `<div class="fi${l.reduce((s, m) => s + m.w / m.h, 0) < 2 ? ' so' : ''}${l.length === 1 ? ' um' : ''}">${l.map(m => obra(m)).join('')}</div>`).join('')}</section>` : ''}
${sem.length ? `<section class="tb${c.f.length ? '' : ' so'}">${c.f.length ? '<h2>Também em cartaz</h2>' : ''}<ul class="tx">${sem.map(linha).join('')}</ul></section>` : ''}
<section class="pr"><h2>Onde fica</h2><ul>${cs.sort((a, b) => tem(b).length - tem(a).length || a.n.localeCompare(b.n)).map((k, i) => `<li data-id="${k.id}"${tem(k).length ? ' class="on"' : ''}><b>${k.pag ? `<a href="${k.pag}">${esc(k.n)}</a>` : esc(k.n)} ${k.site ? `<a href="${esc(k.site)}" target="_blank" rel="noopener" aria-label="${/instagram/.test(k.site) ? 'Instagram' : 'Site'} de ${esc(k.n)}">${/instagram/.test(k.site) ? IGI : GLOBO}</a>` : ''}</b>${k.end ? `<a href="${esc(rota(k))}" target="_blank" rel="noopener">${esc(k.end)}</a>` : ''}</li>`).join('')}</ul></section>`;
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Exposições em cartaz em ' + c.n, itemListElement: c.l.map((m, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'ExhibitionEvent', name: m.t, url: m.u.replace(/^\//, SITE + '/'), ...(m.ini && !m.mes ? { startDate: m.ini } : {}), ...(m.fim && !m.mes ? { endDate: m.fim } : {}), ...(m.img ? { image: `${SITE}/img/${m.img}.webp` } : {}), location: { '@type': 'Place', name: m.k.n, address: { '@type': 'PostalAddress', streetAddress: m.k.end, addressLocality: m.k.cid || c.n, addressRegion: c.uf, addressCountry: 'BR' } } } })) };
    fs.mkdirSync(c.s, { recursive: true });
    /* cidade com programação cheia usa a home do Vernissages SP; as pequenas ficam na página simples */
    /* prévia da página de cidade nova: PREVIA=<cidade> PREVIA_DIR=<pasta> node gerar.js grava fora do site e para aqui */
    if (process.env.PREVIA_DIR && process.env.PREVIA === c.s) {
      const T = J((process.env.BR_LOCAL || '.') + '/../mostras.json') || {}, dir = process.env.PREVIA_DIR; fs.mkdirSync(dir, { recursive: true });
      const h = pagina({ desc: '', og: ogCid(c), ...require('./cidade-nova.js')({ c, casas: cs, nome: 'Vernissages ' + (curto[c.s] || c.n), em: c.s === 'rio-de-janeiro' ? 'no Rio' : 'em ' + c.n, esc, SP, hoje, quando, rota, previa: true, foto: m => !/nossa-vida-bantu|entre-o-moderno|carnaval-como|feitico|pais-brasa|guerra-mac/.test(m.img), textos: m => (T[`${c.s}--${slug(m.k.n)}--${slug(m.t)}`] || {}).abre }) });
      for (const f of ['inicio.js', 'cidade-tela.js', 'menu.css', 'menu.js']) fs.copyFileSync(f, dir + '/' + f);
      fs.writeFileSync(dir + '/index.html', h.replace(/((?:src|href)=")\/(inicio|cidade-tela|menu)\./g, '$1$2.').replace(/((?:src|href)="|url\()\/(?!\/)/g, `$1${SITE}/`).replace(/"(\/(?:img|rio-de-janeiro|artistas)\/)/g, `"${SITE}$1`).replace(/<script data-goatcounter[^>]*><\/script>|<script[^>]*medir\.js"><\/script>/g, '')); console.log('prévia em ' + dir); process.exit(); }
    if (c.q > 0) { const tres = cidadeSP({ ...c, capa0: (c.capa || {}).img, og: metaOg(ogCid(c)) }, cs, c.l, { ld, desc: corta(`${c.l.slice(0, 3).map(m => `${m.t} (${m.k.n})`).join(', ')} e mais. O que está em cartaz em ${c.n}, com mapa, endereço e data de término.`), lista: c.l.slice(0, 3).map(m => `${m.t} (${m.k.n})`).join(', ') }); for (const [, p] of LING) if (tres[p]) { fs.mkdirSync(p + c.s, { recursive: true }); fs.writeFileSync(`${p}${c.s}/index.html`, tres[p]); } continue; }
    fs.writeFileSync(`${c.s}/index.html`, pagina({ t: `Exposições em cartaz em ${c.n} | Vernissages`, desc: corta(`${c.l.slice(0, 3).map(m => `${m.t} (${m.k.n})`).join(', ')} e mais. Veja o que está em cartaz em ${c.n}, com endereço e data de término.`), url: `/${c.s}/`, corpo, og: ogCid(c), aqui: c, cls: 'c', extra: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` }));
  }
  /* cidade que ficou sem mostra confirmada não some do endereço: avisa e leva para o mapa */
  for (const c of D.cidades.filter(x => !x.fora && !cids.some(y => y.s === x.s))) { for (const p of ['en/', 'es/']) atalho(p + c.s, SITE + '/' + p, c.n); fs.mkdirSync(c.s, { recursive: true }); fs.writeFileSync(`${c.s}/index.html`, pagina({ t: `${c.n} | Vernissages`, desc: `Exposições em ${c.n}.`, url: `/${c.s}/`, corpo: `<h1 class="cabe"><span>${c.n}</span></h1><p class="sb">Nenhuma mostra confirmada hoje. <a href="/">Veja as outras cidades</a>.</p>`, cls: 'c' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"')); }
  fs.writeFileSync('404.html', pagina({ t: 'Página não encontrada | Vernissages', desc: 'Exposições em cartaz no Brasil.', url: '/', corpo: `<h1 class="cabe"><span>Não achei</span></h1><p class="sb">Essa página não existe. <a href="/">Veja o que está em cartaz</a>.</p>`, cls: 'c' }).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'));
  const mapa = (u, alt) => `<url><loc>${SITE}${u}</loc><lastmod>${hoje}</lastmod>${alt === undefined ? '' : alterna(alt).replace(/<link /g, '<xhtml:link ').replace(/">/g, '"/>')}</url>`;
  fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...['', ...new Set(servidas), ...(fs.existsSync('para-galerias/a7ma/index.html') ? ['para-galerias/a7ma'] : [])].flatMap(q => LING.map(([, p]) => mapa('/' + p + (q ? q + '/' : ''), q ? q + '/' : ''))), ...artes.flatMap(q => LING.filter(([, p]) => fs.existsSync(p + q + 'index.html')).map(([, p]) => mapa('/' + p + q, q))), ...cids.filter(c => !c.fora).flatMap(c => LING.filter(([, p]) => fs.existsSync(`${p}${c.s}/index.html`)).map(([, p]) => mapa(`/${p}${c.s}/`, c.s + '/')))].join('\n')}\n</urlset>\n`);
  gravarCartoes();
  /* índice em texto para os assistentes (o ChatGPT já manda gente para cá) */
  { const dt = d => { const [y, m, x] = d.split('-').map(Number); return `${x === 1 ? '1º' : x} de ${'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')[m - 1]} de ${y}`; }, abs = u => /^\//.test(u) ? SITE + u : u;
    fs.writeFileSync('llms.txt', `# Vernissages\n\n> Guia gratuito das exposições de arte em cartaz no Brasil: ${nT} mostras em ${cids.length} cidades, atualizado todo dia. Datas conforme divulgação das casas; confirmar antes de visitar.\n\n## Páginas\n\n- [Artistas](${SITE}/artistas/)\n- [Editais e chamadas para artistas](${SITE}/editais/)\n- [Para galerias](${SITE}/para-galerias/)\n- [O que fizemos na A7MA Galeria: acervo, sistema, conexão com IA e site](${SITE}/para-galerias/a7ma/)\n- [Para artistas](${SITE}/para-artistas/)\n- [São Paulo, lista completa](${SP}/llms.txt)\n\n${cids.filter(c => !c.fora).map(c => `## ${c.n} (${c.q})\n\n${c.l.map(m => `- [${m.t}](${abs(m.u)})${m.a && typeof m.a === 'string' ? ', ' + m.a : ''}. ${m.k.n}${m.k.end ? ', ' + m.k.end : ''}. ${m.fim ? 'Até ' + dt(m.fim) : 'Término não divulgado'}.`).join('\n')}`).join('\n\n')}\n`); }
  fs.writeFileSync('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  fs.writeFileSync('icone.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#fff"/><path d="M7 11h16l9 31 9-31h16L41 55H23z" fill="#0a0a0a"/></svg>');
  console.log(`${cids.length} cidades, ${nT} mostras: ` + cids.map(c => `${c.s} ${c.q}`).join(', '));

  function linha(m) { return `<li id="mostra-${slug(m.t)}"><a href="${esc(m.u)}"${/^\//.test(m.u) ? '' : ' target="_blank" rel="noopener"'}><b>${esc(m.t)}</b><span>${esc(m.a || '')}</span><span>${esc(m.k.n)}</span><span>${quando(m)}</span></a></li>`; }
  /* quebra a lista em fileiras que fecham na margem: escolhe os cortes que deixam as alturas mais parecidas */
  function filas(l) {
    const T = 3.1, n = l.length, best = [0], de = [0];
    for (let i = 1; i <= n; i++) { best[i] = 1e9; for (let j = Math.max(0, i - 6); j < i; j++) { const s = l.slice(j, i).reduce((t, m) => t + m.w / m.h, 0), c = best[j] + Math.abs(Math.log(s / T)) ** 2 * (s < 2 ? 3 : 1); if (c < best[i]) { best[i] = c; de[i] = j; } } }
    const r = []; for (let i = n; i > 0; i = de[i]) r.unshift(l.slice(de[i], i)); return r;
  }
  function corta(s) { return s.length < 165 ? s : s.slice(0, 160).replace(/[\s,(]+\S*$/, '') + '…'; }
  function qtd(c) { return c.q + (c.q === 1 ? ' mostra' : ' mostras'); }
})();

/* mostra recusada (ano ou lugar errado) não deixa página para trás; roda no fim, depois que tudo foi escrito */
process.on('exit', () => { for (const r of fs.existsSync('recusadas.json') ? JSON.parse(fs.readFileSync('recusadas.json', 'utf8')) : []) {
  const k = JSON.parse(fs.readFileSync('dados.json', 'utf8')).casas.find(x => x.id === r.v); if (!k) continue;
  for (const l of ['', 'en/', 'es/']) { const d = `${l}${k.c}/${slug(k.n)}/${slug(r.t)}`; if (fs.existsSync(d + '/index.html')) fs.rmSync(d, { recursive: true }); }
} });
