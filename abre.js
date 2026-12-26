/* Home: a letra que abre, a parede por cor e as cidades vestidas de obra. */
(function () {
  var calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, S = document.getElementById('abre'), pal = S.querySelector('.pal'), h = S.querySelector('h1'), sp = h.firstElementChild, ob = S.querySelector('.ob1'), im = ob.firstElementChild, di = S.querySelector('.di'), le = S.querySelector('.le');
  var W, H, k0, zmax, pede = 0; function lim(v) { return Math.min(1, Math.max(0, v)); } function sv(t) { return t * t * (3 - 2 * t); }
  function mede() {
    W = pal.clientWidth; H = pal.clientHeight; h.style.transform = 'none'; h.style.visibility = '';
    var cel = W < 801, ls = sp.querySelectorAll(cel ? 's' : 'i'), maior = 0; sp.style.fontSize = '100px'; [].forEach.call(ls, function (l) { maior = Math.max(maior, l.getBoundingClientRect().width); });
    var gut = parseFloat(getComputedStyle(h).paddingLeft), f = 100 * (W - 2 * gut) / maior; f = Math.min(f, cel ? (H - 76 - 190) / 5 / .84 : (H - 40) / 3 / .84); sp.style.fontSize = f + 'px';
    /* a câmera entra pela haste do B */
    var b = S.querySelector('u').getBoundingClientRect(), p = pal.getBoundingClientRect(), ox = b.left - p.left + b.width * .19, oy = b.top - p.top + b.height * .5; h.style.transformOrigin = ox + 'px ' + oy + 'px';
    zmax = 2.4 * Math.max(ox, W - ox, H) / (b.width * .2);
    var r = im.getAttribute('width') / im.getAttribute('height'), m = cel ? 16 : 40, cw = Math.min(W - 2 * m, (H - m - 64 - 70) * r), ch = cw / r; ob.style.width = cw + 'px'; ob.style.height = ch + 'px'; ob.style.left = (W - cw) / 2 + 'px'; ob.style.top = (H - 64 - 34 - ch) / 2 + 'px';
    k0 = Math.max(W / cw, H / ch * 1.24); le.style.left = (W - cw) / 2 + 'px'; le.style.maxWidth = cw + 'px'; le.style.top = (H - 64 - 34 + ch) / 2 + 12 + 'px'; pinta();
  }
  function pinta() { pede = 0; var r = S.getBoundingClientRect(), u = calmo ? 0 : lim(-r.top / Math.max(1, S.offsetHeight - H)), a = lim(u / .62), b = sv(lim((u - .5) / .38));
    var z = Math.exp(Math.log(zmax) * Math.pow(a, 1.7)); h.style.transform = z > 1.0005 ? 'scale(' + z.toFixed(4) + ')' : 'none'; h.style.visibility = a >= 1 ? 'hidden' : '';
    di.style.opacity = 1 - lim(u / .07); di.style.visibility = u > .07 ? 'hidden' : ''; ob.style.transform = 'scale(' + (k0 + (1 - k0) * b).toFixed(4) + ')'; le.style.opacity = lim((u - .84) / .06); ob.style.pointerEvents = b > .9 ? 'auto' : 'none'; }
  addEventListener('scroll', function () { if (!pede) pede = requestAnimationFrame(pinta); }, { passive: true }); addEventListener('resize', mede); if (calmo) S.classList.add('calmo'); mede(); document.fonts && document.fonts.ready.then(mede);

  /* parede: obras inteiras, mesma altura por fileira, de margem a margem */
  var P = document.getElementById('parede'), Q = document.getElementById('qual'), bt = document.querySelectorAll('.cr button'), vez = 0, G = 14;
  function fileiras(l, n) { var s = l.reduce(function (a, o) { return a + o.r; }, 0) / n, r = [[]], c = 0; l.forEach(function (o, i) { if (c + o.r / 2 > s && r.length < n && r[r.length - 1].length) { r.push([]); c = 0; } r[r.length - 1].push(o); c += o.r; }); return r; }
  function monta(n) { vez = n; var L = window.PAREDE[n], w = P.clientWidth, cel = innerWidth < 801; if (cel) L = L.slice(0, 7);
    [].forEach.call(bt, function (b, i) { b.setAttribute('aria-pressed', i === n); }); Q.textContent = ['azul', 'vermelha', 'amarela', 'verde', 'P&B'][n];
    P.innerHTML = fileiras(L, cel ? 4 : 2).map(function (f) { var s = f.reduce(function (a, o) { return a + o.r; }, 0), a = Math.min((w - G * (f.length - 1)) / s, innerHeight * (cel ? .6 : .62)); return '<div>' + f.map(function (o) { return '<a href="' + o.u + '" style="width:' + (a * o.r).toFixed(1) + 'px"><img src="' + o.i + '" style="height:' + a.toFixed(1) + 'px" alt=""><b></b><span></span></a>'; }).join('') + '</div>'; }).join('');
    var k = 0; [].forEach.call(P.querySelectorAll('a'), function (e) { var o = L[k++]; e.children[0].alt = o.a; e.children[1].textContent = o.a; e.children[2].textContent = o.k; }); }
  [].forEach.call(bt, function (b, i) { b.onclick = function () { monta(i); }; }); monta(0); var lw = innerWidth; addEventListener('resize', function () { if (innerWidth !== lw) { lw = innerWidth; monta(vez); } });

  /* apontou para a cidade, o nome veste uma obra de lá */
  [].forEach.call(document.querySelectorAll('.gu a[data-i]'), function (a) { a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch') return; a.style.backgroundImage = 'url("' + a.dataset.i + '")'; a.classList.add('v'); }); a.addEventListener('pointerleave', function () { a.classList.remove('v'); }); });
})();
