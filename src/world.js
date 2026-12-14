import * as T from 'three';
import {hopperX,L,mid,center,across,point,loadS,dumpS,smooth,clamp} from './sim/fmsEngine.js';
export const V=(...a)=>new T.Vector3(...a),grp=(p,x=0,y=0,z=0)=>{let g=new T.Group;p.add(g);g.position.set(x,y,z);return g};
const mats=new Map;
export function mat(c){if(typeof c!=='string')return c;if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
export const glow=color=>new T.MeshBasicMaterial({color});
export function mesh(p,g,c,x=0,y=0,z=0){let o=new T.Mesh(g,mat(c));p.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o}
const cube=new T.BoxGeometry,rod=new T.CylinderGeometry(1,1,1,10),rock=new T.DodecahedronGeometry(1,0);
export function box(p,c,x,y,z,w,h,d){let o=mesh(p,cube,c,x,y,z);o.scale.set(w,h,d);return o}
export function bar(p,c,a,b,r){let u=b.clone().sub(a),o=mesh(p,rod,c,...a.clone().lerp(b,.5));o.scale.set(r,u.length(),r);o.quaternion.setFromUnitVectors(V(0,1,0),u.normalize());return o}
export function sign(p,t,w,h,x,y,z,fg='#fff8df',bg='#173341'){
 const cvs=document.createElement('canvas');cvs.width=1024;cvs.height=Math.max(64,1024*h/w);
 const g=cvs.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,cvs.width,cvs.height);g.fillStyle=fg;g.font='bold '+Math.floor(cvs.height*.63)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,512,cvs.height*.54,956);
 let map=new T.CanvasTexture(cvs);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 let o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);o.castShadow=false;const back=new T.Mesh(o.geometry,o.material);back.rotation.y=Math.PI;o.add(back);return o
}
export function world(scene){
 const base=grp(scene), fixed=grp(base), day=[],signals=[],belts=[],lights=[],tasks=[];
 let seed=13;function R(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const pick=a=>a[Math.floor(R()*a.length)];
 const iron='#364753',white='#e4e7dc',rust='#b75e35',ochre='#ffb92f',dark='#263543',cyan=glow('#7be3f1'),lamp=glow('#fff2c4');
 function B(...a){return box(fixed,...a)}
 function pole(...a){return bar(fixed,...a)}
 function stone(x,y,z,w,h,d,col){let o=mesh(fixed,rock,col,x,y,z);o.rotation.set(R()*.35,R()*3,R()*.21);o.scale.set(w,h,d);return o}
 let chips=['#c6c2b5','#a49e8f','#777772','#dcd8ca','#8d8b81'];
 for(let [y,h,c] of [[-5.66,.68,'#263844'],[-4.78,1.08,'#604437'],[-3.94,.6,'#836252'],[-3.39,.54,'#545455'],[-2.73,.8,'#716d64'],[-2.14,.4,'#99928b'],[-1.03,1.91,'#b0a99c']])B(c,-8,y,0,57.99,h,31.99);
 // Irregular bedrock courses on all exposed cut faces
 for(let s of [-1,1])for(let k=0;k<4;k++){
  let w=k%2?32:58,z=-4.8+1.15*k;
  for(let i=-w/2;i<w/2;){let l=Math.min(w/2-i,1+4*R()),h=.2+R()*.54;
   B(['#694c3b','#5a5351','#90867e','#b0aca1'][k],i+l/2-8,z+R()*.54,s*16,l,h,.034).rotation.z=(R()-.5)*.13;
   if(i>=-16&&i+l/2<16)B('#756960',(s<0?-37:21),z+R()*.45,i+l/2,.04,h*.52,l).rotation.x=R()*.18;i+=l
  }
 }
 for(let i=0;i<85;i++){
  let x=R()*40-20,z=R()<.5?-4.25:5.2;
  if((z<0?x<7:x<4)||Math.abs(x)>10)continue;
  for(let k=0;k<3;k++)stone(x,z<0?2.42:.51,z+R()*.55,.26+R()*.61,.36+R()*.37,.38,pick(chips))
 }
 B(iron,-8,-3.1,16.12,25,1.55,.2);sign(base,'HEPING QUARRY FMS MICRO-WORLD    ·    NTUT i-CAR CONCEPT',24,1.06,-8,-3.1,16.23,'#f5d697','#354350');
 const road=Array.from({length:402},(_,i)=>center(L*i/401));
 function height(x,z){
  let best=1e6,Y=0;
  for(let v of road){let d=(x-v.x)**2+(z-v.z)**2;if(d<best){best=d;Y=v.y}}
  const roadY=Y;
  let r=Math.sqrt(best),inBank=z<-13.5&&(x< -9.5||x> -2.5)||x< -34&&z< -3;
  if(z<-5&&x< -4&&x> -18)Y=4.2;
  if(x< -19)Y=Y+(4.2-Y)*smooth(-19,-21,x)*smooth(9,5,z);
  if(x>-17&&x<13&&z>-7&&z<7)Y=z< -3?2+(-3-z)*.55:z<=3.95?2:z<5.65?2*(5.65-z)/1.7:0;
  if(x>-9&&x< -2&&z>1.9&&z<6)Y=Math.min(Y,Math.max(0,2*(5-z)/3));
  if(x>-9&&x< -2&&z<=-7)Y=4.2;
  if(x>=-14.5&&x<=-6.4&&z>=-4.97&&z< -2.1)Y=Math.min(Y,1.9);
  if(x>=-6.5&&x<=6.4&&z>=-4.12&&z< -2.1)Y=Math.min(Y,2);
  if(x>=-18.5&&x<=-10&&z>=-7.6&&z< -5.25)Y=4.2;
  if(x>=-.5&&x<=8.5&&z>=5.1&&z<7.8)Y=0;
  if(x>=-9&&x<=-2&&z>-7.7&&z< -1.5)Y=Math.min(Y,2+2.2*smooth(-3,-7.6,z));
  if(x>-13&&x<-2&&z>=2.4&&z<7.6)Y=Math.min(Y,2*smooth(6,2.45,z));
  if(z>=13||x>4&&z>6||z>7&&x> -2)Y=0;
  // Cut the bench back along the road centreline, including the inside of the bend.
  // Leave the full six-unit haul road clear, then feather into the existing bank.
  const clearance=smooth(4.7,3.12,r);
  Y-=Math.max(0,Y-roadY)*clearance;
  return Math.max(-.08,Y-.091+(inBank?Math.floor(Math.max(0,r-3)*.86)*.82:0))
 }
 // Localised cut faces between switchbacks.
 let ground=new T.PlaneGeometry(58,32,232,128);ground.translate(-8,0,0);ground.rotateX(-Math.PI/2);
 let a=ground.attributes.position,colors=[];
 for(let i=0;i<a.count;i++){let x=a.getX(i),z=a.getZ(i),y=height(x,z);a.setY(i,y+.048*R());colors.push(...new T.Color(y>4.6?'#7d995d':'#bab6a7').multiplyScalar(.83+.2*R()).toArray())}
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();mesh(base,ground,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
 for(let x=-36.5;x<21;x+=1){if(x>=-8.5&&x<=-3.5)continue;let h=height(x,-16);B('#999589',x,h/2-.1,-15.84,1,h+.1,.32)}
 for(let x of [-36.9,20.9])for(let z=-15.75;z<16;z+=.5){let h=height(x,z);B('#a09b8e',x,h/2-.1,z,.2,h+.1,.5)}
 for(let i=0;i<150;i++){
  let x=-36+56*R(),z=-15.5+1.8*R();if(i<50){x=-36+1.12*R();z=-14+11*R()}
  if(x> -10&&x< -2)continue;if(z< -13&&x> -34)z=-13.9;let y=height(x,z),r=.48+R()*.88;
  stone(x,y-.18,z,r,r*.68,r,pick(['#506f43','#6c8d4f','#3e6546']));
  for(let j=0;j<3;j++)stone(x+R()-.5,y+.2+R()*.9,z,.4+r*.27,.63+R()*.62,.58,pick(['#335b44','#427553','#87a44f','#669546']))
 }
 for(let [z,x0,x1] of [[-5.1,-16,11],[5.1,-10,15]]){
  for(let x=x0;x<x1;x+=.52){
   if(x>-16&&x<12)continue;if(z<0&&x<-5)continue;let h=height(x,z-1),low=height(x,z+1);
   for(let k=0;k<3;k++)stone(x,(h+low)/2+.5-k*.52,z+.26*k,.58+R()*.39,.65+.34*R(),.65,pick(chips));
   if(R()<.45)stone(x,h+.23,z-.5,.55,.39,.62,pick(['#557347','#94a351']))
  }
 }
 function strip(d0,d1,width,c,dy=0,off=0){
  let verts=[],idx=[],N=Math.ceil((d1-d0)*6);
  for(let i=0;i<=N;i++){let d=d0+(d1-d0)*i/N;
   for(let b of [-1,1]){let v=across(d,off+width*b*.5);verts.push(v.x,v.y+dy,v.z)}
   if(i){let j=i*2;idx.push(j-2,j-1,j,j-1,j+1,j)}
  }
  let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return mesh(base,g,c)
 }
 // Dust, loose aggregate and intermittent wheel wear. No painted haul lanes.
 const tex=document.createElement('canvas');tex.width=tex.height=512;
 const ctx=tex.getContext('2d');ctx.fillStyle='#a98f74';ctx.fillRect(0,0,512,512);
 for(let i=0;i<10500;i++){const v=(Math.sin(i*634.39)*.5+.5);ctx.fillStyle=i%2?'#d6bf9a55':'#73563b44';ctx.fillRect(512*Math.random(),512*Math.random(),.5+v*3,1+v)}
 const dust=new T.CanvasTexture(tex);dust.wrapS=dust.wrapT=T.RepeatWrapping;dust.colorSpace=T.SRGBColorSpace;
 const surface=strip(0,L,6,new T.MeshLambertMaterial({map:dust}));
 const uv=[];for(let k=0;k<surface.geometry.attributes.position.count;k++)uv.push((k%2),Math.floor(k/2)/26);
 surface.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 for(const lane of [-1,1])for(const wheel of [-1,1]){
  const rut=strip(0,L,.16,new T.MeshBasicMaterial({color:'#67492f',transparent:true,opacity:.17,depthWrite:false}),.009,lane*1.48+wheel*.34);
  const a=rut.geometry.attributes.position;for(let k=0;k<a.count;k++)a.setZ(k,a.getZ(k)+.083*Math.sin(Math.floor(k/2)*.21))
 }
 for(let [x,y,z] of [[-29,4.2,-10],[12,0,10]])B('#948d80',x,y-.146,z,7.4,.29,6);
 for(let d=6;d<L-4;d+=.46)for(let side of [-1,1]){
  if(d<29||d>L-17||Math.abs(d-mid)<17)continue;const v=across(d,side*3.18);if(v.z>5&&v.z<8&&v.x>-13&&v.x<-2)continue;stone(v.x,v.y,v.z,.27+R()*.18,.23+R()*.25,.27,pick(chips));
  if(Math.floor(d*10)%23<5){B(iron,v.x,v.y+.44,v.z,.09,.9,.09);B(ochre,v.x,v.y+.81,v.z,.113,.22,.113)}
 }
 for(let d=8;d<L-3;d+=8){
  if(d<29||d>L-17||Math.abs(d-mid)<17)continue;let v=across(d,-3.02),q=across(d,-2.22);pole(iron,v,v.clone().add(V(0,2.94,0)),.058);pole(iron,v.clone().add(V(0,2.92,0)),q.clone().add(V(0,3.18,0)),.052);
  B(lamp,q.x,q.y+3.12,q.z,.41,.115,.29);
  let cone=mesh(base,new T.ConeGeometry(1.52,3.08,14,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.105,color:0xffce73,blending:T.AdditiveBlending,depthWrite:false}),q.x,q.y+1.56,q.z);cone.castShadow=false;lights.push(cone)
 }
 strip(mid-16,mid-9,5.45,new T.MeshStandardMaterial({color:0x928c75,roughness:.09}),.023);
 for(let i=0;i<8;i++){let v=across(mid-15+R()*5,R()*4-2);stone(v.x,v.y+.036,v.z,.65,.016,.45,'#727e7e').rotation.set(0,R(),0)}
 for(let side of [-1,1]){
  for(let d=mid-2;d<mid+2;d+=.5){let v=across(d,side*1.67);if(side>0&&v.x<-.62)continue;B(Math.floor(d*2)%2?ochre:dark,v.x,2.21,v.z,.505,.42,.34)}
  let x=side<0?-9.4:6.9,z=side<0?-5.35:4.55;B(iron,x,3,z,.1,2,.1);B(dark,x,3.98,z,.5,1,.42);
  for(let n=0;n<2;n++)signals.push(mesh(base,rock,glow('#38ffa1'),x,4.17-n*.42,z+.213).scale.setScalar(.174)&&base.children.at(-1))
 }
 function pile(x,y,z,r){
  for(let j=0;j<136;j++){let a=R()*6.28,l=r*Math.sqrt(R());stone(x+l*Math.cos(a),y+.67*(r-l),z+l*Math.sin(a),.27+R()*.19,.3,.37,pick(chips))}
 }

 const station=point(loadS);
 B('#a8a08c',-27.52,4.09,-3.85,13.9,.21,12.4);

 function board(x,y,z,t,w){
  for(let s of [-1,1])B(iron,x+s*w*.41,y+.52,z,.074,1.12,.074);
  sign(base,t,w,.63,x,y+1.07,z+.04)
 }
 board(-28,4.2,-12.72,'01    /    LOAD BAY',4);board(-19,4.2,-12.73,'STAGING',3);board(1,2.55,-4.9,'PASSING BAY',4);board(10,2,-3.8,'SLIP ZONE',3);
 // Clear-span dispatch bridge over the public haul road.
 for(const x of [-6.9,-1.1])for(const z of [13.28,15.78]){
  B(iron,x,1.14,z,.22,2.35,.2);
  B(ochre,x,.42,z,.24,.68,.22);
  for(let y of [.3,.54])B(dark,x,y,z,.25,.105,.23);
 }
 B(iron,-4,2.21,14.53,6.28,.2,2.76);
 for(const x of [-6,-4,-2])B(lamp,x,2.1,14.53,.66,.04,1.7);
 B(white,-4,4,14.45,6.28,.17,2.53);sign(base,'FMS   /   CONTROL',3.65,.35,-4,2.21,15.93);
 const tower=V(-6,8.4,14);
 for(let i of [-1,1])for(let j of [-1,1])pole(white,V(-6+i*.51,4.03,14+j*.51),tower,.053);
 for(let k=0;k<5;k++)pole(rust,V(-6-.43+k*.08,4+k*.73,14.34),V(-5.57-k*.08,4.73+k*.73,14.33),.043)
 B(glow('#ff7755'),-6,8.43,14,.19,.23,.19);
 for(let i=0;i<4;i++)B('#193858',-4.57+i*.74,4.43,14,.69,.07,1.48).rotation.x=.36;
 // Crusher
 const dump=point(dumpS),hx=hopperX,hz=dump.z;
 let funnel=mesh(base,new T.CylinderGeometry(1.22,.54,1.38,4,1,true),new T.MeshStandardMaterial({color:0xad5524,side:T.DoubleSide}),hx,.31,hz);funnel.rotation.y=.785;
 // Keep the crusher outside the turning circle. AXL faces west and reverses east.
 B('#938d7e',15.7,-.078,9.71,7.42,.145,5.45);
 B(iron,17.35,1.1,7.36,.1,2.2,.1);B(dark,17.35,2,7.36,.42,.83,.33);
 const stop=mesh(base,rock,glow('#44ff99'),17.35,2,7.55);stop.scale.setScalar(.148);
 for(let side of [-1,1]){
  B(ochre,hx,1,hz+side*.89,1.95,.16,.13);
  for(let x of [hx-.91,hx+.91])B(iron,x,1.95,hz+side*1.29,.14,3.9,.14)
 }
 B('#50626d',hx,3.96,hz,2.62,.16,3.16);sign(base,'PRIMARY CRUSHER',3,.49,hx,3.64,hz+1.61);
 let end=V(12.86,3.47,14.52),start=V(hx,.31,hz);
 for(let z of [-.46,.46])pole(iron,start.clone().add(V(0,0,z)),end.clone().add(V(0,0,z)),.093);
 let belt=B(maskColor(),...start.clone().lerp(end,.5),.91,.11,end.distanceTo(start));belt.lookAt(end);
 function maskColor(){return '#29343b'}
 for(let i=0;i<20;i++){let o=mesh(base,rock,pick(chips));o.scale.set(.18,.12,.16);belts.push(o)}
 for(let k of [.32,.56]){let a=start.clone().lerp(end,k);pole(iron,V(a.x,0,a.z),a,.1)}

 // batch static repeating objects
 fixed.updateMatrixWorld(true);let batches=new Map;
 for(let o of fixed.children){let id=o.geometry.uuid+o.material.uuid;if(!batches.has(id))batches.set(id,[]);batches.get(id).push(o)}
 for(let list of batches.values()){
  let {geometry,material}=list[0],o=new T.InstancedMesh(geometry,material,list.length);
  list.forEach((e,i)=>o.setMatrixAt(i,e.matrixWorld));o.castShadow=o.receiveShadow=true;base.add(o)
 }
 base.remove(fixed);
 return {tower,station,dump,hx,hz,lights,lamp,update(f){stop.material.color.set(f.cars.slice(0,4).some(c=>c.job==='DUMPING')||f.emergency?'#ff3326':'#54ff85');belts.forEach((o,i)=>{o.position.copy(start).lerp(end,(i/20+f.clock*.21)%1);o.position.y+=.16;o.rotation.x=f.clock*4});signals.forEach((o,i)=>{let go=!f.emergency&&!f.hold&&(i<2?f.returnLock>=0:f.lock>=0);o.material.color.set((i%2===1)===go?go?'#43ff96':'#ff3218':'#283238')})}}
}
