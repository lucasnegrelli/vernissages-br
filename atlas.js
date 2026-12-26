/* Mapa 3D do Vernissages. Globo que mergulha no Brasil, um feixe de luz por espaço de arte e as obras em pé no lugar onde estão.
   A cor do feixe é a cor da obra em cartaz; sem obra, a luz é branca. Sem IA e sem chave: MapLibre + OpenFreeMap. */
(function(){
var cx=document.getElementById('atlas');if(!cx)return;
var CID=cx.dataset.cidade||'',calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,mob=function(){return innerWidth<801};
var $=function(t,c,p){var e=document.createElement(t);if(c)e.className=c;if(p)p.appendChild(e);return e},esc=function(s){return String(s||'').replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';'})};
var norm=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
var tela=$('div','at-m',cx),capa=$('div','at-l',cx),pn=$('aside','at-p',cx),dica=$('div','at-d',cx);pn.setAttribute('aria-live','polite');pn.hidden=true;
var vol=$('button','at-v',cx);vol.type='button';vol.textContent='Ver o Brasil';vol.hidden=true;
function falha(){cx.classList.add('sem')}
var ceu=$('canvas','at-e');cx.insertBefore(ceu,tela);(function(){var w=ceu.width=innerWidth,h=ceu.height=cx.clientHeight,x=ceu.getContext('2d');for(var i=0;i<w*h/3600;i++){var r=Math.random();x.fillStyle='rgba(255,255,255,'+(.12+r*r*r*.8)+')';x.fillRect(Math.random()*w,Math.random()*h,r>.93?1.7:1,r>.93?1.7:1)}})();
var img=function(s,g){return /^http/.test(s)?s:'/img/'+s+(g?'':'-p')+'.webp'};

function comeca(D){
  if(!window.maplibregl||!document.createElement('canvas').getContext('webgl2'))return falha();
  var porCid={};D.cid.forEach(function(c){porCid[c.s]=c;c.k=D.casas.filter(function(k){return k.c===c.s});c.f=[];c.k.forEach(function(k){k.f=k.m.filter(function(m){return m.img});if(k.f.length)c.f.push(k)})});
  var at=null,indo=false,solto=false,nasceu=-1;
  var VB=function(){return mob()?{center:[-51,-14.5],zoom:2.55,pitch:32,bearing:0}:{center:[-52.5,-14.2],zoom:Math.min(4.9,Math.min(4.02+Math.log2(innerHeight/836),4.02+Math.log2(innerWidth/1440))),pitch:46,bearing:0}};
  var cor=function(id,sl,p,mais){return Object.assign({id:id,source:'v','source-layer':sl,type:p[0],paint:p[1]},mais||{})};
  var cls=function(l){return ['in',['get','class'],['literal',l]]};
  var estilo={version:8,projection:{type:'globe'},
    sources:{v:{type:'vector',url:'https://tiles.openfreemap.org/planet'},br:{type:'geojson',data:D.br},alvo:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
    layers:[{id:'fundo',type:'background',paint:{'background-color':['interpolate',['linear'],['zoom'],5,'#101010',8,'#0a0a0a']}},
      cor('agua','water',['fill',{'fill-color':['interpolate',['linear'],['zoom'],5,'#040404',8,'#171717',13,'#1c1c1c']}]),
      {id:'pais',type:'fill-extrusion',source:'br',maxzoom:7.4,paint:{'fill-extrusion-color':'#242424','fill-extrusion-height':['interpolate',['linear'],['zoom'],2,90000,5,30000,7,0],'fill-extrusion-opacity':['interpolate',['linear'],['zoom'],5.4,1,7.2,0],'fill-extrusion-vertical-gradient':true}},
      {id:'divisa',type:'line',source:'br',maxzoom:7.4,paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],2,.8,6,1.4],'line-blur':.4,'line-opacity':['interpolate',['linear'],['zoom'],5.4,.5,7.2,0]}},
      cor('rua','transportation',['line',{'line-color':'#262626','line-width':['interpolate',['linear'],['zoom'],13,.6,17,5]}],{minzoom:12.6,filter:cls(['minor','service'])}),
      cor('avenida','transportation',['line',{'line-color':'#363636','line-width':['interpolate',['linear'],['zoom'],9,.6,17,9]}],{minzoom:9,filter:cls(['primary','secondary','tertiary'])}),
      cor('estrada','transportation',['line',{'line-color':'#4a4a4a','line-width':['interpolate',['linear'],['zoom'],7,.5,17,11]}],{minzoom:7,filter:cls(['motorway','trunk'])}),
      cor('predio','building',['fill-extrusion',{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],8],0,'#1d1d1d',60,'#333',160,'#4c4c4c'],'fill-extrusion-height':['interpolate',['linear'],['zoom'],13,0,14.6,['coalesce',['get','render_height'],8]],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.92}],{minzoom:13}),
      {id:'alvo',type:'circle',source:'alvo',paint:{'circle-radius':['interpolate',['linear'],['zoom'],3,5,14,16],'circle-opacity':0}},
      {id:'nome',type:'symbol',source:'alvo',minzoom:14.4,layout:{'text-field':['get','n'],'text-font':['Switzer'],'text-size':['case',['==',['get','a'],0],11,13],'text-offset':[0,.9],'text-anchor':'top','text-max-width':9,'symbol-sort-key':['-',0,['get','a']]},paint:{'text-color':['case',['==',['get','a'],0],'#9a9a9a','#fff'],'text-halo-color':'#0a0a0a','text-halo-width':1.5}}]};
  var v=VB(),rapido=calmo||!!CID||(function(){try{return sessionStorage.atlas}catch(e){}})();
  var c0=CID&&porCid[CID],ini=c0?{center:[c0.ll[1],c0.ll[0]],zoom:c0.z-.2,pitch:58,bearing:-18}:rapido?v:{center:[18,8],zoom:mob()?.2:1.15,pitch:0,bearing:0};
  var m;try{m=new maplibregl.Map(Object.assign({container:tela,style:estilo,attributionControl:false,maxPitch:72,minZoom:.2,maxZoom:17.5,cooperativeGestures:true,fadeDuration:200,pixelRatio:Math.min(devicePixelRatio||1,mob()?1.75:2),
    locale:{'CooperativeGesturesHandler.WindowsHelpText':'Use Ctrl + rolagem para dar zoom','CooperativeGesturesHandler.MacHelpText':'Use ⌘ + rolagem para dar zoom','CooperativeGesturesHandler.MobileHelpText':'Use dois dedos para mover o mapa'}},ini))}catch(e){return falha()}
  m.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'Espaços: Vernissages e © OpenStreetMap'}),'bottom-right');
  m.on('error',function(){});m.once('idle',function(){var e=cx.querySelector('.maplibregl-ctrl-attrib');if(e&&mob()){e.removeAttribute('open');e.classList.remove('maplibregl-compact-show')}});

  /* ---------- a luz ---------- */
  var P=[],cont={};D.casas.forEach(function(k){var q=k.f&&k.f[0];var i=cont[k.c]=(cont[k.c]||0)+1,r=4.4*Math.sqrt(i-1),t=i*2.39996;P.push([k.ll[1],k.ll[0],k.m.length,q&&q.cor||[1,1,1],k,[Math.cos(t)*r,Math.sin(t)*r]])});
  D.pts.forEach(function(p){P.push([p[0],p[1],0,[1,1,1],null,p[2]])});
  m.on('style.load',function(){m.getSource('alvo').setData({type:'FeatureCollection',features:P.map(function(p,i){return {type:'Feature',properties:{i:i,a:p[2],o:p[4]&&p[4].m.length?p[4].c:'',n:p[4]?p[4].n:p[5]},geometry:{type:'Point',coordinates:[p[0],p[1]]}}})});
    m.addLayer(luz,'nome');cx.classList.add('ok');
    if(c0){nasceu=0;abre(c0,true)}else if(rapido){nasceu=0;monta();mexe()}else{indo=true;setTimeout(function(){nasceu=tempo()+1.6;m.flyTo(Object.assign({duration:5200,curve:1.1,essential:true,easing:function(t){return 1-Math.pow(1-t,3.2)}},v));m.once('moveend',function(){indo=false;try{sessionStorage.atlas=1}catch(e){}monta();mexe()})},500)}});
  var t0=performance.now(),tempo=function(){return (performance.now()-t0)/1000},rato=[9,9],onda=[0,0,-9],N=P.length;
  var VS='layout(location=0) in vec2 a_q;layout(location=1) in vec2 a_p;layout(location=2) in vec3 a_c;layout(location=3) in vec3 a_f;layout(location=4) in vec2 a_b;uniform float u_b;uniform vec2 u_r,u_m,u_o;uniform vec3 u_w;uniform float u_t,u_h,u_g,u_n,u_a;uniform int u_k;out vec2 v;out vec3 c;out vec3 f;out float s;'+
  'void main(){vec4 b=projectTile(a_p);vec4 o=projectTile(u_o);float z=clamp(o.w/max(b.w,1e-6),.45,1.9);vec2 n=b.xy/b.w+a_b*u_b*vec2(1.,u_a)/(u_r*.5);vec2 px=n*u_r*.5;'+
  'float d=length(px-u_m*u_r*.5);float perto=exp(-d*d/16000.);vec4 e=projectTile(u_w.xy);float r=length(px-e.xy/e.w*u_r*.5),dt=u_t-u_w.z;float on=dt<3.?exp(-pow((r-dt*620.)/90.,2.))*(1.-dt/3.):0.;'+
  's=smoothstep(0.,1.1,u_t-u_n-a_f.y*1.7);float el=s*(1.+.35*sin(s*3.14159));vec2 w;if(u_k==0){float h=u_h*a_f.x*el*z*(1.+perto*.9+on*1.3);w=vec2(a_q.x*(u_g*z*(1.+a_f.z*1.5)),a_q.y*h);}else{float R=u_g*(a_f.z>0.?mix(5.6,2.6,u_b):2.6)*z*s*(1.+perto*.5+on);w=vec2(a_q.x*R,(a_q.y*2.-1.)*R*u_a);}'+
  'v=a_q;c=a_c;f=vec3(a_f.yz,perto+on);gl_Position=vec4((n+w/(u_r*.5))*b.w,b.z,b.w);}';
  var FS='#version 300 es\nprecision highp float;precision highp int;in vec2 v;in vec3 c;in vec3 f;in float s;uniform float u_t;uniform int u_k;out vec4 o;void main(){float a;if(u_k==0){float x=abs(v.x),y=v.y;float n=exp(-x*x*26.),g=exp(-x*x*3.6)*(1.-x);float p=fract(u_t*.16+f.x*7.3);a=(n*.95+g*.3)*pow(1.-y,1.35)+n*exp(-pow((y-p)*15.,2.))*(1.-y)*.9;a*=mix(.6,1.25,f.y)+f.z*.7;}else{float r=length(vec2(v.x,v.y*2.-1.));a=smoothstep(1.,0.,r);a=a*a*.42+smoothstep(.27,.2,r)*mix(.55,1.,f.y);a*=1.+f.z*.6;}a*=s;vec3 k=mix(c,vec3(1.),u_k==1?.12:clamp(1.-abs(v.x)*5.,0.,1.)*.3*(1.-v.y));o=vec4(k*a,min(1.,a));}';
  var progs={},luz={id:'luz',type:'custom',renderingMode:'2d',onAdd:function(mp,gl){this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);var q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      var L=P.slice().sort(function(a,b){return a[2]-b[2]}),d=new Float32Array(N*10);L.forEach(function(p,i){var w=maplibregl.MercatorCoordinate.fromLngLat([p[0],p[1]]),r=Math.abs(Math.sin(p[0]*91.7+p[1]*47.3)*4375.5)%1,a=p[2];d.set([w.x,w.y,p[3][0],p[3][1],p[3][2],a?.7+Math.min(a,7)*.12:.2+r*.3,Math.min(1,Math.max(0,(5-p[1])/38))*.8+r*.2,a?1:0,p[4]?p[5][0]:0,p[4]?p[5][1]:0],i*10)});
      var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);[[1,2,0],[2,3,8],[3,3,20],[4,2,32]].forEach(function(x){gl.enableVertexAttribArray(x[0]);gl.vertexAttribPointer(x[0],x[1],gl.FLOAT,false,40,x[2]);gl.vertexAttribDivisor(x[0],1)});gl.bindVertexArray(null)},
    render:function(gl,a){if(nasceu<0)return;var sd=a.shaderData,p=progs[sd.variantName];if(!p){var mk=function(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.warn('luz',gl.getShaderInfoLog(x));return x};p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,'#version 300 es\n'+sd.vertexShaderPrelude+'\n'+sd.define+'\n'+VS));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.warn('luz',gl.getProgramInfoLog(p));p.u={};progs[sd.variantName]=p}
      gl.useProgram(p);var u=function(n){return n in p.u?p.u[n]:p.u[n]=gl.getUniformLocation(p,n)},j=a.defaultProjectionData,cv=m.getCanvas(),z=m.getZoom(),w=tela.clientWidth,h=tela.clientHeight,ce=maplibregl.MercatorCoordinate.fromLngLat(m.getCenter());
      gl.uniformMatrix4fv(u('u_projection_matrix'),false,j.mainMatrix);gl.uniformMatrix4fv(u('u_projection_fallback_matrix'),false,j.fallbackMatrix);gl.uniform4fv(u('u_projection_tile_mercator_coords'),j.tileMercatorCoords);gl.uniform4fv(u('u_projection_clipping_plane'),j.clippingPlane);gl.uniform1f(u('u_projection_transition'),j.projectionTransition);
      gl.uniform2f(u('u_r'),w,h);gl.uniform2f(u('u_m'),rato[0],rato[1]);gl.uniform2f(u('u_o'),ce.x,ce.y);gl.uniform3f(u('u_w'),onda[0],onda[1],onda[2]);gl.uniform1f(u('u_t'),calmo?nasceu+9:tempo());gl.uniform1f(u('u_n'),nasceu);gl.uniform1f(u('u_a'),Math.max(.25,Math.cos(m.getPitch()*Math.PI/180)));
      gl.uniform1f(u('u_b'),(mob()?.7:1)*Math.max(0,Math.min(1,(7.6-z)/2.4)));var H=(mob()?.6:1)*(70+Math.min(z,6)*16+Math.max(0,z-9)*14)*Math.min(1,.15+m.getPitch()/34),G=2.6+Math.min(Math.max(z-3,0),10)*.55;gl.uniform1f(u('u_h'),H);
      gl.bindVertexArray(this.vao);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.STENCIL_TEST);gl.disable(gl.CULL_FACE);
      gl.uniform1i(u('u_k'),1);gl.uniform1f(u('u_g'),G);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);gl.uniform1i(u('u_k'),0);gl.uniform1f(u('u_g'),G*1.5);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);gl.bindVertexArray(null);gl.blendEquation(gl.FUNC_ADD)}};

  /* ---------- as obras em pé ---------- */
  var E=[];
  function haste(o){var a=$(o.url?'a':'button','at-o',capa);if(o.url)a.href=o.url;else a.type='button';a.innerHTML='<img alt="" draggable="false"><i></i><b></b>';o.el=a;o.im=a.firstChild;o.b=a.lastChild;o.b.innerHTML=o.rot;o.n=0;pinta(o);a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey)return;e.preventDefault();o.vai()});a.addEventListener('pointerenter',function(){o.hv=1;E.forEach(function(x){if(x!==o)x.el.classList.add('longe')});a.classList.add('na')});a.addEventListener('pointerleave',function(){o.hv=0;E.forEach(function(x){x.el.classList.remove('longe')});a.classList.remove('na')});return o}
  function pinta(o){var q=o.f[o.n%o.f.length];if(!q){o.el.classList.add('nua');return}var L=o.lado,r=q.w/q.h,w=r>1?L:L*Math.sqrt(r),h=w/r;if(h>L*1.15){h=L*1.15;w=h*r}o.w=Math.round(w);o.h=Math.round(h);o.im.width=o.w;o.im.height=o.h;o.im.src=img(q.img);o.im.alt=[q.a,q.t].filter(Boolean).join(', ')}
  function monta(){capa.textContent='';E=[];if(!at){D.cid.slice().sort(function(a,b){return b.q-a.q}).forEach(function(c){var f=[];c.f.forEach(function(k){f.push(k.f[0])});f.sort(function(a,b){return (b.capa||0)-(a.capa||0)});E.push(haste({url:c.url,ll:[c.ll[1],c.ll[0]],f:f,lado:mob()?62:Math.min(132,innerWidth*.082)*(c.q>20?1.15:1),rot:esc(c.n)+' <u>'+c.q+'</u>',vai:function(){abre(c)}}))})}
    else at.k.filter(function(k){return k.m.length}).slice().sort(function(a,b){return (b.f.length>0)-(a.f.length>0)||b.m.length-a.m.length}).forEach(function(k){E.push(haste({ll:[k.ll[1],k.ll[0]],f:k.f,lado:mob()?74:Math.min(150,innerWidth*.095),rot:esc(k.n),vai:function(){foca(k)}}))});
    arruma();poe()}
  var bate=function(a,b,g){return a[0]<b[2]+g&&a[2]+g>b[0]&&a[1]<b[3]+g&&a[3]+g>b[1]};
  /* fio cruza fio? fio atravessa obra? */
  function cruza(a,b,c,d){var o=function(p,q,r){return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])};return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0}
  function corta(a,b,r){return cruza(a,b,[r[0],r[1]],[r[2],r[3]])||cruza(a,b,[r[2],r[1]],[r[0],r[3]])}
  /* cada obra procura a altura em que não encosta em ninguém; quem não couber fica só com o nome */
  function arruma(){var W=tela.clientWidth,H=tela.clientHeight,pd=m.getPadding(),J=[],topo=mob()?64:76;if(!mob()&&!at){var t=cx.querySelector('.at-t');if(t){var q=t.getBoundingClientRect(),c=cx.getBoundingClientRect();J.push([q.left-c.left,q.top-c.top,q.right-c.left,q.bottom-c.top])}}
    var S=E.map(function(o){var p=m.project(o.ll);o.p=p;return o});
    if(vol&&!vol.hidden)J.push([vol.offsetLeft-4,vol.offsetTop-4,vol.offsetLeft+vol.offsetWidth+4,vol.offsetTop+vol.offsetHeight+4]);
    var M=mob(),px=M?40:58,py=M?34:46,mx=at?(M?2:4):(M?4:10),D0=W-(pd.right||0),B0=H-(pd.bottom||0),fios=[],caixas=J.slice(),mw=0;S.forEach(function(o){mw+=o.p.x/S.length;if(!o.bw){o.b.style.display='';o.bw=o.b.offsetWidth;o.bh=o.b.offsetHeight}});
    function rotulo(o){o.lb=null;if(o.p.x<4||o.p.y<4||o.p.x>D0-4||o.p.y>B0-4)return;var w=o.bw,h=o.bh,T=[[-w/2,10],[12,-h/2],[-w-12,-h/2]];for(var i=0;i<3;i++){var r=[o.p.x+T[i][0],o.p.y+T[i][1],o.p.x+T[i][0]+w,o.p.y+T[i][1]+h];if(r[0]>4&&r[2]<D0-4&&r[3]<B0&&!J.some(function(x){return bate(r,x,at?7:3)})){o.lb=T[i];J.push(r);return}}}
    function obra(o){var ant=o.ok&&[o.dx,o.a];o.ok=false;if(!o.w||o.p.x<-20||o.p.x>D0+20||o.p.y>B0+20||o.p.y<0)return;var mel=null,mc=1e9,A=[o.p.x,o.p.y];
      for(var i=at||M?0:-5;i<(M?7:12);i++)for(var j=-mx;j<=mx;j++){var dx=j*px,a=i<0?i*py-10:(M?24:36)+i*py,c=Math.abs(dx)*1.05+Math.abs(a)+(at?0:(dx*(o.p.x-mw)<0?240:0));if(i<0&&dx<120)continue;if(ant&&ant[0]===dx&&ant[1]===a)c-=70;if(c>=mc)continue;var x=o.p.x+dx,y=o.p.y-a,r=i<0?[x-o.w/2,y,x+o.w/2,y+o.h]:[x-o.w/2,y-o.h,x+o.w/2,y],B=[x,y];
        if(r[0]<10||r[2]>D0-10||r[1]<topo||r[3]>B0-30||J.some(function(q){return bate(r,q,M?7:12)}))continue;
        fios.forEach(function(f){if(cruza(A,B,f[0],f[1]))c+=280;if(corta(f[0],f[1],r))c+=420});caixas.forEach(function(q){if(corta(A,B,q))c+=q===J[0]?900:420});if(c<mc){mc=c;mel=[dx,a,r,B]}}
      if(mel&&mc<(at?620:1150)){o.dx=mel[0];o.a=mel[1];o.ok=true;J.push(mel[2]);caixas.push(mel[2]);fios.push([A,mel[3]])}}
    if(at)S.forEach(function(o){rotulo(o);if(o.lb)obra(o);else o.ok=false});
    else{S.forEach(rotulo);S.slice().sort(function(a,b){return b.p.y-a.p.y}).forEach(obra)}
    S.forEach(function(o){o.el.classList.toggle('ve',o.ok);o.b.style.display=o.lb?'':'none';if(o.lb)o.b.style.transform='translate('+o.lb[0]+'px,'+o.lb[1]+'px)';if(o.ok){var s=o.el.style;s.setProperty('--a',(o.a<0?o.a-o.h:o.a)+'px');s.setProperty('--x',o.dx+'px');s.setProperty('--h',Math.hypot(o.dx,o.a)+'px');s.setProperty('--g',Math.atan2(o.dx,o.a)+'rad')}})}
  function poe(){E.forEach(function(o){var p=m.project(o.ll),oc=false;try{oc=m.transform.isLocationOccluded&&m.transform.isLocationOccluded(new maplibregl.LngLat(o.ll[0],o.ll[1]))}catch(e){}o.el.style.transform='translate3d('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px,0)';o.el.style.zIndex=o.hv?9999:Math.round(p.y);o.el.style.visibility=oc?'hidden':''})}
  m.on('render',poe);m.on('moveend',function(){if(!indo&&!deriva)arruma()});
  /* a obra de cada cidade vai trocando */
  if(!calmo)setInterval(function(){if(!vis||document.hidden||indo||at)return;var L=E.filter(function(o){return o.ok&&o.f.length>1&&!o.hv});if(!L.length)return;var o=L[Math.floor(Math.random()*L.length)],q=o.f[(o.n+1)%o.f.length],i=new Image;i.onload=function(){if(E.indexOf(o)<0)return;o.el.classList.add('troca');setTimeout(function(){o.n++;pinta(o);arruma();o.el.classList.remove('troca')},280)};i.src=img(q.img)},1500);

  /* ---------- painel ---------- */
  var aberto=function(){return !pn.hidden&&(!CID||pn.classList.contains('on'))},pad=function(){return at&&aberto()?(mob()?{top:60,bottom:Math.round(cx.clientHeight*.46),left:0,right:0}:{top:Math.round(cx.clientHeight*.2),bottom:0,left:0,right:Math.min(500,innerWidth*.36)}):{top:at?Math.round(cx.clientHeight*(mob()?.1:.24)):0,bottom:0,left:0,right:0}};
  function lista(c){var n=c.k.slice().sort(function(a,b){return (b.f.length>0)-(a.f.length>0)||b.m.length-a.m.length});
    pn.innerHTML='<header><h2>'+esc(c.n)+'</h2><button type="button" aria-label="Fechar">×</button></header><p>'+c.q+(c.q===1?' mostra':' mostras')+' em cartaz'+(CID?'':'. <a href="'+esc(c.url)+'">Abrir a página</a>')+'</p><div>'+n.filter(function(k){return k.m.length}).map(function(k){return '<section data-k="'+D.casas.indexOf(k)+'"><h3><button type="button">'+esc(k.n)+'</button></h3>'+(k.end?'<a class="r" href="'+esc(k.r)+'" target="_blank" rel="noopener">'+esc(k.end)+'</a>':'')+k.m.map(function(q){return '<a class="m" href="'+esc(q.u)+'"'+(/^http/.test(q.u)?' target="_blank" rel="noopener"':'')+'>'+(q.img?'<img loading="lazy" src="'+esc(img(q.img))+'" style="aspect-ratio:'+q.w+'/'+q.h+';width:min(100%,'+(q.w/q.h).toFixed(3)+'*min(56vh,520px))" alt="">':'')+'<b>'+esc(q.t)+'</b>'+(q.a?'<span>'+esc(q.a)+'</span>':'')+'<i>'+esc(q.q)+'</i></a>'}).join('')+'</section>'}).join('')+'</div>';pn.scrollTop=0;if(!CID)mostra()}
  function mostra(){pn.hidden=false;pn.offsetWidth;pn.classList.add('on')}
  function abre(c,ja){at=c;m.setFilter('nome',['!=',['get','o'],c.s]);solto=false;cx.classList.add('cid');document.body.classList.add('dentro');vol.hidden=!!CID;lista(c);capa.textContent='';E=[];var w=maplibregl.MercatorCoordinate.fromLngLat([c.ll[1],c.ll[0]]);onda=[w.x,w.y,tempo()];var b=quadro(c);indo=true;deriva=false;
    m.flyTo({center:b.c,zoom:b.z,pitch:mob()?50:60,bearing:-20,padding:pad(),duration:ja||calmo?0:3800,curve:1.35,essential:true});var f=function(){indo=false;onda=[w.x,w.y,tempo()];monta();mexe()};if(ja||calmo)setTimeout(f,60);else m.once('moveend',f)}
  /* enquadra o miolo da cidade: casa muito longe não obriga a câmera a subir */
  function quadro(c){var L=c.k.filter(function(k){return k.m.length});if(!L.length)L=c.k;var md=function(i){var a=L.map(function(k){return k.ll[i]}).sort(function(x,y){return x-y});return a[a.length>>1]},la=md(0),lo=md(1);var ds=L.map(function(k){return Math.hypot(k.ll[0]-la,k.ll[1]-lo)}).sort(function(a,b){return a-b}),r=Math.max(ds[Math.floor(ds.length*.6)]||0,.008);return {c:[lo,la],z:Math.min(14.4,Math.max(10.4,Math.log2(360/(r*2.7))+(mob()?-.8:.45)))}}
  function foca(k){solto=true;if(CID)mostra();deriva=false;indo=true;pn.querySelectorAll('section').forEach(function(s){var e=D.casas[+s.dataset.k]===k;s.classList.toggle('on',e);if(e)!CID&&pn.scrollTo({top:s.offsetTop-pn.querySelector('header').offsetHeight-14,behavior:calmo?'auto':'smooth'})});var w=maplibregl.MercatorCoordinate.fromLngLat([k.ll[1],k.ll[0]]);
    m.flyTo({center:[k.ll[1],k.ll[0]],zoom:16.3,pitch:64,bearing:m.getBearing()+32,padding:pad(),duration:calmo?0:2800,curve:1.25,essential:true});m.once('moveend',function(){indo=false;solto=false;onda=[w.x,w.y,tempo()];arruma();mexe()})}
  function fecha(){at=null;m.setFilter('nome',null);cx.classList.remove('cid');document.body.classList.remove('dentro');pn.classList.remove('on');vol.hidden=true;setTimeout(function(){if(!at)pn.hidden=true},350);capa.textContent='';E=[];deriva=false;indo=true;solto=false;m.flyTo(Object.assign({padding:pad(),duration:calmo?0:3000,curve:1.3,essential:true},VB()));m.once('moveend',function(){indo=false;monta();mexe()})}
  vol.addEventListener('click',fecha);
  pn.addEventListener('click',function(e){if(e.target.closest('header button')){if(CID){pn.classList.remove('on');setTimeout(function(){pn.hidden=true},350);abre(at)}else fecha();return}var s=e.target.closest('h3 button');if(s)foca(D.casas[+s.closest('section').dataset.k])});
  addEventListener('keydown',function(e){if(e.key==='Escape'&&at&&!CID)fecha()});

  /* ---------- câmera viva: respira com o mouse e gira devagar na cidade ---------- */
  var deriva=false,vis=true,alvo=[0,0],ang=null,ult=0,ultA=0;
  function mexe(){if(calmo)return;deriva=true;ang={b:m.getBearing(),p:m.getPitch()}}
  ['mousedown','touchstart','wheel'].forEach(function(n){m.on(n,function(e){if(n==='wheel'&&!(e.originalEvent.ctrlKey||e.originalEvent.metaKey))return;deriva=false;solto=true})});
  cx.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var r=cx.getBoundingClientRect();rato=[(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2];alvo=[rato[0],rato[1]]});cx.addEventListener('pointerleave',function(){rato=[9,9];alvo=[0,0]});
  new IntersectionObserver(function(x){vis=x[0].isIntersecting},{threshold:.04}).observe(cx);
  var passo=mob()?33:16;
  (function q(t){requestAnimationFrame(q);if(!vis||document.hidden||t-ult<passo-2)return;var dt=Math.min(60,t-ult);ult=t;if(calmo)return;if(deriva&&!indo&&ang){if(at){ang.b+=dt*.0011}else{ang.b+=(alvo[0]*9-ang.b)*.03;ang.p+=(VB().pitch-alvo[1]*5-ang.p)*.03}m.jumpTo({bearing:ang.b,pitch:ang.p});if(t-ultA>(at?1600:700)){ultA=t;arruma()}}else m.triggerRepaint()})(0);

  /* ---------- nome ao passar, clique no ponto ---------- */
  var toca=function(e){var f=m.queryRenderedFeatures([[e.point.x-5,e.point.y-5],[e.point.x+5,e.point.y+5]],{layers:['alvo']});return f.sort(function(a,b){return b.properties.a-a.properties.a})[0]};
  m.on('mousemove',function(e){if(indo)return dica.classList.remove('on');var f=toca(e);m.getCanvas().style.cursor=f?'pointer':'';dica.classList.toggle('on',!!f);if(f){dica.textContent=f.properties.n;dica.style.transform='translate('+Math.min(e.point.x+14,tela.clientWidth-220)+'px,'+(e.point.y-34)+'px)'}});
  m.on('click',function(e){var f=toca(e);if(!f)return;var p=P[f.properties.i],k=p[4];if(!k){var mais=null,md=1.2;D.cid.forEach(function(c){var d=Math.hypot(c.ll[1]-p[0],c.ll[0]-p[1]);if(d<md){md=d;mais=c}});if(mais&&!CID&&m.getZoom()<8)abre(mais);return}var c=porCid[k.c];if(!c)return;if(at===c&&k.m.length)foca(k);else if(at!==c&&!CID){abre(c)}});

  /* ---------- busca ---------- */
  var bs=cx.querySelector('.at-b');if(bs){var ip=bs.querySelector('input'),ul=bs.querySelector('ul'),I=[];D.cid.forEach(function(c){I.push([norm(c.n),c.n,c.q+' mostras',function(){abre(c)}])});D.casas.forEach(function(k){var c=porCid[k.c];if(!c)return;var ir=function(){at===c?foca(k):(abre(c),m.once('moveend',function(){setTimeout(function(){foca(k)},900)}))};I.push([norm(k.n),k.n,c.n,ir]);k.m.forEach(function(q){I.push([norm(q.t+' '+(q.a||'')),q.a||q.t,(q.a?q.t+', ':'')+c.n,ir])})});
    var acha=function(){var q=norm(ip.value.trim());var r=q.length<2?[]:I.filter(function(x){return x[0].indexOf(q)>-1}).sort(function(a,b){return a[0].indexOf(q)-b[0].indexOf(q)}).slice(0,6);ul.innerHTML=r.map(function(x){return '<li><button type="button"><b>'+esc(x[1])+'</b><span>'+esc(x[2])+'</span></button></li>'}).join('')||(q.length>1?'<li><span>Nada com esse nome.</span></li>':'');[].forEach.call(ul.querySelectorAll('button'),function(b,i){b.onclick=function(){ip.value='';ul.innerHTML='';r[i][3]()}})};
    ip.addEventListener('input',acha);bs.addEventListener('submit',function(e){e.preventDefault();var b=ul.querySelector('button');if(b)b.click()})}
  addEventListener('resize',function(){setTimeout(function(){if(!indo)monta()},200)});
  window.ATLAS={m:m,abre:function(s){abre(porCid[s])},foca:function(n){foca(D.casas.find(function(k){return k.n===n}))}};
}
function carrega(){Promise.all([fetch('/mapa.json').then(function(r){return r.json()}),new Promise(function(ok,no){var s=document.createElement('script');s.src='https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})]).then(function(x){comeca(x[0])}).catch(falha)}
if(CID){var o=new IntersectionObserver(function(x){if(x[0].isIntersecting){o.disconnect();carrega()}},{rootMargin:'500px'});o.observe(cx)}else carrega();
})();
