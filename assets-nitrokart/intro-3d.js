/* Buggy 3D que cruza la montaña en la intro: ruedas que giran, baches, suspensión, sombra y polvo */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const I = window.__nkIntro;
if (I && !I.closed()) run();

/* El modelo viene en una sola pieza: separo las 4 ruedas para poder girarlas.
   Medidas en coordenadas del modelo (largo en Z de -1 a 1, frente hacia +Z). */
const WHEELS = { r: 0.29, cy: -0.455, xIn: 0.56, z: [0.565, -0.735] };
function splitWheels(mesh){
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const names = Object.keys(src.attributes), P = src.attributes.position, n = P.count / 3;
  const groups = { body: [] }; const axles = [];
  for (const z of WHEELS.z) for (const s of [1, -1]) { const k = 'w' + axles.length; groups[k] = []; axles.push({ k, z, s }); }
  for (let t = 0; t < n; t++) {
    let hit = null;
    for (const a of axles) {
      let ok = true;
      for (let v = 0; v < 3 && ok; v++) {
        const i = t*3+v, x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        if (x*a.s < WHEELS.xIn || Math.hypot(y - WHEELS.cy, z - a.z) > WHEELS.r) ok = false;
      }
      if (ok) { hit = a.k; break; }
    }
    groups[hit || 'body'].push(t);
  }
  const build = (tris, off) => {
    const g = new THREE.BufferGeometry();
    for (const nm of names) {
      const A = src.attributes[nm], sz = A.itemSize, arr = new A.array.constructor(tris.length*3*sz);
      tris.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < sz; c++) arr[(j*3+v)*sz+c] = A.array[(t*3+v)*sz+c]; });
      g.setAttribute(nm, new THREE.BufferAttribute(arr, sz, A.normalized));
    }
    if (off) g.translate(-off.x, -off.y, -off.z);
    return g;
  };
  const parent = mesh.parent, body = new THREE.Mesh(build(groups.body), mesh.material);
  body.position.copy(mesh.position); body.quaternion.copy(mesh.quaternion); body.scale.copy(mesh.scale);
  parent.add(body); const wheels = [];
  for (const a of axles) {
    if (groups[a.k].length < 30) continue;
    const c = new THREE.Vector3(0, WHEELS.cy, a.z), w = new THREE.Mesh(build(groups[a.k], c), mesh.material);
    const pivot = new THREE.Group(); pivot.position.copy(mesh.position); pivot.quaternion.copy(mesh.quaternion); pivot.scale.copy(mesh.scale);
    w.position.copy(c); pivot.add(w); parent.add(pivot); wheels.push(w);
  }
  parent.remove(mesh);
  return wheels;
}

function softTex(){ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'); const g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.5,'rgba(255,255,255,.45)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(cv); }

async function run(){
  const V=I.variant, cv=I.canvas, YAW=window.NK_YAW??Math.PI/2;
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true}); R.setPixelRatio(Math.min(devicePixelRatio,2));
  R.outputColorSpace=THREE.SRGBColorSpace; R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=V==2?1.15:1.7;
  const S=new THREE.Scene(), C=new THREE.PerspectiveCamera(30,1,.1,100); C.position.set(0,0,12);
  S.add(new THREE.HemisphereLight(V==2?0x8aa0d0:0xfff1dd, V==2?0x101020:0x5a3a22, V==2?.9:1.7));
  const key=new THREE.DirectionalLight(V==1?0xffc27a:V==2?0x9fb4ff:0xffffff, V==2?1.2:2.6); key.position.set(2,4,8); S.add(key);
  const rim=new THREE.DirectionalLight(V==1?0xff8a3a:0xffffff,1.6); rim.position.set(-5,2,-4); S.add(rim);
  let vw=1,vh=1;
  const size=()=>{ const w=innerWidth,h=innerHeight; R.setSize(w,h,false); C.aspect=w/h; C.updateProjectionMatrix(); vh=2*12*Math.tan(THREE.MathUtils.degToRad(15)); vw=vh*C.aspect; };
  size(); addEventListener('resize',size);
  const gl = await new Promise((ok,ko)=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('./assets-nitrokart/models/buggy.glb',ok,undefined,ko)).catch(()=>null);
  if(!gl||I.closed()) return;
  let mesh; gl.scene.traverse(o=>{ if(o.isMesh){ mesh=o; o.material.metalness=.05; o.material.roughness=.55; o.material.needsUpdate=true; }});
  gl.scene.updateMatrixWorld(true);
  let wheels=[]; try{ wheels=splitWheels(mesh); }catch(e){ wheels=[]; }
  const model=gl.scene; const box=new THREE.Box3().setFromObject(model), s=box.getSize(new THREE.Vector3()), c=box.getCenter(new THREE.Vector3());
  model.position.sub(c); const len=Math.max(s.x,s.z);
  const inner=new THREE.Group(); inner.add(model); inner.rotation.y=YAW;          // frente hacia +X
  const body=new THREE.Group(); body.add(inner);                                   // aquí van baches e inclinación
  const car=new THREE.Group(); car.add(body); S.add(car);
  const mobile=innerWidth<innerHeight; const L=vw*(mobile?.52:.24); const k=L/len; inner.scale.setScalar(k);
  const hh=s.y*k; car.rotation.y=-.42; car.rotation.x=.1;
  const groundY=vh/2-I.ground*vh;                                                  // línea del suelo en pantalla
  const wheelR=WHEELS.r*L/2, base=(WHEELS.z[0]-WHEELS.z[1])*L/2;
  // terreno con baches suaves
  const amp=hh*.05, bump=x=>amp*(Math.sin(x*2.1/L)+.55*Math.sin(x*5.3/L+1.3)+.25*Math.sin(x*11.7/L+.4));
  // sombra
  const tex=softTex();
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,color:0x000000,transparent:true,opacity:.55,depthWrite:false}));
  shadow.scale.set(L*1.25,hh*.22,1); S.add(shadow);
  // polvo: partículas con tamaño y transparencia propios
  const N=220, pos=new Float32Array(N*3), life=new Float32Array(N), sz=new Float32Array(N), vel=[];
  for(let i=0;i<N;i++){ vel.push(new THREE.Vector3()); pos[i*3+1]=-999; }
  const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(pos,3)); pg.setAttribute('aLife',new THREE.BufferAttribute(life,1)); pg.setAttribute('aSize',new THREE.BufferAttribute(sz,1));
  const dustCol=new THREE.Color(V==2?0x7d8597:V==4?0xf07a1e:0xc89668);
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTex:{value:tex},uCol:{value:dustCol},uScale:{value:innerHeight}},
    vertexShader:'attribute float aLife;attribute float aSize;varying float vL;uniform float uScale;void main(){vL=aLife;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*(1.+(1.-aLife)*2.2)*uScale/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D uTex;uniform vec3 uCol;varying float vL;void main(){vec4 t=texture2D(uTex,gl_PointCoord);gl_FragColor=vec4(uCol,t.a*vL*.75);}'});
  S.add(new THREE.Points(pg,pm));
  let pi=0;
  const spawn=(x,y,n,spd)=>{ for(let j=0;j<n;j++){ const i=pi++%N; life[i]=1; sz[i]=L*(.07+Math.random()*.08);
    pos[i*3]=x+(Math.random()-.5)*wheelR; pos[i*3+1]=y+Math.random()*wheelR*.3; pos[i*3+2]=(Math.random()-.5)*L*.35;
    vel[i].set(-(.25+Math.random()*.6)*spd, (.15+Math.random()*.5)*spd*.45, (Math.random()-.5)*spd*.3); } };
  // recorrido: entra ya en movimiento y cruza a velocidad casi constante
  const wait=(I.t0||0)+850-performance.now(); if(wait>0) await new Promise(r=>setTimeout(r,wait)); if(I.closed()) return;
  const D=3000, x0=-vw/2-L*.6, x1=vw/2+L*.9; I.driving=true; I.driveAt=performance.now();
  let t0=performance.now(), last=t0, done=false, prevX=x0, spin=0, vy=0, off=0;
  function frame(now){
    if(I.closed()){ R.dispose(); return; }
    const dt=Math.min(.05,(now-last)/1000); last=now;
    const p=window.NK_HOLD!=null?window.NK_HOLD:Math.min(1,(now-t0)/D);
    const e=p-.06*Math.sin(p*Math.PI*2)/(Math.PI*2);                               // leve aceleración/frenado
    const x=x0+(x1-x0)*e, dx=x-prevX; prevX=x;
    // suspensión: el cuerpo sigue el terreno con un resorte
    const xf=x+base/2, xr=x-base/2, gf=bump(xf), gr=bump(xr), target=(gf+gr)/2;
    vy+=((target-off)*180 - vy*14)*dt; off+=vy*dt;
    const vib=Math.sin(now/26)*hh*.004+Math.sin(now/41)*hh*.003;                   // motor
    car.position.set(x, groundY+wheelR*0+hh/2+off+vib, 0);
    body.rotation.z=Math.atan2(gf-gr,base)+(target-off)*1.5/L;                    // cabeceo en los baches
    body.rotation.x=Math.sin(now/300)*.012;
    spin+=dx/wheelR; for(const w of wheels) w.rotation.x=spin;
    shadow.position.set(x+L*.04, groundY+hh*.03, -L*.2); shadow.material.opacity=.5-(off-target)*2/hh;
    const spd=Math.abs(dx)/Math.max(dt,.001)*.02;
    spawn(xr-wheelR*.6, groundY+hh*.02, 3, spd); if(Math.random()<.5) spawn(xf-wheelR*.6, groundY+hh*.02, 1, spd*.7);
    for(let i=0;i<N;i++){ if(life[i]<=0){ pos[i*3+1]=-999; continue; } life[i]-=dt*1.1; pos[i*3]+=vel[i].x*dt*60; pos[i*3+1]+=vel[i].y*dt*60; pos[i*3+2]+=vel[i].z*dt*60; vel[i].multiplyScalar(.97); if(life[i]<0) life[i]=0; }
    pg.attributes.position.needsUpdate=true; pg.attributes.aLife.needsUpdate=true; pg.attributes.aSize.needsUpdate=true;
    R.render(S,C);
    const sx=new THREE.Vector3(x,0,0).project(C).x*.5+.5; I.progress(p,Math.max(0,Math.min(1,sx)));
    if(p>=1&&!done&&window.NK_HOLD==null){ done=true; I.finished(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
