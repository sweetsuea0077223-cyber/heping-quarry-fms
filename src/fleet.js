import {operations} from './operations.js';
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {box,bar,mesh,sign,grp,V,glow} from './world.js';
import {drivePose,dumpS,pose,smooth,clamp} from './sim/fmsEngine.js';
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
 const names=['scania_axl','wl01_loader','scania_r560'];
 const totals=[2917088,5282392,2131348],received=[0,0,0];
 let done=0;
 const report=(msg='下載車輛模型')=>{
  const pct=received.reduce((a,v)=>a+v,0)/3;
  window.bootProgress(msg,5+90*pct,'模型 '+done+' / 3　·　'+Math.round(100*pct)+'%');
 };
 async function load(n,i){
  for(let attempt=0;attempt<3;attempt++){
   const compressed=attempt<2&&typeof DecompressionStream!=='undefined';
   const path='./assets/models/'+n+'.glb'+(compressed?'.gz':'');
   const abort=new AbortController();
   let timer;
   const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>abort.abort(),45000)};
   try{
    reset();
    const res=await fetch(path+(attempt?'?retry='+Date.now():''),{signal:abort.signal});
    if(!res.ok)throw Error('HTTP '+res.status);
    const size=Number(res.headers.get('content-length'))||totals[i];
    const reader=res.body.getReader(),parts=[];let bytes=0;
    for(;;){
     const {done:end,value}=await reader.read();if(end)break;
     reset();parts.push(value);bytes+=value.length;received[i]=Math.min(.99,bytes/size);report()
    }
    clearTimeout(timer);
    let data=await new Blob(parts).arrayBuffer();
    if(new Uint8Array(data)[0]===31)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if(data.byteLength!==totals[i])throw Error('檔案不完整');
    const model=await loader.parseAsync(data,'');
    done++;received[i]=1;report();return model.scene;
   }catch(e){
    if(attempt===2)throw Error(n+' 無法載入，'+e.message);
    received[i]=0;report('重新下載 '+n);
   }finally{clearTimeout(timer)}
  }
 }
 report();
 let [ax,wl,tractor]=await Promise.all(names.map(load));
 window.bootProgress('正在建立場景與光影',97,'車輛模型已就緒');

 let original=new T.MeshStandardMaterial({vertexColors:true,metalness:.19,roughness:.49,side:T.DoubleSide});
 for(let a of [ax,wl,tractor])a.traverse(o=>{if(o.isMesh){o.material=original;o.castShadow=true;o.receiveShadow=true}});
 const ops=operations(scene,yard,wl,tractor,pin,ore);
 const maintenance=ax.clone();maintenance.scale.setScalar(4);maintenance.position.set(8,4.25,-18.2);scene.add(maintenance);
 const radar=grp(scene);for(let i=-3;i<=3;i++){const ray=line(radar,2,'#54ddff');write(ray,[V(1.3,.55,0),V(5,.55,i*.52)])}
 let trucks=[],beams=[];
 const beamGeo=new T.ConeGeometry(.75,3.2,16,1,true);beamGeo.rotateZ(Math.PI/2);beamGeo.translate(1.6,0,0);
 for(let i=0;i<8;i++){
  let root=grp(scene),model=ax.clone(),body=grp(root);body.add(model);body.scale.setScalar(scale);
  sign(body,'SCANIA',.11,.026,.338,.112,0).rotation.y=Math.PI/2;
  for(let side of [-1,1])sign(body,'0'+(i+1),.067,.042,.157,.129,side*.1025,'#fff4ca','#8e2d11').rotation.y=side<0?Math.PI:0;
  let status=model.getObjectByName('status');status.material=glow('#fffada');
  for(let j of [-1,1]){box(body,white,.337,.069,.083*j,.003,.003,.02);box(body,white,.337,.075,.092*j,.003,.015,.003)}
  let bed=model.getObjectByName('bed'),fill=particles(bed,140),label=pin('AXL-0'+(i+1)),link=line(scene,41,'#28dabd',true),spark=mesh(scene,rock,glow('#98fff3'));spark.scale.setScalar(.092);
  let ram=bar(body,'#b3bdc0',V(),V(0,1,0),.01);
  let beam=new T.Mesh(beamGeo,new T.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
  beam.position.set(1.36,.36,0);beam.visible=false;root.add(beam);beams.push(beam);
  trucks.push({root,body,model,fill,bed,label,link,spark,status,ram,wheels:Array.from({length:8},(_,k)=>model.getObjectByName('wheel'+k))})
 }
 let truck=trucks[0].root,ghost=ax.clone();ghost.scale.setScalar(scale);ghost.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0xe1eafa,transparent:true,opacity:.25,depthWrite:false})});truck.add(ghost);
 let ghostline=line(truck,5,'#ffffff',true);ghostline.material.dashSize=.15;ghostline.material.gapSize=.08;write(ghostline,[V(-1.35,.98,-.43),V(1.35,.98,-.43),V(1.35,.98,.43),V(-1.35,.98,.43),V(-1.35,.98,-.43)]);
 let gapLabel=pin('Δgap'),arrow=grp(truck);box(arrow,glow('#ffb100'),0,0,.5,.028,.04,1);
 for(let j of [-1,1])for(let s of [-1,1])bar(arrow,glow('#ffd633'),V(0,0,j<0?0:1),V(s*.08,0,j<0?.14:.86),.017);
 let border=grp(truck),led=glow('#39ff99');for(let j of [-1,1]){
 box(border,led,0,0,j*.56,3.13,.036,.052);box(border,led,j*1.54,0,0,.05,.036,1.15)}
 let dust=particles(truck,35,new T.MeshBasicMaterial({color:0xffefca,opacity:.17,transparent:true,depthWrite:false})),falls=[particles(scene,65),particles(scene,65)],skid=grp(truck);
 for(let j of [-1,1])box(skid,glow('#ff5425'),-1.86,.065,.35*j,2.3,.024,.092);
 function scan(color,opacity){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(52*6),3));
  const obj=new T.LineSegments(g,new T.LineBasicMaterial({color,opacity,transparent:true}));
  obj.frustumCulled=false;truck.add(obj);g.lineMaterial=obj.material;return g
 }
 const normal=scan('#19dd90',.55),scatter=scan('#ff4325',1),hits=particles(truck,52,glow('#ff532c'));
 function rod(o,a,b){let u=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=u.length();o.quaternion.setFromUnitVectors(V(0,1,0),u.normalize())}
 function update(f){
  let load=f.cars.slice(0,4).find(c=>c.job==='LOADING'),dump=f.cars.slice(0,4).find(c=>c.job==='DUMPING'),t=(load?.work||0)-((load?.work||0)>=10?6:0);
  const level=f.emergency?'#ff3325':f.mode==='NORMAL'?'#12ff96':'#ffb618';
  let side=f.inc?.id===0&&f.inc.site?0:f.gap*.014*smooth(9,15,Math.abs(f.cars[0].s-dumpS)),noise=f.lambda<.5;
  trucks.forEach(({root,body,model,wheels,status,fill,bed,label,link,spark,ram},i)=>{
   let c=f.cars[i],{p,dir,lat}=drivePose(c);root.position.copy(p);root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir,lat.clone().cross(dir),lat));
   body.position.z=i?0:side;
   let steering=i>=4?0:pose(c.s+.8).dir.dot(lat);
   wheels.forEach((o,j)=>{o.rotation.order='YZX';o.rotation.y=j<4?-steering*.68:0;o.rotation.z=-(j<4?c.distance:c.rear)/.156});
   model.getObjectByName('rotor').rotation.y=f.time*13;
   bed.rotation.z=c.job==='DUMPING'?.73304*(smooth(.25,1.52,c.work)-smooth(2.72,3.92,c.work)):0;
   rod(ram,V(-.05,.08,0),V(.268,0,0).applyQuaternion(bed.quaternion).add(bed.position));
   fill(Math.round(140*c.fill),(k,o)=>{o.position.set(.045+(k%10)*.027,.015+Math.floor(k/50)*.023+.006*Math.sin(k),-.056+.028*(Math.floor(k/10)%5));o.scale.setScalar(.018)});
   status.material.color.set(i?'#fffada':level);
   label.textContent='AXL-0'+(i+1)+' · '+(c.state==='HAUL_DOWN'?'HAUL':c.state.replaceAll('_',' '));label.className='tag '+(i?'dt':'real');
   let end=p.clone().add(V(0,1,0)),take=f.inc?.id===i&&f.inc.type==='vr',broken=(!i&&(f.inputs.delay>65||f.inputs.loss>1))||(f.inc?.type==='sensor'&&f.inc.id===i&&!!f.inc.site);
   link.material.color.set(broken?(Math.sin(f.time*11)>0?'#ff411c':'#ffc52b'):take?'#ffb436':'#50f2e3');link.material.transparent=true;link.material.opacity=broken||take?.99:.48;link.material.dashSize=broken?.52:2.4;link.material.gapSize=broken?.77:.1;
   write(link,Array.from({length:41},(_,j)=>yard.tower.clone().lerp(end,j/40).add(V(0,Math.sin(j*Math.PI/40)*3,0))));
   let v=((broken?Math.floor(f.time*4)/4:f.time)*.46+i*.23)%1;spark.position.copy(yard.tower).lerp(end,v).y+=Math.sin(Math.PI*v)*3
  });
  radar.visible=f.radar;radar.position.copy(truck.position);radar.quaternion.copy(truck.quaternion);
  let gh=f.inputs.ghost||side>.28;ghost.visible=ghostline.visible=arrow.visible=gh;arrow.position.set(.22,1.26,0);arrow.scale.z=Math.max(side,.13);gapLabel.hidden=!gh;gapLabel.textContent='Δgap  '+f.gap+' mm  /  '+side.toFixed(2)+' m';
  border.position.set(0,.058,side);border.scale.setScalar(f.factor);led.color.set(level);if(f.emergency)led.color.multiplyScalar(.78+.22*Math.cos(10*f.time));
  skid.visible=f.slip>.5;skid.position.z=side;
  dust(noise?35:0,(i,o)=>{o.position.set(Math.cos(i*3.2+f.time*.47)*1.45,.41+.38*(i%4),side+Math.sin(5*i+f.time*.33)*.95);o.scale.setScalar(.49+.18*Math.sin(i+f.time))});
  normal.lineMaterial.opacity=f.testing?.08:.55;scatter.lineMaterial.opacity=f.testing?.22:1;let pts=[];normal.setDrawRange(0,0);scatter.setDrawRange(0,0);
  for(let i=0;i<(f.cars[0].off?0:52);i++){
   if(noise&&i%7===0)continue;
   let a=i*Math.PI/26+f.time*.42,bad=noise&&i%4===1,r=bad?.71+.33*Math.cos(i+f.time):2.36;
   const g=bad?scatter:normal,n=g.drawRange.count,x=.56+r*Math.cos(a),z=side+r*Math.sin(a);
   g.attributes.position.setXYZ(n,.56,.89,side).setXYZ(n+1,x,.89,z);g.drawRange.count+=2;
   if(bad)pts.push(V(x,.89,z))
  }
  normal.attributes.position.needsUpdate=scatter.attributes.position.needsUpdate=true;
  hits(pts.length,(i,o)=>o.position.copy(pts[i]));
  ops.update(f,trucks,load,dump);
  for(let region=0;region<2;region++){
  const group=f.cars.slice(region*4,region*4+4),load=group.find(c=>c.job==='LOADING'),dump=group.find(c=>c.job==='DUMPING'),fall=falls[region],t=(load?.work||0)-((load?.work||0)>=10?6:0);
  const bucket=ops.machines[2*region+((load?.work||0)>=10?1:0)].bucket;
  let unloading=dump&&dump.work>1.23&&dump.work<2.67,loading=!region&&f.manualLoader?f.manualLoader.pour>0:load&&t>6.55&&t<7.51;
  let lip=bucket.localToWorld(V(.139,-.03,0)),rear=dump?trucks[dump.id].bed.localToWorld(V(-.052,.089,0)):V();
  fall((loading?32:0)+(unloading?32:0),(i,o)=>{let q=(f.clock*2.8+i*.371)%1,first=loading&&i<32,a=first?lip:rear,b=first?(region?V(-27,4.2,-25.52):yard.station.clone()).add(V(-.52,.52,0)):V(yard.hx,region?4.75:.55,region?-28.48:yard.hz);o.position.copy(a).lerp(b,q*q);if(!first){o.position.x=a.x+(b.x-a.x)*q;o.position.y+=.74*Math.sin(q*Math.PI)}o.position.x+=.18*Math.sin(i);o.position.z+=.16*Math.cos(i*6.1);o.scale.setScalar(.066)})
 }
 }
 return {ops,trucks,rig:ops.machines[0].rig,update,beams,labels:[...ops.labels,...trucks.map(t=>[t.root,t.label,1.39]),[truck,gapLabel,1.78]]}
}
