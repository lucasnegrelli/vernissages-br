/* Maquete do Brasil: base de gesso, obras em pé com sombra. A câmera começa rente ao chão, no meio das obras, e sobe até caber o país. Cada obra é o link da cidade. Só desenha quando algo muda. */
import * as T from 'three';
const D = window.MAQ, cx = document.getElementById('maquete'), cv = cx.querySelector('canvas'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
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
D.L.forEach((c, i) => { const x = X(c.ll[1]), z = Z(c.ll[0]), g = new T.Group(); g.position.set(x, TOPO, z); C.add(g);
  const [w, h] = med(c.o[0].r, 3.5, 3.7), p = quadro(c.o[0], w, h); g.add(p); p.userData = c; alvo.push(p); p.scale.y = calmo ? 1 : .001;
  cid[c.s] = { c, w, h, p, nasce: i * .09, sobe: 0 }; });
/* o nome da cidade fica parado no canto, nunca em cima da obra */
const placa = document.createElement('p'); placa.className = 'mq-n'; placa.setAttribute('aria-hidden', 'true'); cx.appendChild(placa);
let foco = null; function foca(c) { if (c === foco) return; foco = c; if (c) placa.innerHTML = c.n + '<sup>' + c.q + '</sup>'; placa.classList.toggle('on', !!c); suja = 2; }
/* câmera: a chegada (rente, perto do Sudeste) e a vista do país inteiro */
let W = 1, H = 1, A, B;
function mede() { W = cx.clientWidth; H = cx.clientHeight; G.setSize(W, H, false); cam.aspect = W / H; const m = mob(), tg = Math.tan(cam.fov * Math.PI / 360);
  B = m ? { x: .3, y: 0, z: 1.4, d: 20.5 / tg / cam.aspect, el: 40, az: 0, sx: 0, sy: .2 } : { x: 4.6, y: 0, z: .6, d: Math.max(14.2 / tg, 25.6 / tg / cam.aspect), el: 33, az: 0, sx: .212, sy: .015 };
  A = { ...B, x: B.x + 3, z: 5, d: B.d * .62, el: 9, az: -16 }; suja = 2; }
const mix = (a, b, t) => a + (b - a) * t, t0 = performance.now(); let ativo = true;
new IntersectionObserver(e => { ativo = e[0].isIntersecting; suja = 2; }).observe(cx);
function passo() { requestAnimationFrame(passo); if (!ativo || document.hidden) return; const t = calmo ? 9 : (performance.now() - t0) / 1000, u = 1 - Math.pow(1 - lim(t / 3), 4);
  if (t < 3.4) suja = Math.max(suja, 2);
  for (const s in cid) { const k = cid[s], q = 1 - Math.pow(1 - lim((t - .3 - k.nasce) / .9), 4), e = k.c === foco ? .55 : 0; k.p.scale.y = Math.max(.001, q); if (Math.abs(k.sobe - e) > .004) { k.sobe += calmo ? e - k.sobe : (e - k.sobe) * .2; k.p.position.y = k.sobe; suja = Math.max(suja, 1); } }
  if (!suja) return; suja--; const o = {}; for (const k in B) o[k] = mix(A[k], B[k], u);
  const el = o.el * Math.PI / 180, az = o.az * Math.PI / 180; cam.position.set(o.x + Math.sin(az) * Math.cos(el) * o.d, o.y + Math.sin(el) * o.d, o.z + Math.cos(az) * Math.cos(el) * o.d); cam.lookAt(o.x, o.y, o.z); cam.setViewOffset(W, H, -o.sx * W, -o.sy * H, W, H); C.fog.near = o.d * 1.05; C.fog.far = o.d * 1.5 + 46; G.render(C, cam);
}
/* a obra é o link */
const raio = new T.Raycaster(), pt = new T.Vector2(), pega = e => { const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); raio.setFromCamera(pt, cam); const h = raio.intersectObjects(alvo.filter(a => a.visible), false)[0]; return h && h.object.userData; };
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !e.buttons) { const c = pega(e); cv.style.cursor = c ? 'pointer' : ''; foca(c || null); } }); cv.addEventListener('pointerleave', () => foca(null)); cv.addEventListener('click', e => { const c = pega(e); if (c) location.href = c.u; });
addEventListener('resize', mede); mede(); cx.classList.add('ok'); passo(); window.MQ = { cid, cam };
