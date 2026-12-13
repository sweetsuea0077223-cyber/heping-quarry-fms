import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {box,bar,mesh,sign,grp,V,glow} from './world.js';
import {pose,smooth,clamp} from './sim/fmsEngine.js';
const scale=4;
function line(parent,n,color,dash=false){
 let g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
 let o=new T.Line(g,dash?new T.LineDashedMaterial({color,dashSize:.44,gapSize:.26}):new T.LineBasicMaterial({color}));o.frustumCulled=false;parent.add(o);return o
}
function write(o,pts){let a=o.geometry.attributes.position;pts.forEach((p,i)=>a.setXYZ(i,p.x,p.y,p.z));a.needsUpdate=true;if(o.material.isLineDashedMaterial)o.computeLineDistances()}
const rock=new T.DodecahedronGeometry(1,0), white=glow('#fff9c4'),ore=new T.MeshStandardMaterial({color:0x9b8c77,flatShading:true});
function particles(parent,n,material=ore){
 let o=new T.InstancedMesh(rock,material,n);o.castShadow=false;o.frustumCulled=false;parent.add(o);let d=new T.Object3D();
 return (count,fn)=>{o.count=count;for(let i=0;i<count;i++){d.position.set(0,0,0);d.scale.setScalar(.075);d.rotation.set(i*1.37,i*3.2,i*.74);fn(i,d);d.updateMatrix();o.setMatrixAt(i,d.matrix)}o.instanceMatrix.needsUpdate=true}
}
function pin(txt){let b=document.createElement('span');b.className='tag';b.textContent=txt;document.querySelector('#labels').append(b);return b}
export async function vehicles(scene,yard){
 let loader=new GLTFLoader();
 let [ax,wl]=await Promise.all(['scania_axl','wl01_loader'].map(async n=>(await loader.loadAsync('./assets/models/'+n+'.glb')).scene));
 let original=new T.MeshStandardMaterial({vertexColors:true,metalness:.19,roughness:.49,side:T.DoubleSide});
 for(let a of [ax,wl])a.traverse(o=>{if(o.isMesh){o.material=original;o.castShadow=true;o.receiveShadow=true}});
 let rig=grp(scene);rig.scale.setScalar(scale);rig.rotation.y=Math.PI/2;rig.add(wl);
 let arm=wl.getObjectByName('arm'),bucket=wl.getObjectByName('bucket');arm.add(bucket);bucket.position.set(.34,0,0);
 const loaderLabel=pin('WL-01'),fillBucket=particles(bucket,42);
 for(let s of [-1,1])sign(wl,'WL-01',.077,.019,-.18,.17,s*.091).rotation.y=s<0?Math.PI:0;
 let rods=[-1,1].map(s=>bar(wl,'#b8c3cf',V(),V(0,1,0),.006));
 let trucks=[],beams=[];
 const beamGeo=new T.ConeGeometry(.75,3.2,16,1,true);beamGeo.rotateZ(Math.PI/2);beamGeo.translate(1.6,0,0);
 for(let i=0;i<4;i++){
  let root=grp(scene),model=ax.clone(),body=grp(root);body.add(model);body.scale.setScalar(scale);
  let holo=new T.MeshPhongMaterial({color:0x10dbfa,emissive:0x00677a,transparent:true,opacity:.69,depthWrite:true});
  if(i){model.traverse(o=>{if(o.isMesh)o.material=holo});for(let k of ['bed','body']){
   let m=model.getObjectByName(k);m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry,50),new T.LineBasicMaterial({color:0x89ffff,transparent:true,opacity:.38})))
  }}
  sign(body,'SCANIA',.11,.026,.338,.112,0).rotation.y=Math.PI/2;
  let status=model.getObjectByName('status');status.material=glow('#fffada');
  for(let j of [-1,1]){box(body,white,.337,.069,.083*j,.003,.003,.02);box(body,white,.337,.075,.092*j,.003,.015,.003)}
  let bed=model.getObjectByName('bed'),fill=particles(bed,140),label=pin('AXL-0'+(i+1)),link=line(scene,41,'#28dabd',true),spark=mesh(scene,rock,glow('#98fff3'));spark.scale.setScalar(.092);
  let ram=bar(body,'#b3bdc0',V(),V(0,1,0),.01);
  let beam=new T.Mesh(beamGeo,new T.MeshBasicMaterial({color:i?0x6fe9ff:0xfff0c0,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
  beam.position.set(1.36,.36,0);beam.visible=false;root.add(beam);beams.push(beam);
  trucks.push({root,body,model,fill,bed,label,link,spark,status,ram,wheels:Array.from({length:8},(_,k)=>model.getObjectByName('wheel'+k))})
 }
 let truck=trucks[0].root,ghost=ax.clone();ghost.scale.setScalar(scale);ghost.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0xe1eafa,transparent:true,opacity:.25,depthWrite:false})});truck.add(ghost);
 let ghostline=line(truck,5,'#ffffff',true);ghostline.material.dashSize=.15;ghostline.material.gapSize=.08;write(ghostline,[V(-1.35,.98,-.43),V(1.35,.98,-.43),V(1.35,.98,.43),V(-1.35,.98,.43),V(-1.35,.98,-.43)]);
 let gapLabel=pin('Δgap'),arrow=grp(truck);box(arrow,glow('#ffb100'),0,0,.5,.028,.04,1);
 for(let j of [-1,1])for(let s of [-1,1])bar(arrow,glow('#ffd633'),V(0,0,j<0?0:1),V(s*.08,0,j<0?.14:.86),.017);
 let border=grp(truck),led=glow('#39ff99');for(let j of [-1,1]){
 box(border,led,0,0,j*.56,3.13,.036,.052);box(border,led,j*1.54,0,0,.05,.036,1.15)}
 let dust=particles(truck,35,new T.MeshBasicMaterial({color:0xffefca,opacity:.17,transparent:true,depthWrite:false})),fall=particles(scene,65),skid=grp(truck);
 for(let j of [-1,1])box(skid,glow('#ff5425'),-1.86,.065,.35*j,2.3,.024,.092);
 let rays=Array.from({length:52},()=>line(truck,2,'#23f5a5')),hits=particles(truck,52,glow('#ff532c'));
 function rod(o,a,b){let u=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=u.length();o.quaternion.setFromUnitVectors(V(0,1,0),u.normalize())}
 function update(f){
  let load=f.cars.find(c=>c.job==='LOADING'),dump=f.cars.find(c=>c.job==='DUMPING'),t=(load?.work||0)%4;
  let approach=smooth(.35,1.89,t)-smooth(2.84,3.83,t),lift=smooth(.24,1.6,t)-smooth(3.22,4,t),tilt=smooth(1.9,2.4,t)-smooth(2.71,3.03,t);
  rig.position.copy(yard.station).add(V(-.52,0,3.12-1.76*approach));
  arm.rotation.z=(-12+56*lift)*Math.PI/180;bucket.rotation.z=(12-68*tilt)*Math.PI/180-arm.rotation.z;
  for(let k=0;k<4;k++)wl.getObjectByName('wheel'+k).rotation.z=-approach*1.76/.26;
  rods.forEach((o,i)=>{let z=(2*i-1)*.041;rod(o,V(.071,.082,z),V(.154,-.012,z).applyQuaternion(arm.quaternion).add(arm.position))});
  fillBucket(load?Math.floor(42*smooth(0,.4,t)*(1-smooth(2.1,2.72,t))):0,(i,o)=>{o.position.set(.03+.023*(i%4),-.006+.016*Math.floor(i/32),-.1+.027*(Math.floor(i/4)%8));o.scale.setScalar(.014)});
  loaderLabel.textContent='WL-01 · '+(load?'LOAD':'READY');
  let level=f.emergency?'#ff3325':f.mode==='NORMAL'?'#12ff96':'#ffb618';
  let side=f.gap*.014,noise=f.lambda<.5;
  trucks.forEach(({root,body,model,wheels,status,fill,bed,label,link,spark,ram},i)=>{
   let c=f.cars[i],{p,dir,lat}=pose(c.s);root.position.copy(p);root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir,lat.clone().cross(dir),lat));
   body.position.z=i?0:side;
   let steering=pose(c.s+.8).dir.dot(lat);
   wheels.forEach((o,j)=>{o.rotation.order='YZX';o.rotation.y=j<4?-steering*.68:0;o.rotation.z=-(j<4?c.distance:c.rear)/.156});
   model.getObjectByName('rotor').rotation.y=f.time*13;
   bed.rotation.z=c.job==='DUMPING'?.73304*(smooth(.25,1.52,c.work)-smooth(2.72,3.92,c.work)):0;
   rod(ram,V(-.05,.08,0),V(.268,0,0).applyQuaternion(bed.quaternion).add(bed.position));
   fill(Math.round(140*c.fill),(k,o)=>{o.position.set(.045+(k%10)*.027,.015+Math.floor(k/50)*.023+.006*Math.sin(k),-.056+.028*(Math.floor(k/10)%5));o.scale.setScalar(.018)});
   status.material.color.set(i?'#b2ffff':level);
   label.textContent='AXL-0'+(i+1)+' · '+(c.state==='HAUL_DOWN'?'HAUL':c.state.replaceAll('_',' '));label.className='tag '+(i?'dt':'real');
   let end=p.clone().add(V(0,1,0)),broken=!i&&(f.inputs.delay>65||f.inputs.loss>1);
   link.material.color.set(broken?(Math.sin(f.time*11)>0?'#ff411c':'#ffc52b'):'#50f2e3');link.material.transparent=true;link.material.opacity=broken?.99:.48;link.material.dashSize=broken?.52:2.4;link.material.gapSize=broken?.77:.1;
   write(link,Array.from({length:41},(_,j)=>yard.tower.clone().lerp(end,j/40).add(V(0,Math.sin(j*Math.PI/40)*3,0))));
   let v=((broken?Math.floor(f.time*4)/4:f.time)*.46+i*.23)%1;spark.position.copy(yard.tower).lerp(end,v).y+=Math.sin(Math.PI*v)*3
  });
  let gh=f.inputs.ghost||side>.28;ghost.visible=ghostline.visible=arrow.visible=gh;arrow.position.set(.22,1.26,0);arrow.scale.z=Math.max(side,.13);gapLabel.hidden=!gh;gapLabel.textContent='Δgap  '+f.gap+' mm  /  '+side.toFixed(2)+' m';
  border.position.set(0,.058,side);border.scale.setScalar(f.factor);led.color.set(level);if(f.emergency)led.color.multiplyScalar(.78+.22*Math.cos(10*f.time));
  skid.visible=f.slip>.5;skid.position.z=side;
  dust(noise?35:0,(i,o)=>{o.position.set(Math.cos(i*3.2+f.time*.47)*1.45,.41+.38*(i%4),side+Math.sin(5*i+f.time*.33)*.95);o.scale.setScalar(.49+.18*Math.sin(i+f.time))});
  let pts=[];rays.forEach((o,i)=>{let a=i*Math.PI/26+f.time*.42,bad=noise&&(i%4===1),r=bad?.71+.33*Math.cos(i+f.time):2.36;
   let p=V(.56,.89,side),q=V(p.x+r*Math.cos(a),p.y,p.z+r*Math.sin(a));o.visible=!noise||i%7!==0;o.material.color.set(bad?'#ff4325':'#19dd90');o.material.transparent=true;o.material.opacity=bad?1:.55;write(o,[p,q]);if(bad)pts.push(q)});
  hits(pts.length,(i,o)=>o.position.copy(pts[i]));
  let unloading=dump&&dump.work>1.23&&dump.work<2.67,loading=load&&t>2.11&&t<2.86;
  let lip=bucket.localToWorld(V(.139,-.03,0)),rear=dump?trucks[dump.id].bed.localToWorld(V(-.052,.089,0)):V();
  fall((loading?32:0)+(unloading?32:0),(i,o)=>{let q=(f.time*2.8+i*.371)%1,first=loading&&i<32,a=first?lip:rear,b=first?yard.station.clone().add(V(-.52,.52,0)):V(yard.hx,.12,yard.hz);o.position.copy(a).lerp(b,q*q);o.position.x+=.24*Math.sin(i);o.position.z+=.16*Math.cos(i*6.1);o.scale.setScalar(.066)})
 }
 return {trucks,rig,update,beams,labels:[[rig,loaderLabel,1.55],...trucks.map(t=>[t.root,t.label,1.39]),[truck,gapLabel,1.78]]}
}
