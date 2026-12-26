/* Maquete do Brasil: base de gesso, obras em pé com sombra. A rolagem leva a câmera de cidade em cidade. Só desenha quando algo muda. */
import * as T from 'three';
const D = window.MAQ, cx = document.getElementById('maquete'), cv = cx.querySelector('canvas'), fora = cx.parentNode, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const X = lo => (lo + 53) * .97, Z = la => -(la + 14), mob = () => innerWidth < 801, sv = t => t * t * (3 - 2 * t), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let G; try { G = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.documentElement.classList.add('sem-mapa'); throw e; }
G.setPixelRatio(Math.min(devicePixelRatio || 1, mob() ? 1.75 : 2)); G.shadowMap.enabled = true; G.shadowMap.type = T.PCFSoftShadowMap; G.toneMapping = T.NoToneMapping;
const C = new T.Scene(); C.background = new T.Color('#fff'); C.fog = new T.Fog('#fff', 40, 120);
const cam = new T.PerspectiveCamera(24, 1, .1, 300);
C.add(new T.HemisphereLight('#ffffff', '#dcdcdc', 2.05));
const sol = new T.DirectionalLight('#fff', 1.7); sol.position.set(-26, 34, 20); sol.castShadow = true; sol.shadow.mapSize.set(mob() ? 2048 : 4096, mob() ? 2048 : 4096); Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 100 }); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; C.add(sol, sol.target);
/* o país */
const ALT = .7, gesso = new T.MeshStandardMaterial({ color: '#ececec', roughness: 1 }), lado = new T.MeshStandardMaterial({ color: '#dedede', roughness: 1 });
for (const a of D.br) { const s = new T.Shape(a.map(p => new T.Vector2(X(p[0]), -Z(p[1])))); const g = new T.ExtrudeGeometry(s, { depth: ALT, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, [gesso, lado]); m.castShadow = m.receiveShadow = true; C.add(m); }
const chao = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ opacity: .17 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; C.add(chao);
/* as obras: a principal de cada cidade fica sempre; as outras duas são montadas quando a câmera chega */
const carr = new T.TextureLoader(); carr.setCrossOrigin('anonymous'); const alvo = [], TOPO = ALT + .05;
const papel = new T.MeshStandardMaterial({ color: '#fff', roughness: 1 });
const cid = {}; let suja = 3;
function quadro(o, w, h) { const g = new T.BoxGeometry(w, h, .09); g.translate(0, h / 2, 0); const f = new T.MeshBasicMaterial({ color: '#dcdcdc' }); const m = new T.Mesh(g, [papel, papel, papel, papel, f, papel]); m.castShadow = true;
  carr.load(o.i, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = G.capabilities.getMaxAnisotropy(); f.map = t; f.color.set('#fff'); f.needsUpdate = true; suja = 3; }); return m; }
const med = (r, a, l) => { let h = a, w = h * r; if (w > l) { w = l; h = w / r; } return [w, h]; };
D.L.forEach((c, i) => { const via = D.via.includes(c.s), x = X(c.ll[1]), z = Z(c.ll[0]), g = new T.Group(); g.position.set(x, TOPO, z); C.add(g);
  const [w, h] = med(c.o[0].r, via ? 2.5 : 1.7, via ? 2.7 : 1.9), p = quadro(c.o[0], w, h); g.add(p); p.userData = c; alvo.push(p);
  let soma = 0; const ex = c.o.slice(1).map((o, j) => { const [a, b] = med(o.r, 1.45, 1.6), e = quadro(o, a, b), d = j ? soma : w / 2; e.position.set(d + .34 + a / 2, 0, .12 + j * .3); e.rotation.y = -.14 - j * .12; soma = d + .34 + a; e.userData = c; e.scale.y = .001; e.visible = false; g.add(e); alvo.push(e); return e; });
  cid[c.s] = { gw: ex.length ? soma + w / 2 : w, c, x, z, w, h, p, ex, i, nasce: i * .07, sobe: calmo ? 1 : 0, fica: 1 }; p.scale.y = calmo ? 1 : .001; });
/* câmera: uma vista do país inteiro e uma parada por cidade */
let W = 1, H = 1, V = [];
function mede() { W = cx.clientWidth; H = cx.clientHeight; G.setSize(W, H, false); cam.aspect = W / H; const m = mob(), tg = Math.tan(cam.fov * Math.PI / 360);
  const geral = m ? { x: -.4, y: 0, z: 1.6, d: 19.5 / tg / cam.aspect, el: 40, az: 0, sx: 0, sy: .2 } : { x: 4.2, y: 0, z: 1, d: Math.max(14.6 / tg, 25 / tg / cam.aspect), el: 34, az: 0, sx: .2, sy: .015 };
  V = [geral].concat(D.via.map(s => { const k = cid[s], larg = m ? k.w / .9 : k.gw / .56, d = Math.max(k.h / (m ? .44 : .6) / 2 / tg, larg / 2 / tg / cam.aspect); return { x: m ? k.x : k.x + (k.gw - k.w) / 2, y: TOPO + k.h * .5, z: k.z, d, el: 11, az: m ? 0 : -5, sx: m ? 0 : .185, sy: m ? .17 : .01 }; })); suja = 2; }
const mix = (a, b, t) => a + (b - a) * t;
function vista(u) { const i = Math.min(V.length - 2, Math.floor(u)), f = u - i, a = V[i], b = V[i + 1], t = sv(lim((f - .16) / .68)), o = {}; for (const k in a) o[k] = mix(a[k], b[k], t);
  /* entre duas cidades a câmera sobe um pouco e atravessa */
  if (i) { const s = Math.sin(t * Math.PI), dist = Math.hypot(a.x - b.x, a.z - b.z); o.d += s * (6 + dist * 1.5); o.el += s * 24; } else o.d = Math.exp(mix(Math.log(a.d), Math.log(b.d), t)); return o; }
let atual = -2; const caps = [...cx.querySelectorAll('.mq-c')], tit = cx.querySelector('.mq-t');
function legenda(n) { if (n === atual) return; atual = n; tit.classList.toggle('on', n === 0); caps.forEach((e, i) => e.classList.toggle('on', i + 1 === n)); }
const t0 = performance.now(); let us = -1, ativo = true;
new IntersectionObserver(e => { ativo = e[0].isIntersecting; suja = 2; }).observe(cx);
const prog = () => { const r = fora.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - H)) * (V.length - 1); };
function passo() { requestAnimationFrame(passo); if (!ativo || document.hidden) return; const alvoU = prog(), t = (performance.now() - t0) / 1000; if (us < 0 || calmo) us = alvoU; const nu = Math.abs(alvoU - us) < .0006 ? alvoU : us + (alvoU - us) * .14; if (nu !== us) suja = Math.max(suja, 2); us = nu;
  if (!calmo && t < 3.2) { for (const s in cid) { const k = cid[s], q = lim((t - .25 - k.nasce) / .9); k.sobe = 1 - Math.pow(1 - q, 4); } suja = Math.max(suja, 1); }
  D.via.forEach((s, i) => { const k = cid[s], q = sv(lim((1 - Math.abs(us - i - 1) * 2.2) * 1.6)); k.ex.forEach(e => { if (Math.abs(e.scale.y - q) > .0005) { e.scale.y = Math.max(.001, q); e.visible = q > .004; suja = Math.max(suja, 1); } }); });
  /* na abertura as obras ficam maiores; numa parada, só a cidade da vez continua de pé */
  const perto = us < 1 ? sv(lim((us - .45) / .4)) : sv(lim((.36 - Math.abs(us - Math.round(us))) / .16)), vez = D.via[Math.max(0, Math.round(us) - 1)], ini = 1 - sv(lim(us / .75));
  for (const s in cid) { const k = cid[s], y = Math.max(.001, k.sobe * (s === vez && us > .4 ? 1 : 1 - perto)), e = 1 + ini * (mob() ? .75 : .55); if (Math.abs(k.p.scale.x - e) + Math.abs(k.p.scale.y - y * e) > .0005) { k.p.scale.set(e, y * e, e); k.p.visible = y > .004; suja = Math.max(suja, 1); } }
  const n = Math.round(us); legenda(Math.abs(us - n) < .3 ? n : -1); if (!suja) return; suja--;
  const o = vista(us), el = o.el * Math.PI / 180, az = o.az * Math.PI / 180; cam.position.set(o.x + Math.sin(az) * Math.cos(el) * o.d, o.y + Math.sin(el) * o.d, o.z + Math.cos(az) * Math.cos(el) * o.d); cam.lookAt(o.x, o.y, o.z); cam.setViewOffset(W, H, -o.sx * W, -o.sy * H, W, H); C.fog.near = o.d * 1.05; C.fog.far = o.d * 1.05 + 46 + o.d * .5; G.render(C, cam); }
/* a obra é o link */
const raio = new T.Raycaster(), pt = new T.Vector2(), pega = e => { const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); raio.setFromCamera(pt, cam); const h = raio.intersectObjects(alvo.filter(a => a.visible), false)[0]; return h && h.object.userData; };
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { const c = pega(e); cv.style.cursor = c ? 'pointer' : ''; cv.title = c ? c.n : ''; } }); cv.addEventListener('click', e => { const c = pega(e); if (c) location.href = c.u; });
addEventListener('resize', mede); mede(); cx.classList.add('ok'); passo(); window.MQ = { cid, cam, V: () => V };
