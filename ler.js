/* Lê a página de exposições de cada casa e anota o que apareceu de novo em NOVIDADES.md. Só regra, sem IA, e não publica nada:
   quem confere entra em dados.json. Respeita o robots.txt e se apresenta com nome e endereço. */
const fs = require('fs'), UA = 'vernissages-sp/1.0 (+https://vernissagessp.com.br/robo.html)';
const D = JSON.parse(fs.readFileSync('dados.json', 'utf8')); let V = {}; try { V = JSON.parse(fs.readFileSync('visto.json', 'utf8')); } catch (e) {}
const pega = async u => { const r = await fetch(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) }); return { s: r.status, t: await r.text() }; };
const regras = {};
async function pode(u) {
  const x = new URL(u); if (!(x.origin in regras)) { let l = []; try { const r = await pega(x.origin + '/robots.txt'); if (r.s === 200) { let nosso = false, corpo = false; for (const li of r.t.split(/\r?\n/)) { const m = li.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) continue; const c = m[1].toLowerCase(); if (c === 'user-agent') { if (corpo) { nosso = false; corpo = false; } if (m[2] === '*' || /vernissages/i.test(m[2])) nosso = true; } else { corpo = true; if (nosso && (c === 'disallow' || c === 'allow') && m[2]) l.push([c === 'allow', m[2]]); } } } } catch (e) {} regras[x.origin] = l; }
  const p = x.pathname + x.search, casa = r => new RegExp('^' + r.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')).test(p);
  const m = regras[x.origin].filter(([, r]) => casa(r)).sort((a, b) => b[1].length - a[1].length || b[0] - a[0])[0]; return !m || m[0];
}
const TEM_DATA = /\b20(2[6-9]|3\d)\b|\d{1,2}[./]\d{1,2}[./]\d{2}\b|\d{1,2}\s*(de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/i;
/* só interessa data deste ano em diante: a lista de muita galeria volta até 2014 */
const ANO = new Date().getFullYear();
const velha = x => { const a = [...x.matchAll(/\b(20\d\d)\b/g)].map(m => +m[1]).concat([...x.matchAll(/\d{1,2}[./]\d{1,2}[./](\d{2})\b(?!\d)/g)].filter(m => m[1] !== '20').map(m => 2000 + +m[1])); return a.length > 0 && Math.max(...a) < ANO; };
const linhas = h => { const t = h.replace(/<(script|style|head|nav|footer|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?(b|i|em|strong|span|a|br|sup)\b[^>]*>/gi, ' ').replace(/<[^>]+>/g, '\n').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&#82(11|12);|&ndash;/g, '-').replace(/&#x27;|&#39;|&#821[67];/g, "'").replace(/&#822[01];|&quot;/g, '"').split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length > 1 && x.length < 170);
  const o = []; t.forEach((x, i) => { if (TEM_DATA.test(x) && !/©|copyright|cookie|timestamp|UTC/i.test(x) && !velha(x)) o.push([t[i - 2], t[i - 1], x].filter(Boolean).join(' / ').slice(0, 260)); }); return [...new Set(o)]; };
(async () => {
  const fila = D.casas.filter(c => c.ler), nov = [], fora = []; let i = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { while (i < fila.length) { const c = fila[i++]; try { if (!await pode(c.ler)) { fora.push(`${c.n}: o robots.txt pede para não ler`); continue; } const r = await pega(c.ler); if (r.s !== 200) { fora.push(`${c.n}: respondeu ${r.s}`); continue; }
    const l = linhas(r.t), antes = V[c.id]; if (antes) { const fim = x => x.split(' / ').pop(), v = new Set(antes.map(fim)), n = l.filter(x => !v.has(fim(x))); if (n.length) nov.push(`### ${c.n}\n${c.ler}\n` + n.slice(0, 8).map(x => '- ' + x.replace(/[<>`@#]/g, ' ')).join('\n')); } if (l.length || !antes) V[c.id] = l.slice(0, 200);
  } catch (e) { fora.push(`${c.n}: ${(e.cause && e.cause.code) || e.name}`); } } }));
  fs.writeFileSync('visto.json', JSON.stringify(V, null, 1));
  fs.writeFileSync('NOVIDADES.md', nov.length ? `Datas que apareceram nas páginas das casas desde a última leitura. Conferir antes de pôr em dados.json.\n\n${nov.join('\n\n')}\n` : ''); console.log(`${fila.length} casas, ${nov.length} com novidade, ${fora.length} sem leitura\n` + fora.join('\n'));
})();
