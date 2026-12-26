/* Home do vernissages.com.br. Três cenas, cada uma de um jeito, e nenhuma obra aparece duas vezes ao abrir:
   1. "Tem arte em Recife": o nome da cidade de margem a margem com uma obra de lá dentro das letras. Troca sozinha
      ou na hora em que se aponta um nome; a rolagem abre a letra e mostra a obra inteira (abre.js)
   2. galerias: "Cadê aquela azul?", busca por cor nas obras em cartaz (paleta.json, sem IA)
   3. artistas: um nome e uma obra */
const fs = require('fs');
/* obras escolhidas à mão por cidade, para os cartões de prévia do link */
const PREF = { 'sao-paulo': [/Misteriosa manh/, /Bicho é gente/, /Sequência ritmada/], 'rio-de-janeiro': ['cipo-mar', 'investigacoes-de-um-cao-portas', 'puro-torpor-de-um-transe-de-sol-nararj'], 'belo-horizonte': ['uma-pequena-luz-aqui-albu', 'sentimento-aberto-murilo', 'presente-oculto-albu'], salvador: ['filosofia-da-cor-macba', 'corpo-estirado-rv', 'corpo-cor-e-vertigem-darze'], recife: ['a-maca-plural', 'ecotono-plural', 'colecao-irmaos-alves-mepe'], brasilia: ['as-delicias-referencia', 'tcha-tcha-tcha-cerradodf', 'tatil-mun'], curitiba: ['revelacoes-mon', 're-visitacoes-mon', 'art-deco-mon'], 'porto-alegre': ['espiral-da-voz-bolsa', 'quem-sabe-o-tempo-ibere', 'fractais-no-cosmos-ccmq'], fortaleza: ['mmxxv-50-anos-de-fotografia-mff', 'povo-por-vir-feq'] };
/* obra da abertura, uma por cidade: [obra, foco x, foco y, aproximação], porque dentro da letra só entra o trecho com tinta.
   Saiu de cartaz, entra a obra mais colorida da cidade */
const ABRE = { 'sao-paulo': [/^Galeno/], 'rio-de-janeiro': ['carnaval-como-metodo-mamrio'], 'belo-horizonte': ['uma-pequena-luz-aqui-albu'], curitiba: ['re-visitacoes-mon', .5, .45], 'porto-alegre': ['poesia-vanguarda-e-opiniao-ibere'], florianopolis: ['em-nome-proprio-autoras-collaco', .5, .42, 1.3], brasilia: ['mamafrica-mabdf'], salvador: ['sem-concessoes-caixaba'], recife: ['a-maca-plural', .5, .45], fortaleza: ['voce-e-eu-e-os-outros-pinace'], vitoria: ['sementes-de-sonhos-oa', .3, .5, 2.4], goiania: ['memorias-imagens-e-arquiteturas-da-permanencia-ccufg'], 'ouro-preto': ['sou-o-lugar-onde-estou-faop'], 'joao-pessoa': ['subterraneas-entre-a-rua-e-a-imagem-funesc'], maceio: ['linhas-imaginarias-theo', .29, .63, 2.6], itu: ['tens-o-teu-libano-e-tenho-o-meu-fama'], trancoso: ['respiracao-da-terra-hugo', .7, .24, 2.7] };
/* foto de sala ou de público: não entra na parede de cor */
const FORA = /paulo-pedro-leal|o-feitico|corpos-territorios|contraplano|memorias-uchinanchu|belezas-brasileiras|tororoma|viva-mauricio|as-sete-voltas|reatar|festas-sambas|kaabok|sala-de-video|ocupacao-hector|veio-a-escuta|southern|atras-da-superficie|um-desastre/;
const CORES = [['azul', 'azul', .2], ['vermelha', 'vermelha', .3], ['amarela', 'amarela', .1], ['verde', 'verde', .08], ['pb', 'preto e branco', .7]];
module.exports = ({ cids, url, esc, SP, nT, hoje }) => {
  const P = JSON.parse(fs.readFileSync('paleta.json', 'utf8')), todas = cids.flatMap(c => c.f.map(m => ({ ...m, cid: c.n, ch: m.src ? 'img/' + decodeURIComponent(m.src.split('/img/p/')[1]).replace(/\.webp$/, '') : m.img })));
  const viva = m => ['azul', 'vermelha', 'amarela', 'verde'].reduce((s, q) => s + ((P[m.ch] || {})[q] || 0), 0);
  const cena = cids.slice().sort((a, b) => b.q - a.q).map(c => { const [o, x = .5, y = .5, z = 1] = ABRE[c.s] || [], l = todas.filter(m => m.cid === c.n), e = o && l.find(m => o.test ? o.test(m.t) : m.ch.startsWith(o)); const m = e || l.filter(v => P[v.ch] && !FORA.test(v.ch)).sort((a, b) => viva(b) - viva(a))[0] || l[0]; if (o && !e) console.log('abertura: obra trocada em', c.n); return { c, m, x: e ? x : .5, y: e ? y : .5, z: e ? z : 1 }; });
  const roda = cena.map((e, i) => i).filter(i => cena[i].m && cena[i].c.n.length > 4 && viva(cena[i].m) > .12), H0 = roda[Math.floor(Date.parse(hoje) / 864e5) % roda.length], H = cena[H0].m;
  const A = todas.find(m => /Carmézia/.test(m.a || '')) || todas.find(m => m.a), usa = new Set([H.ch, A.ch]);
  const g = m => m.src2 || `/img/${m.img}.webp`, p = m => m.src || `/img/${m.img}-p.webp`, leg = m => `<b>${esc(m.a || m.t)}</b> ${m.a ? esc(m.t) + ', ' : ''}${esc(m.k.n)}, ${m.cid}`;
  const W = []; for (const [q, , min] of CORES) { const v = new Set(); W.push(todas.filter(m => P[m.ch] && !usa.has(m.ch) && !FORA.test(m.ch) && (P[m.ch][q] || 0) >= min).sort((a, b) => P[b.ch][q] - P[a.ch][q]).filter(m => !v.has(m.k.id) && v.add(m.k.id)).slice(0, 9).map(m => ({ i: p(m), r: P[m.ch].r, u: m.u, a: m.a || m.t, k: m.k.n + ', ' + m.cid }))); }
  return { extra: `<link rel="preload" as="image" href="${g(H)}">`, fim: `<script>window.CENA=${JSON.stringify({ i: H0, l: cena.map(e => e.m ? { n: e.c.n, p: e.c.s === 'rio-de-janeiro' ? 'no' : 'em', c: url(e.c), q: e.c.q, i: g(e.m), w: e.m.w, h: e.m.h, x: e.x, y: e.y, z: e.z, u: e.m.u, a: (e.m.a ? e.m.a + ', ' : '') + e.m.t, l: leg(e.m) } : null) }).replace(/</g, '\\u003c')};window.PAREDE=${JSON.stringify(W).replace(/</g, '\\u003c')}</script><script defer src="/abre.js"></script>`,
    corpo: `<section class="ab1" id="abre"><div class="pal"><a class="ob1 v" href="${esc(H.u)}"><img src="${g(H)}" alt="${esc((H.a ? H.a + ', ' : '') + H.t)}" fetchpriority="high"></a><a class="ob1" tabindex="-1" aria-hidden="true"><img alt=""></a>
<h1><i><s><u>T</u>em </s><s>arte <q>${cena[H0].c.s === 'rio-de-janeiro' ? 'no' : 'em'}</q></s></i> <i class="no"><a href="${url(cena[H0].c)}">${cena[H0].c.n.replace(/^(Rio) de /, '$1&nbsp;de ').split(' ').map(x => `<s>${x} </s>`).join('')}</a></i></h1>
<div class="di"><nav class="cs" aria-label="Cidades">${cena.map((e, i) => `<a href="${url(e.c)}"${e.m ? ` data-n="${i}"` : ''}${i === H0 ? ' class="v"' : ''}>${e.c.n}<sup>${e.c.q}</sup></a>`).join(' ')}</nav>
<div><p>${nT} mostras na agenda, em ${cids.length} cidades. O Vernissages também cuida do acervo e do site da galeria, e da página do artista.</p><nav><a href="#galerias">Tenho galeria</a><a href="#artistas">Sou artista</a></nav></div></div>
<p class="le"><span>${leg(H)}</span><a href="${url(cena[H0].c)}">Tudo ${cena[H0].c.s === 'rio-de-janeiro' ? 'no' : 'em'} ${cena[H0].c.n}</a></p></div></section>
<section class="gl" id="galerias"><h2>Cadê aquela <span id="qual">azul</span>?</h2>
<div class="cr" role="group" aria-label="Cor da obra">${CORES.map(([q, n], i) => `<button type="button" data-q="${i}"${i ? '' : ' aria-pressed="true"'}>${n}</button>`).join('')}</div>
<div class="pr1" id="parede" aria-live="polite"></div>
<div class="tx1"><p>Alguém pergunta, você acha na hora: foto, ficha e preço. Aqui são obras em cartaz agora. Na sua galeria, é o seu acervo.</p><a href="${SP}/para-galerias.html">Para galerias</a></div></section>
<section class="at1" id="artistas"><div class="la"><a class="qd" href="${SP}/a/${(A.a || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html"><img src="${g(A)}" width="${A.w}" height="${A.h}" alt="${esc(A.a + ', ' + A.t)}" loading="lazy"></a>
<div class="tx1"><h2>A mostra acaba.<br>A página fica.</h2><p>${esc(A.a)} tem a dela. Obra grande, trajetória, onde está em cartaz, e o seu nome quando alguém procurar no Google.</p><a href="${SP}/para-artistas.html">Para artistas</a></div></div></section>
<section class="gu"><p>Entrar na agenda é de graça. E ninguém paga para aparecer antes.</p><a href="${SP}/#divulgue">Mande a sua mostra</a></section>` };
};
module.exports.PREF = PREF;
