/* abertura, busca, cores e rolagem da home. Os textos e as histórias vêm da página (window.HOME, montado por home.js) */
(function(){
var H=HOME.h,X=HOME.x,M=null,pede=0;
function lim(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim()}
function ate(m){return m.q}
/* a lista da busca só é baixada quando a pessoa vai procurar */
var fila=[];function carrega(f){if(M)return f();fila.push(f);if(pede)return;pede=1;fetch(HOME.b).then(function(r){return r.json()}).then(function(l){M=l;M.forEach(function(m){m.A=lim(m.a);m.T=lim(m.t);m.V=lim(m.v);m.C=lim(m.c);m.H=' '+[m.A,m.T,m.V,m.C,lim(m.b)].join(' ')});fila.splice(0).forEach(function(g){g()})}).catch(function(){pede=0;fila=[]})}
var RU=/^(exposicao|exposicoes|expo|mostra|mostras|galeria|programacao|agenda|hoje|em|no|na|do|da|de|o|a|os|as|e|sp|artista|onde|esta|fica|horarios?|atual)$/;
function busca(q){var w=lim(q).split(' ').filter(function(x){return x&&!RU.test(x)});if(!w.length)w=lim(q).split(' ').filter(Boolean);if(!w.length)return[];var j=w.join(' ');
 return M.filter(function(m){return w.every(function(x){return m.H.indexOf(' '+x)>=0})}).map(function(m){return[(m.A.indexOf(j)>=0?0:m.T.indexOf(j)>=0?1:m.V.indexOf(j)>=0?2:3)+(m.m?0:.5),m]}).sort(function(a,b){return a[0]-b[0]||(a[1].f||'9').localeCompare(b[1].f||'9')}).map(function(x){return x[1]})}
function el(t,c,p){var e=document.createElement(t);if(c!=null)e.textContent=c;if(p)p.appendChild(e);return e}
var $=function(q){return document.querySelector(q)},lo=$('.lo'),ob=$('.ob'),inp=$('input'),re=$('.re'),k=-1,timer,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* logo: a obra nova atravessa a palavra num degradê largo, na mesma hora, no mesmo tempo e do mesmo lado que a obra grande (Lucas, 31/12/2026) */
var DUR=1150,EZ='cubic-bezier(.7,0,.15,1)',SAI='cubic-bezier(.16,1,.3,1)',indo=0;
function veste(n,z){var v=lo.querySelector('img:last-of-type');if(v.getAttribute('src')===n.getAttribute('src'))return;n.alt='';v.after(n);function fim(){[].forEach.call(lo.querySelectorAll('img'),function(x){if(x!==n)x.remove()});n.removeAttribute('style')}
if(!z||calmo||!n.animate)return fim();var g='linear-gradient('+(z>0?260:100)+'deg,#000 33.3%,transparent 66.6%) no-repeat',a=z>0?'0% 0':'100% 0',b=z>0?'100% 0':'0% 0';n.style.cssText='-webkit-mask:'+g+';mask:'+g+';-webkit-mask-size:300% 100%;mask-size:300% 100%';
n.animate([{webkitMaskPosition:a,maskPosition:a},{webkitMaskPosition:b,maskPosition:b}],{duration:DUR,easing:EZ,fill:'both'}).onfinish=fim}
function cabe(){var s=$('.lo span');s.style.fontSize='100px';s.style.fontSize=100*(lo.clientWidth)/($('.lo i').getBoundingClientRect().width)+'px';}
var vez=0;
/* a obra troca como quem anda pela parede: a nova chega da direita e cobre a anterior, que vai saindo mais devagar */
function poe(n,anda){if(indo)return;n=(n+H.length)%H.length;var h=H[n],im=new Image(),pre=new Image(),falta=2,vai=++vez;function pronto(){if(--falta||vai!==vez||indo)return;k=n;mexeu=Date.now();var velho=ob.firstChild,novo=el('span');novo.appendChild(im);im.alt=h.a;ob.appendChild(novo);var T=[$('h1'),$('.di .x'),$('.s')],mexe=anda&&!calmo;
function texto(){ob.href=h.u;T[0].firstChild.textContent=h.l;T[0].firstChild.href=h.u;$('.n').textContent=h.a;$('.n').href=h.au;$('.p').textContent=h.p;var s=$('.s');s.innerHTML='';var a=el('a',h.v,s);a.href=h.vu;s.appendChild(document.createTextNode((h.v.indexOf(h.c)<0?', '+h.c:'')+', '+ate(h).replace(/ /g,' ')))}
if(!mexe){veste(pre);texto();if(velho!==novo)velho.remove();cabe()}else{indo=1;var o={duration:DUR,easing:EZ,fill:'both'},z=anda<0?-1:1;veste(pre,z);novo.animate([{transform:'translateX('+100*z+'%)'},{transform:'none'}],o);im.animate([{transform:'translateX('+-62*z+'%)'},{transform:'none'}],o);velho.animate([{transform:'none'},{transform:'translateX('+-38*z+'%)'}],o).onfinish=function(){velho.remove();indo=0};
T.forEach(function(x){x.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards',easing:'ease-out'})});setTimeout(function(){texto();T.forEach(function(x,i){x.getAnimations().forEach(function(a){a.cancel()});x.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:800,delay:i*90,easing:SAI,fill:'backwards'})})},480)}
var q=H[(k+1)%H.length];(new Image()).src=q.i;if(q.g)(new Image()).src=q.g}
im.onload=pre.onload=pronto;pre.onerror=function(){if(h.g&&pre.getAttribute('src')!==h.i)pre.src=h.i};im.src=h.i;pre.src=h.g||h.i}
/* as fotos sobem de dentro da moldura quando aparecem; sem script, já estão lá */
function sobe(f){if(calmo)return;[].forEach.call(f.querySelectorAll('img'),function(x,i){x.animate([{transform:'translateY(101%)'},{transform:'none'}],{duration:1100,delay:Math.min(i,4)*80,easing:SAI,fill:'backwards'})})}
if(!calmo){var ve=new IntersectionObserver(function(L){L.forEach(function(e){if(e.isIntersecting){ve.unobserve(e.target);e.target.style.visibility='';sobe(e.target)}})},{rootMargin:'0px 0px -12% 0px'});[].forEach.call(document.querySelectorAll('.fl:not([hidden]),.la'),function(x){if(x.getBoundingClientRect().top>innerHeight)ve.observe(x)})}
/* a rolagem com peso mora no menu.js, igual em todas as páginas */
[].forEach.call(document.querySelectorAll('.co button'),function(b,i,T){b.onclick=function(){[].forEach.call(T,function(x,j){x.setAttribute('aria-pressed',i===j)});$('#qual').textContent=$('.q2').textContent=b.textContent;[].forEach.call(document.querySelectorAll('#galerias .fl'),function(f,j){f.hidden=i!==j;if(i===j)sobe(f)})}});
ob.onclick=function(e){if(foi){e.preventDefault();foi=0}};
var mexeu=0;function para(){mexeu=Date.now()}
function noLink(){return document.querySelector('.vi a:hover,.vi a:focus-visible')}
var tx=0,ty=0,foi=0;ob.addEventListener('touchstart',function(e){tx=e.touches[0].clientX;ty=e.touches[0].clientY;foi=0},{passive:true});ob.addEventListener('touchend',function(e){var x=e.changedTouches[0].clientX-tx,y=e.changedTouches[0].clientY-ty;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4){foi=1;para();var d=x<0?1:-1;poe(k+d,d)}},{passive:true});addEventListener('keydown',function(e){if(e.target===inp||scrollY>innerHeight*.6)return;var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){para();poe(k+d,d)}});
inp.onfocus=function(){carrega(function(){})};inp.oninput=function(){var q=inp.value;re.innerHTML='';$('.di').classList.toggle('bq',lim(q).length>1);if(lim(q).length<2)return;if(!M){carrega(function(){inp.oninput()});return}var r=busca(q);if(!r.length){el('p',X.nada,re);return}var u=el('ul',null,re);r.slice(0,5).forEach(function(m){var a=el('a',null,el('li',null,u));a.href=m.u;el('b',m.t+(m.a&&m.T.indexOf(m.A)<0?', '+(m.a.length>46?m.a.split(', ')[0]+X.outros:m.a):''),a);el('span',m.v+(m.v.indexOf(m.c)<0?', '+m.c:''),a);el('span',ate(m),a)});if(r.length>5)el('p',X.mais+' '+(r.length-5),re)};
addEventListener('resize',cabe);document.fonts.load('800 100px Switzer').then(function(){k=0;cabe();mexeu=Date.now();(new Image()).src=H[1%H.length].i;(new Image()).src=H[1%H.length].g||H[1%H.length].i;if(!calmo&&H.length>1)timer=setInterval(function(){if(!document.hidden&&!document.querySelector('dialog[open]')&&document.activeElement!==inp&&!inp.value&&scrollY<innerHeight*.5){if(noLink())mexeu=Math.max(mexeu,Date.now()-5000);else if(Date.now()-mexeu>7000)poe(k+1,1)}},250)});
})();
