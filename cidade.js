/* Página de cidade grande: a home do Vernissages SP como molde (molde/home-sp.txt), com os dados da cidade.
   Para trazer uma versão nova da home de SP, copie index.html (como home-sp.txt), logo.js e envio.js para molde/ e rode node gerar.js.
   Se o molde mudar num ponto que esta página troca, o gerador para e diz qual, em vez de publicar errado. */
const fs = require('fs');
/* nome curto no logo: só apelido ou sigla que todo mundo já usa. O nome inteiro continua no título, na linha ao lado do menu e nas listas.
   CG fica de fora (é Campina Grande e Campo Grande), e Ribeirão é Preto, não Pires (Lucas, 28/12/2026) */
const CURTO = { 'rio-de-janeiro': 'RJ', 'belo-horizonte': 'BH', 'sao-caetano-do-sul': 'SCS', 'porto-alegre': 'POA', 'florianopolis': 'Floripa', 'joao-pessoa': 'JP', 'ribeirao-preto': 'Ribeirão', 'nova-friburgo': 'Friburgo' };
const NOME = { 'rio-de-janeiro': ['RJ', 'no Rio de Janeiro', 'no Rio'], 'belo-horizonte': ['BH', 'em Belo Horizonte', 'em BH'], recife: ['Recife', 'no Recife', 'no Recife'] };
const limpa = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
/* cidade com menos de seis mostras: o mesmo desenho, sem as seções que só fazem sentido com volume (números, filtros, lista de espaços).
   O destaque não se repete na agenda, e as fotos dela vão de margem a margem na mesma altura */
const PEQUENA = `<style>#filtros,#espacos,#agenda .cab span,#agenda .cab .bt,.nav a[href="#espacos"],.barra-fixa a[href="#espacos"],.painel .info{display:none!important}
#mapaCanvas{height:min(70svh,600px)!important;min-height:0!important}.painel{max-height:calc(min(70svh,600px) - 60px)!important;overflow:auto}#agenda{padding-top:clamp(48px,5vw,84px)}
.hero:has(.capa) .fg{display:none!important}.hero:has(.capa){display:block;height:auto!important;min-height:0!important;padding-bottom:clamp(28px,3vw,48px)}
.tambem{border:0!important;padding-top:0!important}.tambem ul{columns:auto!important;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:0 24px}.tambem li button,.tambem li b{font-size:clamp(19px,1.7vw,28px)!important;line-height:1.1;letter-spacing:-.03em}.tambem li span,.tambem li small{font-size:15px!important;letter-spacing:0;line-height:1.35}
@media(min-width:801px){#grade{display:flex;gap:clamp(12px,1.4vw,24px)}#grade .item{flex:none;margin:0!important;padding:0!important;transform:none!important;max-width:none}#grade .rc{width:100%;max-width:none;aspect-ratio:auto}}</style>
<script>addEventListener('DOMContentLoaded',function(){var A=document.getElementById('agenda');if(!A)return;
function lim(s){return (s||'').toLowerCase().replace(/[^a-z0-9à-ú]+/g,'')}
function f(){var h=document.querySelector('#hero h2'),n=lim(h&&h.textContent),g=document.getElementById('grade');if(!n)return;
[].forEach.call(A.querySelectorAll('.item'),function(x){var y=x.querySelector('h3');if(y&&lim(y.textContent)===n)x.remove()});
[].forEach.call(A.querySelectorAll('.tambem li'),function(x){var b=x.querySelector('b')||x;if(lim(b.textContent)===n)x.remove()});
var c=A.querySelector('.cab h2');if(c&&c.textContent!=='Também em cartaz')c.textContent='Também em cartaz';
var L=A.querySelector('.tambem');if(L){var q=L.querySelectorAll('li').length,s=L.querySelectorAll('h4 span')[1];if(!q)L.remove();else{if(s&&s.textContent!==''+q)s.textContent=q;if(!A.querySelector('.item'))L.querySelector('h4').style.display='none'}}
A.style.display=A.querySelector('.item,.tambem li')?'':'none';
if(!g||innerWidth<801)return;var I=[].slice.call(g.querySelectorAll('.item')),W=g.clientWidth,gap=parseFloat(getComputedStyle(g).columnGap)||20,r=I.map(function(x){var y=x.querySelector('.rc');return y?parseFloat(getComputedStyle(y).getPropertyValue('--ar'))||.8:.8}),t=r.reduce(function(a,b){return a+b},0),w=W-gap*(I.length-1),H=Math.min(w/t,innerHeight*.66);
I.forEach(function(x,i){x.style.width=Math.floor(w*r[i]/t)+'px';var y=x.querySelector('.rc');if(y)y.style.height=H+'px'})}
f();new MutationObserver(f).observe(A,{childList:true,subtree:true});addEventListener('resize',f);A.addEventListener('load',function(){setTimeout(f,60)},true)});</script>`;
/* a mesma página em inglês e espanhol. Frases e regras vêm do vernissages-sp (br/i18n); sem elas, fica a versão já publicada */
function lingua(h, { titulo, desc, lista, n, s, SITE, SP, esc }) {
  const D = (process.env.BR_LOCAL || '') + '/i18n/'; if (!process.env.BR_LOCAL || !fs.existsSync(D + 'en.json')) { if (!lingua.avisou) console.log('::warning::cidades em inglês e espanhol: fica a cópia anterior'); lingua.avisou = 1; return {}; }
  const path = require('path'), motor = require(path.resolve(D + 'motor.js')), P = require(path.resolve(D + 'pagina.js')), sai = {};
  const corta = x => x.length <= 158 ? x : x.slice(0, x.lastIndexOf(' ', 157)).replace(/[,;.(]$/, '') + '…';
  for (const L of ['en', 'es']) {
    const en = L === 'en', t = motor(L, JSON.parse(fs.readFileSync(D + L + '.json', 'utf8'))), i = h.indexOf('</head>'); let a = h.slice(0, i), b = h.slice(i);
    const troca = u => /^\/(?!\/|(?:en|es|img|molde|fontes)\/)(?:$|#|[a-z0-9-]+\/)/.test(u) ? '/' + L + u : u === SP + '/robo.html' ? SP + '/' + L + '/robo.html' : u;
    const nt = en ? `Art exhibitions in ${n}: what’s on now | Vernissages` : `Exposiciones de arte en ${n}: qué ver ahora | Vernissages`;
    const nd = corta(en ? `What’s on in ${n}, with map, addresses and closing dates. On view: ${lista} and more.` : `Qué ver en ${n}, con mapa, direcciones y fechas de cierre. En cartel: ${lista} y más.`);
    const era = 'Exposições em cartaz em ' + n;
    a = a.replace(/<html lang="[^"]*"/, `<html lang="${L}"`).split(titulo).join(nt).split(desc).join(nd).replace(`<link rel="canonical" href="${SITE}/`, `<link rel="canonical" href="${SITE}/${L}/`).replace(`property="og:url" content="${SITE}/`, `property="og:url" content="${SITE}/${L}/`).replace('content="pt_BR"', `content="${en ? 'en_US' : 'es_ES'}"`)
      .split('"' + era + '"').join(JSON.stringify(nt.replace(' | Vernissages', ''))).replace(new RegExp('"url":"' + SITE + '/', 'g'), '"url":"' + SITE + '/' + L + '/')
      .replace('<script>window.DATA=', `<script src="${SP}/${L}/tela.js"></script>\n<script>window.DATA=`).split("'Também em cartaz'").join(JSON.stringify(t('Também em cartaz')));
    if (!a.includes(nt) || !a.includes('/tela.js"') || !a.includes(`canonical" href="${SITE}/${L}/`)) throw new Error('página de cidade mudou, tradução de ' + s);
    b = P.traduz(b, L, t, troca, lingua.falta[L]).split("location.href='/artistas/'").join(`location.href='/${L}/artistas/'`);
    b = b.replace(/<span class="lg[\s\S]*?<\/span>/g, m => m.replace(/ aria-current="true"/g, '').replace(`lang="${L}" title`, `lang="${L}" aria-current="true" title`));
    sai[L + '/'] = a + b;
  }
  return sai;
}
lingua.falta = { en: {}, es: {} };
module.exports = ({ SITE, SP, hoje, esc, MES }) => {
  const M = limpa('molde/home-sp.txt'), J = x => JSON.stringify(x).replace(/</g, '\\u003c');
  return (c, casas, mostras, { desc, ld, lista }) => {
    let h = M; const [, em, emc] = NOME[c.s] || [c.n, 'em ' + c.n, 'em ' + c.n], curto = CURTO[c.s] || c.n, nome = 'Vernissages ' + curto, url = `/${c.s}/`;
    const T = (a, b, todos) => { if (a instanceof RegExp ? !a.test(h) : !h.includes(a)) throw new Error('molde mudou: ' + a); if (a instanceof RegExp) { a.lastIndex = 0; h = h.replace(a, typeof b === 'function' ? b : () => b); } else h = todos ? h.split(a).join(b) : h.replace(a, () => b); };
    /* dados */
    const venues = casas.map(k => { const p = (k.end || '').split(', '), u = p.length > 1 ? p[p.length - 1] : '', b = (k.cid !== c.n && k.cid) || (/^(\d|sala|loja|casa|lote|trecho|bloco|chácara)/i.test(u) || !u ? c.n : u), ig = (k.site || '').match(/instagram\.com\/([\w.]+)/);
      return { name: k.n, ...(ig ? { ig: ig[1] } : k.site ? { site: k.site } : {}), addr: b === u ? p.slice(0, -1).join(', ') : k.end || '', b, ...(k.pag ? { pag: k.pag } : {}), tipo: k.gal ? 'galeria' : 'institucional', lat: k.ll[0], lng: k.ll[1], info: '' }; });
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
    /* menu geral: igual ao de todas as páginas, com a cidade no primeiro item */
    T(/\s*<a href="arquivo\.html">Acervo<\/a>/g, ''); T('https://vernissages.com.br/#cidades', '/#cidades', 1); T(/https:\/\/vernissages\.com\.br\/(artistas|editais|para-galerias|para-artistas|privacidade)\/"/g, (_, p) => '/' + p + '/"');
    T('href="menu.css"', 'href="/menu.css"'); T('src="menu.js"', 'src="/menu.js"');
    T('href="robo.html"', `href="${SP}/robo.html"`);
    T(/<span class="lg" role="group"[\s\S]*?<\/span>/g, x => x.replace(/https:\/\/vernissagessp\.com\.br\/(en\/|es\/)?/g, (_, l) => `${SITE}/${l || ''}${c.s}/`));
    T('Galerias, aberturas e roteiros de arte em São Paulo', `Galerias, museus e exposições ${em}`); T('Exposições em São Paulo, todo dia.', `Exposições ${emc}, todo dia.`); T("', São Paulo')", `', ${c.n}')`); T(/ O estudo FGV\/ArteRef[\s\S]*?não foi publicada\./, ''); T('Principais galerias ativas verificadas e espaços institucionais.', 'Galerias e espaços institucionais verificados.'); T(/ Endereços marcados com ~ são aproximados; confirme/, ' Confirme'); T('https://vernissagessp.com.br/\'', `${SITE}${url}'`); T("' · Zona '", "' · '");
    if (nome.length > 15) T('title="Voltar ao topo">Vernissages SP</b>', `title="Voltar ao topo">${curto}</b>`); /* nome comprido não cabe na barra do celular */
    T('Vernissages SP', nome, 1); T('VERNISSAGES SP', nome.toUpperCase(), 1); T('href="/limpar.html"', 'href="/"');
    /* datas: o que a casa não divulgou aparece como não divulgado */
    T("if(e.ini>HOJE) return 'opening';", "if(e.sai&&e.sai<HOJE) return 'past';if(e.ini>HOJE) return 'opening';"); T('const datasE=e=>', 'const datasE=e=>e.ql?e.ql.toLowerCase():'); T("const tagE=e=>", "const tagE=e=>e.ql&&e.st!=='opening'?e.ql:"); T('ini:e.ini,fim:e.fim,auto:true', 'ini:e.ql&&e.fim?0:e.ini,fim:e.fim,auto:true');
     
    ; T(":(v.tipo==='galeria'?{g:true}:{conf:true})", ':{conf:true}'); T("if(g.conf)return '<span class=\"tagp\">A confirmar</span>';", "if(g.conf)return '';"); T('id="freeBtn"', 'id="freeBtn" hidden'); T('<select id="zonaSel"', '<select id="zonaSel" hidden');
    /* fotos: -p é a leve, sem sufixo é a grande */
    T(/const leve=\(u,d\)=>.*\n/, "const leve=(u,d)=>d==='p'?String(u||'').replace(/\\.webp$/,'-p.webp'):u;\n"); T(/const origDe=u=>\{.*\n/, "const origDe=u=>/-p\\.webp$/.test(u||'')?u.replace('-p.webp','.webp'):'';\n");
    /* a casa ainda não tem página própria no nacional: o nome não finge que tem */
    T(/const casaLink=\(v,cls\)=>.*\n/, "const casaLink=(v,cls)=>v.pag?'<a class=\"'+(cls||'')+'\" style=\"color:inherit\" href=\"'+v.pag+'\">'+esc(v.name)+'</a>':'<span class=\"'+(cls||'')+'\">'+esc(v.name)+'</span>';\n");
    T(/endLink\(v(?:,'[^']*')?\)\+\(v\.b\?'(<span>, | · |, )'\+/g, x => x.replace('v.b?', 'v.b&&v.addr?')); 
    /* nome de artista leva para a página dele; #mostra-<título> (vindo da página do artista) abre a ficha da mostra */
    T(/  const s=name\.normalize[^\n]*\n/, "  const s=sl(name); if(s&&!/^coletiva$| e outr[oa]s$/i.test(name)){location.href='/artistas/'+s+'/';return;}\n");
    T('/* ================= MODAIS ================= */', "const sl=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/&/g,' e ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');\naddEventListener('load',()=>{const h=(location.hash.match(/^#mostra-(.+)/)||[])[1];if(!h)return;const e=expos.find(x=>sl(x.t)===h)||expos.find(x=>sl(x.t).startsWith(h));if(e)fichaMostra(e.k);});");
    /* o logo veste a mesma obra limpa e em alta da abertura da home; a folga em cima é para o acento não ser cortado */
    /* a versão limpa só entra quando é a mesma obra do destaque: logo e destaque nunca mostram obras diferentes */
    const LE = JSON.parse(fs.readFileSync('letra.json', 'utf8'))[c.s]; if (LE) T('carregaImgMarca(g);', `carregaImgMarca(f.img==='/img/${LE.img}.webp'?'/img/letra/${c.s}.webp':g);`);
    T('.marca span{display:inline-block;padding-right:.07em;', '.marca span{display:inline-block;padding:.24em .07em 0 0;margin-top:-.24em;');
    /* mapa abre no miolo da cidade */
    const ks = casas.filter(k => !k.cid && mostras.some(m => m.v === k.id)), md = i => ks.map(k => k.ll[i]).sort((a, b) => a - b)[ks.length >> 1], la = md(0), lo = md(1), ds = ks.map(k => Math.hypot(k.ll[0] - la, k.ll[1] - lo)).sort((a, b) => a - b), r = Math.max(ds[Math.floor(ds.length * .75)], .012);
    const z = Math.min(13.6, Math.max(10.4, Math.log2(360 / (r * 2.9))));
    /* no computador o painel cobre a direita: o miolo da cidade vai um pouco para a esquerda */
    T('center:[-46.645,-23.555],zoom:12.2', `center:[${lo.toFixed(4)}+(innerWidth>900?innerWidth*.13*${(360 / (512 * 2 ** z)).toFixed(8)}:0),${la.toFixed(4)}],zoom:${z.toFixed(1)}`);
    if (mostras.length < 6) T('</head>', PEQUENA + '</head>');
    const titulo = `Exposições em cartaz ${em} | Vernissages`;
    T('<link rel="canonical"', [['pt', ''], ['en', 'en/'], ['es', 'es/'], ['x-default', 'en/']].map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE}/${p}${c.s}/">`).join('') + '\n<link rel="canonical"');
    return { '': h, ...lingua(h, { titulo, desc: esc(desc), lista: esc(lista), n: c.n, s: c.s, SITE, SP, esc }) };
  };
};

module.exports.CURTO = CURTO;

module.exports.falta = lingua.falta;
