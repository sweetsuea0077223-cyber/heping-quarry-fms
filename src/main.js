import {research} from './research.js';
import {recovery} from './recovery.js';import {incident} from './sim/fmsEngine.js';import {cockpit,language,english,tr,status,translate} from './cockpit.js';
import * as T from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {Fleet,smooth} from './sim/fmsEngine.js';
import {world,V} from './world.js';
import {vehicles} from './fleet.js';
const $=id=>document.getElementById(id),f=new Fleet(),s=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.08,240),r=new T.WebGLRenderer({alpha:true,antialias:true});
r.setPixelRatio(Math.min(devicePixelRatio,1.25));r.shadowMap.enabled=true;r.shadowMap.type=T.BasicShadowMap;r.shadowMap.autoUpdate=false;let shadowT=-200;
document.body.append(r.domElement);const ctl=new OrbitControls(cam,r.domElement);ctl.maxPolarAngle=1.48;ctl.maxDistance=160;ctl.minDistance=4;ctl.enableDamping=true;ctl.dampingFactor=.08;
const sky=new T.HemisphereLight(0xfffaff,0x94846c,1.86),sun=new T.DirectionalLight(0xfff1db,2.26);
sun.position.set(24,42,18);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;s.add(sun,sky);
window.bootProgress("正在建立地形",4);
const yard=world(s);
cam.aspect=innerWidth/Math.max(1,innerHeight);cam.updateProjectionMatrix();
r.setSize(innerWidth,innerHeight);cam.position.set(9,48.5,69.5);ctl.target.set(-8,-.5,1.5);ctl.update();
r.shadowMap.needsUpdate=true;r.render(s,cam);
const fleet=await vehicles(s,yard);
const rescue=recovery(s,fleet);let night=false;let view=0,speed=1,pause=false,script=-1,follow=V();
const isMob=()=>innerWidth<=940;
function syncButtons(){
 const c=document.body.classList;
 $('hide').textContent=c.contains('clean')?'顯示介面':'隱藏介面';
 $('panel').textContent=c.contains('fold')?(isMob()?'調度面板':'展開側欄'):(isMob()?'收合面板':'收合側欄');
}
function resize(){
 const mob=isMob(),aspect=innerWidth/Math.max(1,innerHeight);
 cam.aspect=aspect;
 cam.fov=aspect<.85?Math.min(64,Math.round(36/Math.max(.52,aspect))):35;
 cam.clearViewOffset();if(f.role)cam.fov=f.role==='desk'?(aspect<.85?89:72):(aspect<.85?99:76);
 if(!f.role&&!mob&&!document.body.classList.contains('clean')&&!document.body.classList.contains('fold')){
  cam.setViewOffset(innerWidth,innerHeight,135,24,innerWidth,innerHeight);
 }
 cam.updateProjectionMatrix();
 r.setSize(innerWidth,innerHeight);
 syncButtons();
}
if(isMob())document.body.classList.add('fold');
window.onresize=resize;resize();
const presets=[[[-1,0,-8],[12,66,83]],[[0,.6,0],[5,3.8,6]],[[-27.52,5.15,-5.15],[2,9,-14]],[[4,2,0],[.05,13,15]],[[14.76,.59,9.72],[.06,12,-8.6]],[[-1,0,-9],[0,112,.01]],[[-4,3.09,14.65],[-3.8,1.14,6.45]],[[12.25,1.04,14.53],[-3.5,1.49,5.5]],[[-1,.6,14.53],[0,26,79]],[[-27,5,-22],[2,10,-15]],[[3,4.8,-21.8],[2,13,-20]],[[27,1,-21],[5,7,11]],[[20,.8,14.53],[-4,7,11]],[[-9,3,14.56],[-1.6,2,15]],[[2,4.6,-24],[3,14,-22]],[[0,2,0],[4,8,12]]];
function haulCenter(){
 const a=f.roads[tracked];
 return a.phase==='RETURN'?-32+63.4*smooth(3,0,a.timer):Math.max(-32,Math.min(31.4,a.x+1.72))
}
let haulFollow=0,tracked=0;
$('radar').onclick=()=>{if(f.emergency)return;f.radarTest();go(1)};
for(const id of ['hydraulic','thermal'])$(id).onclick=()=>{f.requestRepair(id==='hydraulic'?'液壓異常':'冷卻異常');go(14)};
function go(i){if(i===7)tracked=view===7?(tracked+1)%4:f.haul.id;view=i;let [p,d]=presets[i];ctl.target.set(...p);if(i===7)ctl.target.x=haulFollow=haulCenter();if(i===1){follow.copy(fleet.trucks[0].root.position);ctl.target.add(follow)}const pull=isMob()&&innerWidth<innerHeight?(i===0?1.16:i===5?1.22:i===8?1.45:1.18):1;cam.position.copy(ctl.target).add(V(...d).multiplyScalar(pull));ctl.update();[...$('views').children].forEach((b,j)=>b.classList.toggle('active',j===i))}
'全景小世界 跟拍AXL 裝載站 窄道交會 破碎站 俯視 VR操作室 R560外運 聯外車道 北礦區 維修廠 築路 等候區 調度室 救援 原礦場救援'.split(' ').forEach((n,i)=>{let b=document.createElement('button');b.onclick=()=>go(i);b.textContent=n;$('views').append(b)});go(0);
for(let k of ['slip','dust','ghost','delay','loss'])$(k).oninput=()=>f.inject({[k]:$(k).type==='range'?+$(k).value:$(k).checked});
$('reset').onclick=()=>{script=-1;f.clear()};$('demo').onclick=()=>{f.clear();pause=false;script=f.time;go(1);if(isMob()){document.body.classList.add('fold');resize()}};
$('pause').onclick=()=>pause=!pause;$('speed').onclick=()=>speed=3-speed;$('tags').onclick=()=>$('labels').hidden=!$('labels').hidden;
for(let k of ['hide','panel'])$(k).onclick=()=>{document.body.classList.toggle(k==='hide'?'clean':'fold');resize()};
['day','sunset','night'].forEach((k,i)=>$(k).onclick=()=>{
 night=i===2;sky.intensity=[1.86,1.35,.67][i];sun.intensity=[2.26,2.35,.42][i];sun.color.set([0xfff1db,0xff9854,0x86aaff][i]);document.body.style.background=['linear-gradient(#749bac,#c4d9d7)','linear-gradient(#926478,#ffbf83)','linear-gradient(#081727,#20394a)'][i];yard.lights.forEach(o=>o.visible=i>0);fleet.beams.forEach(o=>o.visible=i>0);s.fog=i===2?new T.Fog(0x0b1a28,70,150):null;sky.groundColor.set([0x94846c,0x8a6a5a,0x223040][i])
});$('day').click();

language();
const pov=cockpit(f,fleet,rescue,s,cam,ctl,go,resize,()=>{pause=false;script=-1});
for(const b of document.querySelectorAll('[data-job]'))b.onclick=()=>{
 if(!incident(f,b.dataset.job))return;
 pause=false;go(15);if(isMob()){document.body.classList.add('fold');resize()}
};
function hud(){
 $('study').textContent=tr('RQ 實驗','RQ Lab');
 syncButtons();for(const k of ['hide','panel'])$(k).textContent=translate($(k).textContent);

 const u=f.inputs,col=f.emergency?'#ff7968':f.factor>1?'#ffc757':'#65ebbf';
 for(let k in u)$(k)[$(k).type==='range'?'value':'checked']=u[k];
 $('ms').textContent=u.delay+' ms';$('pct').textContent=u.loss+'%';$('pause').textContent=pause?tr('播放','Play'):tr('暫停','Pause');$('speed').textContent=speed+'×';
 $('stats').textContent='● '+f.mode+'　 /　 '+Math.floor(f.time)+tr(' s　 /　 無人車卸料 ',' s / AXL ')+f.trips+tr(' 趟 · R560 外運 ',' trips · R560 ')+f.shipped+tr(' 車',' trips');$('stats').style.color=col;
 $('health').textContent=tr('定位信心 Cloc　','Confidence Cloc ')+f.conf.toFixed(2);$('meter').style.cssText='background:'+col+';width:'+100*f.conf+'%';
 $('metrics').textContent='Slip '+f.slip.toFixed(2)+'　λmin '+f.lambda.toFixed(2)+'　Δ '+f.gap+' mm';$('alarm').hidden=!f.emergency;
 $('units').innerHTML=[...f.cars.map(c=>['AXL-0'+(c.id+1)+(c.id?' [SIM]':' [REAL]'),c.state]),...fleet.ops.machines.map((o,i)=>['WL-0'+(i+1)+' VR TELEOP',o.task]),...f.roads.map(a=>['R560-0'+(a.id+1),a.phase])].map(([a,b])=>'<label>'+a+'<b>'+status(b)+'</b></label>').join('');
 const job=f.service;

 const j=f.inc;
 $('flow').textContent=tr('南 ','S ')+(f.trips-f.north)+tr('　北 ','  N ')+f.north+tr('　庫存 ','  Stock ')+f.stock+tr('　已修 ','  Fixed ')+(f.fixed+f.recovered)+tr('　繞行 ','  Pass ')+f.by;
 $('ticket').textContent=job?translate(job.type)+' · '+(job.id<0?tr('等待北線滿載車','Waiting for load'):'AXL-0'+(job.id+1))+' · '+status(job.phase):tr('維修車待命 · AXL-09 例行保養','Crew ready · AXL-09 maintenance');
 const avg=f.cars.reduce((v,c)=>v+Math.abs(c.speed||0),0)/8;
 $('production').textContent=tr('產能維持率 ','Throughput ')+(f.clock<60?'—':Math.round(6000*f.scores.length/Math.min(120,f.clock)/4.8)+'%')+tr(' · 均速 ',' · Avg ')+avg.toFixed(2)+' m/s'+(f.hazard?tr(' · 避滑',' · Hazard'):'');
 $('southJob').textContent=(j?'AXL-0'+(j.id+1)+' · '+status(j.phase):tr('南線待命','South ready'))+(j?.human?tr(' · 人員禁行區',' · HUMAN ZONE'):f.bypass||j?.type==='tow'?tr(' · 旁道交替通行',' · Alternate'):f.hold?' · HOLD':tr(' · 滿載主道／空車旁道',' · Main loaded / Side empty'));
 for(const b of document.querySelectorAll('[data-job],#hydraulic,#thermal'))b.disabled=!!(j||job||f.emergency);
 document.querySelector('[data-role=tech]').disabled=!!(job||f.emergency||j&&['vr','slow'].includes(j.type));
 $('radar').disabled=f.emergency||f.radar;
 $('radar').textContent=f.radar?tr('雷達輔助中 · ','Radar · ')+Math.ceil(f.radarEnd-f.clock)+tr(' 秒',' s'):tr('粉塵遮蔽 · 雷達續行','Dust · Radar fallback');
 $('log').innerHTML=f.logs.map(([t,m])=>Math.floor(t)+'s　'+translate(m)).join('<br>')

}
// Draw shared primitives together. Keep the original nodes for animation and picking.
const batches=[];
{
 const groups=new Map();
 s.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||o.isInstancedMesh||!m||m.transparent||m.map||m.vertexColors||m.side!==T.FrontSide||o.name.startsWith('wheel')||!(m.isMeshLambertMaterial||m.isMeshBasicMaterial)||m.emissive?.getHex())return;
  const key=[o.geometry.id,m.type,o.castShadow,o.receiveShadow].join('/');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(o)
 });
 for(const nodes of groups.values()){
  if(nodes.length<5)continue;
  const first=nodes[0],mat=first.material.clone();mat.color.set(0xffffff);
  const group=new T.InstancedMesh(first.geometry,mat,nodes.length);
  group.frustumCulled=false;group.castShadow=first.castShadow;group.receiveShadow=first.receiveShadow;
  group.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(const o of nodes)o.layers.disable(0);
  s.add(group);batches.push({nodes,group})
 }
}
function syncBatches(){
 s.updateMatrixWorld();
 for(const {nodes,group} of batches){
  let n=0;
  outer:for(const o of nodes){
   for(let a=o;a;a=a.parent)if(!a.visible)continue outer;
   group.setMatrixAt(n,o.matrixWorld);group.setColorAt(n++,o.material.color)
  }
  group.count=n;group.instanceMatrix.needsUpdate=true;
  if(group.instanceColor)group.instanceColor.needsUpdate=true
 }
}
const lab=research(s,cam,ctl,resize,go);
let prev=performance.now(),last=0,frames=0,fpsT=performance.now(),fps=0;
function tick(now){
 let dt=Math.min(.12,(now-prev)/1000);prev=now;frames++;if(now-fpsT>1000){fps=Math.round(frames*1000/(now-fpsT));frames=0;fpsT=now}
 if(!lab.active&&!pause){const rate=f.role==="tech"?pov.rate():speed;pov.input(dt*rate);f.step(dt*rate)}
 if(!lab.active&&script>=0){let t=f.time-script;if(t>16){f.clear();script=-1}else f.inject({slip:t>2,ghost:t>4,dust:t>7,delay:t>10?180:0,loss:t>10?5:0})}
 const test=lab.step(dt),shown=test||f;
 fleet.update(shown);yard.update(shown);rescue.update(shown,night);
 for(let i=1;i<=3;i++){
  const t=fleet.trucks[i],visible=!test||(i===1&&test.cars[1].distance<26);
  t.root.visible=t.link.visible=t.spark.visible=visible
 }
 if(lab.active){lab.frame()}else if(!f.role){
 if(view===15){
  const j=f.inc;
  const t=j?.phase==='APPROACH'||j?.phase==='RETURN TO LINE'?fleet.trucks[j.id].root.position:j?.phase==='DISPATCH'?rescue.van.position:j?.phase==='DEPART'?rescue.van.position:['TOW','SHOP','RELEASE'].includes(j?.phase)?rescue.tow.position.clone().lerp(fleet.trucks[j.id].root.position,.57):j?.site?j.site.clone().lerp(rescue.van.position,j.human?.32:0):rescue.van.position;
  const delta=t.clone().sub(ctl.target).multiplyScalar(1-Math.exp(-dt*6));cam.position.add(delta);ctl.target.add(delta)
 }
 if(view===7){const dx=haulCenter()-haulFollow;cam.position.x+=dx;ctl.target.x+=dx;haulFollow+=dx}
 if(view===1){let a=fleet.trucks[0].root.position,d=a.clone().sub(follow);cam.position.add(d);ctl.target.add(d);follow.copy(a)}
 ctl.update()}pov.render(now/1000);wheelDetail();syncBatches();if(!lab.active&&!f.role&&(view===6||view===13||cam.position.distanceTo(V(-4,3.09,15))<12))fleet.ops.feed(r,now/1000);if(now-shadowT>(cam.position.y>36?380:120)){r.shadowMap.needsUpdate=true;shadowT=now}r.render(s,cam);if(window.bootReady){window.bootReady();window.bootReady=null}
 const placed=[],mobSlim=isMob()&&(view===0||view===5);for(let [o,b,h] of fleet.labels){let p=o.position.clone();p.y+=h;p.project(cam);let x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2;
  const keepMob=b.textContent.startsWith('AXL-01')||b.textContent.startsWith('R560-01')||b.textContent.startsWith('Δ');
  if(f.role||view===15&&f.inc&&o!==fleet.trucks[f.inc.id].root||(mobSlim&&!keepMob)||(view===0||view===5)&&b.textContent.includes("WL-")||b.hidden||Math.abs(p.z)>1||view===6||view===13||x<40||x>innerWidth-40||y<34||y>innerHeight-6){b.style.display='none';continue}
  // 標籤防重疊：與已放置標籤太近就往上疊
  for(let k=0;k<6;k++){let hit=placed.find(q=>Math.abs(q[0]-x)<130&&Math.abs(q[1]-y)<21);if(!hit)break;y=hit[1]-22}
  placed.push([x,y]);b.style.left=x+'px';b.style.top=y+'px';b.style.display=''}
 if(now-last>120){hud();last=now}requestAnimationFrame(tick)
}
// Keep the authored tread and hubs close up. Use cylindrical tires in distant views.
const tires=[];
s.traverse(o=>{
 if(!o.isMesh||!/^wheel[0-7]$/.test(o.name))return;
 const g=o.geometry;g.computeBoundingBox();
 const size=g.boundingBox.getSize(V()),center=g.boundingBox.getCenter(V());
 const low=new T.CylinderGeometry(size.y/2,size.y/2,size.z,16).rotateX(Math.PI/2).translate(...center.toArray());
 const colors=[],rubber=new T.Color('#292c31'),steel=new T.Color('#69747a');
 for(let i=0;i<low.attributes.position.count;i++)colors.push(...(i<34?rubber:steel).toArray());
 low.setAttribute('color',new T.Float32BufferAttribute(colors,3));tires.push([o,g,low]);
});
// Collapse subpixel geometry for the far overview only. Retain authored normals and colors.
const distant=[],coarse=new Map();
s.traverse(o=>{
 if(!o.isMesh||!['body','Cab','bucket','arm','bed'].includes(o.name))return;
 const g=o.geometry,pos=g.attributes.position;
 if(!pos||pos.count<600)return;
 if(!coarse.has(g)){
  g.computeBoundingBox();
  const scale=65/g.boundingBox.getSize(V()).length(),bins=new Map(),keys=[];
  for(let i=0;i<pos.count;i++){
   const key=Math.round(pos.getX(i)*scale)*65536+Math.round(pos.getY(i)*scale)*256+Math.round(pos.getZ(i)*scale);
   if(!bins.has(key))bins.set(key,i);
   keys.push(bins.get(key))
  }
  const ids=[],points=[],remap=new Map();
  const id=i=>keys[g.index?g.index.getX(i):i];
  for(let i=0;i<(g.index?.count||pos.count);i+=3){
   const a=id(i),b=id(i+1),c=id(i+2);
   if(a===b||b===c||c===a)continue;
   for(const v of [a,b,c]){
    if(!remap.has(v)){remap.set(v,points.length);points.push(v)}
    ids.push(remap.get(v))
   }
  }
  const low=new T.BufferGeometry();
  for(const [key,attr] of Object.entries(g.attributes)){
   const data=new Float32Array(points.length*attr.itemSize);
   points.forEach((v,i)=>{for(let j=0;j<attr.itemSize;j++)data[i*attr.itemSize+j]=attr.getComponent(v,j)});
   low.setAttribute(key,new T.BufferAttribute(data,attr.itemSize))
  }
  low.setIndex(ids);coarse.set(g,low)
 }
 distant.push([o,g,coarse.get(g)])
});
const eye=new T.Vector3();
function wheelDetail(){
 for(const [o,hi,lo] of distant)o.geometry=o.getWorldPosition(eye).distanceToSquared(cam.position)>1600?lo:hi;
 for(const [o,hi,lo] of tires)o.geometry=o.getWorldPosition(eye).distanceToSquared(cam.position)>400?lo:hi;
}
window.app={lab,rescue,pov,f,cam,r,go,fleet,yard,ctl,
 get fps(){return fps},
 setPause(b){pause=!!b},
 // QC：快轉模擬直到 cond(f) 為真（最多 maxSec 秒模擬時間）
 forward(maxSec,cond){let n=0;while(n<maxSec/.04){f.step(.04);n++;if(cond&&cond(f))return true}return !cond},
 demo(){$('demo').click()},hud};requestAnimationFrame(tick)

