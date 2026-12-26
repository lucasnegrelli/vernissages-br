/* Página de cidade grande: a home do Vernissages SP como molde (molde/home-sp.txt), com os dados da cidade.
   Para trazer uma versão nova da home de SP, copie index.html (como home-sp.txt), logo.js e envio.js para molde/ e rode node gerar.js.
   Se o molde mudar num ponto que esta página troca, o gerador para e diz qual, em vez de publicar errado. */
const fs = require('fs');
const GAL = new Set('gentil carpintaria nararj danielian multiplo anita silvia portas quadra pinakorj movimento athena cassia mercedes gavea albu mitre am murilo quarta simoes ybakatu zilda soma bolsa referencia cerradodf darze rv amparo marcozero christal garrido plural pinakoce leonardo cerrado legado'.split(' '));
const NOME = { 'rio-de-janeiro': ['RJ', 'no Rio de Janeiro', 'no Rio'], 'belo-horizonte': ['BH', 'em Belo Horizonte', 'em BH'], recife: ['Recife', 'no Recife', 'no Recife'] };
const limpa = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
module.exports = ({ SITE, SP, hoje, esc, MES }) => {
  const M = limpa('molde/home-sp.txt'), J = x => JSON.stringify(x).replace(/</g, '\\u003c');
  return (c, casas, mostras, { desc, ld }) => {
    let h = M; const [curto, em, emc] = NOME[c.s] || [c.n, 'em ' + c.n, 'em ' + c.n], nome = 'Vernissages ' + curto, url = `/${c.s}/`;
    const T = (a, b, todos) => { if (a instanceof RegExp ? !a.test(h) : !h.includes(a)) throw new Error('molde mudou: ' + a); if (a instanceof RegExp) { a.lastIndex = 0; h = h.replace(a, typeof b === 'function' ? b : () => b); } else h = todos ? h.split(a).join(b) : h.replace(a, () => b); };
    /* dados */
    const venues = casas.map(k => { const p = (k.end || '').split(', '), u = p.length > 1 ? p[p.length - 1] : '', b = (k.cid !== c.n && k.cid) || (/^(\d|sala|loja|casa|lote|trecho|bloco|chácara)/i.test(u) || !u ? c.n : u), ig = (k.site || '').match(/instagram\.com\/([\w.]+)/);
      return { name: k.n, ...(ig ? { ig: ig[1] } : k.site ? { site: k.site } : {}), addr: b === u ? p.slice(0, -1).join(', ') : k.end || '', b, tipo: GAL.has(k.id) ? 'galeria' : 'institucional', lat: k.ll[0], lng: k.ll[1], info: '' }; });
    const expos = mostras.map(m => ({ t: m.a && m.a !== m.t ? `${m.t} — ${m.a}` : m.t, ...(m.a ? { a: m.a } : {}), v: m.k.n, ...(m.ini && !m.mes ? { ini: m.ini } : {}), ...(m.fim ? { fim: m.fim } : m.sai ? { sai: m.sai } : {}), ...(m.longa ? { ql: 'Longa duração' } : !m.fim ? { ql: 'Término não divulgado' } : m.mes ? { ql: 'Até ' + MES[+m.fim.slice(5, 7) - 1] } : {}), ...(m.img ? { img: `/img/${m.img}.webp`, cred: m.cr || 'Divulgação ' + m.k.n } : {}) }));
    const cp = mostras.findIndex(m => m.img && m.img === c.capa0), bc = {}; venues.forEach(v => bc[v.b] = (bc[v.b] || 0) + 1);
    const data = { foco: null, destaques: cp >= 0 ? [{ d: hoje, k: expos[cp].t + '|' + expos[cp].v }] : [], contato: { wa: '', email: 'vernissagessp@gmail.com' }, atualizado: hoje.split('-').reverse().join('/'), venues, expos, editais: [], imersivas: [], bairros: Object.entries(bc).sort((a, b) => b[1] - a[1]), grupoBairro: {} };
    /* cabeça */
    T(/<title>[\s\S]*?<link rel="icon"[^>]*><link rel="icon"[^>]*>/, `<title>Exposições em cartaz ${em} | Vernissages</title>\n<meta name="description" content="${esc(desc)}">\n<link rel="canonical" href="${SITE}${url}">\n<meta property="og:title" content="${esc(nome)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:type" content="website">${c.og}\n<link rel="icon" href="/icone.svg" type="image/svg+xml">`);
    T(/<link rel="apple-touch-icon"[^>]*>/, ''); T('<script src="dados.js"></script>', `<script>window.DATA=${J(data)}</script>`); T('<script src="horarios.js"></script>', '');
    T(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${J(ld)}</script>`);
    T('<script data-goatcounter', `<script>window.goatcounter={path:function(p){return '/br'+p}}</script><script data-goatcounter`); T('<script defer src="medir.js"></script>', `<script defer src="${SP}/medir.js"></script>`);
    T('src="logo.js"', 'src="/molde/logo.js"'); T('src="envio.js"', 'src="/molde/envio.js"'); T(/(["'(])fontes\//g, (_, a) => a + '/fontes/');
    /* textos e atalhos */
    T(/ <a href="arquivo\.html">Acervo<\/a>|<a href="arquivo\.html">Acervo<\/a>/g, ''); T(/<a href="artistas\.html">Artistas<\/a>/g, '<a href="/artistas/">Artistas</a>'); T(/<a href="editais\.html">Editais<span[^>]*><\/span><\/a>/g, '<a href="/editais/">Editais</a>'); T('<a href="editais.html">Editais</a>', '<a href="/editais/">Editais</a>'); T('href="robo.html"', `href="${SP}/robo.html"`);
    T(/<span class="lg" role="group"[\s\S]*?<\/span>/g, `<span class="lg"><a href="/#cidades">Outras cidades</a></span>`);
    T('Galerias, aberturas e roteiros de arte em São Paulo', `Galerias, museus e exposições ${em}`); T('Exposições em São Paulo, todo dia.', `Exposições ${emc}, todo dia.`); T("', São Paulo')", `', ${c.n}')`); T(/ O estudo FGV\/ArteRef[\s\S]*?não foi publicada\./, ''); T('Principais galerias ativas verificadas e espaços institucionais.', 'Galerias e espaços institucionais verificados.'); T(/ Endereços marcados com ~ são aproximados; confirme/, ' Confirme'); T('https://vernissagessp.com.br/\'', `${SITE}${url}'`); T("' · Zona '", "' · '");
    if (nome.length > 15) T('title="Voltar ao topo">Vernissages SP</b>', `title="Voltar ao topo">${curto}</b>`); /* nome comprido não cabe na barra do celular */
    T(/<(span|div)[^>]*id="visits"[\s\S]*?<\/\1>/, '');
    T('Vernissages SP', nome, 1); T('VERNISSAGES SP', nome.toUpperCase(), 1); T('href="/limpar.html"', 'href="/"');
    /* datas: o que a casa não divulgou aparece como não divulgado */
    T("if(e.ini>HOJE) return 'opening';", "if(e.sai&&e.sai<HOJE) return 'past';if(e.ini>HOJE) return 'opening';"); T('const datasE=e=>', 'const datasE=e=>e.ql?e.ql.toLowerCase():'); T("const tagE=e=>", "const tagE=e=>e.ql&&e.st!=='opening'?e.ql:"); T('ini:e.ini,fim:e.fim,auto:true', 'ini:e.ql&&e.fim?0:e.ini,fim:e.fim,auto:true');
    T("EXPOS.filter(e=>e.ini&&e.ini<=HOJE&&(!e.fim||e.fim>=HOJE)&&vByName[e.v])", "EXPOS.filter(e=>!(e.ini>HOJE)&&(e.fim||e.sai||'9')>=HOJE&&vByName[e.v])"); T('pc(e.ini<t0?t0:e.ini)', 'pc(!e.ini||e.ini<t0?t0:e.ini)');
    T("+gr+'</b><span>de '+tot+' espaços com entrada gratuita</span>", `+tot+'</b><span>espaços ${em.replace(/^em /, 'em ')}</span>`); T(":(v.tipo==='galeria'?{g:true}:{conf:true})", ':{conf:true}'); T("if(g.conf)return '<span class=\"tagp\">A confirmar</span>';", "if(g.conf)return '';"); T('id="freeBtn"', 'id="freeBtn" hidden'); T('<select id="zonaSel"', '<select id="zonaSel" hidden');
    /* fotos: -p é a leve, sem sufixo é a grande */
    T(/const leve=\(u,d\)=>.*\n/, "const leve=(u,d)=>d==='p'?String(u||'').replace(/\\.webp$/,'-p.webp'):u;\n"); T(/const origDe=u=>\{.*\n/, "const origDe=u=>/-p\\.webp$/.test(u||'')?u.replace('-p.webp','.webp'):'';\n");
    /* a casa ainda não tem página própria no nacional: o nome não finge que tem */
    T(/const casaLink=\(v,cls\)=>.*\n/, "const casaLink=(v,cls)=>'<span class=\"'+(cls||'')+'\">'+esc(v.name)+'</span>';\n");
    T(/endLink\(v(?:,'[^']*')?\)\+\(v\.b\?'(<span>, | · |, )'\+/g, x => x.replace('v.b?', 'v.b&&v.addr?')); 
    /* nome de artista leva para a página dele; #mostra-<título> (vindo da página do artista) abre a ficha da mostra */
    T('function fichaArtista(name){', "function fichaArtista(name){\n  const s=sl(name); if(s&&!/^coletiva$| e outr[oa]s$/i.test(name)){location.href='/artistas/'+s+'/';return;}");
    T('/* ================= MODAIS ================= */', "const sl=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/&/g,' e ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');\naddEventListener('load',()=>{const h=(location.hash.match(/^#mostra-(.+)/)||[])[1];if(!h)return;const e=expos.find(x=>sl(x.t)===h)||expos.find(x=>sl(x.t).startsWith(h));if(e)fichaMostra(e.k);});");
    /* o logo veste a mesma obra limpa e em alta da abertura da home; a folga em cima é para o acento não ser cortado */
    const LE = JSON.parse(fs.readFileSync('letra.json', 'utf8'))[c.s]; if (LE && casas.length && mostras.some(m => m.img === LE.img)) { T('carregaImgMarca(g);', `carregaImgMarca('/img/letra/${c.s}.webp');`); T('carregaImgMarca(null);', `carregaImgMarca('/img/letra/${c.s}.webp');`); }
    T('.marca span{display:inline-block;padding-right:.07em;', '.marca span{display:inline-block;padding:.24em .07em 0 0;margin-top:-.24em;');
    /* mapa abre no miolo da cidade */
    const ks = casas.filter(k => !k.cid && mostras.some(m => m.v === k.id)), md = i => ks.map(k => k.ll[i]).sort((a, b) => a - b)[ks.length >> 1], la = md(0), lo = md(1), ds = ks.map(k => Math.hypot(k.ll[0] - la, k.ll[1] - lo)).sort((a, b) => a - b), r = Math.max(ds[Math.floor(ds.length * .75)], .012);
    const z = Math.min(13.6, Math.max(10.4, Math.log2(360 / (r * 2.9))));
    /* no computador o painel cobre a direita: o miolo da cidade vai um pouco para a esquerda */
    T('center:[-46.645,-23.555],zoom:12.2', `center:[${lo.toFixed(4)}+(innerWidth>900?innerWidth*.13*${(360 / (512 * 2 ** z)).toFixed(8)}:0),${la.toFixed(4)}],zoom:${z.toFixed(1)}`);
    T(/\/\* contador de visitas \(Abacus[\s\S]*?\.catch\(\(\)=>\{\}\);\}/, ''); T(/ poe\(\(D\.editais[\s\S]*?\.catch\(\(\)=>\{\}\);\}/, '}');
    return h;
  };
};
