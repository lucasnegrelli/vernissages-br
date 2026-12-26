/* Home do vernissages.com.br. Quatro cenas, cada uma de um jeito, e nenhuma obra aparece duas vezes:
   1. a frase com a obra dentro das letras; a rolagem abre a letra e mostra a obra inteira (abre.js)
   2. galerias: "Cadê aquela azul?", busca por cor nas obras em cartaz (paleta.json, sem IA)
   3. artistas: um nome e uma obra
   4. o guia: as cidades */
const fs = require('fs');
/* obras escolhidas à mão por cidade, para os cartões de prévia do link */
const PREF = { 'sao-paulo': [/Misteriosa manh/, /Bicho é gente/, /Sequência ritmada/], 'rio-de-janeiro': ['cipo-mar', 'investigacoes-de-um-cao-portas', 'puro-torpor-de-um-transe-de-sol-nararj'], 'belo-horizonte': ['uma-pequena-luz-aqui-albu', 'sentimento-aberto-murilo', 'presente-oculto-albu'], salvador: ['filosofia-da-cor-macba', 'corpo-estirado-rv', 'corpo-cor-e-vertigem-darze'], recife: ['a-maca-plural', 'ecotono-plural', 'colecao-irmaos-alves-mepe'], brasilia: ['as-delicias-referencia', 'tcha-tcha-tcha-cerradodf', 'tatil-mun'], curitiba: ['revelacoes-mon', 're-visitacoes-mon', 'art-deco-mon'], 'porto-alegre': ['espiral-da-voz-bolsa', 'quem-sabe-o-tempo-ibere', 'fractais-no-cosmos-ccmq'], fortaleza: ['mmxxv-50-anos-de-fotografia-mff', 'povo-por-vir-feq'] };
/* obras da abertura: cor de ponta a ponta. Troca uma por dia, só entre as que seguem em cartaz */
const ABRE = [/^Galeno/i, /^Atrás da superfície/i, /^Lost in translation/i];
/* foto de sala ou de público: não entra na parede de cor */
const FORA = /paulo-pedro-leal|o-feitico|corpos-territorios|contraplano|memorias-uchinanchu|belezas-brasileiras|tororoma|viva-mauricio|as-sete-voltas|reatar|festas-sambas|kaabok|sala-de-video|ocupacao-hector|veio-a-escuta|southern|atras-da-superficie|um-desastre/;
const CORES = [['azul', 'azul', .2], ['vermelha', 'vermelha', .3], ['amarela', 'amarela', .1], ['verde', 'verde', .08], ['pb', 'preto e branco', .7]];
module.exports = ({ cids, url, esc, SP, nT, hoje }) => {
  const P = JSON.parse(fs.readFileSync('paleta.json', 'utf8')), todas = cids.flatMap(c => c.f.map(m => ({ ...m, cid: c.n, ch: m.src ? 'img/' + decodeURIComponent(m.src.split('/img/p/')[1]).replace(/\.webp$/, '') : m.img })));
  const cand = ABRE.map(r => todas.find(m => r.test(m.t))).filter(Boolean), H = cand[Math.floor(Date.parse(hoje) / 864e5) % cand.length] || todas[0];
  const A = todas.find(m => /Carmézia/.test(m.a || '')) || todas.find(m => m !== H && m.a), usa = new Set([H.ch, A.ch]);
  const g = m => m.src2 || `/img/${m.img}.webp`, p = m => m.src || `/img/${m.img}-p.webp`, leg = m => `<b>${esc(m.a || m.t)}</b> ${m.a ? esc(m.t) + ', ' : ''}${esc(m.k.n)}, ${m.cid}`;
  const W = []; for (const [q, , min] of CORES) { const v = new Set(); W.push(todas.filter(m => P[m.ch] && !usa.has(m.ch) && !FORA.test(m.ch) && (P[m.ch][q] || 0) >= min).sort((a, b) => P[b.ch][q] - P[a.ch][q]).filter(m => !v.has(m.k.id) && v.add(m.k.id)).slice(0, 9).map(m => ({ i: p(m), r: P[m.ch].r, u: m.u, a: m.a || m.t, k: m.k.n + ', ' + m.cid }))); }
  const viva = m => ['azul', 'vermelha', 'amarela', 'verde'].reduce((s, q) => s + (P[m.ch][q] || 0), 0);
  const fio = c => { const m = todas.filter(x => x.cid === c.n && P[x.ch] && !FORA.test(x.ch)).sort((a, b) => viva(b) - viva(a))[0]; return m && viva(m) > .1 ? ` data-i="${p(m)}"` : ''; };
  return { extra: `<link rel="preload" as="image" href="${g(H)}">`, fim: `<script>window.PAREDE=${JSON.stringify(W).replace(/</g, '\\u003c')}</script><script defer src="/abre.js"></script>`,
    corpo: `<section class="ab1" id="abre"><div class="pal"><a class="ob1" href="${esc(H.u)}"><img src="${g(H)}" width="${H.w}" height="${H.h}" alt="${esc((H.a ? H.a + ', ' : '') + H.t)}" fetchpriority="high"></a>
<h1 aria-label="A arte do Brasil em cartaz"><span aria-hidden="true"><i><s>A arte</s></i> <i><s>do&nbsp;</s><s><u>B</u>rasil</s></i> <i><s>em&nbsp;</s><s>cartaz</s></i></span></h1>
<div class="di"><p>O Vernissages é o guia de exposições do Brasil. E cuida do acervo, do site e da página de galerias e artistas.</p><nav><a href="#galerias">Sou galeria</a><a href="#artistas">Sou artista</a><a href="#cidades">Quero ver arte</a></nav></div>
<p class="le">${leg(H)}</p></div></section>
<section class="gl" id="galerias"><h2>Cadê aquela <span id="qual">azul</span>?</h2>
<div class="cr" role="group" aria-label="Cor da obra">${CORES.map(([q, n], i) => `<button type="button" data-q="${i}"${i ? '' : ' aria-pressed="true"'}>${n}</button>`).join('')}</div>
<div class="pr1" id="parede" aria-live="polite"></div>
<div class="tx1"><p>Alguém pergunta, você acha na hora: foto, ficha e preço. Aqui são obras em cartaz agora. Na sua galeria, é o seu acervo.</p><a href="${SP}/para-galerias.html">Para galerias</a></div></section>
<section class="at1" id="artistas"><div class="la"><a class="qd" href="${SP}/a/${(A.a || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html"><img src="${g(A)}" width="${A.w}" height="${A.h}" alt="${esc(A.a + ', ' + A.t)}" loading="lazy"></a>
<div class="tx1"><h2>A mostra acaba.<br>A página fica.</h2><p>${esc(A.a)} tem a dela. Obra grande, trajetória, onde está em cartaz, e o seu nome quando alguém procurar no Google.</p><a href="${SP}/para-artistas.html">Para artistas</a></div></div></section>
<section class="gu" id="cidades"><h2>${nT} mostras abertas. Em que cidade você está?</h2><ul>${cids.slice().sort((a, b) => b.q - a.q).map(c => `<li><a href="${url(c)}"${fio(c)}>${c.n}<sup>${c.q}</sup></a></li>`).join('')}</ul>
<p class="tx2">Entrar na agenda é de graça, e ninguém paga para aparecer antes. <a href="${SP}/#divulgue">Mande a sua mostra</a></p></section>` };
};
module.exports.PREF = PREF;
