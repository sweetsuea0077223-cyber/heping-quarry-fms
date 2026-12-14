import * as T from 'three';
import {box,bar,grp,mesh,glow,sign,V} from './world.js';
import {routes,bays,pass,reserveMiddle,mid,towPath,homePath,routePose,point,pose,drivePose,smooth,clamp,curve} from './sim/fmsEngine.js';
const coal='#172831',steel='#52616b',gold='#f4ae25',ivory='#e6e6d8',teal='#03646b';
function ribbon(parent,path,width,off,col,height=.035){
 const n=Math.ceil(path.getLength()*5),verts=[],idx=[];
 for(let k=0;k<=n;k++){
  const a=path.getPointAt(k/n),d=path.getTangentAt(k/n),right=V(-d.z,0,d.x).normalize();
  for(let s of [-1,1])verts.push(...a.clone().addScaledVector(right,off+s*width/2).add(V(0,height,0)));
  const i=k*2;if(k)idx.push(i-2,i-1,i,i-1,i+1,i)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
 const result=mesh(parent,g,col);result.castShadow=false;return result
}
function flatten(root){
 root.updateMatrixWorld(true);
 const groups=new Map();
 for(const o of [...root.children]){
  if(!o.isMesh||o.material.map)continue;
  const key=o.geometry.uuid+o.material.uuid;
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)
 }
 for(const list of groups.values())if(list.length>1){
  const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((o,i)=>{batch.setMatrixAt(i,o.matrix);root.remove(o)});batch.castShadow=batch.receiveShadow=true;root.add(batch)
 }
}
function buildRoads(scene){
 const fixed=grp(scene);
 const spur=curve([1,6.1],[3,6],[7,6],[9,6.34],[9,10],[9,12.7,0]);
 const slopes=[routes.tow,routes.upper,routes.sensor,routes.mud,routes.lower,towPath,homePath,spur];
 for(const [i,path] of slopes.entries()){
  ribbon(fixed,path,1.94,0,'#bdbbb2',.026+i*.002);
  for(const d of [-1,1])ribbon(fixed,path,.074,d*.9,d<0?'#387e9b':ivory,.046+i*.002);
  // Continuous retaining skirts leave the graded surface clear.
  for(const side of [-1,1]){
   const verts=[],indices=[],n=Math.ceil(path.getLength()*5);
   for(let k=0;k<=n;k++){
    const {p,lat}=routePose(path,k*path.getLength()/n);
    p.addScaledVector(lat,side*.97);
    verts.push(p.x,p.y+.026+i*.002,p.z,p.x,p.y-1.1,p.z);
    const j=k*2;if(k)indices.push(j-2,j-1,j,j-1,j+1,j)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
   mesh(fixed,g,new T.MeshLambertMaterial({color:'#85796d',side:T.DoubleSide})).castShadow=false
  }
 }
 for(let [x,z,y] of [[-7,-18,4.2],[-4.5,-2.26,2],[-10,-3.6,1.9],[4,6.2,0],[-12,-6.36,4.2]]){
  mesh(fixed,new T.CylinderGeometry(2,2,.09,24), '#acaba1',x,y-.01,z)
 }
 for(let i=0;i<3;i++){
  const a=pose(bays[i]),p=a.p.clone().addScaledVector(a.lat,i===0?2.14:2.12);
  box(fixed,'#837768',p.x,p.y-.17,p.z,8,.34,2.5);
  for(let k=-6;k<=6;k++)box(fixed,k%2?coal:gold,p.x+k*.52,p.y+.014,p.z+(i?-.97:.97),.48,.025,.34).rotation.y=-.36;
  const signZ=p.z+(i?-1.37:1.37);
  for(let d of [-1,1])box(fixed,steel,p.x+d*1.64,p.y+.56,signZ,.08,1.15,.08);
  sign(fixed,'B'+(3-i)+'  /  EMERGENCY BAY',3.85,.51,p.x,p.y+1.21,signZ,'#ffcc66',coal).rotation.y=i?0:Math.PI
 }
 const bypass=new T.CatmullRomCurve3(Array.from({length:81},(_,i)=>{
  const s=mid-9+18*i/80,a=point(s);a.z+=(3.64-a.z)*smooth(9,4,Math.abs(s-mid));return a
 }));
 const crossover=ribbon(scene,bypass,1.86,0,'#b59566',.034);
 const emptyLane=new T.CatmullRomCurve3(Array.from({length:81},(_,i)=>drivePose({s:pass[1]-9+18*i/80,detour:pass[1],id:0}).p));
 ribbon(fixed,emptyLane,1.86,0,'#b59566',.049);
 const heads=[];
 for(const d of [-1,1]){
  const lamp=glow('#ff4335');heads.push(lamp);
  box(fixed,coal,d*5.5,2.76,4.45,.105,1.52,.105);
  box(fixed,lamp,d*5.5,3.52,4.45,.34,.34,.34)
 }
 sign(fixed,'B2 / RETURN',3,.46,0,2.81,4.66);
 const fence=box(scene,glow('#ff4536'),0,2.49,3.6,.07,.09,1.8);
 // Workshop extension with inspection apron
 box(fixed,'#666969',-5.65,4.2,-18.7,7.3,.082,5.62);
 for(let x of [-9,-3])for(let z of [-19.88,-16.65])box(fixed,steel,x,5.6,z,.16,2.8,.16);
 box(fixed,teal,-6,7,-18.7,6.6,.16,4.88);
 sign(fixed,'SOUTH   /   RECOVERY',5,.5,-6,6.65,-16.23);
 flatten(fixed);
 return f=>{const occupied=f.cars.slice(0,4).some(c=>c.detour);
  crossover.visible=f.bypass||!!(f.inc?.type==='tow'&&f.inc.site)||f.lock>=0&&!!f.cars[f.lock].detour;
  const open=occupied||!(f.hold||f.emergency||reserveMiddle(f.inc));
  fence.visible=!open;heads.forEach(m=>m.color.set(open?'#37f98c':'#ff4534'))}
}
function vehicle(scene,tow){
 const p=grp(scene),paint=tow?gold:ivory,blink=glow('#ff9415');
 box(p,coal,0,.41,0,tow?3.02:2.23,.32,1.05);
 box(p,paint,.66,.69,0,1.06,.41,1.02);box(p,'#183946',.63,1.02,0,1,.44,.98);
 box(p,paint,.62,1.29,0,1.09,.11,1.07);box(p,blink,.61,1.41,0,.17,.12,.88);
 const wheels=[];
 for(const d of [-1,1]){
  for(const x of tow?[.79,-.56,-1.12]:[.67,-.64]){
   const wheel=grp(p,x,.253,.51*d);wheels.push(wheel);
   bar(wheel,coal,V(0,0,-.1),V(0,0,.1),.253);box(wheel,ivory,0,0,0,.207,.07,.218)
  }
  box(p,glow('#fff7ba'),1.208,.73,.35*d,.04,.14,.21);
  sign(p,tow?'TOW  01':'SRV  02',.87,.18,.65,.69,.522*d).rotation.y=d<0?Math.PI:0
 }
 if(tow){
  box(p,steel,-.7,.65,0,1.55,.22,.96);
  bar(p,gold,V(-.21,.72,0),V(-1.41,1.52,0),.13);
  bar(p,steel,V(-1.41,1.5,0),V(-1.41,.68,0),.04)
 }else box(p,teal,-.51,.9,0,1.12,.75,1);
 const beams=[];
 for(const d of [-1,1]){
  const g=new T.ConeGeometry(.52,3,12,1,true);g.rotateZ(Math.PI/2);
  const b=mesh(p,g,new T.MeshBasicMaterial({color:'#fff8b9',transparent:true,opacity:.17,depthWrite:false}),2.72,.64,d*.34);b.castShadow=false;beams.push(b)
 }
 return {p,update(a,t,d,on,night){
  p.position.copy(a.p);p.rotation.order='YXZ';p.rotation.y=-Math.atan2(a.dir.z,a.dir.x);p.rotation.z=Math.asin(a.dir.y);
  blink.color.set(on&&Math.sin(13*t)>0?'#ffbb21':'#65370c');
  wheels.forEach(w=>w.rotation.z=-d/.253);beams.forEach(o=>o.visible=night&&on)
 }}
}
function safety(parent){
 const g=grp(parent);
 for(let k=0;k<2;k++){
  const ring=mesh(g,new T.RingGeometry(4.42+k*.18,4.53+k*.18,64),glow(k?gold:'#fa4534'));
  ring.rotation.x=-Math.PI/2;ring.position.y=.15
 }
 const wall=mesh(g,new T.CylinderGeometry(4.7,4.7,.74,64,1,true),new T.MeshBasicMaterial({color:'#ff4734',opacity:.15,transparent:true,depthWrite:false,side:T.DoubleSide}),0,.37,0);
 wall.castShadow=false;return g
}
export function recovery(scene,fleet){
 const roads=buildRoads(scene),van=vehicle(scene,false),tow=vehicle(scene,true);
 const tech=grp(scene),legs=[],arms=[];
 box(tech,gold,0,.74,0,.37,.52,.28);box(tech,ivory,0,.74,0,.389,.06,.29);
 box(tech,'#ce8954',0,1.1,0,.25,.27,.24);box(tech,gold,0,1.245,0,.32,.12,.34);
 for(let d of [-1,1]){
  const l=grp(tech,.102*d,.51,0);box(l,coal,0,-.24,0,.155,.47,.157);legs.push(l);
  const a=grp(tech,.224*d,.93,0);box(a,gold,0,-.23,0,.115,.44,.14);arms.push(a)
 }
 const rings=[safety(scene),safety(scene),safety(scene),safety(scene)],cones=[];
 for(let i=0;i<4;i++){
  const cone=grp(scene);box(cone,coal,0,.04,0,.39,.073,.39);
  mesh(cone,new T.ConeGeometry(.15,.52,10),glow('#ff621f'),0,.3,0);bar(cone,ivory,V(0,.22,0),V(0,.29,0),.107);cones.push(cone)
 }
 const hazard=grp(scene),hood=grp(hazard,1.09,.64,0),light=glow('#ff3322');
 box(hood,gold,.19,0,0,.47,.057,.82);
 for(const d of [-1,1])for(const e of [-1,1])box(hazard,light,1.31*d,.84,.42*e,.11,.14,.1);
 const cord=bar(scene,gold,V(),V(0,1,0),.064);
 const pin=grp(scene);
 bar(pin,steel,V(0,0,0),V(0,.24,0),.041);
 box(pin,glow('#89ffc4'),0,.24,0,.11,.04,.15);
 // Workshop turntable, diagnostic trolley and three removable training modules.
 mesh(scene,new T.CylinderGeometry(1.76,1.76,.062,48),'#435158',-7,4.223,-18.26);
 const cart=grp(scene,-5.92,4.26,-17.52),modules=[];
 box(cart,steel,0,.41,0,.77,.72,.45);
 box(cart,coal,0,.85,0,.83,.52,.18);
 sign(cart,'AXL   /   DIAG',.71,.14,0,1,.105);
 for(let i=0;i<3;i++){
  const lamp=glow('#aac5cc'),part=grp(cart,(i-1)*.245,.77,.155);
  box(part,'#8796a2',0,0,0,.202,.19,.185);
  box(part,lamp,0,.015,.096,.16,.055,.012);
  modules.push({part,lamp})
 }
 for(const x of [-.28,.28])for(const z of [-.15,.15])bar(cart,coal,V(x-.04,.05,z),V(x+.04,.05,z),.055);
 const frame=grp(scene);
 for(const d of [-1,1]){box(frame,light,0,.16,1*d,4,.035,.05);box(frame,light,2*d,.16,0,.05,.035,2)}
 const mark=sign(scene,'FMS   /   SHARED HAZARD',3.5,.49,12.2,3.51,-3.42,'#fff2aa','#954e24');
 function update(f,night){
  roads(f);const j=f.inc,t=f.clock,a=j?.phase;
  cart.visible=!!j?.shop;
  if(cart.visible){
   const stage=j.shop,t=j.elapsed;
   const slide=stage==='RECEIVE'?smooth(0,.85,t):stage==='CLOSE'?1-smooth(0,1.1,t):1;
   cart.position.x=-5.25-.67*slide;
   modules.forEach(({part,lamp},i)=>{
    const bad=['power','signal','drive'][i]===j.fault;
    const scanned=stage!=='RECEIVE'&&(stage!=='SCAN'||t>=(i+1)*.85);
    const testing=j.repaired&&!j.verified&&(stage!=='TEST'||t<(i+1)*1.15);
    lamp.color.set(!scanned?'#71888c':testing?'#ffb635':bad&&!j.repaired?'#ff432c':'#41ffab');
    const lift=bad&&stage==='SWAP'?smooth(.4,1.38,t)-smooth(1.8,2.94,t):0;
    part.position.z=.155+.39*lift;part.position.y=.77+.14*lift
   })
  }
  const vp=j?.vanPose||routePose(routes.tow,0),tp=j?.towPose||routePose(towPath,towPath.getLength());
  van.update(vp,t,j?.van||0,j?.van>0,night);tow.update(tp,t,j?.tow||0,j?.type==='tow',night);
  rings[3].visible=rings[2].visible=['WALK','REPAIR','CHECK'].includes(f.service?.phase);if(f.northTech)rings[2].position.copy(f.northTech);if(f.northVan)rings[3].position.copy(f.northVan);
  rings[0].visible=rings[1].visible=!!j?.human;mark.visible=f.hazard;
  tech.visible=!!j?.human&&f.role!=='tech';frame.visible=!!j?.site&&!['SHOP','RELEASE','RETURN TO LINE','REJOIN'].includes(a);
  hazard.visible=!!j?.site;cord.visible=pin.visible=false;
  cones.forEach(o=>o.visible=false);
  if(!j?.site)return;
  const target=fleet.trucks[j.id].root;
  hazard.position.copy(target.position);hazard.quaternion.copy(target.quaternion);frame.position.copy(target.position);frame.quaternion.copy(target.quaternion);
  light.color.set(Math.sin(t*12)>0?'#ff3929':'#ffb82a');
  hood.visible=a==='REPAIR'&&j.type!=='mud'||!!j.shop;
  hood.rotation.z=1.15*(j.shop?(j.shop==='CLOSE'?1-smooth(0,1,j.elapsed):j.shop==='RECEIVE'?smooth(0,.85,j.elapsed):1):smooth(0,1,j.t));
  if(j.verified)light.color.set('#50e3b0');
  tech.position.copy(j.tech);tech.rotation.set(0,Math.atan2(j.site.x-j.tech.x,j.site.z-j.tech.z),0);
  rings[0].position.copy(j.tech);rings[1].position.copy(vp.p);
  const pace=['ON FOOT','BOARD'].includes(a)?.51*Math.sin(t*10):0;
  legs.forEach((o,i)=>o.rotation.x=i?pace:-pace);
  arms.forEach((o,i)=>o.rotation.x=['HITCH','REPAIR'].includes(a)?-1.32+.28*Math.sin(t*7):i?-pace:pace);
  cones.forEach((o,i)=>{o.visible=j.cones;o.position.copy(j.site).add(V(i<2?-2.28:2.28,.07,i%2?-.81:.81));o.scale.setScalar(a==='MARKING'?smooth(.52*i,.52*i+.48,j.t):a==='BOARD'?1-smooth(.4*(3-i),.4*(3-i)+.55,j.t):1)});
  if((j.type==='tow'&&(['TOW','LOCKING','CLEAR','BOARD','DEPART'].includes(a)||a==='SHOP'&&j.t<1.15))||(j.type==='mud'&&['REPAIR','CLEAR','BOARD','WINCH'].includes(a))){
   const b=j.type==='mud'?vp.p.clone():tow.p.localToWorld(V(-1.46,.02,0)),end=target.localToWorld(V(1.29,.02,0));
   const diff=b.sub(end);cord.visible=true;cord.position.copy(end).addScaledVector(diff,.5);cord.position.y+=.44;
   if(j.type==='tow'){
    pin.visible=true;pin.position.copy(cord.position);pin.position.y+=a==='LOCKING'?.42*(1-smooth(0,.85,j.t)):0
   }
   cord.scale.y=diff.length();cord.quaternion.setFromUnitVectors(V(0,1,0),diff.normalize())
  }
 }
 return {van:van.p,tow:tow.p,tech,update}
}
