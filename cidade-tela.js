/* página de cidade: parede que fecha na margem, filtro por região e mapa */
(function(){
var pa=document.querySelector('.pa'),A=[].slice.call(pa.children),S=[].slice.call(document.querySelectorAll('.sf li')),B=[].slice.call(document.querySelectorAll('#reg button')),r='',todas=0,mais=document.getElementById('mais');
/* fileiras com fotos da mesma altura, sempre de margem a margem; a última não estica */
function arruma(){
  var W=pa.clientWidth-parseFloat(getComputedStyle(pa).paddingLeft)*2,g=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--c'))||20,v=A.filter(function(a){return !a.hidden});
  var cel=innerWidth<801,alvo=cel?W*.62:Math.min(340,innerHeight*.42)*(innerWidth>1700?1.25:1),lim=cel?2:6,curto=r===''&&!todas,cortes=[],n=v.length,R=v.map(function(a){return Math.max(.62,+a.style.getPropertyValue('--ar'))}),best=[0],de=[0];
  for(var i=1;i<=n;i++){best[i]=1e9;for(var j=Math.max(0,i-lim);j<i;j++){var s=0;for(var k=j;k<i;k++)s+=R[k];var h=(W-g*(i-j-1))/s,c=best[j]+Math.pow(Math.log(h/alvo),2)+(cel&&i-j===2&&Math.min(R[j],R[j+1])/s<.4?2:0);if(c<best[i]){best[i]=c;de[i]=j}}}
  if(cel)g=12;for(i=n;i>0;i=de[i]){cortes.unshift(i);s=0;for(k=de[i];k<i;k++)s+=R[k];h=Math.min((W-g*(i-de[i]-1))/s,alvo*1.5);for(k=de[i];k<i;k++){v[k].style.flex='none';v[k].style.width=Math.floor(h*R[k]*100)/100-.02+'px'}}
  /* sem região escolhida, só as primeiras fileiras; o resto abre no botão */
  var ate=curto?cortes[Math.min(cortes.length,cel?5:4)-1]:n;v.forEach(function(a,i){a.classList.toggle('px',i>=ate)});var sf=document.querySelector('.sf');if(sf)sf.hidden=curto;mais.hidden=!curto
}
function filtra(b){r=b.dataset.r;B.forEach(function(x){x.setAttribute('aria-pressed',x===b)});A.concat(S).forEach(function(x){x.hidden=r!==''&&x.dataset.r!==r});arruma()}
B.forEach(function(b){b.onclick=function(){filtra(b)}});mais.onclick=function(){todas=1;arruma()};arruma();addEventListener('resize',arruma);
/* mapa: só carrega quando chega perto */
var cx=document.getElementById('mapa'),fx=document.querySelector('.fx'),P=MAPA,mapa,at=0;
function el(t,c,p){var e=document.createElement(t);if(c!=null)e.textContent=c;if(p)p.appendChild(e);return e}
function ficha(i){at=i;var k=P[i];fx.textContent='';if(k.i){var im=el('img',null,fx);im.src=k.i;im.alt=''}var h=el('h3',null,fx),a=el('a',k.n,h);a.href=k.u;a.style.textDecoration='none';if(k.e){var p=el('p',null,fx),l=el('a',k.e,p);l.href=k.r;l.target='_blank';l.rel='noopener'}var u=el('ul',null,fx);k.m.slice(0,4).forEach(function(m){var a=el('a',null,el('li',null,u));a.href=m[2];el('b',m[0],a);el('span',m[1],a)});if(k.m.length>4){var z=el('a','Ver todas ('+k.m.length+')',el('p',null,fx));z.href=k.u}
if(mapa&&mapa.getSource('v'))mapa.getSource('v').setData(dados())}
function dados(){return{type:'FeatureCollection',features:P.map(function(k,i){return{type:'Feature',geometry:{type:'Point',coordinates:k.ll},properties:{i:i,n:k.n,q:k.m.length,on:i===at?1:0}}})}}
P.sort(function(a,b){return b.m.length-a.m.length});ficha(0);
function liga(){var c=document.createElement('link');c.rel='stylesheet';c.href='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';document.head.appendChild(c);var s=document.createElement('script');s.src='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';s.onload=abre;document.head.appendChild(s)}
function abre(){
  /* o miolo da cidade: quem fica longe continua no mapa, fora da primeira vista */
  function md(i){return P.map(function(k){return k.ll[i]}).sort(function(a,b){return a-b})[P.length>>1]}
  mapa=new maplibregl.Map({container:cx,style:'https://tiles.openfreemap.org/styles/positron',center:[md(0),md(1)],zoom:innerWidth<801?11:11.7,attributionControl:{compact:true},cooperativeGestures:true});
  mapa.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');
  mapa.on('load',function(){
    mapa.getStyle().layers.forEach(function(l){var id=l.id,t=l.type;function p(k,v){mapa.setPaintProperty(id,k,v)}function some(){mapa.setLayoutProperty(id,'visibility','none')}
      if(t==='background')p('background-color','#0a0a0a');else if(t==='fill'){if(/water/.test(id))p('fill-color','#1c1c1c');else if(/park|wood/.test(id))p('fill-color','#131313');else some()}
      else if(t==='line'){if(/motorway/.test(id)){p('line-color','#464646');p('line-width',1.3)}else if(/major/.test(id))p('line-color','#292929');else if(/minor/.test(id)){p('line-color','#1f1f1f');mapa.setLayerZoomRange(id,13.5,24)}else some()}
      else if(t==='symbol'){if(/label_(city|town|village|other)|water_name/.test(id)){p('text-color','#8e8e8e');p('text-halo-color','#0a0a0a')}else some()}else some()});
    mapa.addSource('v',{type:'geojson',data:dados()});
    mapa.addLayer({id:'pts',type:'circle',source:'v',layout:{'circle-sort-key':['get','on']},paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,['+',3.5,['*',['get','q'],.6]],15,['+',7,['get','q']]],'circle-color':['case',['==',['get','on'],1],'#fff','#0a0a0a'],'circle-stroke-color':'#fff','circle-stroke-width':2}});
    mapa.addLayer({id:'nomes',type:'symbol',source:'v',minzoom:12,layout:{'text-field':['get','n'],'text-font':['Noto Sans Bold'],'text-size':13,'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':1.1,'text-max-width':9,'symbol-sort-key':['-',0,['get','q']]},paint:{'text-color':'#fff','text-halo-color':'#0a0a0a','text-halo-width':1.5}});
    ['pts','nomes'].forEach(function(l){mapa.on('click',l,function(e){ficha(e.features[0].properties.i)});mapa.on('mouseenter',l,function(){mapa.getCanvas().style.cursor='pointer'});mapa.on('mouseleave',l,function(){mapa.getCanvas().style.cursor=''})});
  })}
new IntersectionObserver(function(l,o){if(l[0].isIntersecting){o.disconnect();liga()}},{rootMargin:'600px'}).observe(cx);
})();
