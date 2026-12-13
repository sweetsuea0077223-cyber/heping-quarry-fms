import * as T from 'three';
import {V,grp,mesh,sign,glow,box,bar} from './world.js';
import {smooth,clamp} from './sim/fmsEngine.js';

const iron='#344651',orange='#eca022',pale='#d6dad2',dark='#182632',amber=glow('#ffb540');
const rock=new T.DodecahedronGeometry(1,0);
const frac=x=>x-Math.floor(x),rand=i=>frac(Math.sin(i*127.1+311.7)*43758.5453);
function instance(parent,geo,material,n){
 const obj=new T.InstancedMesh(geo,material,n),tmp=new T.Object3D();
 obj.frustumCulled=false;parent.add(obj);
 return (count,fn)=>{obj.count=count;for(let k=0;k<count;k++){
  tmp.rotation.set(k*4.8,k*.7,k*.317);tmp.scale.setScalar(1);tmp.position.set(0,0,0);
  fn(tmp,k);tmp.updateMatrix();obj.setMatrixAt(k,tmp.matrix)
 }obj.instanceMatrix.needsUpdate=true;return obj}
}
function pile(parent,x,y,z,r,h,seed){
 const p=grp(parent,x,y,z),g=new T.CylinderGeometry(.09*r,r,h,24,9, false),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const X=a.getX(i),Z=a.getZ(i),H=a.getY(i),noise=Math.sin(X*7+Z*5+seed)*.041+Math.sin(Z*3-X*4)*.1;
  a.setXYZ(i,X*(1+noise),H+h*.5+noise*.22,Z*(1+noise))
 }
 g.computeVertexNormals();mesh(p,g,new T.MeshStandardMaterial({color:'#af9572',flatShading:true}));
 let fill=instance(p,rock,new T.MeshStandardMaterial({flatShading:true}),310);
 const chunks=fill(310,(o,i)=>{
  let d=Math.sqrt(rand(i+seed))*1.18,b=rand(i+52)*Math.PI*2,w=r*(.018+rand(i+7)*.092);
  o.position.set(Math.sin(b)*r*d,Math.max(.01,h*(1-d*.95)),Math.cos(b)*r*d);o.scale.set(w,w*.75,w*1.15)
 });
 for(let i=0;i<310;i++)chunks.setColorAt(i,new T.Color(['#aa8e70','#90785e','#c5ad8e','#ddd1bd','#80796e'][i%5]));
 return p
}
function clouds(parent,n){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;let g=canvas.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
 grad.addColorStop(0,'rgba(255,255,255,.86)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
 const a=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(3*n),3);a.setAttribute('position',pts);
 const m=new T.PointsMaterial({map:new T.CanvasTexture(canvas),color:'#ecd9b7',size:1.1,transparent:true,depthWrite:false,opacity:.32});
 const c=new T.Points(a,m);c.frustumCulled=false;parent.add(c);
 return (t,pos,power=1,s=.72)=>{
  c.visible=power>.02;if(!c.visible)return;
  c.position.copy(pos);m.opacity=.28*power;m.size=s;
  for(let i=0;i<n;i++){let a=frac(i*.381+t*.9);pts.setXYZ(i,(rand(i)-.4)*a*s,a*s*.54,(rand(i+45)-.5)*s)}
  pts.needsUpdate=true
 }
}
function link(scene){
 const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(3*41),3);g.setAttribute('position',a);
 let line=new T.Line(g,new T.LineDashedMaterial({color:'#ffbc36',dashSize:.52,gapSize:.22,transparent:true,opacity:.86}));line.frustumCulled=false;scene.add(line);
 const pkt=mesh(scene,rock,amber);pkt.scale.setScalar(.11);
 return (pos,t)=>{const start=V(-2,4.62,15);function at(u){const q=start.clone().lerp(pos,u);q.y+=6*Math.sin(u*Math.PI);return q}
  for(let i=0;i<=40;i++)a.setXYZ(i,...at(i/40));a.needsUpdate=true;line.computeLineDistances();pkt.position.copy(at(frac(t*.62)))}
}
function loaders(scene,yard,source,pin,material){
 return [-1,1].map((side,i)=>{
  let id='WL-0'+(i+1),rig=grp(scene),wl=source.clone();rig.add(wl);rig.scale.setScalar(4);
  const label=pin(id),arm=wl.getObjectByName('arm'),bucket=wl.getObjectByName('bucket');
  arm.add(bucket);bucket.position.set(.34,0,0);
  for(let j of [-1,1]){
   sign(wl,id,.077,.019,-.18,.17,j*.091).rotation.y=j<0?Math.PI:0;
   box(wl,dark,.008,.318,j*.042,.029,.026,.038);
   box(wl,glow('#74e5ff'),.024,.318,j*.042,.004,.014,.018)
  }
  bar(wl,dark,V(-.09,.31,-.066),V(-.09,.391,-.066),.0026);
  const cam=new T.PerspectiveCamera(78,1.78,.03,50);wl.add(cam);cam.position.set(.036,.315,0);cam.rotation.order='YXZ';cam.rotation.y=-Math.PI/2;cam.rotation.x=-.31;
  let dust=clouds(scene,26),arc=link(scene),wheels=Array.from({length:4},(_,k)=>wl.getObjectByName('wheel'+k));
  const rods=[-1,1].map(j=>bar(wl,'#c4d1da',V(),V(0,1,0),.007));
  const soil=instance(bucket,rock,material,68);
  const bank=pile(scene,yard.station.x-.52+side*4.82,4.18,yard.station.z+2.87,1.07,1.28,i*20+1);
  const api={rig,cam,label,bucket,task:'READY',update(f,c){
   let t=clamp((c?.work??0)-i*6.5,0,6.5),drive=smooth(.02,.95,t),reverse=smooth(1.34,2.76,t),advance=smooth(2.78,4.07,t),retreat=smooth(5.02,6.43,t);
   const x=2.18+.70*drive-2.88*reverse+2.18*retreat;
   const turn=smooth(1.65,2.82,t)-smooth(5.25,6.38,t);
   let yaw=side<0?Math.PI:0;
   rig.position.copy(yard.station).add(V(-.52+side*x,0,2.85-1.49*(advance-retreat)+.36*Math.sin(Math.PI*turn)));
   rig.rotation.y=yaw+side*turn*Math.PI/2;
   let lift=smooth(1.19,3.94,t)-smooth(5.42,6.48,t),bite=smooth(.6,1.31,t)-smooth(5.62,6.46,t);
   let tilt=smooth(4.02,4.52,t)-smooth(4.87,5.32,t);
   arm.rotation.z=(-21+65*lift)*Math.PI/180;bucket.rotation.z=(23*bite-79*tilt)*Math.PI/180-arm.rotation.z;
   let roll=.70*drive-3*reverse+1.49*advance-.32*retreat;
   wheels.forEach(o=>o.rotation.z=-roll/.26);
   rods.forEach((o,k)=>{let z=(k*2-1)*.041,a=V(.071,.082,z),b=V(.154,-.012,z).applyQuaternion(arm.quaternion).add(arm.position),u=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=u.length();o.quaternion.setFromUnitVectors(V(0,1,0),u.normalize())});
   let fill=smooth(.5,1.37,t)-smooth(4.23,5.01,t);
   bank.scale.y=1-.19*fill;
   soil(Math.round(68*fill),(o,k)=>{o.position.set(.024+.018*(k%5),-.01+.021*Math.floor(k/45),-.092+.023*(Math.floor(k/5)%9));o.scale.setScalar(.014)});
   api.task=f.emergency?'HOLD':t<=0||t>=6.5?'READY':t<1.36?'DIG':t<2.8?'REVERSE':t<4.19?'LIFT':t<5.02?'TIP':'CLEAR';
   label.textContent=id+' · VR 遙控鏟土 · '+api.task;
   arc(rig.position.clone().add(V(0,1.38,0)),f.clock+i*.5);
   dust(f.clock,bucket.localToWorld(V(.12,-.02,0)),t>.46&&t<1.44||api.task==='TIP'?1:.03,1.48)
  }};
  return api
 })
}

function teleop(scene,machines){
 const room=grp(scene,-4,1.85,14.45);
 const consoleMat=glow('#65daca'),glass=new T.MeshPhongMaterial({color:'#82e4ee',transparent:true,opacity:.095,depthWrite:false});
 box(room,dark,0,.03,0,6,.1,2.35);box(room,iron,0,.85,-1.15,6,1.62,.1);
 box(room,glass,0,.85,1.19,6,1.62,.025);
 for(let x of [-3,0,3])box(room,pale,x,.82,1.19,.07,1.68,.07);
 let light=new T.PointLight(0xffebc9,4,4);light.position.set(-.4,1.5,1);room.add(light);bar(room,iron,V(2,1.7,.55),V(2,2.77,.55),.045);box(room,amber,2,2.77,.55,.15,.14,.15);
 sign(room,'VR TELEOP CONTROL',4.6,.39,0,1.83,1.23,'#ffdb89','#102436');
 const feeds=[];
 for(let j=0;j<2;j++){
  let p=grp(room,-1.48+3*j,0,.12);p.rotation.y=.23;
  const target=new T.WebGLRenderTarget(384,216);feeds.push(target);
  let monitor=new T.MeshBasicMaterial({map:target.texture,side:T.DoubleSide});
  box(p,dark,-.4,.4,0,.51,.15,.5);box(p,dark,-.64,.72,0,.14,.74,.55);bar(p,iron,V(-.42,0,0),V(-.42,.4,0),.08);
  box(p,'#f19423',-.39,.75,0,.32,.55,.4);
  function ball(x,y,z,r,c){let a=mesh(p,rock,c,x,y,z);a.scale.setScalar(r)}
  ball(-.33,1.17,0,.183,'#c28d6a');ball(-.34,1.287,0,.17,orange);
  box(p,dark,-.24,1.19,0,.32,.152,.395);box(p,consoleMat,-.074,1.19,0,.018,.089,.321);
  for(let s of [-1,1]){
   let q=V(.075,.849,s*.255);
   bar(p,iron,V(-.38,.53,s*.145),V(.08,.39,s*.17),.093);bar(p,iron,V(.08,.39,s*.17),V(.2,.115,s*.17),.077);
   box(p,dark,-.184,.64,s*.265,.72,.08,.108);bar(p,dark,V(.105,.64,s*.255),q,.035);
   bar(p,orange,V(-.39,.92,s*.222),V(-.211,.727,s*.237),.077);bar(p,iron,V(-.211,.727,s*.237),q,.061);ball(...q,.07,'#edb886')
  }
  for(let k=-1;k<=1;k++){
   let screen=grp(p,.74-.12*Math.abs(k),1,.53*k);screen.rotation.y=-Math.PI/2-k*.42;
   box(screen,iron,0,0,0,.595,.396,.045);mesh(screen,new T.PlaneGeometry(.557,.35),monitor,0,0,.026)
  }
  sign(p,'0'+(j+1)+'   /   HMD',.88,.175,.09,.169,.846);
 }
 let timer=-1;
 return (r,time)=>{
  if(time-timer<.125)return;timer=time;
  room.visible=false;
  for(let i=0;i<2;i++){r.setRenderTarget(feeds[i]);r.render(scene,machines[i].cam)}
  r.setRenderTarget(null);room.visible=true
 }
}


export function operations(scene,yard,wl,tractor,pin,ore){
 const machines=loaders(scene,yard,wl,pin,ore),feed=teleop(scene,machines);
 const truck=grp(scene),cab=grp(truck);cab.add(tractor);cab.scale.setScalar(.44);
 const label=pin('R560-01');
 const wheels=Array.from({length:4},(_,i)=>tractor.getObjectByName('Wheel'+i));
 let axles=[];
 for(let side of [-1,1]){
  let pair=wheels[side+2].clone();pair.position.x+=1.23;tractor.add(pair);wheels.push(pair);
  for(let x of [1.45,5.15,6.38]){
   let hub=grp(cab,x,.51,side*1.233);axles.push(hub);
   bar(hub,iron,V(0,0,-.04),V(0,0,.04),.365);
   bar(hub,pale,V(0,0,-.055),V(0,0,.055),.234);
   for(let k=0;k<8;k++)box(hub,dark,.16*Math.cos(k*Math.PI/4),.16*Math.sin(k*Math.PI/4),side*.056,.054,.054,.035)
  }
  box(cab,iron,5.47,1.64,side*1.19,4.77,1.28,.11);
  for(let i=0;i<7;i++)box(cab,'#85929a',3.21+i*.74,1.65,side*1.28,.11,1.29,.12);
  box(cab,orange,5.47,2.33,side*1.2,4.94,.105,.18);
  sign(cab,'R 560',.82,.219,1.3,1.51,side*1.305).rotation.y=side>0?0:Math.PI;
  box(cab,glow('#fffad2'),.055,.81,side*.965,.023,.19,.4)
 }
 sign(cab,'SCANIA',1.12,.22,.045,1.61,0).rotation.y=-Math.PI/2;
 box(cab,dark,5.21,.78,0,5.46,.42,1.45);
 box(cab,iron,5.49,1.08,0,4.8,.18,2.42);
 for(let x of [3.15,7.81])box(cab,iron,x,1.72,0,.14,1.24,2.39);
 let gravel=instance(cab,rock,ore,252),stream=instance(scene,rock,ore,48);
 const deck=grp(scene,0,0,14.53),asphalt='#545962';
 box(deck,asphalt,10.42,.014,0,20.9,.1,2.54);
 for(let d of [-1,1])box(deck,pale,10.42,.07,d*1.065,20.87,.016,.045);
 // Westbound road: the truck only materializes inside the east portal.
 for(let x of [5,8.14,14.87,16.16]){
  box(deck,pale,x,.081,0,.7,.017,.072);
  for(let m of [-1,1])box(deck,pale,x-.21,.081,m*.1,.354,.017,.062).rotation.y=-m*.62
 }
 for(let k=0;k<19;k++)box(deck,k%2?orange:dark,4.46+k*.67,.132,1.194,.665,.16,.115);
 for(const [title,x] of [['OUT',6.53],['IN',15.53]]){
  sign(deck,title,1.19,.49,x,.097,.53).rotation.x=-Math.PI/2;
 }
 box(deck,orange,10.39,.078,0,.114,.02,1.96);
 sign(deck,'STOP',1.13,.44,9.63,.09,0).rotation.x=-Math.PI/2;
 const lamp=mesh(deck,rock,glow('#42ffa4'),10,1.81,-.98);lamp.scale.setScalar(.135);
 box(deck,iron,10,.88,-1,.08,1.7,.08);
 for(let x of [2.04,18.95]){
  box(deck,dark,x+(x<10?-2:2),1,0,.035,2.08,2.55);
  box(deck,iron,x,2.14,0,4.12,.19,2.95);
  for(let s of [-1,1])box(deck,'#867d70',x,1,s*1.37,4.12,2.08,.21);
  sign(deck,x<10?'OUT    /    01':'IN    /    02',2.57,.4,x,1.66,1.49);
  for(let k=0;k<10;k++)box(deck,k%2?dark:orange,x-1.8+k*.4,2.07,1.485,.4,.2,.078)
 }
 for(let d of [-1,1])for(let k of [-1,1])box(deck,iron,12.86+d*1.05,1.42,k*1.02,.107,2.86,.107);
 const hopper=mesh(deck,new T.CylinderGeometry(1.39,.26,1.28,4,1,true),new T.MeshStandardMaterial({color:'#c17338',side:T.DoubleSide}),12.86,2.46,0);
 hopper.rotation.y=Math.PI/4;
 box(deck,orange,12.86,3.08,0,2.16,.18,2.09);
 sign(deck,'EXPORT    /    R560',2.05,.37,12.86,2.91,1.11);
 const stock=pile(deck,12.86,3.12,0,.92,.81,9);
 pile(scene,19.91,0,11.78,.81,.92,42);
 pile(scene,-8.37,.44,5.46,1,1.11,21);
 const tail=clouds(scene,15),outlet=clouds(scene,15),mill=clouds(scene,14),tracks=Array.from({length:4},()=>clouds(scene,10));
 const update=(f,trucks,load,dump)=>{
  const a=f.haul,t=f.clock;
  machines.forEach(m=>m.update(f,load));truck.position.set(a.x,.067,14.53);
  lamp.material.color.set(a.phase==='OUTBOUND'?'#2aff98':'#ff4834');
  truck.visible=a.phase!=='RETURN'&&a.x>0&&a.x<17.36;
  label.hidden=!truck.visible||a.x<3.6||a.x>15.35;label.textContent='R560-01 · '+a.phase;
  for(let o of [...wheels,...axles])o.rotation.z=a.dist/.2244;
  let filling=a.phase==='LOADING';
  gravel(Math.round(252*a.fill),(o,k)=>{o.position.set(3.46+k%14*.31,1.28+.245*Math.floor(k/84)+.14*rand(k),-.91+(Math.floor(k/14)%6)*.36);o.scale.setScalar(.222)});
  stock.scale.y=.09+.91*Math.min(1,f.stock-(filling?a.fill:0));
  stream(filling?48:0,(o,k)=>{let u=frac(t*1.8+k*.14);o.position.set(12.86+(rand(k)-.5)*u,1.87-1.18*u*u,14.53+(rand(k+13)-.5)*.46);o.scale.setScalar(.072)});
  tail(t,V(a.x+3.4,.24,14.53),truck.visible&&!label.hidden&&['INBOUND','OUTBOUND'].includes(a.phase)?.58:0);
  outlet(t,V(12.86,1.13,14.53),filling?.87:0);
  mill(t,V(yard.hx,1.12,yard.hz),dump?1:.2,1.47);
  trucks.forEach(({root},i)=>tracks[i](t,root.localToWorld(V(-1.24,.13,0)),f.cars[i].speed*.14,1.22));
 };
 return {feed,machines,truck,update,labels:[...machines.map(m=>[m.rig,m.label,1.68]),[truck,label,1.8]]}
}
