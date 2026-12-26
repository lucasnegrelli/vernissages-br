/* Home: o nome da cidade vestido de obra, a letra que abre e a parede por cor. */
(function () {
  var calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, S = document.getElementById('abre'), pal = S.querySelector('.pal'), h = S.querySelector('h1'), no = h.querySelector('.no'), nome = no.firstElementChild, em = h.querySelector('q'), T = h.querySelector('u'), ob = S.querySelectorAll('.ob1'), di = S.querySelector('.di'), le = S.querySelector('.le'), idx = S.querySelectorAll('.cs a');
  var C = window.CENA.l, n = window.CENA.i, vez = 0, W, H, f1, zmax, pede = 0, u = 0, DX = 0, DY = 0, parou = calmo, pedido = 0, G = [];
  function lim(v) { return Math.min(1, Math.max(0, v)); } function sv(t) { return t * t * (3 - 2 * t); }
  /* cada linha vai de margem a margem; nome curto demais para a altura abre o espaço entre as letras */
  function linha(e, alvo, teto) { e.style.letterSpacing = '-.058em'; e.style.fontSize = '100px'; var w = e.getBoundingClientRect().width, f = Math.min(teto, 100 * alvo / w), v = (alvo - w * f / 100) / Math.max(1, e.textContent.trim().length - 1) / f; if (v > 0 && v < .1) e.style.letterSpacing = (v - .058).toFixed(4) + 'em'; e.style.fontSize = f + 'px'; return f; }
  function texto() {
    h.style.transform = 'none'; h.style.visibility = ''; var cel = W < 801 || W / H < .95, cs = getComputedStyle(h), larg = W - 2 * parseFloat(cs.paddingLeft), livre = H - parseFloat(cs.paddingTop) - di.offsetHeight - 40, s = h.querySelectorAll('s'), i1 = h.firstElementChild, usado = 0;
    [].forEach.call(s, function (x) { x.style.fontSize = ''; }); i1.style.fontSize = '';
    /* celular: cidade de uma palavra só ganha o TEM grande, para a tela não ficar vazia */
    var um = cel && nome.children.length < 2 && nome.textContent.trim().length > 3; h.classList.toggle('um', um); h.classList.toggle('pe', cel); [].forEach.call(i1.children, function (x) { x.style.fontSize = x.style.letterSpacing = ''; });
    if (um) { i1.style.fontSize = '0px'; f1 = linha(i1.children[0], larg, livre * .5); usado = (f1 + linha(i1.children[1], larg, livre)) * .79; } else { f1 = linha(i1, larg, livre * .52); usado = f1 * .79; }
    var ps = nome.children, resto = livre - usado; no.style.fontSize = no.style.letterSpacing = no.style.paddingTop = no.style.marginTop = no.style.clipPath = ''; [].forEach.call(ps, function (x) { x.style.fontSize = x.style.letterSpacing = ''; }); if (cel && ps.length > 1) { no.style.fontSize = '0px'; [].forEach.call(ps, function (x) { linha(x, larg, resto * .56 / .9); });
      /* o corte da animação não pode comer o acento nem a beirada da última letra */
      var f2 = parseFloat(ps[0].style.fontSize), ac = /[ÀÁÂÃÉÊÍÓÔÕÚ]/i.test(ps[0].textContent); no.style.paddingTop = (ac ? .19 : .05) * f2 + 'px'; no.style.marginTop = (ac ? -.03 : 0) * f2 + 'px'; no.style.clipPath = 'inset(' + (ac ? -.06 : 0) * f2 + 'px -60px -20px -60px)'; } else linha(no, larg, resto / .92);
    /* a câmera entra pela haste do T */
    var b = T.getBoundingClientRect(), p = pal.getBoundingClientRect(), ox = b.left - p.left + (b.width + .058 * f1) / 2, oy = b.top - p.top + b.height * .62; h.style.transformOrigin = ox + 'px ' + oy + 'px'; DX = W / 2 - ox; DY = H * .5 - oy; zmax = 1.25 * W / 2 / (f1 * .085);
  }
  /* a obra: dentro da letra só o trecho com tinta (x, y, z); fora dela, inteira */
  function geo(k) { var o = C[n], e = ob[k], r = o.w / o.h, cel = W < 801, m = cel ? 16 : 40, cw = Math.min(W - 2 * m, (H - 64 - m - (cel ? 90 : 60)) * r), ch = cw / r, x = (W - cw) / 2, y = 64 + (H - 64 - (cel ? 90 : 60) - ch) / 2, alto = H - di.offsetHeight, z = Math.max(W / cw, alto / ch) * o.z, sw = cw * z, sh = ch * z, cx = x + cw / 2, cy = y + ch / 2;
    var tx = lim2(W / 2 - cx + (.5 - o.x) * sw, W - cx - sw / 2, sw / 2 - cx), ty = lim2(alto / 2 - cy + (.5 - o.y) * sh, alto - cy - sh / 2, sh / 2 - cy);
    e.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + cw + 'px;height:' + ch + 'px'; G[k] = [z, tx, ty]; le.style.left = x + 'px'; le.style.width = Math.max(cw, cel ? cw : 460) + 'px'; le.style.top = y + ch + 12 + 'px'; }
  function lim2(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function mede() { W = pal.clientWidth; H = pal.clientHeight; texto(); geo(vez); pinta(); }
  function pinta() { pede = 0; var r = S.getBoundingClientRect(); u = calmo ? 0 : lim(-r.top / Math.max(1, S.offsetHeight - H)); var a = lim(u / .62), b = sv(lim((u - .5) / .38)), z = Math.exp(Math.log(zmax) * Math.pow(a, 1.7));
    var q = sv(lim(a / .8)); h.style.transform = z > 1.0005 ? 'translate(' + (DX * q).toFixed(1) + 'px,' + (DY * q).toFixed(1) + 'px) scale(' + z.toFixed(4) + ')' : 'none'; h.style.visibility = a >= 1 ? 'hidden' : ''; di.style.opacity = 1 - lim(u / .07); di.style.visibility = u > .07 ? 'hidden' : '';
    var g = G[vez], e = ob[vez], k = g[0] + (1 - g[0]) * b, mx = Math.max(0, (parseFloat(e.style.width) * k - W) / 2), tx = Math.max(-mx, Math.min(mx, g[1] * (1 - b))); e.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + (g[2] * (1 - b)).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')'; ob[vez].style.pointerEvents = b > .9 ? 'auto' : 'none'; le.style.opacity = lim((u - .84) / .06); le.style.visibility = u > .84 ? '' : 'hidden'; }
  function vai(i) { if (i === n || !C[i]) return; var id = ++pedido, o = C[i], im = new Image(); [].forEach.call(idx, function (a) { a.classList.toggle('v', +a.dataset.n === i); });
    im.onload = function () { if (id !== pedido || u > .02) return; no.className = 'no sai';
      setTimeout(function () { if (id !== pedido) return; n = i; var k = 1 - vez, e = ob[k]; e.firstElementChild.src = o.i; e.firstElementChild.alt = o.a; e.href = o.u; e.removeAttribute('aria-hidden'); e.removeAttribute('tabindex'); ob[vez].setAttribute('aria-hidden', 'true'); ob[vez].tabIndex = -1; ob[vez].classList.remove('v'); vez = k; e.classList.add('v');
        nome.innerHTML = o.n.replace(/^(Rio) de /, '$1&nbsp;de ').split(' ').map(function (x) { return '<s>' + x + ' </s>'; }).join(''); nome.href = o.c; em.textContent = o.p; le.firstElementChild.innerHTML = o.l; le.lastElementChild.href = o.c; le.lastElementChild.textContent = window.CENA.t + ' ' + o.p + ' ' + o.n;
        no.className = 'no entra'; mede(); no.offsetWidth; no.className = 'no fica'; }, calmo ? 0 : 200); };
    im.src = o.i; }
  [].forEach.call(idx, function (a) { if (!a.dataset.n) return; function f(e) { if (e.pointerType === 'touch') return; parou = true; vai(+a.dataset.n); } a.addEventListener('pointerenter', f); a.addEventListener('focus', f); });
  /* sozinha, uma cidade a cada 3,4 s; para quando a pessoa mexe, rola ou sai da aba */
  setInterval(function () { if (parou || u > .002 || document.hidden || no.matches(':hover')) return; var i = n; do { i = (i + 1) % C.length; } while (!C[i] || C[i].f || C[i].n.length < 5); vai(i); }, 3400);
  addEventListener('scroll', function () { if (!pede) pede = requestAnimationFrame(pinta); }, { passive: true }); addEventListener('resize', mede); if (calmo) S.classList.add('calmo'); mede(); document.fonts && document.fonts.ready.then(mede);

  /* parede: obras inteiras, mesma altura por fileira, de margem a margem */
  var P = document.getElementById('parede'), Q = document.getElementById('qual'), bt = document.querySelectorAll('.cr button'), cor = 0, V = 14;
  function fileiras(l, n) { var s = l.reduce(function (a, o) { return a + o.r; }, 0) / n, r = [[]], c = 0; l.forEach(function (o, i) { if (c + o.r / 2 > s && r.length < n && r[r.length - 1].length) { r.push([]); c = 0; } r[r.length - 1].push(o); c += o.r; }); return r; }
  /* a palavra veste a obra apontada na parede; o alto do quadro costuma ser cor lisa, e a palavra continua legível */
  function veste(o) { Q.style.backgroundImage = 'url("' + o.i + '")'; }
  function monta(n) { cor = n; var L = window.PAREDE[n], w = P.clientWidth, cel = innerWidth < 801; if (cel) L = L.slice(0, 7);
    [].forEach.call(bt, function (b, i) { b.setAttribute('aria-pressed', i === n); }); Q.textContent = window.CENA.q[n]; veste(L[0]);
    P.innerHTML = fileiras(L, cel ? 4 : 2).map(function (f) { var s = f.reduce(function (a, o) { return a + o.r; }, 0), a = Math.min((w - V * (f.length - 1)) / s, innerHeight * (cel ? .6 : .62)); return '<div>' + f.map(function (o) { return '<a href="' + o.u + '" style="width:' + (a * o.r).toFixed(1) + 'px"><img src="' + o.i + '" style="height:' + a.toFixed(1) + 'px" alt=""><b></b><span></span></a>'; }).join('') + '</div>'; }).join('');
    var k = 0; [].forEach.call(P.querySelectorAll('a'), function (e) { var o = L[k++]; e.onpointerenter = e.onfocus = function () { veste(o); }; e.children[0].alt = o.a; e.children[1].textContent = o.a; e.children[2].textContent = o.k; }); }
  [].forEach.call(bt, function (b, i) { b.onclick = function () { monta(i); }; }); monta(0); var lw = innerWidth; addEventListener('resize', function () { if (innerWidth !== lw) { lw = innerWidth; monta(cor); } });

})();
