/* NitroKart · contenido editable (precios, WhatsApp, fotos) + panel de administrador oculto.
   El contenido vive en un repo público de GitHub (content.json + photos/). Si no se puede leer, se usan los valores por defecto. */
(function(){
'use strict';
var CONF={owner:'andr3s1722-oss',repo:'nitrokart-content',branch:'main'};
var DEFAULT={
  prices:{gokart:28000,buggy1:40000,buggy2:50000},
  whatsapp:['573165694557','573223101635'],
  hero:'',
  gallery:[
    {src:'./assets-nitrokart/img/gal/buggy.jpg',caption:'Buggy'},
    {src:'./assets-nitrokart/img/gal/go-kart-azul.jpg',caption:'Go kart'},
    {src:'./assets-nitrokart/img/gal/go-kart-y-buggy.jpg',caption:'Go kart y buggy'},
    {src:'./assets-nitrokart/img/gal/vista-pueblo.jpg',caption:'Con vista a Zapatoca'}
  ]
};
var LS='nkAdmin';
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
function clone(o){return JSON.parse(JSON.stringify(o));}
function rawBase(c){c=c||CONF;return 'https://raw.githubusercontent.com/'+c.owner+'/'+c.repo+'/'+c.branch+'/';}
function resolveSrc(s){ if(!s) return ''; if(/^(https?:|data:|blob:|\.\/|\/)/.test(s)) return s; return rawBase()+s.replace(/^\/+/,''); }
function money(n){ return '$'+String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.'); }
function phoneFmt(n){ n=String(n); if(/^57\d{10}$/.test(n)) return n.slice(2,5)+' '+n.slice(5,8)+' '+n.slice(8); return n; }

function sanitize(raw){
  var c=clone(DEFAULT); if(!raw||typeof raw!=='object') return c;
  var p=raw.prices||{};
  ['gokart','buggy1','buggy2'].forEach(function(k){ var v=Number(p[k]); if(isFinite(v)&&v>0&&v<10000000) c.prices[k]=Math.round(v); });
  if(Array.isArray(raw.whatsapp)){ var w=raw.whatsapp.map(function(x){return String(x).replace(/\D/g,'');}).filter(function(x){return x.length>=10&&x.length<=15;}); if(w.length) c.whatsapp=w.slice(0,2); }
  if(typeof raw.hero==='string') c.hero=raw.hero.slice(0,300);
  if(Array.isArray(raw.gallery)){ c.gallery=raw.gallery.filter(function(g){return g&&typeof g.src==='string'&&g.src;}).slice(0,40).map(function(g){return {src:g.src.slice(0,300),caption:String(g.caption||'').slice(0,80)};}); }
  return c;
}

/* ---------- Pintar el contenido en la página ---------- */
var CUR=clone(DEFAULT);
function apply(c){
  CUR=c;
  $$('[data-price]').forEach(function(el){ el.textContent=money(c.prices[el.getAttribute('data-price')]); });
  $$('[data-minprice]').forEach(function(el){ el.textContent='Desde '+money(Math.min(c.prices.gokart,c.prices.buggy1,c.prices.buggy2)); });
  $$('a[data-wa]').forEach(function(a){
    var i=+a.getAttribute('data-wa'); var n=c.whatsapp[i]; var tgt=a.parentNode;
    if(!n){ a.style.display='none'; return; } a.style.display='';
    a.href='https://wa.me/'+n+'?text=Hola%2C%20quiero%20reservar%20un%20recorrido%20en%20NitroKart';
    var lab=a.querySelector('[data-walabel]'); if(lab) lab.textContent=phoneFmt(n);
  });
  var hb=$('.hero-bg');
  if(hb){ if(c.hero){ var u=resolveSrc(c.hero); var im=new Image(); im.onload=function(){hb.style.backgroundImage='url("'+u.replace(/"/g,'%22')+'")';}; im.src=u; } else hb.style.backgroundImage=''; }
  renderGallery(c.gallery);
}
var LBI=0;
function renderGallery(list){
  var g=$('#galGrid'); if(!g) return; g.textContent='';
  list.forEach(function(it,i){
    var b=document.createElement('button'); b.type='button'; b.className='gal-item reveal in'; b.setAttribute('aria-label','Ver foto: '+(it.caption||('foto '+(i+1))));
    var im=document.createElement('img'); im.loading='lazy'; im.decoding='async'; im.alt=it.caption||'Foto de NitroKart Zapatoca'; im.src=it._prev||resolveSrc(it.src); b.appendChild(im);
    if(it.caption){ var cp=document.createElement('span'); cp.className='gc'; cp.textContent=it.caption; b.appendChild(cp); }
    b.addEventListener('click',function(){ openLb(i); }); g.appendChild(b);
  });
  var sec=$('#galeria'); if(sec) sec.style.display=list.length?'':'none';
}
/* lightbox */
var lb;
function buildLb(){
  lb=document.createElement('div'); lb.className='lb'; lb.setAttribute('role','dialog'); lb.setAttribute('aria-label','Foto ampliada');
  lb.innerHTML='<button class="lbx" aria-label="Cerrar">✕</button><button class="lbp" aria-label="Anterior">‹</button><img alt=""><button class="lbn" aria-label="Siguiente">›</button><div class="lbc"></div>';
  document.body.appendChild(lb);
  lb.addEventListener('click',function(e){ if(e.target===lb||e.target.classList.contains('lbx')) closeLb(); });
  $('.lbp',lb).addEventListener('click',function(e){e.stopPropagation();stepLb(-1);});
  $('.lbn',lb).addEventListener('click',function(e){e.stopPropagation();stepLb(1);});
  var sx=0; lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});
  lb.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>50) stepLb(dx<0?1:-1);});
}
function showLb(){ var it=CUR.gallery[LBI]; if(!it) return; var im=$('img',lb); im.src=it._prev||resolveSrc(it.src); im.alt=it.caption||''; $('.lbc',lb).textContent=it.caption||''; }
function openLb(i){ if(!lb) buildLb(); LBI=i; showLb(); lb.classList.add('open'); document.body.style.overflow='hidden'; }
function closeLb(){ if(lb){lb.classList.remove('open'); document.body.style.overflow='';} }
function stepLb(d){ var n=CUR.gallery.length; LBI=(LBI+d+n)%n; showLb(); }
addEventListener('keydown',function(e){
  if(lb&&lb.classList.contains('open')){ if(e.key==='Escape')closeLb(); if(e.key==='ArrowRight')stepLb(1); if(e.key==='ArrowLeft')stepLb(-1); }
  else if(e.key==='Escape') closeAdmin();
});

/* ---------- Cargar el contenido guardado en GitHub ---------- */
apply(clone(DEFAULT));
(function load(){
  var url=rawBase()+'content.json?t='+Math.floor(Date.now()/60000);
  fetch(url,{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ apply(sanitize(j)); }).catch(function(){});
})();

/* ---------- Contador de escaneos del QR y visitas (contador público abacus, no guarda datos personales) ---------- */
var STATS='https://abacus.jasoncameron.dev/', NS='nitrokartzapatoca';
function dayKey(back){ return new Date(Date.now()-5*36e5-(back||0)*864e5).toISOString().slice(0,10); } // hora de Colombia
function hit(k){ fetch(STATS+'hit/'+NS+'/'+k,{cache:'no-store',keepalive:true}).catch(function(){}); }
function store(s,k,v){ try{ if(v===undefined) return window[s].getItem(k); window[s].setItem(k,v); }catch(e){ return null; } }
(function count(){
  var q=new URLSearchParams(location.search), fromQr=q.has('qr');
  if(fromQr){ q.delete('qr'); var rest=q.toString(); history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash); } // así recargar no cuenta doble
  if(!/^(www\.)?nitrokartzapatoca\.com$/.test(location.hostname)) return;
  var own=null; try{ own=JSON.parse(store('localStorage',LS)||'null'); }catch(e){}
  if(store('localStorage','nkOwner')||(own&&own.token)) return; // los equipos del dueño no cuentan
  if(!store('sessionStorage','nkSeen')){ store('sessionStorage','nkSeen','1'); hit('visitas');
    if(!fromQr&&!document.referrer){ hit('directo'); hit('directo-dia-'+dayKey()); } } // entrada directa: QR antiguo, WhatsApp o dirección escrita
  if(fromQr){ hit('qr-total'); hit('qr-dia-'+dayKey()); if(!store('localStorage','nkQr')){ store('localStorage','nkQr','1'); hit('qr-personas'); } }
})();
function readStat(k,n){ n=n||0; return fetch(STATS+'get/'+NS+'/'+k,{cache:'no-store'}).then(function(r){ if(r.status===404) return 0;
    if(r.status===429&&n<4) return new Promise(function(ok){ setTimeout(ok,1200+Math.random()*1500); }).then(function(){ return readStat(k,n+1); }); // el contador limita ráfagas: reintenta
    if(!r.ok) throw 0; return r.json().then(function(j){ return Number(j.value)||0; }); }); }
function drawStats(){
  var box=$('#admStats',adm); if(!box) return;
  box.innerHTML='<p class="sm">Cargando cifras…</p>';
  var days=[0,1,2,3,4,5,6].map(dayKey);
  Promise.all(['qr-total','qr-personas','visitas','directo'].concat(days.map(function(d){return 'qr-dia-'+d;})).concat(days.map(function(d){return 'directo-dia-'+d;})).map(readStat)).then(function(v){
    var dir=v.slice(11), week=v.slice(4,11), sum=week.reduce(function(a,b){return a+b;},0), dsum=dir.reduce(function(a,b){return a+b;},0), max=Math.max.apply(null,week.concat(1));
    var tile=function(n,l){ return '<div class="st"><b>'+n+'</b><span>'+l+'</span></div>'; };
    var bars=days.map(function(d,i){ var lab=i===0?'Hoy':['dom','lun','mar','mié','jue','vie','sáb'][new Date(d+'T12:00:00Z').getUTCDay()]; return '<div class="bar"><em>'+week[i]+'</em><i style="height:'+Math.round(week[i]/max*46+2)+'px"></i><span>'+lab+'</span></div>'; }).reverse().join('');
    box.innerHTML='<div class="sts">'+tile(week[0],'Hoy')+tile(sum,'Últimos 7 días')+tile(v[0],'Total escaneos')+tile(v[1],'Celulares distintos')+'</div>'+
      '<div class="bars">'+bars+'</div>'+
      '<p class="sm"><b>Entradas directas</b> (sin venir de otra página; aquí cae el QR anterior, pero también los enlaces de WhatsApp y quien escribe la dirección): hoy <b>'+dir[0]+'</b> · 7 días <b>'+dsum+'</b> · total <b>'+v[3]+'</b>.</p>'+
      '<p class="sm">Visitas totales a la página (por QR o por enlace): <b>'+v[2]+'</b>. Se cuenta desde el 12 de diciembre de 2026; los equipos conectados a este panel no cuentan.</p>';
  }).catch(function(){ box.innerHTML='<p class="sm">No pude leer las cifras. Espera unos segundos y pulsa Actualizar.</p>'; });
}

/* ---------- Panel de administrador (5 toques en el logo) ---------- */
var taps=0,tmr=null;
function onLogo(e){
  taps++; clearTimeout(tmr); tmr=setTimeout(function(){taps=0;},1400);
  if(taps>=5){ taps=0; e.preventDefault(); openAdmin(); }
}
$$('.brand,.fb').forEach(function(el){ el.addEventListener('click',onLogo); });

var adm,S={cfg:null,sha:null,data:null,remote:null};
function loadCfg(){ try{ return JSON.parse(localStorage.getItem(LS)||'null'); }catch(e){ return null; } }
function saveCfg(c){ try{ localStorage.setItem(LS,JSON.stringify(c)); }catch(e){} }
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }

function openAdmin(){
  if(!adm){ adm=document.createElement('div'); adm.className='adm'; adm.setAttribute('role','dialog'); adm.setAttribute('aria-label','Panel de administrador'); document.body.appendChild(adm);
    adm.addEventListener('click',function(e){ if(e.target===adm) closeAdmin(); }); }
  adm.classList.add('open'); document.body.style.overflow='hidden';
  var cfg=loadCfg(); if(cfg&&cfg.token){ S.cfg=cfg; connect(); } else viewLogin();
}
function closeAdmin(){ if(adm&&adm.classList.contains('open')){ adm.classList.remove('open'); document.body.style.overflow=''; } }
function shell(inner){
  adm.innerHTML='<div class="adm-box"><div class="adm-h"><h3>Panel NitroKart</h3><button class="adm-x" aria-label="Cerrar" id="admX">✕</button></div>'+inner+'</div>';
  $('#admX',adm).addEventListener('click',closeAdmin);
}
function msg(t,k){ var m=$('#admMsg',adm); if(!m) return; m.className='msg '+(k||'in'); m.textContent=t; }

function viewLogin(err){
  var c=S.cfg||{owner:CONF.owner,repo:CONF.repo,token:''};
  shell('<p class="sm">Conecta este panel con el repositorio de GitHub donde se guardan los precios y las fotos. Solo tienes que hacerlo una vez en este celular o computador.</p>'+
   '<div class="row2"><div><label for="aO">Usuario de GitHub</label><input id="aO" type="text" autocapitalize="none" autocomplete="off" value="'+esc(c.owner)+'"></div>'+
   '<div><label for="aR">Repositorio</label><input id="aR" type="text" autocapitalize="none" autocomplete="off" value="'+esc(c.repo)+'"></div></div>'+
   '<label for="aT">Token de acceso</label><input id="aT" type="password" autocomplete="off" placeholder="github_pat_..." value="'+esc(c.token||'')+'">'+
   '<div id="admMsg" class="msg"></div>'+
   '<div class="acts"><button class="abtn" id="aGo">Conectar</button></div>'+
   '<details><summary>¿Cómo consigo el token?</summary><ol><li>Entra a <code>github.com/settings/personal-access-tokens/new</code></li><li>Ponle un nombre (ej. NitroKart) y fecha de vencimiento larga.</li><li>En <b>Repository access</b> elige <b>Only select repositories</b> y marca solo <code>nitrokart-content</code>.</li><li>En <b>Permissions → Repository permissions</b> pon <b>Contents: Read and write</b>.</li><li>Crea el token, cópialo y pégalo aquí.</li></ol></details>');
  if(err) msg(err,'er');
  $('#aGo',adm).addEventListener('click',function(){
    S.cfg={owner:$('#aO',adm).value.trim(),repo:$('#aR',adm).value.trim(),token:$('#aT',adm).value.trim()};
    if(!S.cfg.owner||!S.cfg.repo||!S.cfg.token){ msg('Completa los tres campos.','er'); return; }
    connect();
  });
}
function gh(path,opt){
  opt=opt||{}; var h={'Accept':'application/vnd.github+json','Authorization':'Bearer '+S.cfg.token,'X-GitHub-Api-Version':'2022-11-28'};
  if(opt.body) h['Content-Type']='application/json';
  return fetch('https://api.github.com/repos/'+encodeURIComponent(S.cfg.owner)+'/'+encodeURIComponent(S.cfg.repo)+path,{method:opt.method||'GET',headers:h,body:opt.body,cache:'no-store'});
}
function b64utf8(s){ return btoa(unescape(encodeURIComponent(s))); }
function fromB64utf8(s){ return decodeURIComponent(escape(atob(s.replace(/\s/g,'')))); }
async function connect(){
  shell('<p class="sm">Conectando…</p><div id="admMsg" class="msg"></div>');
  try{
    var r=await gh(''); 
    if(r.status===401){ S.cfg.token=''; saveCfg(null); return viewLogin('El token no es válido o ya venció. Crea uno nuevo.'); }
    if(r.status===404){ return viewLogin('No encuentro el repositorio "'+S.cfg.owner+'/'+S.cfg.repo+'" o el token no tiene acceso a él.'); }
    if(!r.ok) return viewLogin('GitHub respondió con un error ('+r.status+').');
    var repo=await r.json();
    if(repo.permissions&&!repo.permissions.push) return viewLogin('Ese token solo puede leer. Necesita permiso "Contents: Read and write".');
    S.branch=repo.default_branch||'main';
    var c=await gh('/contents/content.json?ref='+encodeURIComponent(S.branch));
    if(c.status===200){ var j=await c.json(); S.sha=j.sha; try{ S.data=sanitize(JSON.parse(fromB64utf8(j.content))); }catch(e){ S.data=clone(DEFAULT); } }
    else if(c.status===404){ S.sha=null; S.data=clone(CUR); }
    else return viewLogin('No pude leer content.json ('+c.status+').');
    saveCfg(S.cfg); store('localStorage','nkOwner','1'); viewEditor();
  }catch(e){ viewLogin('No hay conexión con GitHub. Revisa el internet e intenta de nuevo.'); }
}

/* redimensionar fotos antes de subirlas */
async function prep(file,max,q){
  var bmp=await createImageBitmap(file,{imageOrientation:'from-image'});
  var s=Math.min(1,max/Math.max(bmp.width,bmp.height)); var w=Math.round(bmp.width*s),h=Math.round(bmp.height*s);
  var cv=document.createElement('canvas'); cv.width=w; cv.height=h; var x=cv.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(bmp,0,0,w,h);
  var url=cv.toDataURL('image/jpeg',q||.86); return {prev:url,b64:url.split(',')[1]};
}

function viewEditor(){
  var d=S.data;
  shell('<p class="sm">Cambia lo que quieras y pulsa <b>Publicar</b>. Los cambios aparecen en la página en unos minutos.</p>'+
   '<h4>Escaneos del código QR</h4><div id="admStats"></div>'+
   '<div class="acts" style="margin-top:6px"><button class="abtn g" id="stR">Actualizar cifras</button></div>'+
   '<h4>Precios (pesos)</h4><div class="row">'+
   '<div><label for="pG">Go kart</label><input id="pG" type="number" inputmode="numeric" min="0" step="1000" value="'+d.prices.gokart+'"></div>'+
   '<div><label for="pB1">Buggy · 1 persona</label><input id="pB1" type="number" inputmode="numeric" min="0" step="1000" value="'+d.prices.buggy1+'"></div>'+
   '<div><label for="pB2">Buggy · 2 personas</label><input id="pB2" type="number" inputmode="numeric" min="0" step="1000" value="'+d.prices.buggy2+'"></div></div>'+
   '<h4>WhatsApp (con 57 al inicio)</h4><div class="row2">'+
   '<div><label for="w1">Número 1</label><input id="w1" type="tel" value="'+esc(d.whatsapp[0]||'')+'"></div>'+
   '<div><label for="w2">Número 2</label><input id="w2" type="tel" value="'+esc(d.whatsapp[1]||'')+'"></div></div>'+
   '<h4>Foto principal (portada)</h4><div class="hero-prev" id="hPrev"></div>'+
   '<div class="acts" style="margin-top:0"><button class="abtn g" id="hBtn">Cambiar foto de portada</button><button class="abtn g" id="hRst">Usar la original</button><input type="file" id="hFile" accept="image/*" hidden></div>'+
   '<h4>Galería de fotos</h4><div id="gList"></div>'+
   '<div class="acts"><button class="abtn g" id="gAdd">+ Agregar fotos</button><input type="file" id="gFile" accept="image/*" multiple hidden></div>'+
   '<div id="admMsg" class="msg"></div>'+
   '<div class="acts"><button class="abtn" id="aPub">Publicar cambios</button><button class="abtn g" id="aOut">Desconectar</button></div>');
  drawHero(); drawList(); drawStats();
  $('#stR',adm).addEventListener('click',drawStats);
  $('#hBtn',adm).addEventListener('click',function(){$('#hFile',adm).click();});
  $('#hRst',adm).addEventListener('click',function(){ S.data.hero=''; delete S.heroNew; drawHero(); });
  $('#hFile',adm).addEventListener('change',async function(e){ var f=e.target.files[0]; if(!f) return; msg('Preparando foto…','in'); try{ S.heroNew=await prep(f,2000,.86); drawHero(); msg('Foto lista. Pulsa Publicar para guardarla.','ok'); }catch(x){ msg('No pude leer esa foto.','er'); } });
  $('#gAdd',adm).addEventListener('click',function(){$('#gFile',adm).click();});
  $('#gFile',adm).addEventListener('change',async function(e){
    var fs=Array.prototype.slice.call(e.target.files); if(!fs.length) return; msg('Preparando '+fs.length+' foto(s)…','in');
    for(var i=0;i<fs.length;i++){ try{ var p=await prep(fs[i],1600,.85); S.data.gallery.push({src:'',caption:'',_pend:p.b64,_prev:p.prev}); }catch(x){} }
    drawList(); msg('Fotos listas. Pulsa Publicar para guardarlas.','ok'); e.target.value='';
  });
  $('#aPub',adm).addEventListener('click',publish);
  $('#aOut',adm).addEventListener('click',function(){ saveCfg(null); S.cfg=null; viewLogin(); });
}
function drawHero(){ var el=$('#hPrev',adm); var u=S.heroNew?S.heroNew.prev:(S.data.hero?resolveSrc(S.data.hero):'./assets-nitrokart/img/hero-dia.jpg'); el.style.backgroundImage='url("'+u+'")'; }
function drawList(){
  var box=$('#gList',adm); box.textContent='';
  S.data.gallery.forEach(function(it,i){
    var row=document.createElement('div'); row.className='gi';
    var im=document.createElement('img'); im.alt=''; im.src=it._prev||resolveSrc(it.src); row.appendChild(im);
    var ip=document.createElement('input'); ip.type='text'; ip.placeholder='Descripción (opcional)'; ip.value=it.caption||''; ip.maxLength=80; ip.setAttribute('aria-label','Descripción de la foto '+(i+1)); ip.addEventListener('input',function(){ it.caption=ip.value; }); row.appendChild(ip);
    var mv=document.createElement('div'); mv.className='mv';
    [['↑',-1,'Subir'],['↓',1,'Bajar'],['✕',0,'Quitar']].forEach(function(b){
      var bt=document.createElement('button'); bt.type='button'; bt.textContent=b[0]; bt.setAttribute('aria-label',b[2]+' foto '+(i+1));
      bt.addEventListener('click',function(){
        var g=S.data.gallery;
        if(b[1]===0){ g.splice(i,1); } else { var j=i+b[1]; if(j<0||j>=g.length) return; var t=g[i]; g[i]=g[j]; g[j]=t; }
        drawList();
      }); mv.appendChild(bt);
    }); row.appendChild(mv); box.appendChild(row);
  });
  if(!S.data.gallery.length){ var e=document.createElement('p'); e.className='sm'; e.textContent='No hay fotos. Agrega algunas.'; box.appendChild(e); }
}
async function putFile(path,b64,message,sha){
  var body={message:message,content:b64,branch:S.branch}; if(sha) body.sha=sha;
  var r=await gh('/contents/'+path.split('/').map(encodeURIComponent).join('/'),{method:'PUT',body:JSON.stringify(body)});
  if(!r.ok){ var t=''; try{t=(await r.json()).message;}catch(e){} var er=new Error(t||('HTTP '+r.status)); er.status=r.status; throw er; }
  return r.json();
}
async function publish(){
  var btn=$('#aPub',adm); btn.disabled=true;
  try{
    var d=S.data;
    var pr={gokart:+$('#pG',adm).value,buggy1:+$('#pB1',adm).value,buggy2:+$('#pB2',adm).value};
    for(var k in pr){ if(!isFinite(pr[k])||pr[k]<=0){ throw new Error('Revisa los precios: deben ser números mayores a cero.'); } }
    var wa=[$('#w1',adm).value,$('#w2',adm).value].map(function(x){return x.replace(/\D/g,'');}).filter(Boolean);
    if(!wa.length||wa.some(function(x){return x.length<10||x.length>15;})) throw new Error('Revisa los números de WhatsApp (con 57 al inicio, ej. 573165694557).');
    d.prices=pr; d.whatsapp=wa;
    var ts=Date.now();
    if(S.heroNew){ msg('Subiendo foto de portada…','in'); var hp='photos/portada-'+ts+'.jpg'; await putFile(hp,S.heroNew.b64,'Foto de portada'); d.hero=hp; delete S.heroNew; }
    for(var i=0;i<d.gallery.length;i++){
      var it=d.gallery[i];
      if(it._pend){ msg('Subiendo foto '+(i+1)+' de '+d.gallery.length+'…','in'); var p='photos/'+ts+'-'+i+'.jpg'; await putFile(p,it._pend,'Nueva foto de galería'); it.src=p; delete it._pend; }
    }
    msg('Guardando…','in');
    var out={version:1,prices:d.prices,whatsapp:d.whatsapp,hero:d.hero||'',gallery:d.gallery.map(function(g){return {src:g.src,caption:g.caption||''};})};
    var payload=b64utf8(JSON.stringify(out,null,2)+'\n');
    var res;
    try{ res=await putFile('content.json',payload,'Actualizar contenido',S.sha); }
    catch(e){ if(e.status===409||e.status===422){ var c=await gh('/contents/content.json?ref='+encodeURIComponent(S.branch)); if(c.ok){ S.sha=(await c.json()).sha; res=await putFile('content.json',payload,'Actualizar contenido',S.sha); } else throw e; } else throw e; }
    S.sha=res.content.sha;
    var live=sanitize(out); live.gallery.forEach(function(g,i){ if(d.gallery[i]&&d.gallery[i]._prev) g._prev=d.gallery[i]._prev; }); apply(live);
    msg('¡Listo! Publicado. En la página ya se ve en este dispositivo; en los demás puede tardar unos 5 minutos.','ok');
  }catch(e){
    var m=e&&e.message?e.message:'Error desconocido';
    if(e&&e.status===401||e&&e.status===403) m='El token no tiene permiso para guardar. Revisa que sea "Contents: Read and write".';
    msg('No se pudo publicar: '+m,'er');
  }
  btn.disabled=false;
}
})();
