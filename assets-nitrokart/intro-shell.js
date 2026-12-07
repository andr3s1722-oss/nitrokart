/* Arma la intro de inmediato (antes del 3D) y controla los tiempos. Variante: window.NK_INTRO_V (1-4). */
(function(){
  var V = window.NK_INTRO_V || 1, FORCE = window.NK_INTRO_FORCE;
  try{ if(!FORCE && sessionStorage.getItem('nkIntro')) return; }catch(e){}
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var W=1200,H=800, seed=7; function rnd(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  function ridge(base,amp,n){ var p='M0,'+H+' L0,'+base; for(var i=1;i<=n;i++){ var x=i*W/n, y=base-amp*(.35+rnd()*.65)*(i%2?1:.45); p+=' L'+(x-W/n/2+rnd()*30).toFixed(0)+','+y.toFixed(0)+' L'+x.toFixed(0)+','+(base-amp*.25*rnd()).toFixed(0); } return p+' L'+W+','+H+' Z'; }
  var pal = {1:['#8a4318','#4a2410','#1d110a','#2a190e'],2:['#1a2440','#111a30','#080b14','#0b0d14']}[V];
  var mtn = pal ? '<svg class="nki-mtn" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMax slice">'+
    '<path class="far" fill="'+pal[0]+'" d="'+ridge(470,230,7)+'"/>'+
    '<path class="mid" fill="'+pal[1]+'" d="'+ridge(560,170,9)+'"/>'+
    '<path fill="'+pal[2]+'" d="'+ridge(640,90,12)+'"/>'+
    '<rect y="672" width="'+W+'" height="'+(H-672)+'" fill="'+pal[3]+'"/>'+
    '<rect y="690" width="'+W+'" height="26" fill="'+(V==1?'#5a3a22':'#161a24')+'" opacity=".9"/></svg>' : '';
  var stars=''; if(V==2){ for(var i=0;i<90;i++) stars+='<i style="position:absolute;left:'+(rnd()*100).toFixed(1)+'%;top:'+(rnd()*55).toFixed(1)+'%;width:'+(rnd()<.15?3:2)+'px;height:'+(rnd()<.15?3:2)+'px;border-radius:50%;background:#fff;opacity:'+(.3+rnd()*.7).toFixed(2)+'"></i>'; }
  var bg = V==1?'<div class="sun"></div>':V==2?'<div class="stars">'+stars+'</div><div class="moon"></div>':V==3?'<div class="photo"></div><div class="shade"></div><div class="road"></div>':'<div class="track"></div><div class="tag">AVENTURA ENTRE MONTAÑAS</div>';
  var logo = '<div class="nki-logo"><img src="./assets-nitrokart/img/logo-alpha.webp?v=2" alt="" decoding="sync"></div>' + (V==4?'<div class="nki-logo reveal"><img src="./assets-nitrokart/img/logo-alpha.webp?v=2" alt="" decoding="sync"></div>':'');
  var el=document.createElement('div'); el.className='nki v'+V; el.setAttribute('aria-hidden','true');
  el.innerHTML='<div class="nki-layer">'+bg+mtn+'</div><canvas></canvas>'+logo+'<button class="nki-skip" type="button">Saltar</button>';
  (document.body||document.documentElement).appendChild(el); document.body&&document.body.classList.add('nki-lock');
  var closed=false, t0=performance.now();
  function close(){ if(closed) return; closed=true; el.classList.add('out'); document.body.classList.remove('nki-lock'); try{sessionStorage.setItem('nkIntro','1');}catch(e){} setTimeout(function(){ el.remove(); if(api.onClose) api.onClose(); },700); }
  el.querySelector('.nki-skip').addEventListener('click',close);
  el.addEventListener('click',function(e){ if(e.target.closest('.nki-skip')) return; close(); });
  var api = window.__nkIntro = { el:el, t0:t0, variant:V, ground:{1:.89,2:.89,3:.9,4:.79}[V], canvas:el.querySelector('canvas'), closed:function(){return closed;},
    progress:function(p,sx){ el.style.setProperty('--sx',(sx*100).toFixed(1)+'%'); if(p>(V==4?.97:.55)&&!el.classList.contains('logo-in')) el.classList.add('logo-in'); },
    finished:function(){ setTimeout(close,V==4?900:700); }, close:close };
  requestAnimationFrame(function(){ el.classList.add('go'); });
  // Si el 3D no llega a tiempo: solo logo y cerrar
  if(window.NK_HOLD==null) setTimeout(function(){ if(!api.driving){ el.classList.add('logo-in'); el.style.setProperty('--sx','100%'); setTimeout(close,1400); } },2600);
  if(window.NK_HOLD==null) setTimeout(close,7000);
})();
