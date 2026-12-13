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
let view=0,speed=1,pause=false,script=-1,follow=V();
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
 cam.clearViewOffset();
 if(!mob&&!document.body.classList.contains('clean')&&!document.body.classList.contains('fold')){
  cam.setViewOffset(innerWidth,innerHeight,135,0,innerWidth,innerHeight);
 }
 cam.updateProjectionMatrix();
 r.setSize(innerWidth,innerHeight);
 syncButtons();
}
if(isMob())document.body.classList.add('fold');
window.onresize=resize;resize();
const presets=[[[-8,-.5,1.5],[17,49,68]],[[0,.6,0],[5,3.8,6]],[[-27.52,5.15,-5.15],[2,9,-14]],[[4,2,0],[.05,13,15]],[[14.76,.59,9.72],[.06,12,-8.6]],[[-8,-.6,3],[0,89,.01]],[[-4,3.09,14.65],[-3.8,1.14,6.45]],[[12.25,1.04,14.53],[-3.5,1.49,5.5]],[[-8,.6,14.53],[0,23,65]]];
function haulCenter(){
 const a=f.haul;
 return a.phase==='RETURN'?-32+49.4*smooth(3,0,a.timer):Math.max(-32,Math.min(17.4,a.x+1.72))
}
let haulFollow=0;
$('paint').onchange=()=>{fleet.ops.paint($('paint').selectedIndex);go(7)};
function go(i){view=i;let [p,d]=presets[i];ctl.target.set(...p);if(i===7)ctl.target.x=haulFollow=haulCenter();if(i===1){follow.copy(fleet.trucks[0].root.position);ctl.target.add(follow)}const pull=isMob()&&innerWidth<innerHeight?(i===0||i===5?1.46:i===8?1.71:1.28):1;cam.position.copy(ctl.target).add(V(...d).multiplyScalar(pull));ctl.update();[...$('views').children].forEach((b,j)=>b.classList.toggle('active',j===i))}
'全景小世界 跟拍AXL 裝載站 窄道交會 破碎站 俯視 VR操作室 R560外運 聯外車道'.split(' ').forEach((n,i)=>{let b=document.createElement('button');b.onclick=()=>go(i);b.textContent=n;$('views').append(b)});go(0);
for(let k of ['slip','dust','ghost','delay','loss'])$(k).oninput=()=>f.inject({[k]:$(k).type==='range'?+$(k).value:$(k).checked});
$('reset').onclick=()=>{script=-1;f.clear()};$('demo').onclick=()=>{f.clear();pause=false;script=f.time;go(1);if(isMob()){document.body.classList.add('fold');resize()}};
$('pause').onclick=()=>pause=!pause;$('speed').onclick=()=>speed=3-speed;$('tags').onclick=()=>$('labels').hidden=!$('labels').hidden;
for(let k of ['hide','panel'])$(k).onclick=()=>{document.body.classList.toggle(k==='hide'?'clean':'fold');resize()};
['day','sunset','night'].forEach((k,i)=>$(k).onclick=()=>{
 sky.intensity=[1.86,1.35,.67][i];sun.intensity=[2.26,2.35,.42][i];sun.color.set([0xfff1db,0xff9854,0x86aaff][i]);document.body.style.background=['linear-gradient(#749bac,#c4d9d7)','linear-gradient(#926478,#ffbf83)','linear-gradient(#081727,#20394a)'][i];yard.lights.forEach(o=>o.visible=i>0);fleet.beams.forEach(o=>o.visible=i>0);s.fog=i===2?new T.Fog(0x0b1a28,70,150):null;sky.groundColor.set([0x94846c,0x8a6a5a,0x223040][i])
});$('day').click();
function hud(){
 const u=f.inputs,col=f.emergency?'#ff7968':f.factor>1?'#ffc757':'#65ebbf';
 for(let k in u)$(k)[$(k).type==='range'?'value':'checked']=u[k];
 $('ms').textContent=u.delay+' ms';$('pct').textContent=u.loss+'%';$('pause').textContent=pause?'播放':'暫停';$('speed').textContent=speed+'×';
 $('stats').textContent='● '+f.mode+'　 /　 '+Math.floor(f.time)+' s　 /　 無人車卸料 '+f.trips+' 趟 · R560 外運 '+f.shipped+' 車';$('stats').style.color=col;
 $('health').textContent='定位信心 Cloc　'+f.conf.toFixed(2);$('meter').style.cssText='background:'+col+';width:'+100*f.conf+'%';
 $('metrics').textContent='Slip '+f.slip.toFixed(2)+'　λmin '+f.lambda.toFixed(2)+'　Δ '+f.gap+' mm';$('alarm').hidden=!f.emergency;
 $('units').innerHTML=[...f.cars.map(c=>['AXL-0'+(c.id+1)+(c.id?' [SIM]':' [REAL]'),c.state]),...fleet.ops.machines.map((o,i)=>['WL-0'+(i+1)+' VR TELEOP',o.task]),['R560-01',f.haul.phase]].map(([a,b])=>'<label>'+a+'<b>'+b+'</b></label>').join('');
 $('log').innerHTML=f.logs.map(([t,m])=>Math.floor(t)+'s　'+m).join('<br>')
}
let prev=performance.now(),last=0,frames=0,fpsT=performance.now(),fps=0;
function tick(now){
 let dt=Math.min(.12,(now-prev)/1000);prev=now;frames++;if(now-fpsT>1000){fps=Math.round(frames*1000/(now-fpsT));frames=0;fpsT=now}
 if(!pause)f.step(dt*speed);
 if(script>=0){let t=f.time-script;if(t>16){f.clear();script=-1}else f.inject({slip:t>2,ghost:t>4,dust:t>7,delay:t>10?180:0,loss:t>10?5:0})}
 fleet.update(f);yard.update(f);
 if(view===7){const dx=haulCenter()-haulFollow;cam.position.x+=dx;ctl.target.x+=dx;haulFollow+=dx}
 if(view===1){let a=fleet.trucks[0].root.position,d=a.clone().sub(follow);cam.position.add(d);ctl.target.add(d);follow.copy(a)}
 ctl.update();wheelDetail();if(view===6||cam.position.distanceTo(V(-4,3.09,15))<12)fleet.ops.feed(r,now/1000);if(now-shadowT>120){r.shadowMap.needsUpdate=true;shadowT=now}r.render(s,cam);if(window.bootReady){window.bootReady();window.bootReady=null}
 const placed=[];for(let [o,b,h] of fleet.labels){let p=o.position.clone();p.y+=h;p.project(cam);let x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2;
  if((view===0||view===5)&&b.textContent.includes("WL-")||b.hidden||Math.abs(p.z)>1||view===6||x<40||x>innerWidth-40||y<34||y>innerHeight-6){b.style.display='none';continue}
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
const eye=new T.Vector3();
function wheelDetail(){
 for(const [o,hi,lo] of tires)o.geometry=o.getWorldPosition(eye).distanceToSquared(cam.position)>400?lo:hi;
}
window.app={f,cam,r,go,fleet,yard,ctl,
 get fps(){return fps},
 setPause(b){pause=!!b},
 // QC：快轉模擬直到 cond(f) 為真（最多 maxSec 秒模擬時間）
 forward(maxSec,cond){let n=0;while(n<maxSec/.04){f.step(.04);n++;if(cond&&cond(f))return true}return !cond},
 demo(){$('demo').click()},hud};requestAnimationFrame(tick)

