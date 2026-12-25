(function(){var cx=document.getElementById('mapa');if(!cx)return;
function liga(){if(!window.maplibregl){cx.style.display='none';return}
var m;try{m=new maplibregl.Map({container:cx,style:'https://tiles.openfreemap.org/styles/positron',center:C,zoom:Z-.6,attributionControl:{compact:true},cooperativeGestures:true,locale:{'CooperativeGesturesHandler.WindowsHelpText':'Use Ctrl + rolagem para dar zoom','CooperativeGesturesHandler.MacHelpText':'Use ⌘ + rolagem para dar zoom','CooperativeGesturesHandler.MobileHelpText':'Use dois dedos para mover o mapa'}})}catch(e){cx.style.display='none';return}
m.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');m.on('error',function(){});
m.on('style.load',function(){m.getStyle().layers.forEach(function(l){var i=l.id,t=l.type,p=function(a,b){m.setPaintProperty(i,a,b)},x=function(){m.setLayoutProperty(i,'visibility','none')};try{
if(t==='background')p('background-color','#141414');else if(t==='fill'){if(/water/.test(i))p('fill-color','#2b2b2b');else if(/park|wood/.test(i))p('fill-color','#1a1a1a');else x()}
else if(t==='line'){if(/subtle|casing|path|pier|rail|boundary/.test(i))x();else if(/motorway/.test(i)){p('line-color','#555');p('line-width',1.2)}else if(/major/.test(i))p('line-color','#363636');else if(/minor/.test(i)){p('line-color','#282828');m.setLayerZoomRange(i,13.5,24)}else x()}
else if(t==='symbol'){if(/label_(city|town|village|other)|water_name/.test(i)){p('text-color','#9a9a9a');p('text-halo-color','#141414')}else x()}}catch(e){}})});
var b=new maplibregl.LngLatBounds(),e=function(s){return String(s||'').replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';'})};
P.slice().sort(function(a,c){return a.m.length-c.m.length}).forEach(function(k){var d=document.createElement('button');d.className='pin'+(k.m.length?' on':'');d.type='button';d.setAttribute('aria-label',k.n);d.title=k.n;var l=[k.ll[1],k.ll[0]];b.extend(l);
new maplibregl.Marker({element:d}).setLngLat(l).setPopup(new maplibregl.Popup({offset:14,maxWidth:'290px'}).setHTML('<b>'+e(k.n)+'</b>'+k.m.slice(0,4).map(e).join('<br>')+(k.m.length>4?'<br>e mais '+(k.m.length-4):'')+'<br><a target="_blank" rel="noopener" href="'+e(k.r)+'">'+e(k.e||'Site')+'</a>')).addTo(m)});
m.fitBounds(b,{padding:cx.clientWidth<600?44:90,maxZoom:14,duration:0})}
/* o mapa só pesa quando a pessoa chega perto dele */
var o=new IntersectionObserver(function(x){if(!x[0].isIntersecting)return;o.disconnect();var s=document.createElement('script');s.src='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';s.onload=liga;s.onerror=function(){cx.style.display='none'};document.head.appendChild(s)},{rootMargin:'600px'});o.observe(cx)})();
