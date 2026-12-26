/* Mapa do Vernissages. Na home, a rolagem leva a câmera de cidade em cidade e as obras passam grandes, em HTML comum.
   Na página da cidade, o mesmo mapa mostra as casas. Um feixe de luz por espaço de arte: cor da obra em cartaz, ou branco.
   Sem painel e sem lista: aponta, vê as obras; clica, entra. MapLibre + OpenFreeMap, sem chave. */
(function(){
var cx=document.getElementById('atlas');if(!cx)return;
var CID=cx.dataset.cidade||'',calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,mob=function(){return innerWidth<801};
var $=function(t,c,p){var e=document.createElement(t);if(c)e.className=c;if(p)p.appendChild(e);return e},esc=function(s){return String(s||'').replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';'})};
var norm=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
var ceu=$('canvas','at-e',cx),tela=$('div','at-m',cx),capa=$('div','at-l',cx),palco=$('div','at-s',capa),forca=1;palco.hidden=true;
(function(){var w=ceu.width=innerWidth,h=ceu.height=cx.clientHeight,x=ceu.getContext('2d');for(var i=0;i<w*h/3600;i++){var r=Math.random();x.fillStyle='rgba(255,255,255,'+(.12+r*r*r*.8)+')';x.fillRect(Math.random()*w,Math.random()*h,r>.93?1.7:1,r>.93?1.7:1)}})();
function falha(){document.documentElement.classList.add('sem-mapa')}
var img=function(s){return /^http/.test(s)?s:'/img/'+s+'-p.webp'};

function comeca(D){
  if(!window.maplibregl||!document.createElement('canvas').getContext('webgl2'))return falha();
  var porCid={},sel=null,indo=false,nasceu=-1,vis=true;
  D.cid.forEach(function(c){porCid[c.s]=c;c.k=D.casas.filter(function(k){return k.c===c.s});c.k.forEach(function(k){k.f=k.m.filter(function(m){return m.img})})});
  /* o que se escolhe no mapa: cidades na home, casas na página da cidade */
  var L=CID?porCid[CID].k.filter(function(k){return k.m.length}).map(function(k){return {n:k.n,p:[k.ll[1],k.ll[0]],q:k.m.length,o:k.f,m:k.m,r:k.r,end:k.end}})
    :D.cid.map(function(c){var f=[];c.k.forEach(function(k){if(k.f[0])f.push(k.f[0])});return {n:c.n,s:c.s,url:c.url,p:[c.ll[1],c.ll[0]],q:c.q,o:f,c:c}});
  L.sort(function(a,b){return (b.o.length>0)-(a.o.length>0)||b.q-a.q});
  /* enquadra o miolo da cidade: casa muito longe não obriga a câmera a subir */
  function quadro(c){var K=c.k.filter(function(k){return k.m.length});if(!K.length)K=c.k;var md=function(i){var a=K.map(function(k){return k.ll[i]}).sort(function(x,y){return x-y});return a[a.length>>1]},la=md(0),lo=md(1),ds=K.map(function(k){return Math.hypot(k.ll[0]-la,k.ll[1]-lo)}).sort(function(a,b){return a-b}),r=Math.max(ds[Math.floor(ds.length*.6)]||0,.008);return {center:[lo,la],zoom:Math.min(14.4,Math.max(10.4,Math.log2(360/(r*2.7))+(mob()?-.8:.45)))}}
  var VB=function(){return mob()?{center:[-51.5,-17.5],zoom:2.55,pitch:30,bearing:0}:{center:[-56,-14.2],zoom:Math.min(4.9,4.02+Math.min(Math.log2(innerHeight/836),Math.log2(innerWidth/1440))),pitch:44,bearing:0}};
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
  estilo.layers=estilo.layers.filter(function(l){return l.id!=='nome'&&l.id!=='alvo'});delete estilo.glyphs;delete estilo.sources.alvo;
  var v=VB(),meio=scrollY>innerHeight*.3,rapido=calmo||!!CID||meio||(function(){try{return sessionStorage.atlas}catch(e){}})(),q0=CID&&quadro(porCid[CID]);
  var ini=CID?{center:q0.center,zoom:q0.zoom,pitch:46,bearing:0}:rapido?v:{center:[18,8],zoom:mob()?.2:1.15,pitch:0,bearing:0};
  var m;try{m=new maplibregl.Map(Object.assign({container:tela,style:estilo,attributionControl:false,interactive:!!CID,maxPitch:72,minZoom:.2,maxZoom:17.5,cooperativeGestures:!!CID,fadeDuration:200,pixelRatio:Math.min(devicePixelRatio||1,mob()?1.75:2),
    locale:{'CooperativeGesturesHandler.WindowsHelpText':'Use Ctrl + rolagem para dar zoom','CooperativeGesturesHandler.MacHelpText':'Use ⌘ + rolagem para dar zoom','CooperativeGesturesHandler.MobileHelpText':'Use dois dedos para mover o mapa'}},ini))}catch(e){return falha()}
  m.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'Espaços: Vernissages e © OpenStreetMap'}),'bottom-right');m.on('error',function(){});
  if(CID)m.jumpTo({padding:{top:Math.round(cx.clientHeight*.34),bottom:0,left:0,right:0}});
  m.once('idle',function(){var e=cx.querySelector('.maplibregl-ctrl-attrib');if(e){e.removeAttribute('open');e.classList.remove('maplibregl-compact-show')}});

  /* ---------- a luz ---------- */
  var P=[],cont={};D.casas.forEach(function(k){var q=k.f[0],i=cont[k.c]=(cont[k.c]||0)+1,r=4.4*Math.sqrt(i-1),t=i*2.39996;P.push([k.ll[1],k.ll[0],k.m.length,q&&q.cor||[1,1,1],k,[Math.cos(t)*r,Math.sin(t)*r]])});
  D.pts.forEach(function(p){P.push([p[0],p[1],0,[1,1,1],null,p[2]])});
  m.on('style.load',function(){m.addLayer(luz);cx.classList.add('ok');nomes();
    if(rapido){nasceu=0;pronto()}else{indo=true;setTimeout(function(){nasceu=tempo()+.9;m.flyTo(Object.assign({duration:3400,curve:1.1,essential:true,easing:function(t){return 1-Math.pow(1-t,3.2)}},v));m.once('moveend',function(){indo=false;try{sessionStorage.atlas=1}catch(e){}pronto()})},350)}});
  var t0=performance.now(),tempo=function(){return (performance.now()-t0)/1000},rato=[9,9],onda=[0,0,-9],N=P.length;
  var VS='layout(location=0) in vec2 a_q;layout(location=1) in vec2 a_p;layout(location=2) in vec3 a_c;layout(location=3) in vec3 a_f;layout(location=4) in vec2 a_b;uniform float u_b;uniform vec2 u_r,u_m,u_o,u_s;uniform float u_d,u_f;uniform vec3 u_w;uniform float u_t,u_h,u_g,u_n,u_a;uniform int u_k;out vec2 v;out vec3 c;out vec3 f;out float s;'+
  'void main(){vec4 b=projectTile(a_p);vec4 o=projectTile(u_o);float z=clamp(o.w/max(b.w,1e-6),.45,1.9);vec2 n=b.xy/b.w+a_b*u_b*vec2(1.,u_a)/(u_r*.5);vec2 px=n*u_r*.5;'+
  'float d=length(px-u_m*u_r*.5);float perto=exp(-d*d/16000.);vec4 e=projectTile(u_w.xy);float r=length(px-e.xy/e.w*u_r*.5),dt=u_t-u_w.z;float on=dt<3.?exp(-pow((r-dt*620.)/90.,2.))*(1.-dt/3.):0.;'+
  'vec4 q=projectTile(u_s);float ds=length((b.xy/b.w-q.xy/q.w)*u_r*.5);float esc=u_d*exp(-ds*ds/500.);on+=esc*.7;s=u_f*mix(1.,.6+esc*.7,u_d)*smoothstep(0.,1.1,u_t-u_n-a_f.y*1.7);float el=smoothstep(0.,1.1,u_t-u_n-a_f.y*1.7);el*=1.+.35*sin(el*3.14159);vec2 w;if(u_k==0){float h=u_h*a_f.x*el*z*(1.+perto*.9+on*1.3);w=vec2(a_q.x*(u_g*z*(1.+a_f.z*1.5)),a_q.y*h);}else{float R=u_g*(a_f.z>0.?mix(5.6,2.6,u_b):2.6)*z*(1.+perto*.5+on);w=vec2(a_q.x*R,(a_q.y*2.-1.)*R*u_a);}'+
  'v=a_q;c=a_c;f=vec3(a_f.yz,perto+on);gl_Position=vec4((n+w/(u_r*.5))*b.w,b.z,b.w);}';
  var FS='#version 300 es\nprecision highp float;precision highp int;in vec2 v;in vec3 c;in vec3 f;in float s;uniform float u_t;uniform int u_k;out vec4 o;void main(){float a;if(u_k==0){float x=abs(v.x),y=v.y;float n=exp(-x*x*26.),g=exp(-x*x*3.6)*(1.-x);float p=fract(u_t*.16+f.x*7.3);a=(n*.95+g*.3)*pow(1.-y,1.35)+n*exp(-pow((y-p)*15.,2.))*(1.-y)*.9;a*=mix(.5,1.1,f.y)+f.z*.7;}else{float r=length(vec2(v.x,v.y*2.-1.));a=smoothstep(1.,0.,r);a=a*a*.42+smoothstep(.27,.2,r)*mix(.55,1.,f.y);a*=1.+f.z*.6;}a*=s;vec3 k=mix(c,vec3(1.),u_k==1?.12:clamp(1.-abs(v.x)*5.,0.,1.)*.3*(1.-v.y));o=vec4(k*a,min(1.,a));}';
  var progs={},luz={id:'luz',type:'custom',renderingMode:'2d',onAdd:function(mp,gl){this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);var q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      var L=P.slice().sort(function(a,b){return a[2]-b[2]}),d=new Float32Array(N*10);L.forEach(function(p,i){var w=maplibregl.MercatorCoordinate.fromLngLat([p[0],p[1]]),r=Math.abs(Math.sin(p[0]*91.7+p[1]*47.3)*4375.5)%1,a=p[2];d.set([w.x,w.y,p[3][0],p[3][1],p[3][2],a?.7+Math.min(a,7)*.12:.1+r*.1,Math.min(1,Math.max(0,(5-p[1])/38))*.8+r*.2,a?1:0,p[4]?p[5][0]:0,p[4]?p[5][1]:0],i*10)});
      var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);[[1,2,0],[2,3,8],[3,3,20],[4,2,32]].forEach(function(x){gl.enableVertexAttribArray(x[0]);gl.vertexAttribPointer(x[0],x[1],gl.FLOAT,false,40,x[2]);gl.vertexAttribDivisor(x[0],1)});gl.bindVertexArray(null)},
    render:function(gl,a){if(nasceu<0)return;var sd=a.shaderData,p=progs[sd.variantName];if(!p){var mk=function(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.warn('luz',gl.getShaderInfoLog(x));return x};p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,'#version 300 es\n'+sd.vertexShaderPrelude+'\n'+sd.define+'\n'+VS));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.warn('luz',gl.getProgramInfoLog(p));p.u={};progs[sd.variantName]=p}
      gl.useProgram(p);var u=function(n){return n in p.u?p.u[n]:p.u[n]=gl.getUniformLocation(p,n)},j=a.defaultProjectionData,cv=m.getCanvas(),z=m.getZoom(),w=tela.clientWidth,h=tela.clientHeight,ce=maplibregl.MercatorCoordinate.fromLngLat(m.getCenter());
      gl.uniformMatrix4fv(u('u_projection_matrix'),false,j.mainMatrix);gl.uniformMatrix4fv(u('u_projection_fallback_matrix'),false,j.fallbackMatrix);gl.uniform4fv(u('u_projection_tile_mercator_coords'),j.tileMercatorCoords);gl.uniform4fv(u('u_projection_clipping_plane'),j.clippingPlane);gl.uniform1f(u('u_projection_transition'),j.projectionTransition);
      gl.uniform2f(u('u_r'),w,h);gl.uniform2f(u('u_m'),rato[0],rato[1]);gl.uniform2f(u('u_o'),ce.x,ce.y);var sm=sel&&maplibregl.MercatorCoordinate.fromLngLat(sel.p);gl.uniform2f(u('u_s'),sm?sm.x:0,sm?sm.y:0);gl.uniform1f(u('u_d'),sm?1:0);gl.uniform1f(u('u_f'),forca);gl.uniform3f(u('u_w'),onda[0],onda[1],onda[2]);gl.uniform1f(u('u_t'),calmo?nasceu+9:tempo());gl.uniform1f(u('u_n'),nasceu);gl.uniform1f(u('u_a'),Math.max(.25,Math.cos(m.getPitch()*Math.PI/180)));
      gl.uniform1f(u('u_b'),(mob()?.7:1)*Math.max(0,Math.min(1,(7.6-z)/2.4)));var H=(mob()?.6:1)*(70+Math.min(z,6)*16+Math.max(0,z-9)*7)*Math.min(1,.15+m.getPitch()/34),G=2.6+Math.min(Math.max(z-3,0),10)*.55;gl.uniform1f(u('u_h'),H);
      gl.bindVertexArray(this.vao);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.STENCIL_TEST);gl.disable(gl.CULL_FACE);
      gl.uniform1i(u('u_k'),1);gl.uniform1f(u('u_g'),G);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);gl.uniform1i(u('u_k'),0);gl.uniform1f(u('u_g'),G*1.5);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);gl.bindVertexArray(null);gl.blendEquation(gl.FUNC_ADD)}};


  /* ---------- nomes no mapa: parados e legíveis; quem não couber aparece ao apontar ---------- */
  var topoY=function(){return mob()?64:80};
  function nomes(){L.forEach(function(o){var a=$(o.url?'a':'button','at-o',capa);if(o.url)a.href=o.url;else a.type='button';a.innerHTML='<b>'+esc(o.n)+(CID?'':' <u>'+o.q+'</u>')+'</b>';o.el=a;o.b=a.firstChild;a.addEventListener('pointerenter',function(e){if(e.pointerType!=='touch')escolhe(o,1)});a.addEventListener('focus',function(){escolhe(o,1)});a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey)return;e.preventDefault();toque(o)})})}
  var bate=function(a,b,g){return a[0]<b[2]+g&&a[2]+g>b[0]&&a[1]<b[3]+g&&a[3]+g>b[1]};
  function arruma(){var W=tela.clientWidth,H=tela.clientHeight,J=[],t=document.querySelector('.at-t');if(t&&!CID){var q=t.getBoundingClientRect();J.push([q.left,H-q.height-60,q.right+10,H])}
    L.forEach(function(o){var p=m.project(o.p);if(!o.bw){o.bw=o.b.offsetWidth;o.bh=o.b.offsetHeight}var w=o.bw,h=o.bh,T=[[13,-h/2],[-w/2,11],[-w-13,-h/2]];o.lb=null;for(var i=0;i<3;i++){var r=[p.x+T[i][0],p.y+T[i][1],p.x+T[i][0]+w,p.y+T[i][1]+h];if(r[0]>6&&r[2]<W-6&&r[1]>topoY()-20&&r[3]<H-6&&!J.some(function(x){return bate(r,x,CID?9:5)})){o.lb=T[i];J.push(r);break}}o.el.classList.toggle('some',!o.lb);var l=o.lb||T.filter(function(t){return p.x+t[0]>14&&p.x+t[0]+w<W-14})[0]||T[0];o.b.style.transform='translate('+l[0]+'px,'+l[1]+'px)'});poe()}
  function poe(){L.forEach(function(o){if(!o.el)return;var p=m.project(o.p);o.el.style.transform='translate3d('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px,0)'});poePalco()}
  m.on('render',poe);m.on('moveend',function(){if(!indo&&(CID||!solto))arruma()});

  /* ---------- um lugar por vez: as obras grandes, em pé, em cima da luz dele ---------- */
  var ate=0,vez=-1;
  function escolhe(o,quem){if(quem)ate=performance.now()+(quem===2?6e4:8000);if(o===sel)return;sel=o;L.forEach(function(x){x.el&&x.el.classList.toggle('sel',x===o)});if(!o){palco.hidden=true;L.forEach(function(x){x.el&&x.el.classList.remove('baixo')});return}
    var M=mob(),h=M?(CID?120:108):Math.min(CID?230:250,cx.clientHeight*.29),mx=M?tela.clientWidth-32:Math.min(760,tela.clientWidth*.52),w=0,g=M?8:14,F=[];o.o.some(function(q){var x=Math.min(h*q.w/q.h,h*1.55);if(w+x>mx)return F.length>1;w+=x+g;F.push([q,Math.round(x)]);return F.length>2});
    if(!F.length)w=M?220:300;palco.classList.remove('on');palco.hidden=false;
    palco.innerHTML='<i></i><div>'+(F.length?F.map(function(x){var q=x[0],t=CID?'a href="'+esc(q.u)+'"'+(/^http/.test(q.u)?' target="_blank" rel="noopener"':''):'a href="'+esc(o.url)+'"';return '<'+t+' style="width:'+x[1]+'px"><img src="'+esc(img(q.img))+'" width="'+x[1]+'" height="'+Math.round(h)+'" alt="'+esc([q.a,q.t].filter(Boolean).join(', '))+'">'+(CID?'<b>'+esc(q.a||q.t)+'</b><span>'+esc(q.q)+'</span>':'')+'</a>'}).join(''):o.m?o.m.slice(0,2).map(function(q){return '<a href="'+esc(q.u)+'" target="_blank" rel="noopener"><b>'+esc(q.t)+'</b><span>'+esc(q.q)+'</span></a>'}).join(''):'')+'</div>';
    palco.L=Math.max(80,w-g);palco.H=palco.lastChild.offsetHeight;poePalco();palco.offsetWidth;palco.classList.add('on')}
  function poePalco(){if(!sel||palco.hidden)return;var p=m.project(sel.p),W=tela.clientWidth,x=Math.max(16,Math.min(W-16-palco.L,p.x-palco.L/2)),y=Math.max(topoY(),p.y-(mob()?34:58)-palco.H);palco.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';var i=palco.firstChild;i.style.left=Math.max(0,Math.min(palco.L,p.x-x)).toFixed(1)+'px';i.style.top=palco.H+'px';i.style.height=Math.max(0,p.y-y-palco.H)+'px';
    /* nome que ficaria embaixo das obras some enquanto elas estão ali */
    var r=[x,y,x+palco.L,y+palco.H],S=null;if(sel.bw){var l=sel.lb||[13,-sel.bh/2];S=[p.x+l[0],p.y+l[1],p.x+l[0]+sel.bw,p.y+l[1]+sel.bh]}L.forEach(function(o){if(!o.el||!o.lb)return;var q=m.project(o.p),c=[q.x+o.lb[0],q.y+o.lb[1],q.x+o.lb[0]+o.bw,q.y+o.lb[1]+o.bh];o.el.classList.toggle('baixo',o!==sel&&(bate(r,c,8)||(S&&bate(S,c,9))))})}
  palco.addEventListener('pointerenter',function(){ate=performance.now()+6e4});palco.addEventListener('pointerleave',function(){ate=performance.now()+3500});
  palco.addEventListener('click',function(e){if(CID||e.metaKey||e.ctrlKey||!e.target.closest('a'))return;e.preventDefault();toque(sel)});
  function roda(){if(indo||nasceu<0||!vis||document.hidden||(!CID&&solto)||(sel&&performance.now()<ate))return;for(var i=0;i<L.length;i++){vez=(vez+1)%L.length;if(L[vez].o.length>(CID?0:1)&&(!CID||dentro(L[vez])))break}escolhe(L[vez])}
  function dentro(o){var p=m.project(o.p);return p.x>30&&p.x<tela.clientWidth-30&&p.y>(mob()?250:340)&&p.y<tela.clientHeight-20}
  function perto(e,r){var k=null,d=r;L.forEach(function(o){var p=m.project(o.p),n=Math.hypot(p.x-e.x,p.y-e.y);if(n<d){d=n;k=o}});return k}
  /* clique: a cidade mergulha e abre a página dela; a casa mostra as obras e o caminho */
  function toque(o){if(!CID){if(mob()&&sel!==o){escolhe(o,2);return}indo=true;escolhe(null);cx.classList.add('vai');m.flyTo(Object.assign({pitch:55,duration:calmo?0:1500,curve:1.3,essential:true},quadro(o.c)));setTimeout(function(){location.href=o.url},calmo?0:1250);return}
    escolhe(o,2);m.easeTo({center:o.p,zoom:Math.max(m.getZoom(),13.2),offset:[0,cx.clientHeight*.06],duration:calmo?0:900})}
  addEventListener('pageshow',function(e){if(e.persisted)location.reload()});
  cx.parentNode.addEventListener('pointermove',function(e){if(e.pointerType==='touch'||indo||solto||e.target.closest('.at-t,.at-s,.at-o,header'))return;var r=cx.getBoundingClientRect(),q={x:e.clientX-r.left,y:e.clientY-r.top};rato=[q.x/r.width*2-1,1-q.y/r.height*2];var o=perto(q,CID?34:70);cx.parentNode.style.cursor=o?'pointer':'';if(o)escolhe(o,1)});
  cx.parentNode.addEventListener('click',function(e){if(indo||solto||e.target.closest('a,button,input,.at-t'))return;var r=cx.getBoundingClientRect(),o=perto({x:e.clientX-r.left,y:e.clientY-r.top},CID?40:70);if(o)toque(o);else if(CID)m.easeTo(Object.assign({pitch:46,bearing:0,duration:calmo?0:900},q0))});

  /* ---------- a viagem: a rolagem leva a câmera; parou de rolar, ela para ---------- */
  var cenas=CID?[]:[].slice.call(document.querySelectorAll('.vc')),solto=false,R=[],ys=scrollY;
  function mede(){var h=innerHeight;R=[Object.assign({a:0,b:h*.12,t:0},VB())].concat(cenas.map(function(e){var r=e.getBoundingClientRect(),t=r.top+scrollY,c=porCid[e.dataset.c];return Object.assign({a:t-h*.5,b:t+r.height-h*.6,pitch:mob()?45:56,bearing:-14},quadro(c))}))}
  var MC=function(p){return maplibregl.MercatorCoordinate.fromLngLat(p)},suave=function(t){return t*t*t*(t*(t*6-15)+10)};
  function camera(y){var i=0;while(i<R.length-1&&y>=R[i+1].a)i++;var a=R[i],b=R[i+1];
    if(!b||y<=a.b){var d=i?Math.max(0,Math.min(1,(y-a.a)/(a.b-a.a||1)))*22:0;return {center:a.center,zoom:a.zoom+(i?d*.012:0),pitch:a.pitch,bearing:a.bearing+d,f:i?.3:1}}
    var t=(y-a.b)/(b.a-a.b),s=suave(t),A=MC(a.center),B=MC(b.center),dist=Math.hypot(A.x-B.x,A.y-B.y),alto=i?Math.min(a.zoom,b.zoom,Math.max(4.6,Math.log2(.9/Math.max(dist,.002)))):null,fim=a.bearing+(i?22:0);
    /* entre cidades a câmera sobe, atravessa e desce; do país para a primeira, só mergulha */
    var z=i?(s<.5?a.zoom+(alto-a.zoom)*suave(s*2):alto+(b.zoom-alto)*suave(s*2-1)):a.zoom+(b.zoom-a.zoom)*s,k=i?suave(Math.max(0,Math.min(1,(s-.16)/.68))):(1-Math.pow(2,-(z-a.zoom)))/(1-Math.pow(2,-(b.zoom-a.zoom)));
    var c=new maplibregl.MercatorCoordinate(A.x+(B.x-A.x)*k,A.y+(B.y-A.y)*k).toLngLat();return {center:c,zoom:z,pitch:a.pitch+(b.pitch-a.pitch)*s,bearing:fim+(b.bearing-fim)*s,f:1-.7*Math.max(0,(i?Math.abs(t*2-1):t*2-1)*2-1)}}
  function pronto(){if(!CID){mede();solto=scrollY>innerHeight*.12;cx.classList.toggle('viaja',solto)}arruma();roda();if(!calmo)setInterval(roda,CID?4600:4200);
    if(document.fonts)document.fonts.ready.then(function(){L.forEach(function(o){o.bw=0});mede2()})}
  function mede2(){if(!CID)mede();if(!solto)arruma()}
  new IntersectionObserver(function(x){vis=x[0].isIntersecting},{threshold:.02}).observe(cx);
  var passo=mob()?30:15,ult=0,uy=-1;
  (function q(t){requestAnimationFrame(q);if(!vis||document.hidden||t-ult<passo)return;ult=t;
    if(!CID&&!indo&&R.length){var y=scrollY;ys=calmo?y:Math.abs(y-ys)<.4?y:ys+(y-ys)*.16;if(ys!==uy){uy=ys;var c=camera(ys);forca=c.f;var s=ys>innerHeight*.12;if(s!==solto){solto=s;cx.classList.toggle('viaja',s);if(s)escolhe(null)}m.jumpTo(c);if(!s)arruma();return}}
    if(!calmo)m.triggerRepaint()})(0);
  addEventListener('resize',function(){setTimeout(function(){if(indo)return;L.forEach(function(o){o.bw=0});uy=-1;mede2()},200)});addEventListener('load',function(){if(!CID&&R.length)mede()});

  /* ---------- busca: leva direto para a página ---------- */
  var bs=document.querySelector('.at-b');if(bs){var ip=bs.querySelector('input'),ul=bs.querySelector('ul'),I=[];D.cid.forEach(function(c){I.push([norm(c.n),c.n,c.q+(c.q===1?' mostra':' mostras'),c.url]);c.k.forEach(function(k){I.push([norm(k.n),k.n,c.n,k.u||c.url]);k.m.forEach(function(q){I.push([norm(q.t+' '+(q.a||'')),q.a||q.t,(q.a?q.t+', ':'')+c.n,q.u])})})});
    ip.addEventListener('input',function(){var q=norm(ip.value.trim()),r=q.length<2?[]:I.filter(function(x){return x[0].indexOf(q)>-1}).sort(function(a,b){return a[0].indexOf(q)-b[0].indexOf(q)}).slice(0,5);ul.innerHTML=r.map(function(x){return '<li><a href="'+esc(x[3])+'"><b>'+esc(x[1])+'</b><span>'+esc(x[2])+'</span></a></li>'}).join('')||(q.length>1?'<li><span>Nada com esse nome.</span></li>':'')});
    bs.addEventListener('submit',function(e){e.preventDefault();var b=ul.querySelector('a');if(b)location.href=b.href})}
  window.ATLAS={m:m,L:L,R:function(){return R}};
}
function carrega(){Promise.all([fetch('/mapa.json').then(function(r){return r.json()}),new Promise(function(ok,no){var s=document.createElement('script');s.src='https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})]).then(function(x){comeca(x[0])}).catch(function(e){console.warn(e);falha()})}
if(CID){var o=new IntersectionObserver(function(x){if(x[0].isIntersecting){o.disconnect();carrega()}},{rootMargin:'500px'});o.observe(cx)}else carrega();
})();
