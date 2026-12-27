/* leitor.js — entende uma página de exposições: quais são as mostras, de quando a quando. Só regra, sem IA e sem rede.
   datas(texto)          → tudo que parece data, em português, inglês e números
   periodos(texto,hoje)  → [{ini?, fim?, i, f, ded?}]  (ded = o site não disse o ano e a regra deduziu)
   itens(html,url,hoje)  → as mostras de uma página de lista, com ou sem data
   detalhe(html,hoje,t)  → o período da página de uma mostra só */
'use strict';
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ENT = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', ndash: '–', mdash: '—', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', atilde: 'ã', otilde: 'õ', ccedil: 'ç', acirc: 'â', ecirc: 'ê', ocirc: 'ô', agrave: 'à', Eacute: 'É', Ccedil: 'Ç', ordm: 'º', ordf: 'ª' };
const dec = s => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16) || 32)).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n || 32)).replace(/&([a-z]+);/gi, (m, n) => ENT[n] || m);
const M3 = { jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
/* o mês com erro de digitação ("feveiro") ainda vale; palavra comum que começa igual ("março"/"marcas", "sete") não */
const MES = '(janeiro|january|jan|fev[a-z]{0,8}|february|feb|marco|march|mar|abril|april|abr|apr|maio|may|mai|junho|june|jun|julho|july|jul|agosto|august|ago|aug|setembro|september|sept|set|sep|outubro|october|out|oct|novembro|november|nov|dezembro|december|dez|dec)(?![a-z])';
const d2 = n => String(n).padStart(2, '0'), iso = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 ? `${y}-${d2(m)}-${d2(d)}` : null; };
const ano = s => { if (!s) return 0; const n = +String(s).replace(/\D/g, ''); return n < 100 ? 2000 + n : n; }, bom = y => !y || (y >= 2000 && y <= 2040);
function datas(txt) {
  const t = norm(txt); if (t.length !== txt.length) return datas(t); const o = [], poe = (m, d, me, y) => { if (d > 31 || me > 12 || me < 1 || d === 0 || !bom(y)) return; if (o.some(x => m.index < x.f && m.index + m[0].length > x.i)) return; o.push({ d: d || null, m: me, y: y || 0, i: m.index, f: m.index + m[0].length }); };
  for (const m of t.matchAll(/(?<![\d/.])(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(20\d\d|\d\d)(?![\d/])/g)) poe(m, +m[1], +m[2], ano(m[3]));
  for (const m of t.matchAll(/(?<!\d)(20\d\d)-(\d\d)-(\d\d)(?!\d)/g)) poe(m, +m[3], +m[2], +m[1]);
  for (const m of t.matchAll(new RegExp('(?<![\\d:])(\\d{1,2})(?:º|o|°|st|nd|rd|th)?\\s*(?:de\\s+|of\\s+|[./|-]\\s*)?' + MES + '\\.?(?:\\s*(?:,|de|do|of|/|\\.|\\|)?\\s*(?:de\\s+)?(20\\d\\d|[\'’]?\\d\\d(?![\\dh:º]|\\s*(?:a|-|–|as|h|de|/|\\.)\\s*[\\da-z]|\\s*[./]\\s*\\d)))?', 'g'))) poe(m, +m[1], M3[m[2].slice(0, 3)], ano(m[3]));
  for (const m of t.matchAll(new RegExp('(?<![a-z])' + MES + '\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:h/])(?:\\s*,?\\s*(20\\d\\d))?', 'g'))) poe(m, +m[2], M3[m[1].slice(0, 3)], ano(m[3]));
  for (const m of t.matchAll(/(?<![\d/.])(\d{1,2})\/(20\d\d)(?![\d/])/g)) poe(m, null, +m[1], +m[2]);
  for (const m of t.matchAll(/(?<![\d/.,:])(\d{1,2})[./](\d{1,2})(?![\d/.,:%]|\s*(?:x|cm|m\b|h))/g)) poe(m, +m[1], +m[2], 0);
  for (const m of t.matchAll(new RegExp('(?<![a-z\\d])' + MES + '\\.?\\s*(?:de\\s+|/\\s*|,\\s*)?(20\\d\\d)', 'g'))) poe(m, null, M3[m[1].slice(0, 3)], +m[2]);
  /* "setembro a dezembro de 2026": mês solto só vale colado em outro */
  for (const m of t.matchAll(new RegExp('(?<![a-z\\d])' + MES + '(?=\\s*(?:a|ate|-|–|—)\\s*' + MES + ')', 'g'))) if (m[1].length > 3) poe(m, null, M3[m[1].slice(0, 3)], 0);
  return o.sort((a, b) => a.i - b.i);
}
const LIGA = /^[\s,;|().]*(?:(?:-|–|—|→|>|a|e|as?|ao|ate|to|until|through|till|o|dia|encerramento|encerra|termino|fim|final|fechamento|closing|visitacao|exposicao|em cartaz|segunda|terca|quarta|quinta|sexta|sabado|domingo|feira|\d{1,2}h(?:\d\d)?|\d{1,2}:\d\d)[\s:,;|().-]*)*$/;
const ATE = /(?:ate|encerra(?:mento)?|termin[oa]|fechamento|until|through|closing|fim|final)\s*(?:o\s+)?(?:em\s+)?(?:dia\s*)?[:.]?\s*(?:o dia\s*)?(?:(?:segunda|terca|quarta|quinta|sexta)(?:-feira)?|sabado|domingo)?[\s,(]*$/;
const DESDE = /(?:abertura|abre|abrira|inaugura(?:cao|da)?|a partir d[eo]|desde|opening|estreia|inicio|vernissage|recebe)\b[^.;\d]{0,60}$/;
const dias = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;
function periodos(txt, hoje) {
  const t0 = norm(txt), t = t0.length === String(txt).length ? t0 : t0, D = datas(t), o = [], A = +hoje.slice(0, 4), ult = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(), usado = new Set();
  for (let k = 0; k < D.length; k++) { let a = D[k], b = D[k + 1];
    /* "de 5 a 20 de dezembro": o dia solto pega o mês do que vem depois */
    const so = t.slice(Math.max(0, a.i - 14), a.i).match(/(?:^|[^\d/.:])(\d{1,2})\s*(?:a|ate|-|–|—|e)\s*$/); if (so && a.d && +so[1] >= 1 && +so[1] < a.d && !(k && a.i - D[k - 1].f < 6)) { b = a; a = { ...a, d: +so[1], i: a.i - so[0].trimStart().length, y: a.y }; k--; }
    if (b && (b === D[k + 1] || so) && b.i - a.f <= 60 && (b === D[k + 1] && so ? true : LIGA.test(t.slice(a.f, b.i)) || so) && !(a.y && !b.y && !/[-–—a]/.test(t.slice(a.f, b.i)))) {
      const vazio = !/[-–—→>a-z]/.test(t.slice(a.f, b.i)); let y2 = b.y, ded; if (!y2) { ded = 1; y2 = a.y || A; let f = iso(y2, b.m, b.d || ult(y2, b.m)); if (a.y) { if (b.m < a.m) y2++; ded = 0; } else if (f && f < hoje) y2++; }
      const y1 = a.y || (a.m > b.m || (a.m === b.m && a.d > b.d) ? y2 - 1 : y2), ini = iso(y1, a.m, a.d || 1), fim = iso(y2, b.m, b.d || ult(y2, b.m));
      if (ini && fim && ini < fim && (!vazio || (a.y && b.y)) && !(ded && ini > hoje)) { o.push({ ini, fim, i: a.i, f: b.f, ...(ded ? { ded: 1 } : {}) }); k++; usado.add(b); if (so) k++; continue; } }
    if (so) { k++; a = D[k]; }
    const antes = t.slice(Math.max(0, a.i - 90), a.i);
    if (a.d && ATE.test(antes)) { let y = a.y, ded; if (!y) { ded = 1; y = A; if (iso(y, a.m, a.d) < hoje) y++; } const fim = iso(y, a.m, a.d); if (fim && !(ded && dias(hoje, fim) > 200)) o.push({ fim, i: a.i, f: a.f, ...(ded ? { ded: 1 } : {}) }); }
    else if (a.d && DESDE.test(antes)) { let y = a.y, ded; if (!y) { ded = 1; y = A; if (iso(y, a.m, a.d) > hoje) y--; } const ini = iso(y, a.m, a.d); if (ini) o.push({ ini, i: a.i, f: a.f, ...(ded ? { ded: 1 } : {}) }); } }
  return o;
}
/* a mostra está em cartaz, ou abre logo? sem fim, só vale se abriu há pouco */
const vale = (p, hoje) => !!p && (p.fim ? p.fim >= hoje && dias(hoje, p.fim) < 760 && (!p.ini || (p.ini <= p.fim && dias(hoje, p.ini) <= 45 && dias(p.ini, p.fim) >= 5 && dias(p.ini, p.fim) <= 1100)) : p.ini ? dias(hoje, p.ini) <= 45 && dias(p.ini, hoje) < 120 : false);
const casa = p => p.ini && p.fim;
function linhas(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|svg|noscript|template|select|form)\b[\s\S]*?<\/\1>/gi, ' ');
  h = h.replace(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, t, x) => `\n\u0001${t[1]}` + x.replace(/<\/?(?:div|p|br|li|ul|section|span|h[1-6])\b[^>]*>/gi, ' ').replace(/\s+/g, ' ') + '\n').replace(/<a\b[^>]*?href\s*=\s*["']([^"']*)["'][^>]*>/gi, (_, u) => `\u0002${u.replace(/\s/g, '')}\u0003`).replace(/<\/a>/gi, '\u0004').replace(/<img\b[^>]*>/gi, x => { const s = (x.match(/\s(?:data-src|data-lazy-src|data-original|src)=["']([^"']+)["']/i) || [])[1]; return s && !/^data:/.test(s) ? `\u0005${s.replace(/\s/g, '%20')}\u0006` : ' '; })
    .replace(/<\/?(?:p|div|li|ul|ol|section|article|br|td|tr|table|figure|figcaption|time|header|main|footer|nav|dt|dd|dl|aside|button|hr)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ');
  const L = []; let aberto = null, img = null;
  for (let x of h.split('\n')) { let nivel = 0, href = aberto; const hm = x.match(/\u0001(\d)/); if (hm) { nivel = +hm[1]; x = x.replace(/\u0001\d/, ''); }
    for (const m of x.matchAll(/\u0005([^\u0006]*)\u0006/g)) img = m[1]; x = x.replace(/\u0005[^\u0006]*\u0006/g, ' ');
    const as = [...x.matchAll(/\u0002([^\u0003]*)\u0003|\u0004/g)]; for (const m of as) { if (m[0] === '\u0004') aberto = null; else { aberto = m[1]; href = href || m[1]; } }
    const t = dec(x.replace(/\u0002[^\u0003]*\u0003|\u0004/g, ' ')).replace(/[\u200b\u00ad]/g, '').replace(/\s+/g, ' ').trim(); if (t || nivel) { if (t) L.push({ t, h: nivel, a: href, img }); } else if (href && as.length && L.length && L[L.length - 1].a !== href) L.push({ t: '', a: href, img }); }
  return L;
}
const META = /^(?:exposic(?:ao|oes)|exhibitions?|mostras?|individual|coletiva|curadoria|curated|curator|texto|artistas?|galeria|local|onde|quando|periodo|data|horario|visitac|entrada|ingress|gratuit|abertura|encerramento|em cartaz|atua(?:l|is)|current|passad|anterior|proxim|futur|encerrad|saiba|leia|veja|ver |explore|mais|menu|home|inicio|voltar|next|prev|anterior|compartilh|share|download|pdf|release|catalogo|sp|rj|sao paulo|rio de janeiro|brasil|belo horizonte|de \d|ate |\d+$|©|foto|credito|imagem|todas?|filtr|busca|pesquis|categoria|tags?:|arquivo|agenda|programacao|noticias?|eventos?|servico|sobre|contato|contact|about|newsletter|agende|reserv|comprar|loja|shop|pt|en|es|por |posted|publicado|aberto|fechado|de terca|de segunda|terca|segunda|quarta|quinta|sexta|sabado|domingo|\+)\b[^a-z]*(?:$|.{0,60}$)/;
const EXATO = /^(?:exposic(?:ao|oes)|mostras?)\s*(?:$|atua|temporari|em cartaz|coletiv|individua|permanent|de longa|passad|anterior|virtua|online|futur|proxim|encerrad)/;
const ehMeta = s => { const n = norm(s).trim(); if (/^(?:exposic(?:ao|oes)|mostras?)\s/.test(n) && !EXATO.test(n)) return false; return META.test(n) || !/[a-z]{2}/.test(n); };
/* o nome da mostra dentro de uma manchete ("Exposição “Natal Arte” reúne…") ou com enfeite em volta */
function limpa(t) { let s = t.trim(); const q = [...s.matchAll(/[“"«]\s*([^”“"»]{3,90}?)\s*[”"»]/g)].find(m => /^[A-ZÀ-Ú0-9]/.test(m[1])); if (q && s.length - q[1].length > 14 && !/^[^“"«:|]{2,40}[,:|]\s*[“"«]/.test(s)) s = q[1]; return s.replace(/^\s*(?:exposi[çc][ãa]o|mostra)\s*(?:individual|coletiva|tempor[áa]ria)?\s*[:\-–|]?\s*(?=[“"A-ZÀ-Ú])/i, '').replace(/^[“"«‘'_\-–—•|:\s]+|[”"»’'\-–—•|:,\s]+$/g, '').trim(); }
const FRASE = /^(?:a|o|as|os|um|uma) (?:mostra|exposicao|abertura|galeria|museu|artista|instituto|nara|gravura|partir)\b|^entre (?:os dias|em contato|dias)|^(?:apos|com|na|no|em|para) (?:os?|as?|contato|dias?|curadoria|quinta|sexta|sabado)\b|^(?:fale conosco|como chegar|termos|aviso|politica|privacidade|confira|fique por|sobre|videos?|links?|limpar|proximos?|hoje|amanha|esta semana|essa|este mes|endereco|local|rua |av[. ]|avenida|recesso|reabertura|feriado|museu fechado|alugue|aluguel|gestao|equipe|image|imagem|visite|visitas?|acessibilidade|educativo|biblioteca|lojas?|cafe|restaurante|funcionamento|horario|ingressos?|incri|inscri|as submiss|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|entre$|em$|image$|curitiba$|belem$|new york$|convite|imprensa|press|release|obras?$|works$|vistas?|views$|installation|texto|artists?$|apoio|patrocin|realizacao|ficha tecnica|trabalhe|doe|seja |assine|cadastr|receba|ouvidoria|transparencia|editais|edital)|^(?:museu|pinacoteca|instituto|galeria|museum|fundacao|sesc|centro cultural|associacao)\b.{0,60}$|^(?:passadas?|semana|facebook|iphan|museus|acesse|areas de|compartilh|(?:seg|ter|qua|qui|sex|sab|dom|segundas?|tercas?|quartas?|quintas?|sextas?|sabados?|domingos?)\b|comunicado|convocatoria|ciclo de debates|planetario|praca verde|espaco [a-z]+ [a-z]+ (?:filho|neto))|\bmuseum$/;
const titulavel = t => !FRASE.test(norm(t)) && t.length >= 2 && t.length <= 130 && !ehMeta(t) && !/(?:^|\s)@\w|\w@\w+\.|https?:|www\.|\.jpe?g|\.png|cookie|whatsapp|\bcep\b|copyright/i.test(t);
const LIGADO = /^(?:mais |as |nossas )?(?:exposic(?:ao|oes) |mostras? |exhibitions? )?(?:temporarias? )?(?:em cartaz|atua(?:l|is)|current(?: exhibitions?)?|on view|agora|em exibicao|de longa duracao)(?: (?:em cartaz|exhibitions?|agora|no museu))?$/, DESLIGADO = /^(?:exposic(?:ao|oes) |mostras? |exhibitions? )?(?:.{0,14}\b(?:passad[ao]s?|anterior(?:es)?|encerrad[ao]s?|past|proxim[ao]s?|em breve|upcoming|forthcoming|futur[ao]s?|arquivo|historico|virtua(?:l|is)|online|realizad[ao]s|vem ai|fora da sede)\b.{0,24})$/;
/* data de recesso, inscrição ou plantão não é data de mostra */
const AVISO = /recesso|estar(?:a|emos) fechad|museu fechado|fechad[oa] (?:entre|de|para)|nao abrir|ferias coletivas|inscric(?:ao|oes) (?:abertas|ate|de|vao|podem)|convocatoria|submiss(?:ao|oes)|chamada aberta|open call/;
function itens(html, url, hoje) {
  const L = linhas(html), abs = a => { try { return a && !/^(?:#|javascript|mailto|tel)/i.test(a) ? new URL(dec(a), url).href.replace(/#.*$/, '') : null; } catch (e) { return null; } }, o = [];
  /* datas, linha a linha; quando a linha acaba na metade do período, junta com a seguinte */
  const P = []; for (let k = 0; k < L.length; k++) { const x = L[k].t; if (!x || x.length > 900 || !/\d/.test(x)) { if (!/\b(?:a|ate|até)\b/i.test(x)) continue; } let p = periodos(x, hoje).map(p => ({ ...p, n: 0 })); if (!p.some(casa) && x.length < 60 && L[k + 1] && L[k + 1].t.length < 60) { const j = [0, 1, 2].map(z => L[k + z] ? L[k + z].t : '').filter(Boolean).slice(0, 3), dois = periodos(j.slice(0, 2).join(' '), hoje).find(casa), tres = !dois && /^(?:a|até|ate|-|–|—|to)$/i.test(j[1] || '') && periodos(j.join(' '), hoje).find(casa); if (dois && dois.f > norm(x).length) p = [{ ...dois, n: 1 }]; else if (tres) p = [{ ...tres, n: 2 }]; } if (p.length) { const m = p.find(casa) || p[0]; P.push({ k, p: m, n: m.n, so: x.length - (m.f - m.i) < 30 }); k += m.n; } }
  const ehData = new Map(P.map(x => [x.k, x])); for (const x of P) for (let z = 1; z <= x.n; z++) ehData.set(x.k + z, x);
  L.forEach((l, k) => { const v = L[k - 1]; if (v && /^(?:curadoria|curated by|curador[a]?|texto(?: critico)?|artistas?|expografia)\s*:?$/.test(norm(v.t))) l.pessoa = 1; });
  const forca = l => l.pessoa ? -9 : (l.h ? 4 : 0) + (l.a && !/^#/.test(l.a) ? /expos|exhib|mostra/i.test(l.a) ? 2.5 : 1.5 : 0) + (l.t.length > 90 ? -2.5 : 0) + (l.t.length < 60 && l.t === l.t.toUpperCase() ? .6 : 0) + (/[.!?…]$/.test(l.t) && l.t.length > 60 ? -3 : 0);
  const procura = (x, s) => { let q = null; for (let z = 1; z <= 7; z++) { const k = s < 0 ? x.k - z : x.k + x.n + z, l = L[k]; if (!l || (ehData.has(k) && ehData.get(k) !== x)) break; if (!l.t || !titulavel(l.t)) continue; const v = forca(l) - z * .8; if (!q || v > q.v) q = { v, l, k, z }; if (l.h && s > 0) break; } return q; };
  /* título antes ou depois da data? o site inteiro usa um jeito só: decide pela soma */
  const pares = P.map(x => ({ x, a: procura(x, -1), d: procura(x, 1) })); let sa = 0, sd = 0; for (const { a, d } of pares) { sa += a ? a.v : -4; sd += d ? d.v : -4; } const depois = pares.length > 0 && sd > sa + .8 * pares.length;
  for (const { x, a, d } of pares) { if (!vale(x.p, hoje)) continue; const l0 = L[x.k], tn = l0.t; let t = '', q = null; const corte = tn.length === norm(tn).length ? tn.slice(0, x.p.i) : ''; const pre = corte.replace(/(?:(?:a partir|desde|inaugura|abre)(?: d[eo])?(?: dia)?|(?:em cartaz |visita[çc][ãa]o )?at[ée](?: o)?(?: dia)?|de|per[ií]odo|data|visita[çc][ãa]o|abertura|em cartaz|[|,:(–-])\s*$/gi, '').replace(/[|,:(–-]\s*$/, '').trim();
    if (pre.length > 3 && pre.length < 120 && titulavel(pre)) { t = pre; q = { l: l0, k: x.k }; const v = L[x.k - 1]; if (/^[a-zà-ú]/.test(pre) && v && v.t && v.t.length < 50 && !ehMeta(v.t)) t = v.t + ' ' + pre; }
    else { q = depois ? d || a : a || d; if (q) t = q.l.t; } if (!t || q.l.pessoa) continue; if (!(x.p.ini && x.p.fim) && !(q.l.h || q.l.a)) continue; if (!x.p.fim && x.p.ded) continue; const viz = [q.k - 1, q.k + 1, q.k - 2, x.k + x.n + 1, x.k - 1].map(k => L[k]).find(l => l && abs(l.a)); const lk = abs(q.l.a) || abs(l0.a) || (viz && abs(viz.a)); const outro = [q.k + 1, q.k - 1].map(k => L[k]).find(l => l && l.t && l !== l0 && titulavel(l.t) && l.t.length < 70);
    if (!titulavel(limpa(t))) continue; if (AVISO.test(norm(L.slice(Math.max(0, x.k - 2), x.k + x.n + 1).map(l => l.t).join(' ')))) continue; o.push({ t: limpa(t), ini: x.p.ini, fim: x.p.fim, ded: x.p.ded, u: lk || url, img: q.l.img && abs(q.l.img), a2: outro && outro.t, perto: L.slice(Math.max(0, x.k - 3), x.k + 4).map(l => l.t).join(' · ').slice(0, 300) }); }
  /* sem data: vale o que está debaixo de "Em cartaz" até a seção mudar */
  let on = /(?:atua(?:l|is)|em-?cartaz|current|on-view)[^/]*\/?$/i.test(new URL(url).pathname), topo = on, ultimo = 0; const chao = new Map();
  L.forEach((l, k) => { const n = norm(l.t).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); if (LIGADO.test(n) && n.length < 60) { on = true; topo = false; ultimo = k; return; } if (n && n.length < 60 && DESLIGADO.test(n)) { if (!(topo && l.a && !l.h)) on = false; return; } if (!on || k - ultimo > 260) return; let u = abs(l.a); const asp = !u && l.t.slice(0, 160).match(/(?:exposi[çc][ãa]o|mostra)[^“"«]{0,40}[“"«]([^”"»]{4,90})[”"»]/i); if (asp && k - ultimo < 40) { const p = L.slice(k + 1, k + 4).find(x => abs(x.a)); u = p && abs(p.a); if (u && !chao.has(u)) chao.set(u, { t: asp[1], h: 9, forte: 1 }); return; } if (!u || !l.t || !titulavel(l.t) || l.t.length > 110) return; let q; try { q = new URL(u); if (q.host.replace(/^www\./, '') !== new URL(url).host.replace(/^www\./, '')) return; } catch (e) { return; } const s = q.pathname.split('/').filter(Boolean); if (!s.length || (topo && !l.h && !/expos|exhib|mostra|programac/i.test(q.pathname)) || (s.length < 2 && !/expos|exhib|mostra|-/i.test(q.pathname)) || u === url) return; if (!chao.has(u) || (l.h && !chao.get(u).h)) chao.set(u, l); });
  /* "Contraplano" (2026): obra ou mostra com o ano de agora no título */
  if (/expos|exhib/i.test(url)) L.forEach(l => { const u = abs(l.a), y = l.t.match(/\((20\d\d)\)\s*$/); if (u && y && y[1] === hoje.slice(0, 4) && !chao.has(u) && titulavel(l.t)) chao.set(u, l); });
  const sem = [...chao].map(([u, l]) => ({ t: limpa(l.t), u, img: abs(l.img), sd: 1, ...(l.forte ? { forte: 1 } : {}) })).filter(x => x.t && !o.some(y => y.u === x.u));
  /* o que abre a página: os primeiros títulos com link, para visitar antes do resto */
  const cabeca = []; for (const l of L) { const u = abs(l.a); if (l.h && u && l.t && titulavel(l.t) && !cabeca.includes(u) && u !== url) cabeca.push(u); if (cabeca.length > 5) break; }
  return { com: o, sem: sem.filter(x => titulavel(x.t)).slice(0, 14), cabeca };
}
/* página de uma mostra: o primeiro período depois do título; se não houver um inteiro, junta "abre dia X" com "até dia Y" */
function detalhe(html, hoje, titulo) {
  const L = linhas(html), tx = L.map(l => l.t).filter(Boolean).join(' \n '), n = norm(tx); let it = titulo ? n.indexOf(norm(titulo).slice(0, 22)) : 0; if (it < 0) it = 0; const c = n.slice(it, it + 9000), ps = periodos(c, hoje).filter(p => vale(p, hoje) || (p.ini && !p.fim)); const at = ps.find(p => casa(p) && p.i < 4000);
  const perto = tx.slice(it, it + 420); if (at) return { ini: at.ini, fim: at.fim, ded: at.ded, perto }; const f = ps.find(p => p.fim), i = ps.find(p => p.ini && !p.fim && (!f || p.ini < f.fim)); if (f) return { ini: i && dias(i.ini, f.fim) < 700 ? i.ini : f.ini, fim: f.fim, ded: f.ded, perto };
  /* a data costuma estar acima do título */
  const antes = periodos(n.slice(Math.max(0, it - 700), it), hoje).filter(p => casa(p) && vale(p, hoje)).pop(); if (antes) return { ini: antes.ini, fim: antes.fim, ded: antes.ded, perto }; if (i && vale(i, hoje)) return { ini: i.ini, ded: i.ded, perto }; return null;
}
/* o nome que a página dá para si mesma. Quando é manchete de notícia, o nome da mostra é o primeiro entre aspas */
function nome(html, casa) {
  const m = p => dec((html.match(new RegExp('<meta[^>]*property=["\']' + p + '["\'][^>]*content=(["\'])([\\s\\S]*?)\\1', 'i')) || [])[2] || ''), L = linhas(html), h1 = (L.find(x => x.h === 1 && titulavel(limpa(x.t))) || {}).t, tt = dec(((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ')).trim();
  const site = norm(tt).split(/\s[|–—-]\s/).pop(), corta = s => { const p = s.trim().split(/\s+[|–—-]\s+/); while (p.length > 1 && (norm(p[p.length - 1]) === site || norm(casa).includes(norm(p[p.length - 1])) || norm(p[p.length - 1]).includes(norm(casa)))) p.pop(); return p.join(' – '); };
  const c = [m('og:title'), h1, tt].filter(Boolean).map(corta).filter(x => x.length > 1 && x.length < 170); let t = c.find(x => titulavel(limpa(x))) || ''; if (!t) return '';
  const curto = limpa(t); if (curto !== t && curto.length < t.length - 12) return curto;
  if (t.length > 34 && /\b(?:abre|inaugura|apresenta|recebe|reune|propoe|retorna|chega|traz|ganha|ocupa|expoe|estreia|leva|celebra|promove|reabre)\b/.test(norm(t))) { const tx = L.map(x => x.t).join(' '), i = Math.max(0, tx.indexOf(t.slice(0, 20))), q = [...tx.slice(i, i + 2600).matchAll(/(?:exposi[çc][ãa]o|mostra|individual|coletiva|intitulada|apresenta)[^“"«.]{0,60}[“"«]\s*([A-ZÀ-Ú0-9][^”“"»]{2,90}?)[,.]?\s*[”"»]|[“«]([A-ZÀ-Ú0-9][^”“»]{5,90}?)[,.]?[”»],? (?:que reúne|exposi|mostra|individual)/gi)][0]; if (q) return (q[1] || q[2]).trim(); }
  return curto;
}
/* tudo que a página diz de data já passou */
const passou = (html, hoje) => { const p = periodos(linhas(html).map(l => l.t).join(' \n ').slice(0, 9000), hoje).filter(x => x.fim); return p.length > 0 && p.every(x => x.fim < hoje); };
module.exports = { AVISO, nome, passou, norm, dec, datas, periodos, vale, linhas, itens, detalhe, limpa, titulavel };
