/* Home do vernissages.com.br: a maquete do Brasil (maquete.js) e o que o Vernissages faz. */
const fs = require('fs');
/* cidade: posição no mapa da maquete sai de dados.json; aqui só quais obras preferir enquanto estiverem em cartaz */
const PREF = { 'sao-paulo': [/Misteriosa manh/, /Bicho é gente/, /Sequência ritmada/], 'rio-de-janeiro': ['cipo-mar', 'investigacoes-de-um-cao-portas', 'puro-torpor-de-um-transe-de-sol-nararj'], 'belo-horizonte': ['uma-pequena-luz-aqui-albu', 'sentimento-aberto-murilo', 'presente-oculto-albu'], salvador: ['filosofia-da-cor-macba', 'corpo-estirado-rv', 'corpo-cor-e-vertigem-darze'], recife: ['a-maca-plural', 'ecotono-plural', 'colecao-irmaos-alves-mepe'], brasilia: ['as-delicias-referencia', 'tcha-tcha-tcha-cerradodf', 'tatil-mun'], curitiba: ['revelacoes-mon', 're-visitacoes-mon', 'art-deco-mon'], 'porto-alegre': ['espiral-da-voz-bolsa', 'quem-sabe-o-tempo-ibere', 'fractais-no-cosmos-ccmq'], fortaleza: ['mmxxv-50-anos-de-fotografia-mff', 'povo-por-vir-feq'] };
const VIAGEM = ['sao-paulo', 'rio-de-janeiro', 'belo-horizonte', 'salvador', 'recife', 'brasilia'];
module.exports = ({ cids, url, esc, SP, nT }) => {
  const obras = c => { const p = PREF[c.s] || [], bate = (m, x) => x instanceof RegExp ? x.test(m.t) : m.img === x; const l = [...p.map(x => c.f.find(m => bate(m, x))).filter(Boolean), ...c.f]; return [...new Set(l)].slice(0, 3); };
  const L = cids.filter(c => c.f.length && PREF[c.s]).map(c => ({ s: c.s, n: c.n, q: c.q, u: url(c), ll: c.ll, o: obras(c).slice(0, VIAGEM.includes(c.s) ? 3 : 1).map(m => ({ i: m.src || `/img/${m.img}-p.webp`, r: +(m.w / m.h).toFixed(3), a: m.a || '', t: m.t, k: m.k.n })) }));
  const geo = JSON.parse(fs.readFileSync('brasil-geo.json', 'utf8')), br = (geo.geometry || geo).coordinates.map(p => p[0]).filter(a => a.length > 20);
  const via = VIAGEM.filter(s => L.some(c => c.s === s));
  const bloco = (t, img, alt, txt, link, href) => `<a class="sv" href="${href}"><span class="tl"><img src="/img/tela-${img}.webp" width="1000" height="1250" alt="${alt}" loading="lazy"></span><h3>${t}</h3><p>${txt}</p><b>${link}</b></a>`;
  return { extra: '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>', fim: `<script>window.MAQ=${JSON.stringify({ br, L, via }).replace(/</g, '\\u003c')}</script><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js"}}</script><script type="module" src="/maquete.js"></script>`,
    corpo: `<div class="mq" style="--n:${via.length}"><div class="mq-p" id="maquete"><canvas aria-hidden="true"></canvas>
<div class="mq-t"><h1>A gente põe<br>a arte do Brasil<br>no mapa</h1><p>Guia de exposições em ${cids.length} cidades. E, para galerias e artistas, acervo organizado, site e página própria.</p><nav><a href="${SP}/para-galerias.html">Sou galeria</a><a href="${SP}/para-artistas.html">Sou artista</a><a href="#cidades">Quero ver arte</a></nav></div>
${via.map(s => { const c = L.find(x => x.s === s); return `<div class="mq-c" data-s="${s}"><h2><a href="${c.u}">${c.n}</a></h2><p><b>${esc(c.o[0].a || c.o[0].t)}</b>${c.o[0].a ? esc(c.o[0].t) + '<br>' : ''}${esc(c.o[0].k)}</p><a class="ir" href="${c.u}">Ver as ${c.q} mostras</a></div>`; }).join('')}
</div></div>
<section class="oq"><h2 class="cabe"><span>O que a gente faz</span></h2><div class="svs">
${bloco('Guia', 'cidade', 'Página do Vernissages no Rio de Janeiro', `${nT} mostras em cartaz, com mapa, endereço e data. De graça para quem visita e para quem expõe.`, 'Ver o Rio', '/rio-de-janeiro/')}
${bloco('Galerias', 'galeria', 'Página da Galeria Lume no Vernissages', 'Toda obra com foto, ficha e preço num lugar só. A resposta sai com a pessoa ainda na frente da parede.', 'Para galerias', SP + '/para-galerias.html')}
${bloco('Artistas', 'artista', 'Página da artista Carmézia Emiliano no Vernissages', 'A mostra acaba, a página fica. Obra grande na tela, com o seu nome na porta.', 'Para artistas', SP + '/para-artistas.html')}
</div></section>
<section class="rg"><p>Ninguém paga para entrar na agenda, nem para aparecer antes dos outros.</p><a href="${SP}/#divulgue">Mandar minha mostra</a></section>
<section class="ci" id="cidades"><h2>Onde ver arte</h2><ul>${cids.slice().sort((a, b) => b.q - a.q).map(c => `<li><a href="${url(c)}">${c.n}<sup>${c.q}</sup></a></li>`).join('')}</ul></section>` };
};

module.exports.PREF = PREF;
