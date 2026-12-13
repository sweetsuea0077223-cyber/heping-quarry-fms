import * as T from 'three';
import {V,grp,mesh,sign,glow,box,bar} from './world.js';
import {washX,gateX,smooth,clamp} from './sim/fmsEngine.js';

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
 grad.addColorStop(0,'rgba(255,255,255,.96)');grad.addColorStop(.42,'rgba(255,255,255,.48)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
 const a=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(3*n),3);a.setAttribute('position',pts);
 const m=new T.PointsMaterial({map:new T.CanvasTexture(canvas),color:'#efd1a1',size:1.1,transparent:true,depthWrite:false,opacity:.32});
 const c=new T.Points(a,m);c.frustumCulled=false;parent.add(c);
 return (t,pos,power=1,s=.72)=>{
  c.visible=power>.02;if(!c.visible)return;
  c.position.copy(pos);m.opacity=.58*power;m.size=s;
  for(let i=0;i<n;i++){let a=frac(i*.381+t*.9);pts.setXYZ(i,(rand(i)-.4)*a*s,a*s*.54,(rand(i+45)-.5)*s)}
  pts.needsUpdate=true
 }
}
function link(scene){
 const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(3*41),3);g.setAttribute('position',a);
 let line=new T.Line(g,new T.LineDashedMaterial({color:'#ffbc36',dashSize:.52,gapSize:.22,transparent:true,opacity:.86}));line.frustumCulled=false;scene.add(line);
 const pkt=mesh(scene,rock,amber);pkt.scale.setScalar(.11);
 return (pos,t)=>{const start=V(-2,5.09,15);function at(u){const q=start.clone().lerp(pos,u);q.y+=6*Math.sin(u*Math.PI);return q}
  for(let i=0;i<=40;i++)a.setXYZ(i,...at(i/40));a.needsUpdate=true;line.computeLineDistances();pkt.position.copy(at(frac(t*.62)))}
}
function loaders(scene,yard,source,pin,material,startId=0){
 const bank=pile(scene,yard.station.x-.52,4.18,yard.station.z+9.65,4.05,3.85,21);
 bank.scale.x=1.37;
 return [-1,1].map((side,i)=>{
  let id='WL-0'+(i+1+startId),rig=grp(scene),wl=source.clone();rig.add(wl);rig.scale.setScalar(4);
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
  const api={wheels,rig,cam,label,arm,bucket,task:'READY',update(f,c){
   const t=c?.work||0,u=t-.55*i,v=t-6*i;
   // Two mirrored quarter turns. Both dig at the same bank. Only one enters the truck bay.
   const dig=smooth(0,1.85,u)-smooth(2.36,4.18,u);
   const delivery=smooth(4.24,6.47,v)-smooth(7.68,9.95,v);
   const radius=1.7,arcLength=radius*Math.PI/2,travel=(2.1+arcLength)*delivery;
   const a=dig*Math.PI/2,b=Math.max(0,travel-2.1)/radius;
   const x=3.8-radius*Math.sin(a)-Math.min(2.1,travel)-radius*Math.sin(b);
   const z=3.1+radius*(Math.cos(b)-Math.cos(a));
   rig.position.copy(yard.station).add(V(-.52+side*x,0,z));
   rig.rotation.y=(side<0?0:-Math.PI)+side*(a-b);
   const lift=.22*(smooth(2,3.2,u)-smooth(8.1,9.55,v))+.78*(smooth(4.36,6.35,v)-smooth(8.05,9.88,v));
   const bite=smooth(1.64,2.45,u)-smooth(8.36,9.86,v);
   const tilt=smooth(6.35,6.92,v)-smooth(7.4,7.92,v);
   arm.rotation.z=(-21+65*lift)*Math.PI/180;bucket.rotation.z=(23*bite-79*tilt)*Math.PI/180-arm.rotation.z;
   wheels.forEach(o=>o.rotation.z=-(arcLength*dig+travel)/.26);
   const manual=startId===0&&i===0&&f.manualLoader;
   if(manual){
    rig.position.set(manual.x,4.2,manual.z);rig.rotation.y=manual.yaw;
    arm.rotation.z=manual.arm;bucket.rotation.z=manual.tilt-manual.arm;
    wheels.forEach(o=>o.rotation.z=-manual.travel/.26)
   }
   rods.forEach((o,k)=>{let z=(k*2-1)*.041,a=V(.071,.082,z),b=V(.154,-.012,z).applyQuaternion(arm.quaternion).add(arm.position),u=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=u.length();o.quaternion.setFromUnitVectors(V(0,1,0),u.normalize())});
   let fill=manual?manual.fill:smooth(1.56,2.32,u)-smooth(6.6,7.5,v);
   soil(Math.round(68*fill),(o,k)=>{o.position.set(.024+.018*(k%5),-.01+.021*Math.floor(k/45),-.092+.023*(Math.floor(k/5)%9));o.scale.setScalar(.014)});
   api.task=f.emergency?'HOLD':u<=0||v>=9.95?'READY':u<2.36?'DIG':u<4.18?'REVERSE':v<4.24?'WAIT':v<6.54?'LIFT':v<7.68?'TIP':'CLEAR';
   if(manual)api.task=manual.pour>0?'TIP':manual.dust>0?'DIG':'MANUAL';
   label.textContent=id+(document.documentElement.lang==='en'?' · VR TELEOP · ':' · VR 遙控鏟土 · ')+api.task;
   arc(rig.position.clone().add(V(0,1.38,0)),f.clock+i*.5);
   dust(f.clock,bucket.localToWorld(V(.056,.04,0)),(manual?manual.dust>0:u>1.08&&u<3.28)||api.task==='TIP'?(manual?.44:1):.01,manual?1.5:2.55)
  }};
  return api
 })
}

function teleop(scene,machines){
 const room=grp(scene,-4,2.32,14.45);
 const consoleMat=glow('#65daca'),glass=new T.MeshPhongMaterial({color:'#82e4ee',transparent:true,opacity:.095,depthWrite:false});
 box(room,dark,0,.03,0,6,.1,2.35);box(room,iron,0,.85,-1.15,6,1.62,.1);
 box(room,glass,0,.85,1.19,6,1.62,.025);
 for(let x of [-3,0,3])box(room,pale,x,.82,1.19,.07,1.68,.07);
 let light=new T.PointLight(0xffebc9,4,4);light.position.set(-.4,1.5,1);room.add(light);bar(room,iron,V(2,1.7,.55),V(2,2.77,.55),.045);box(room,amber,2,2.77,.55,.15,.14,.15);
 sign(room,'VR TELEOP CONTROL',4.6,.39,0,1.83,1.23,'#ffdb89','#102436');
 const feeds=[];
 for(let j=0;j<4;j++){
  let p=grp(room,-1.48+3*(j%2)-6*Math.floor(j/2),0,.12);p.rotation.y=.23;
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
  for(let i=0;i<4;i++){r.setRenderTarget(feeds[i]);r.render(scene,machines[i].cam)}
  r.setRenderTarget(null);room.visible=true
 }
}


export function operations(scene,yard,wl,tractor,pin,ore){
 const machines=[...loaders(scene,yard,wl,pin,ore),...loaders(scene,{station:V(-27,4.2,-25.52)},wl,pin,ore,2)],feed=teleop(scene,machines);
 const rigs=Array.from({length:4},(_,id)=>{
 const tractorModel=tractor.clone();
 const tractorRef=tractorModel;
 const truck=grp(scene),cab=grp(truck);cab.add(tractorRef);cab.scale.setScalar(.44);
 const label=pin('R560-01');
 const wheels=Array.from({length:4},(_,i)=>tractorRef.getObjectByName('Wheel'+i));
 let axles=[],panels=[],ribs=[],rails=[];
 for(let side of [-1,1]){
  let pair=wheels[side+2].clone();pair.position.x+=1.23;tractorRef.add(pair);wheels.push(pair);
  for(let x of [1.45,5.15,6.38]){
   let hub=grp(cab,x,.51,side*1.233);axles.push(hub);
   bar(hub,iron,V(0,0,-.04),V(0,0,.04),.365);
   bar(hub,pale,V(0,0,-.055),V(0,0,.055),.234);
   for(let k=0;k<8;k++)box(hub,dark,.16*Math.cos(k*Math.PI/4),.16*Math.sin(k*Math.PI/4),side*.056,.054,.054,.035)
  }
  panels.push(box(cab,iron,5.47,1.64,side*1.19,4.77,1.28,.11));
  for(let i=0;i<7;i++)ribs.push(box(cab,iron,3.21+i*.74,1.65,side*1.26,.055,1.29,.065));
  rails.push(box(cab,orange,5.47,2.33,side*1.2,4.94,.105,.18));
  sign(cab,'R 560',.82,.219,1.3,1.51,side*1.305).rotation.y=side>0?0:Math.PI;
  box(cab,glow('#fffad2'),.055,.81,side*.965,.023,.19,.4)
 }
 sign(cab,'SCANIA',1.12,.22,.045,1.61,0).rotation.y=-Math.PI/2;
 box(cab,dark,5.21,.78,0,5.46,.42,1.45);
 box(cab,iron,5.49,1.08,0,4.8,.18,2.42);
 for(let x of [3.15,7.81])box(cab,iron,x,1.72,0,.14,1.24,2.39);
 let gravel=instance(cab,rock,ore,252);
 return {truck,label,wheels:[...wheels,...axles],gravel,paint:coachwork(tractorRef,panels,ribs,rails)}
 });
 const stream=instance(scene,rock,ore,48);

 const deck=grp(scene,0,0,14.53),asphalt='#545962';
 box(deck,asphalt,-1,.014,0,71.98,.1,2.54);
 for(let d of [-1,1])box(deck,pale,-1,.07,d*1.065,71.98,.016,.045);
 // Westbound road: the truck only materializes inside the east portal.
 for(let x of [-31,-27,-23,-19,-14,-10,-5,-1.9,1.7,5.05,14.87,16.16]){
  box(deck,pale,x,.081,0,.7,.017,.072);
  for(let m of [-1,1])box(deck,pale,x-.21,.081,m*.1,.354,.017,.062).rotation.y=-m*.62
 }
 for(let x=-32;x< -7.3;x+=2.2){
  box(deck,iron,x,.23,1.19,.08,.43,.09);
  box(deck,orange,x,.42,1.19,.11,.105,.12)
 }
 box(deck,iron,-19.7,.3,1.19,24.6,.13,.076);
 for(let k=0;k<19;k++)box(deck,k%2?orange:dark,4.46+k*.67,.132,1.194,.665,.16,.115);
 for(const [title,x] of [['OUT',3.3],['IN',15.53]]){
  sign(deck,title,1.19,.49,x,.097,.53).rotation.x=-Math.PI/2;
 }
 box(deck,orange,10.39,.078,0,.114,.02,1.96);
 sign(deck,'STOP',1.13,.44,9.63,.09,0).rotation.x=-Math.PI/2;
 const lamp=mesh(deck,rock,glow('#42ffa4'),10,1.81,-.98);lamp.scale.setScalar(.135);
 box(deck,iron,10,.88,-1,.08,1.7,.08);
 // OUT 01 is an open inspection gantry. Portals are at opposite map boundaries.
 for(const d of [-1,1]){
  box(deck,iron,gateX,1.23,d*1.19,.18,2.4,.17);
  for(let k=0;k<5;k++)box(deck,k%2?dark:orange,gateX,.21+k*.16,d*1.19,.2,.16,.2);
 }
 box(deck,iron,gateX,2.43,0,.22,.24,2.61);
 sign(deck,'OUT   /   01',2.5,.51,gateX,2.48,1.31,'#f6ffef','#116357');
 box(deck,pale,gateX,.082,0,.095,.014,2.07);
 const pass=mesh(deck,rock,glow('#40ff93'),gateX,2.09,1.24);pass.scale.setScalar(.107);
 for(let x of [-34.95,32.95]){
  box(deck,dark,x+(x<10?-2:2),1,0,.035,2.08,2.55);
  box(deck,iron,x,2.14,0,4.12,.19,2.95);
  for(let s of [-1,1])box(deck,'#867d70',x,1,s*1.37,4.12,2.08,.21);
  sign(deck,x<10?'WEST    /    01':'IN    /    02',2.57,.4,x,1.66,1.49);
  for(let k=0;k<10;k++)box(deck,k%2?dark:orange,x-1.8+k*.4,2.07,1.485,.4,.2,.078)
 }
 for(let d of [-1,1])for(let k of [-1,1])box(deck,iron,12.86+d*1.05,1.42,k*1.02,.107,2.86,.107);
 const hopper=mesh(deck,new T.CylinderGeometry(1.39,.26,1.28,4,1,true),new T.MeshStandardMaterial({color:'#c17338',side:T.DoubleSide}),12.86,2.46,0);
 hopper.rotation.y=Math.PI/4;
 box(deck,orange,12.86,3.08,0,2.16,.18,2.09);
 sign(deck,'EXPORT    /    R560',2.05,.37,12.86,2.91,1.11);
 for(let i=0;i<3;i++){
  let x=17.05+i*4.35;
  box(deck,orange,x-2.1,.084,0,.078,.014,1.97);
  sign(deck,'Q 0'+(i+1),1.22,.46,x,.092,0).rotation.x=-Math.PI/2;
  box(deck,iron,x,.35,-1.3,.09,.8,.09);
  sign(deck,'WAIT   0'+(i+1),1.45,.35,x,.8,-1.24)
 }
 const stock=pile(deck,12.86,3.12,0,.92,.81,9);
 pile(scene,19.91,0,11.78,.81,.92,42);
 pile(scene,-8.37,.44,5.46,1,1.11,21);
 const outlet=clouds(scene,20),mill=clouds(scene,22),trail=wheelDust(scene),wash=washBay(deck);
 const expansion=buildNorth(scene,yard,ore);
 const dustSources=machines.map(m=>m.wheels);
 const update=(f,trucks,load,dump)=>{
  const a=f.haul,t=f.clock;
  expansion(f);
  const northLoad=f.cars.slice(4).find(c=>c.job==='LOADING');
  machines.forEach((m,i)=>m.update(f,i<2?load:northLoad));
  const washing=f.roads.find(v=>v.phase==='WASHING');
  wash(washing||a,t);
  pass.material.color.set(!f.emergency&&f.roads.some(b=>b.phase==='OUTBOUND'||b.phase==='HIGHWAY'&&b.x> -1)?'#40ff93':'#ff4834');
  lamp.material.color.set(!f.emergency&&f.roads.some(b=>b.phase==='TO WASH')?'#2aff98':'#ff4834');
  for(const a of f.roads){
   const rig=rigs[a.id],{truck,label,wheels,gravel}=rig;
   if(rig.color!==a.paint){rig.paint(a.paint);rig.color=a.paint}
   truck.position.set(a.x,.067,14.53);truck.visible=a.phase!=='RETURN';
   label.hidden=!truck.visible||a.x< -31.8||a.x>30.2;label.textContent='R560-0'+(a.id+1)+' · '+a.phase;
   for(const o of wheels)o.rotation.z=a.dist/.2244;
  gravel(Math.round(252*a.fill),(o,k)=>{o.position.set(3.46+k%14*.31,1.28+.245*Math.floor(k/84)+.14*rand(k),-.91+(Math.floor(k/14)%6)*.36);o.scale.setScalar(.222)});
  }
  const filling=a.phase==='LOADING';
  stock.scale.y=.09+.91*Math.min(1,f.stock-(filling?a.fill:0));
  stream(filling?48:0,(o,k)=>{let u=frac(t*1.8+k*.14);o.position.set(12.86+(rand(k)-.5)*u,1.87-1.18*u*u,14.53+(rand(k+13)-.5)*.46);o.scale.setScalar(.072)});
  outlet(t,V(12.86,1.13,14.53),filling?.87:0);
  mill(t,V(yard.hx,1.12,yard.hz),dump?1:.2,1.47);
  trail(t,[...trucks.map(o=>o.wheels),...dustSources]);
 };
 return {rigs,feed,machines,truck:rigs[0].truck,update,labels:[...machines.map(m=>[m.rig,m.label,1.68]),...rigs.map(v=>[v.truck,v.label,1.8])]}
}

// Emit at measured wheel positions. Plumes remain in world space when the vehicle turns.
function wheelDust(scene){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const c=canvas.getContext('2d'),grad=c.createRadialGradient(48,48,0,48,48,48);
 for(const [k,v] of [[0,1],[.36,.58],[.72,.15],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+v+')');
 c.fillStyle=grad;c.fillRect(0,0,96,96);
 const n=1800,g=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(n*3),3),rgba=new T.BufferAttribute(new Float32Array(n*4),4);
 g.setAttribute('position',xyz);g.setAttribute('color',rgba);
 const pts=new T.Points(g,new T.PointsMaterial({map:new T.CanvasTexture(canvas),size:2.22,vertexColors:true,transparent:true,depthWrite:false}));
 scene.add(pts);pts.frustumCulled=false;
 let idx=0,last=-1;const active=[],prev=new Map();
 return (time,sets)=>{
  if(time===last)return;
  if(time<last||time-last>.6){active.length=0;prev.clear();rgba.array.fill(0)}
  last=time;
  for(const wheels of sets)for(const w of wheels){
   const p=w.getWorldPosition(V()),q=prev.get(w);
   if(q&&q.distanceTo(p)<.132)continue;
   prev.set(w,p.clone());if(p.x>-9&&p.x< -3&&p.z< -14&&p.z> -23)continue;if(!q||q.distanceTo(p)>1.4)continue;
   p.y+=.04;
   p.z+=(rand(idx+1)-.5)*.28;
   active[idx]={p,t:time,l:1.42+rand(idx+18)*.96};idx=(idx+1)%n;
  }
  active.forEach(({p,t,l},k)=>{
   const u=(time-t)/l;if(u>=1){rgba.setW(k,0);return}
   xyz.setXYZ(k,p.x+u*(rand(k)+.22),p.y+u*(.88+rand(k+7)*1.3),p.z+u*(rand(k+2)-.48)*1.42);
   rgba.setXYZW(k,.98,.76,.48,.46*(1-u)**1.35)
  });
  xyz.needsUpdate=rgba.needsUpdate=true
 }
}

function washBay(deck){
 const center=washX+1.76;
 box(deck,'#354957',center,.071,0,3.95,.014,1.9);
 for(let i=0;i<30;i++)box(deck,'#82959e',center-1.89+i*.13,.082,0,.044,.01,1.83);
 for(const side of [-1,1]){
  box(deck,'#128493',center,.147,side*.92,3.96,.17,.11);
  box(deck,orange,center,.24,side*.92,3.97,.028,.115);
  for(const x of [1.45,5.15,6.38])box(deck,iron,washX+x*.44,.28,side*.89,.23,.26,.11)
 }
 sign(deck,'WHEEL WASH',2.39,.35,center,.36,1.29,'#eaffff','#006373');
 const water=instance(deck,new T.OctahedronGeometry(.85),new T.MeshBasicMaterial({color:0xbcefff,transparent:true,opacity:.79,depthWrite:false}),480);
 return (a,t)=>{
  const on=a.phase==='WASHING'&&a.timer<3.55&&a.timer>.32;
  water(on?480:0,(o,i)=>{
   const d=i%2?1:-1,u=frac(t*2.65+rand(i+20)),x=[1.45,5.15,6.38][Math.floor(i/2)%3];
   o.position.set(washX+.44*x+(rand(i)-.5)*.56*u,.3+u*(1.22+rand(i+3)*.5)-1.56*u*u,d*(.84-.34*u));
   o.rotation.set(-d*.4,0,0);o.scale.set(.011,.039,.011);
  })
 }
}


// Continuous airbrush across the cab and both dump-body sides. The original
// glass, tyres, grille and lamps retain their baked vertex colours.
function coachwork(tractor,panels,ribs,rails){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const shell=tractor.getObjectByName('Cab');
 const trim=new T.MeshStandardMaterial({metalness:.26,roughness:.43});
 const rail=trim.clone();
 ribs.forEach(o=>o.material=trim);rails.forEach(o=>o.material=rail);
 for(const obj of [shell,...panels]){
  const g=obj.geometry=obj.geometry.clone(),a=g.attributes.position,colors=g.attributes.color;
  const uv=new T.BufferAttribute(new Float32Array(a.count*2),2);
  for(let i=0;i<a.count;i++){
   if(colors&&Math.abs(colors.getX(i)-.235)>.003){uv.setXY(i,.987,.986);continue}
   if(colors)colors.setXYZ(i,1,1,1);
   const x=obj===shell?a.getX(i):a.getX(i)*obj.scale.x+obj.position.x;
   const y=obj===shell?a.getY(i):a.getY(i)*obj.scale.y+obj.position.y;
   uv.setXY(i,(x+.1)/8.4,y/4);
  }
  g.setAttribute('uv',uv);obj.material=new T.MeshStandardMaterial({map,vertexColors:!!colors,metalness:.13,roughness:.37,side:T.DoubleSide})
 }
 const colors=[
  ['#11274c','#f0b64c','#ffedbe','#325479'],
  ['#ab1324','#fff5e3','#f29926','#471528'],
  ['#074494','#ffce28','#fff3b6','#112758'],
  ['#026456','#c0f3e9','#ffffff','#12323e'],
  ['#808da2','#e29823','#9aa4b2','#374555']
 ];
 function draw(which){
  const [base,accent,light,shadow]=colors[which];
  trim.color.set(which===4?light:base);rail.color.set(accent);
  ctx.setTransform(2,0,0,2,0,0);
  ctx.fillStyle=base;ctx.fillRect(0,0,1024,512);
  function stroke(d,col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke(new Path2D(d))}
  function shape(d,col){ctx.fillStyle=col;ctx.fill(new Path2D(d))}
  if(which===0||which===3){
   ctx.fillStyle=accent;ctx.beginPath();ctx.arc(766,268,43,0,Math.PI*2);ctx.fill();
   const ridge='M360 341 L480 260 535 289 651 222 743 299 817 265 900 316 1000 246';
   shape(ridge+' L1000 400 360 400Z',shadow);
   stroke(ridge,accent,5);
   shape('M595 257 L651 222 701 264 654 241 632 258 636 244Z M450 284 L480 260 518 285 479 273Z',light);
   for(const [dy,w,col] of [[0,30,shadow],[-8,10,accent],[15,4,light]]){
    ctx.save();ctx.translate(0,dy);stroke('M0 341 C139 351 213 329 300 228 C460 454 735 360 1024 314',col,w);ctx.restore()
   }
   stroke('M0 130 H237 L318 212',accent,6);
  }else if(which===1){
   for(const [dy,col,w] of [[0,shadow,63],[-22,accent,10],[14,light,16],[36,accent,4]]){
    ctx.save();ctx.translate(0,dy);stroke('M-20 350 C164 333 233 331 315 203 L386 340 Q560 195 712 286 T1080 208',col,w);ctx.restore()
   }
   stroke('M0 126 H270 L327 176',light,10)
  }else if(which===2){
   for(const [col,w] of [[shadow,62],[light,43],[accent,35]]){
    stroke('M0 315 H1024 M124 425 L304 101 M536 399 L650 180',col,w)
   }
   stroke('M0 127 H270',accent,12)
  }
  ctx.fillStyle='white';ctx.fillRect(980,0,44,46);map.needsUpdate=true;
 }
 draw(0);return draw
}

function buildNorth(scene,yard,ore){
 const base=grp(scene),floor=4.2,green='#007c75',road='#968974',blue='#164562',yellow='#efa720';
 const B=(...args)=>box(base,...args);
 // Northern bench and eastern road extension
 for(const [x,z,w,d,y] of [[-8,-25,58,18,4.2],[28,-9,14,50,0]]){
  B('#837564',x,(y-6)/2,z,w,y+6,d);
  B('#b7a68d',x,y-.28,z,w,.55,d);
  B('#584d44',x,-4.52,z,w+.03,1,d+.03)
 }
 B(road,-6.8,4.18,-27,51,.04,6);
 B(road,-27,4.18,-21,13,.04,7);
 B(road,-4,4.18,-22,16,.04,4.5);
 B('#666762',4,4.18,-19.25,14,.05,6.35);



 for(let x=-35;x<20;x+=2.2){
  const m=mesh(base,rock,ore,x,4.2,-32.65);m.scale.set(1.6,.6+rand(x)*1.1,1.37)
 }
 sign(base,'NORTH   /   B 02',4,.57,-27,5.7,-30);
 for(let x of [-28.7,-25.3])B(iron,x,4.94,-30,.09,1.6,.09);
 const hopper=mesh(base,new T.CylinderGeometry(1.22,.5,1.45,4,1,true),new T.MeshStandardMaterial({color:'#b56031',side:T.DoubleSide}),18.35,4.52,-28.48);
 hopper.rotation.y=Math.PI/4;
 B(iron,18.35,8,-28.48,2.9,.17,3.2);
 sign(base,'B   /   CRUSHER',2.86,.5,18.35,7.68,-26.85);
 for(let x of [17.4,19.3])for(let z of [-29.8,-27.16])B(iron,x,6.15,z,.12,3.9,.12);
 const belt=new T.CatmullRomCurve3([V(18.35,4.55,-28.48),V(21,5.32,-24),V(21,5.4,-8),V(20.45,5.15,9),V(12.86,3.52,14.53)]);
 for(let i=0;i<21;i++){
  let a=belt.getPointAt(i/21),b=belt.getPointAt((i+1)/21);
  const piece=B(iron,...a.clone().lerp(b,.5),.63,.14,a.distanceTo(b)+.06);piece.lookAt(b);
  if(i%3===2&&i<19)bar(base,iron,V(a.x,0,a.z),a,.095)
 }
 const chips=instance(scene,rock,ore,58);
 // Workshop, inspection vehicle and response team
 for(let x of [1.6,6,10.4])for(let z of [-16.38,-20.12])B(iron,x,5.4,z,.16,2.4,.16);
 B(blue,6,6.67,-18.24,9.22,.2,4.32);
 B('#435664',6,5.4,-16.33,9,2.4,.13);
 for(let x of [3.7,8.1])sign(base,x<5?'RESCUE   /   01':'SERVICE   /   02',3.6,.45,x,6.38,-20.48).rotation.y=Math.PI;
 for(let x of [2,5.7,6.3,9.9])B(yellow,x,4.225,-18.26,.062,.026,3.5);
 for(let x of [2.2,9.8])B('#c33c27',x,4.62,-16.64,.75,.78,.51);
 function worker(x,y,z,col){
  const p=grp(base,x,y,z);
  box(p,col,0,.71,0,.36,.48,.27);
  box(p,pale,0,.68,0,.37,.062,.28);
  box(p,'#c3875b',0,1.05,0,.232,.24,.24);
  box(p,yellow,0,1.18,0,.29,.106,.34);
  const limbs=[];
  for(let d of [-1,1]){
   const leg=grp(p,d*.102,.48,0);limbs.push(leg);box(leg,iron,0,-.23,0,.146,.46,.154);
   box(leg,dark,0,-.43,.03,.155,.095,.23);
   const arm=grp(p,d*.227,.87,0);limbs.push(arm);box(arm,col,0,-.18,0,.11,.4,.132);box(arm,dark,0,-.39,0,.113,.113,.13)
  }
  p.pose=(walk,work)=>limbs.forEach((l,i)=>l.rotation.x=i%2?(-work+(i===1?walk:-walk)):(i?-walk:walk));
  return p
 }
 const mechanic=worker(8,4.22,-19.13,orange),tech=worker(4.95,4.22,-19.3,green);
 const van=grp(base,3.72,4.22,-18.36);
 box(van,pale,0,.46,0,2.38,.48,1);
 box(van,blue,-.51,.91,0,.92,.5,.95);
 box(van,pale,-.51,1.2,0,1.04,.105,1.04);
 box(van,green,.58,.875,0,1.1,.36,.96);
 const flash=box(van,glow('#ff9922'),-.51,1.31,0,.18,.12,.72);
 const wheels=[];
 for(let d of [-1,1]){
  sign(van,'SERVICE',.85,.225,.57,.87,.49*d).rotation.y=d<0?Math.PI:0;
  for(let x of [-.75,.73]){
   const w=grp(van,x,.24,.48*d);wheels.push(w);
   bar(w,dark,V(0,0,-.11),V(0,0,.11),.24);box(w,pale,0,0,0,.21,.056,.235)
  }
 }
 const route=new T.CatmullRomCurve3([V(3.72,4.22,-18.36),V(3.64,4.22,-19.74),V(2.79,4.22,-21.48),V(.1,4.22,-21.65),V(-2,4.22,-21),V(-4,4.22,-21)]);
 // Excavator cuts a new spur on the east shelf
 B(road,28,.005,-21,6,.05,21);
 B(road,28,.005,1,6,.05,24);
 for(let x of [25.33,30.67])for(let z=-31;z<10;z+=4)B(yellow,x,.19,z,.12,.39,.12);
 sign(base,'C 03   /   ROAD WORKS',4,.52,28,1.68,-11.2);
 for(let x of [26.2,29.8])B(iron,x,.85,-11.23,.12,1.7,.12);
 const ex=grp(base,27,.04,-21);
 for(let z of [-.75,.75]){
  box(ex,dark,0,.37,z,3,.68,.54);
  for(let x=-1.2;x<1.4;x+=.47)bar(ex,iron,V(x,.35,z-.3),V(x,.35,z+.3),.235)
 }
 const deck=grp(ex,0,.73,0);box(deck,yellow,-.3,.38,0,2.94,.72,2.15);
 box(deck,blue,.24,1.31,.68,1.31,1.24,.87);box(deck,yellow,.22,1.97,.68,1.49,.13,1);
 sign(deck,'EX 01',1,.29,-.68,.4,1.09);
 const arm=grp(deck,.43,.63,-.33),stick=grp(arm,2.55,1.22,0),scoop=grp(stick,.5,-2.64,0);
 for(const [root,a,b] of [[arm,V(),V(1.14,1.2,0)],[arm,V(1.14,1.2,0),V(2.55,1.22,0)],[stick,V(),V(.5,-2.64,0)]]){
  bar(root,yellow,a,b,.21);bar(root,iron,a.clone().add(V(0,0,.22)),b.clone().add(V(0,0,.22)),.058)
 }
 box(scoop,iron,.2,-.23,0,.92,.44,1.14);box(scoop,iron,.57,.08,0,.18,.59,1.14);
 const spoil=pile(scene,30.8,.04,-21,1.65,1.27,52),dump=pile(scene,27.2,.05,-25,1.46,1.32,21),dirt=mesh(scoop,rock,ore,.16,.06,0);
 const mist=clouds(scene,22);
 // Continuous bridge control centre with four VR stations and a dispatcher.
 B(blue,-11.7,2.2,14.5,9.5,.21,2.85);B(pale,-11.7,4,14.5,9.5,.18,2.87);
 B(iron,-10,3.12,13.17,6.04,1.75,.1);
 for(let x of [-16.28,-13.18,-10])for(let z of [13.28,15.79])B(iron,x,2,z,.14,4,.14);
 sign(base,'FMS   /   DISPATCH',3.1,.36,-14.65,4.2,15.9);
 sign(base,'VR   /   03  +  04',3.92,.35,-10,4.2,15.9);
 const lead=worker(-14.75,2.31,14.82,'#25879f');lead.rotation.y=Math.PI;
 B('#294555',-14.75,3,14.28,2.6,.12,.72);
 for(let x of [-15.8,-13.7])B(iron,x,2.63,14.28,.1,.68,.61);
 const cv=document.createElement('canvas');cv.width=640;cv.height=208;
 const g=cv.getContext('2d'),map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 mesh(base,new T.PlaneGeometry(2.75,.49),new T.MeshBasicMaterial({map}),-14.75,2.61,15.89);
 let last=-1;
 return f=>{
  lead.visible=f.role!=="desk";
  const t=f.clock,r=f.service,phase=r?.phase;
  const k=phase==='DISPATCH'?smooth(0,6,r.t):phase==='RETURN'?1-smooth(0,6,r.t):['WALK','REPAIR','CHECK'].includes(phase)?1:0;
  f.northVan=van.position;van.position.copy(route.getPointAt(k));const dir=route.getTangentAt(k);van.rotation.y=Math.atan2(dir.z,-dir.x);
  wheels.forEach(w=>w.rotation.z=k*39);flash.visible=k>0&&Math.sin(t*12)>0;
  tech.visible=k===0||['WALK','REPAIR','CHECK'].includes(phase);
  const walk=phase==='WALK'?smooth(0,2,r.t):phase==='CHECK'?1-smooth(0,3,r.t):1;
  f.northTech=tech.position;tech.position.set(k?-3.26-walk*.74:4.95,4.22,k?-21.58-walk*.62:-19.3);tech.rotation.y=Math.PI;
  tech.pose(walk<1?.5*Math.sin(t*9):0,phase==='REPAIR'?1.22+.28*Math.sin(t*7):.18);
  mechanic.pose(0,1.16+.3*Math.cos(t*6));lead.pose(0,1+.11*Math.sin(t*4));
  const u=t%10,turn=smooth(2.8,5,u)-smooth(6.7,9,u),lift=smooth(1.65,3.25,u)-smooth(7.25,9.6,u);
  deck.rotation.y=turn*1.48;arm.rotation.z=.55*lift;stick.rotation.z=.21-.48*lift;
  scoop.rotation.z=.48*smooth(1,2.2,u)-1.61*smooth(5,6,u)+1.13*smooth(7,9,u);
  dirt.scale.set(.44,.3,.5);dirt.visible=u>1.5&&u<5.63;
  spoil.scale.y=1-.29*smooth(1,2,u)+.29*smooth(8,10,u);dump.scale.y=.72+.28*smooth(5,6,u)-.28*smooth(8,10,u);
  mist(t,scoop.localToWorld(V(.2,.1,0)),u<2||u>5&&u<6.5?1:0,1.8);
  chips(f.north?58:0,(o,i)=>{o.position.copy(belt.getPointAt(frac(i/58+t/14)));o.position.y+=.12;o.scale.setScalar(.145)});
  if(t-last>.3||t<last){
   last=t;g.fillStyle='#081e30';g.fillRect(0,0,640,208);g.font='bold 28px monospace';g.fillStyle='#7affd8';g.fillText('DISPATCH    A '+(f.trips-f.north)+'   B '+f.north+'    OUT '+f.shipped,16,36);
   for(const c of f.cars){g.fillStyle=c.id===r?.id?'#ff9249':'#41d4cb';g.fillRect(18+(c.id%4)*154,60+70*Math.floor(c.id/4),12+124*c.fill,14);g.fillText('AXL 0'+(c.id+1),18+(c.id%4)*154,106+70*Math.floor(c.id/4))}
   map.needsUpdate=true
  }
 }
}

