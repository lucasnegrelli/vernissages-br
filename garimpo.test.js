const a = require('assert'), { periodo, artrio, mesma } = require('./garimpo.js'), H = '2026-12-26';
a.deepEqual(periodo('15.DEC - 21.FEB', H), { ini: '2026-12-15', fim: '2027-02-21' });
a.deepEqual(periodo('14.JAN - 31.JAN', H), { ini: '2027-01-14', fim: '2027-01-31' });
a.deepEqual(periodo('03.OCT - 30.DEC', H), { ini: '2026-10-03', fim: '2026-12-30' }); a.equal(periodo('15.DEC', H), null);
const h = 'x<div class="col-sm-3 mb-5"><p class="mb-2">07.NOV - 09.JAN</p><a href="/agenda-cultural/x"></a><h2>Galeria M | Borda, de Mateu Velasco</h2><i>Rua dos Oitis 15 - Gávea</i>';
a.deepEqual(artrio(h, H)[0], { casa: 'Galeria M', t: 'Borda', a: 'Mateu Velasco', onde: 'Rua dos Oitis 15 - Gávea', ini: '2026-11-07', fim: '2027-01-09', u: 'https://artrio.com/agenda-cultural/x' });
a(mesma({ end: 'Rua dos Oitis, 15, Gávea' }, 'Rua dos Oitis 15 - Gávea')); a(!mesma({ end: 'Rua dos Oitis, 15, Gávea' }, 'Rua dos Oitis 155')); a(!mesma({ end: 'Enseada do Suá' }, 'Rua X, 15')); console.log('garimpo: ok');
