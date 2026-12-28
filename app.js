(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d'),wrap=document.querySelector('.canvas-wrap'),view3d=$('scene3d'),count=$('grain-count'),hint=$('scene-hint'),grains=[];
let W=1,H=1,dpr=1,last=0,acc=0,mode='2d',THREE=null,renderer=null,scene=null,camera=null,meshes=[];
const MAX=2000,DT=1/120,G=1250,rand=(a,b)=>a+Math.random()*(b-a);
function resize(){const r=wrap.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(renderer){renderer.setSize(view3d.clientWidth,view3d.clientHeight,false);camera.aspect=view3d.clientWidth/Math.max(1,view3d.clientHeight);camera.updateProjectionMatrix()}}
new ResizeObserver(resize).observe(wrap);resize();
function updateCount(){count.textContent=String(grains.length);hint.classList.toggle('hidden',grains.length>0)}
function spawnHeight(){if(!grains.length)return 8;let top=Infinity;for(const p of grains){const e=grainShape(p);top=Math.min(top,p.y-e.ey)}return Math.min(8,top-34)}
function addGrain(){if(grains.length>=MAX)return;const len=rand(8,11);grains.push({x:W*.5+rand(-W*.035,W*.035),y:spawnHeight(),vx:rand(-24,24),vy:rand(0,24),a:rand(0,Math.PI*2),w:rand(-2.4,2.4),len,wid:len*.3});if(mode==='3d')addMesh();updateCount()}
function clearScene(){grains.length=0;meshes.forEach(m=>{scene?.remove(m);m.geometry.dispose();m.material.dispose()});meshes=[];updateCount()}
function grainShape(p){
 const radius=p.wid*.72,half=Math.max(0,p.len*.5-radius),c=Math.cos(p.a),sn=Math.sin(p.a);
 return {x1:p.x-c*half,y1:p.y-sn*half,x2:p.x+c*half,y2:p.y+sn*half,r:radius,ex:Math.abs(c)*half+radius,ey:Math.abs(sn)*half+radius};
}
function grainMass(p){return Math.max(.1,p.len*p.wid)}
function grainInertia(p){const m=grainMass(p);return Math.max(1,m*(p.len*p.len+4*p.wid*p.wid)/12)}
function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}
function closestSegments(a,b){
 const ux=a.x2-a.x1,uy=a.y2-a.y1,vx=b.x2-b.x1,vy=b.y2-b.y1,wx=a.x1-b.x1,wy=a.y1-b.y1;
 const A=ux*ux+uy*uy,C=vx*vx+vy*vy,B=ux*vx+uy*vy,D=ux*wx+uy*wy,E=vx*wx+vy*wy;
 let sc=0,tc=0;
 if(A<1e-8&&C<1e-8)return {ax:a.x1,ay:a.y1,bx:b.x1,by:b.y1,dx:b.x1-a.x1,dy:b.y1-a.y1};
 if(A<1e-8)tc=clamp(E/C,0,1);
 else if(C<1e-8)sc=clamp(-D/A,0,1);
 else{
  const den=A*C-B*B;
  sc=den>1e-8?clamp((B*E-C*D)/den,0,1):0;
  tc=clamp((B*sc+E)/C,0,1);
  sc=clamp((B*tc-D)/A,0,1);
 }
 const ax=a.x1+ux*sc,ay=a.y1+uy*sc,bx=b.x1+vx*tc,by=b.y1+vy*tc;
 return {ax,ay,bx,by,dx:bx-ax,dy:by-ay};
}
function solveContact(a,b,sa,sb){
 const q=closestSegments(sa,sb),dist=Math.hypot(q.dx,q.dy),overlap=sa.r+sb.r-dist;
 if(overlap<=.02)return;
 let nx,ny;
 if(dist>1e-7){nx=q.dx/dist;ny=q.dy/dist}
 else{const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>1e-7){nx=dx/d;ny=dy/d}else{nx=-Math.sin(a.a);ny=Math.cos(a.a)}}
 const invA=1/grainMass(a),invB=1/grainMass(b),invSum=invA+invB;
 const correction=Math.min(overlap*.72,3.5)/invSum*.82;
 a.x-=nx*correction*invA;a.y-=ny*correction*invA;
 b.x+=nx*correction*invB;b.y+=ny*correction*invB;
 const caX=q.ax+nx*sa.r,caY=q.ay+ny*sa.r,cbX=q.bx-nx*sb.r,cbY=q.by-ny*sb.r;
 const rx=(caX+cbX)*.5-a.x,ry=(caY+cbY)*.5-a.y,sx=(caX+cbX)*.5-b.x,sy=(caY+cbY)*.5-b.y;
 const vaX=a.vx-a.w*ry,vaY=a.vy+a.w*rx,vbX=b.vx-b.w*sy,vbY=b.vy+b.w*sx;
 const rvx=vbX-vaX,rvy=vbY-vaY,vn=rvx*nx+rvy*ny;
 if(vn>=0)return;
 const ia=1/grainInertia(a),ib=1/grainInertia(b),raN=rx*ny-ry*nx,rbN=sx*ny-sy*nx;
 const denom=invSum+raN*raN*ia+rbN*rbN*ib;
 const restitution=Math.abs(vn)>90?.12:.025;
 const j=-(1+restitution)*vn/denom,ix=j*nx,iy=j*ny;
 a.vx-=ix*invA;a.vy-=iy*invA;a.w-=(rx*iy-ry*ix)*ia;
 b.vx+=ix*invB;b.vy+=iy*invB;b.w+=(sx*iy-sy*ix)*ib;
 const tx=-ny,ty=nx,vatX=a.vx-a.w*ry,vatY=a.vy+a.w*rx,vbtX=b.vx-b.w*sy,vbtY=b.vy+b.w*sx;
 const vt=(vbtX-vatX)*tx+(vbtY-vatY)*ty,raT=rx*ty-ry*tx,rbT=sx*ty-sy*tx;
 const td=invSum+raT*raT*ia+rbT*rbT*ib;
 let jt=td>1e-9?-vt/td:0;
 jt=clamp(jt,-j*.34,j*.34);
 const tix=jt*tx,tiy=jt*ty;
 a.vx-=tix*invA;a.vy-=tiy*invA;a.w-=(rx*tiy-ry*tix)*ia;
 b.vx+=tix*invB;b.vy+=tiy*invB;b.w+=(sx*tiy-sy*tix)*ib;
}
function solve(dt){
 for(const p of grains){
  p.vy+=G*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt;
  const air=Math.exp(-.018*dt);p.vx*=air;p.vy*=air;p.w*=Math.exp(-.055*dt);
 }
 const cellSize=26,passes=6;
 for(let pass=0;pass<passes;pass++){
  const grid=new Map(),shapes=grains.map(grainShape);
  for(let i=0;i<grains.length;i++){
   const p=grains[i],key=Math.floor(p.x/cellSize)+','+Math.floor(p.y/cellSize);
   let bucket=grid.get(key);if(!bucket){bucket=[];grid.set(key,bucket)}bucket.push(i);
  }
  for(let i=0;i<grains.length;i++){
   const a=grains[i],gx=Math.floor(a.x/cellSize),gy=Math.floor(a.y/cellSize),sa=shapes[i];
   for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){
    const bucket=grid.get((gx+ox)+','+(gy+oy));if(!bucket)continue;
    for(const j of bucket){if(j<=i)continue;const b=grains[j],sb=shapes[j];
     if(Math.abs(a.x-b.x)>sa.ex+sb.ex||Math.abs(a.y-b.y)>sa.ey+sb.ey)continue;
     solveContact(a,b,sa,sb);
    }
   }
  }
  for(const p of grains){
   const sh=grainShape(p),left=sh.ex,right=W-sh.ex,floor=H-12;
   if(p.x<left){p.x=left;if(p.vx<0)p.vx=-p.vx*.08;p.vy*=.995;p.w*=.98}
   if(p.x>right){p.x=right;if(p.vx>0)p.vx=-p.vx*.08;p.vy*=.995;p.w*=.98}
   if(p.y+sh.ey>floor){
    p.y=floor-sh.ey;
    if(p.vy>0){const impact=p.vy;p.vy=impact>85?-impact*.10:0;p.vx*=impact>85?.91:.985;p.w*=.96}
   }
  }
 }
}
function draw(){
 ctx.clearRect(0,0,W,H);
 const floor=H-12;
 let top=floor;
 for(const p of grains){const sh=grainShape(p);top=Math.min(top,p.y-sh.ey)}
 const scale=Math.min(1,(H-34)/Math.max(H-34,floor-top+24));
 ctx.save();
 ctx.translate(W*.5,floor);ctx.scale(scale,scale);ctx.translate(-W*.5,-floor);
 ctx.fillStyle='#b58a4d';ctx.fillRect(0,H-12,W,2);ctx.fillStyle='#80603a';ctx.fillRect(0,H-10,W,10);
 for(const p of grains){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);const g=ctx.createLinearGradient(0,-p.wid,0,p.wid);g.addColorStop(0,'#fff0c5');g.addColorStop(.45,'#ead49c');g.addColorStop(1,'#a77e45');ctx.beginPath();ctx.ellipse(0,0,p.len*.5,p.wid,0,0,Math.PI*2);ctx.fillStyle=g;ctx.shadowColor='#0008';ctx.shadowBlur=2;ctx.fill();ctx.restore()}
 ctx.restore();
}
async function init3d(){if(renderer)return;THREE=await import('https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js');renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));view3d.appendChild(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,5,10);camera.lookAt(0,-1,0);scene.add(new THREE.HemisphereLight(0xffe6bd,0x4b3822,2));const light=new THREE.DirectionalLight(0xffe2b4,3);light.position.set(-4,8,5);scene.add(light);const floor=new THREE.Mesh(new THREE.BoxGeometry(11,.3,7),new THREE.MeshStandardMaterial({color:0x4c3922}));floor.position.y=-2.6;scene.add(floor);renderer.setSize(view3d.clientWidth,view3d.clientHeight,false);camera.aspect=view3d.clientWidth/Math.max(1,view3d.clientHeight);camera.updateProjectionMatrix()}
function addMesh(){if(!THREE||!scene)return;const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),new THREE.MeshStandardMaterial({color:0xe2c17e,roughness:.7}));m.scale.set(.35,.1,.12);m.position.set(rand(-2,2),2,rand(-1,1));scene.add(m);meshes.push(m)}
async function setMode(next){if(next===mode)return;if(next==='3d'){try{await init3d();mode='3d';view3d.hidden=false;canvas.style.display='none';for(let i=meshes.length;i<grains.length;i++)addMesh()}catch(e){console.error('3D initialization failed',e);mode='2d';view3d.hidden=true;canvas.style.display='block';return}}else{mode='2d';view3d.hidden=true;canvas.style.display='block'}$('mode-2d').classList.toggle('active',mode==='2d');$('mode-3d').classList.toggle('active',mode==='3d');$('mode-2d').setAttribute('aria-pressed',String(mode==='2d'));$('mode-3d').setAttribute('aria-pressed',String(mode==='3d'))}
function frame(t){if(!last)last=t;const elapsed=Math.min((t-last)/1000,.05);last=t;if(mode==='2d'){acc+=elapsed;let n=0;while(acc>=DT&&n<8){solve(DT);acc-=DT;n++}draw()}else if(renderer&&THREE){for(const m of meshes){m.position.y-=9.8/60/60;if(m.position.y< -2.35){m.position.y=-2.35;m.position.x*=.998}}renderer.render(scene,camera)}requestAnimationFrame(frame)}
$('throw-grain').addEventListener('click',addGrain);$('clear-scene').addEventListener('click',clearScene);$('mode-2d').addEventListener('click',()=>setMode('2d'));$('mode-3d').addEventListener('click',()=>setMode('3d'));
canvas.addEventListener('pointerdown',e=>{if(grains.length>=MAX)return;const r=canvas.getBoundingClientRect(),floor=H-12;let top=floor;for(const p of grains){const sh=grainShape(p);top=Math.min(top,p.y-sh.ey)}const scale=Math.min(1,(H-34)/Math.max(H-34,floor-top+24));const x=(e.clientX-r.left-W*.5)/scale+W*.5,y=(e.clientY-r.top-floor)/scale+floor,len=rand(8,11);grains.push({x,y,vx:rand(-20,20),vy:rand(0,25),a:rand(0,6.28),w:rand(-2,2),len,wid:len*.3});updateCount()});
updateCount();requestAnimationFrame(frame);
})();