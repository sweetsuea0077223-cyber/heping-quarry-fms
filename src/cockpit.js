import * as T from 'three';
import {V,box,mesh,grp,sign} from './world.js';
import {routes,towPath,action,incident,clamp,drivePose,point,loop} from './sim/fmsEngine.js';
const $=id=>document.getElementById(id);
export let english=document.documentElement.lang==='en';
export const tr=(zh,en)=>english?en:zh;
const titles=['Overview','Follow AXL','Loading','Passing','Crusher','Top view','VR room','R560','Highway','North pit','Workshop','Excavator','Staging','Control','North rescue','South rescue'];
const states={CALL:'救援通報',MARKING:'布設警戒',ALIGN:'等待固定',LOCKING:'確認掛接',
 APPROACH:'駛向事發點',DISPATCH:'出勤中',SECURE:'警戒布設','ON FOOT':'技師接近',HITCH:'掛接拖架',REPAIR:'檢修中',CLEAR:'確認淨空',BOARD:'人員撤離',DEPART:'搶修車撤離',TOW:'拖回維修廠',SHOP:'進廠檢修',RELEASE:'等待放行','RETURN TO LINE':'返回主線',MERGE:'等待併道',REJOIN:'併道中',YIELD:'等待超車',WINCH:'牽引脫困',CALIBRATE:'VR 校準',
 LOADING:'裝載',HAUL_DOWN:'滿載下坡',RETURN_CLIMB:'空車回程',QUEUE:'排隊',HOLD:'停讓',BACK_IN:'倒車',DUMPING:'卸料',EXIT_BAY:'駛離','WAIT BAY':'等候入位','WAIT STOCK':'等待成品',INBOUND:'進場',OUTBOUND:'出場',HIGHWAY:'聯外道路',WASHING:'洗輪','TO WASH':'駛向洗輪台',RETURN:'返程',QUEUING_LOAD:'等候裝載',CROSSING_PASSING:'通過窄道',WAIT_PASSING:'窄道停讓',EMPTY_RETURN:'空車回程旁道',BYPASS:'繞行','HUMAN HOLD':'人員安全停讓','CROSSING HOLD':'路口停讓','RECOVERY HOLD':'救援停讓','VR TAKEOVER':'VR 接管','N • EMPTY':'北線空車','N • HAUL':'北線滿載',DIG:'鏟土',REVERSE:'倒車',LIFT:'舉臂',TIP:'翻斗',WAIT:'等候',READY:'待命',MANUAL:'手動',LIMP:'跛行',NORMAL:'正常',DEGRADED:'降階',CRITICAL:'緊急停車',RESTORED:'恢復勤務'
};
export const status=x=>english?x:(states[x]||x);
const dict={
 '車輛所職碩':'Vehicle Engineering · In-service Master’s',
 '花蓮和平礦場 FMS 互動小世界':'Heping Quarry · Fleet Control',
 '僅供學術研究與教育用途 · 試驗前概念展示（非商業用途）':'For Educational & Research Purposes Only · Concept Sim Demo (Pre-Experiment, Non-Commercial)',
 'FMS　/　雙線調度':'FMS　/　Dispatch','南線　/　原礦場人救演練':'SOUTH　/　Recovery','液壓異常':'Hydraulics','冷卻異常':'Cooling','動力全失':'Power loss','感測失聯':'Link loss','泥漿受困':'Bogged','VR 接管':'VR takeover','慢車讓行':'Yield','過熱送修':'Overheat',
 '01　/　調度與故障注入':'01　/　Fault injection','02　/　車隊遙測':'02　/　Fleet telemetry','03　/　事件紀錄':'03　/　Event log',
 '▶　一鍵演示完整劇本':'▶　Run fault demo','泥漿打滑　Wheel Slip':'Wheel slip','粉塵退化　LiDAR':'LiDAR dust','EKF 樂觀落差　Δgap':'EKF optimism Δgap','無線延遲　tc netem':'Latency · tc netem','封包遺失率':'Packet loss','清除故障・核准復歸':'Clear faults · Approve restart',
 '白天':'Day','黃昏':'Dusk','夜間':'Night','標籤':'Tags','VR 鏟土':'VR loader','技師救車':'Technician','FMS 調度':'Dispatcher','退出第一人稱':'Exit POV','收合側欄':'Collapse','展開側欄':'Expand','調度面板':'Dispatch','收合面板':'Close','隱藏介面':'Hide UI','顯示介面':'Show UI','VR 遙控鏟土':'VR TELEOP',
 '裝載站授權':'Loading granted','技師現場作業中 · 鄰近無人車鎖定安全停讓':'Crew on foot · Nearby AXL held','維修完成':'Repair complete','併回北線':'North rejoin','維修車出勤':'Crew dispatched','維修車':'Service','北線安排靠邊':'North pull-over','繞過待修車':'Passed disabled unit','北線破碎':'North crusher','裝車':'Load','外運出站':'Export','成品料入倉':'Stock received','人工核准復歸':'Restart approved','空車回程':'Empty return','滿載主道':'Loaded main lane','主道改道':'Diversion','窄道預約':'Pass reserved','窄道釋放':'Pass released','滿載放行':'Loaded','卸料完成':'Unloaded','破碎站對位':'Crusher alignment','裝載鎖定':'Docked','全隊停讓':'Fleet hold','降速 50%':'Speed reduced','擴大包絡':'Extra margin','恢復調度':'Dispatch restored','粉塵遮蔽':'Dust','雷達輔助續行':'Radar assist','秒':'s','雷達輔助結束，光達復歸':'LiDAR restored','緊急停車':'Critical'
};
export function translate(x){
 if(!english)return x;
 for(const [a,b] of Object.entries(dict))x=x.replaceAll(a,b);
 return x
}
export function language(){
 const nodes=[];
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
  const n=walk.currentNode,v=n.data.trim();
  if(dict[v])nodes.push([n,v])
 }
 const views=Array.from($('views').children,b=>b.textContent);
 function apply(){
  document.documentElement.lang=english?'en':'zh-Hant';
  document.title=tr('和平礦場 • FMS','Heping Quarry • FMS');
  for(const [n,v] of nodes)n.data=tr(v,dict[v]);
  [...$('views').children].forEach((b,i)=>b.textContent=tr(views[i],titles[i]));
  $('alarm').textContent=tr('緊急停車 · 等待人工核准復歸','CRITICAL · SAFE STOP — OPERATOR INTERVENTION');
  $('lang').textContent=tr('繁中 / EN','EN / 繁中')
 }
 $('lang').onclick=()=>{english=!english;try{localStorage.setItem('quarry.language',english?'en':'zh')}catch{}apply()};
 apply()
}
function displays(s,fleet,rescue){
 const room=grp(s),panels=[];
 const takeover=grp(s,-4,4.57,15.95);
 box(takeover,'#ffac32',0,0,0,3.8,.45,.1);
 sign(takeover,'VR   /   EMERGENCY TAKEOVER',3.7,.4,0,0,.06,'#fffade','#a2361e');

 for(let i=-1;i<=1;i++){
  const cv=document.createElement('canvas');cv.width=768;cv.height=480;
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const stand=grp(room,-14.75+i*.854,3.19,13.75+Math.abs(i)*.19);
  stand.rotation.y=-i*.43;
  box(stand,'#0e1b24',0,0,0,.89,.565,.042);
  mesh(stand,new T.PlaneGeometry(.85,.53),new T.MeshBasicMaterial({map}),0,0,.023);
  panels.push([cv.getContext('2d'),map])
 }
 let stamp=-1;
 return (f,now)=>{
  takeover.visible=f.inc?.type==='vr';if(now-stamp<.16)return;stamp=now;
  const cars=f.cars.map((c,i)=>['AXL0'+(i+1),drivePose(c).p,c.state,i===f.inc?.id?'#ff6655':'#ffac46',i===0?f.conf:f.inc?.id===i?.23:.96]);
  const rows=[...cars,...fleet.ops.machines.map((m,i)=>['WL0'+(i+1),m.rig.position,m.task,'#ffdc6a',.98]),...f.roads.map(a=>['R560-'+(a.id+1),V(a.x,0,14.53),a.phase,'#68e1ff',.97]),['SRV02',rescue.van.position,f.inc?.phase||'READY','#75ffcc',.98],['TOW01',rescue.tow.position,f.inc?.type==='tow'?f.inc.phase:'READY','#ff8a76',.98],['SRV01',f.northVan||V(3.72,4,-18),f.service?.phase||'READY','#7affbd',.97]];
  panels.forEach(([g,map],i)=>{
   g.fillStyle='#071e2a';g.fillRect(0,0,768,480);g.fillStyle='#72f5d1';g.font='bold 27px monospace';
   g.fillText([tr('礦卡    狀態      信心   延遲','AXL    STATE        CLOC  ms'),tr('全場即時位置 • 南北雙線','LIVE • BOTH PITS'),tr('設備    狀態      信心   延遲','UNIT     STATE     CLOC   ms')][i],18,38);
   if(i===1){
    const X=x=>375+x*9.32,Z=z=>318+z*7.5;
    g.strokeStyle='#375a64';g.lineWidth=12;g.beginPath();
    for(let k=0;k<=loop;k+=.5){let p=point(k);g.lineTo(X(p.x),Z(p.z))}
    for(let z of [-27,14.53]){g.moveTo(X(-34),Z(z));g.lineTo(X(z<0?16:33),Z(z))}g.stroke();
    if(f.hazard){g.fillStyle='#fc663c77';g.fillRect(X(8),Z(-3),50,34)}
    rows.forEach(([id,p,state,col],k)=>{let x=X(p.x),y=Z(p.z);g.fillStyle=state.includes('HOLD')?'#ff6464':col;g.beginPath();g.arc(x,y,7,0,7);g.fill();g.font='bold 16px monospace';g.fillText(id,x-15,y+(k%2?-10:21))})
   }else{
    (i?rows.slice(8):cars).forEach(([id,p,state,col,conf],k)=>{
     const y=78+k*37;g.fillStyle=col;g.font='bold 24px monospace';g.fillText(id,18,y);
     g.fillStyle='#e0f4f7';g.fillText(status(state),162,y,323);g.fillText(conf.toFixed(2),508,y);g.fillStyle='#88d4ec';g.fillText(String(f.inputs.delay+8+k),647,y)
    })
   }
   map.needsUpdate=true
  })
 }
}
export function cockpit(f,fleet,rescue,s,cam,ctl,go,resize,run){
 const keys=new Set(),paint=displays(s,fleet,rescue);
 let lastPhase,pan=0,pitch=0,drag=null,assist='',last=0;
 const buttons=$('actions'),load=()=>f.cars.slice(0,4).find(c=>c.job==='LOADING');
 function leave(){
  if(!f.role)return;
  $('shopPanel').hidden=true;buttons.classList.remove('selectPart');
  if(f.role==='desk')f.hold=false;
  f.role='';f.manualLoader=null;f.manualTech=false;keys.clear();assist='';drag=null;buttons.replaceChildren();
  document.body.classList.remove('playing','technician');ctl.enabled=true;resize();go(0)
 }
 const opts={
 loader:[['w','前進','Drive'],['s','後退','Back'],['a','左轉','Left'],['d','右轉','Right'],['arrowup','舉臂','Lift'],['arrowdown','降臂','Lower'],['q','鏟入','Scoop'],['e','倒料','Tip'],['bank','對準土堆','Face pile'],['dock','對準車斗','Dock'],['park','退回待命位','Recenter'],['overview','交還 AI・返回全景','Return to overview']],
 tech:[['w','靠近','Forward'],['s','後退','Back'],['a','左移','Left'],['d','右移','Right'],['cone','放置三角錐','Set cones'],['walk','2 走近故障車','2 Approach'],['work','3 檢修 / 掛架','3 Repair / Rig'],['leave','確認淨空並上車','Withdraw'],['respond','接單出勤','Accept dispatch'],['pin','插入拖架固定銷','Insert locking pin'],['finish','返回全景','Back to overview'],['scan','開始診斷','Run diagnostics'],['power','供電','Power'],['signal','訊號','Signal'],['drive','驅動','Drive'],['isolate','斷電並更換模組','Isolate and replace'],['test','開始複測','Retest systems'],['approve','簽核工單並放行','Sign off and release']],
 desk:[['fault','訊號異常','Drop link'],['relay','切換中繼','Relay'],['hold','窄道停讓','Hold'],['detour','主道改道','Divert main'],['slow','靠邊讓行','Yield'],['tow','派拖吊','Tow'],['sensor','派搶修','Repair'],['reset','核准復歸','Restart']]
 };
 function enter(role){
  if(f.emergency&&role!=='desk')return;
  if(role==='tech'&&(f.service||['slow','vr'].includes(f.inc?.type)))return;
  run();f.role=role;ctl.enabled=false;pan=pitch=0;
  document.body.classList.add('playing');resize();
  if(role==='loader'){
   const m=fleet.ops.machines[0],p=m.rig.position;
   f.manualLoader={x:p.x,z:p.z,yaw:m.rig.rotation.y,arm:m.arm.rotation.z,tilt:0,fill:0,travel:0,pour:0,dust:0}
  }
  if(role==='tech'){
   document.body.classList.add('technician');lastPhase=null;fast=alternate=false;enableAudio();f.hold=false;
   if(!f.inc)incident(f,'tow');
   f.manualTech=true
  }
  buttons.replaceChildren();
  for(let [key,cn,en] of opts[role]){
   const b=document.createElement('button');b.dataset.key=key;b.textContent=tr(cn,en);
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(key);if(key.length===1||key.startsWith('arrow'))assist=''};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(key);
   if(key==='overview')bindExit(b);else b.onclick=()=>command(key);buttons.append(b)
  }
  if(role==='tech')technician(f.inc)
 }
 function command(k){
  if(k==='overview'||f.role==='tech'&&k==='finish')return leave();
  if(f.role==='tech'){if(k==='walk'&&f.inc?.phase==='ON FOOT')assist=k;action(f,k)}
  if(f.role==='loader'&&['bank','dock','park'].includes(k))assist=k;
  if(f.role==='desk'){
   if(k==='fault')f.inject({delay:290,loss:12});
   if(k==='relay'){f.inject({delay:8,loss:0});f.note('RELAY • 8 ms')}
   if(k==='hold'){f.hold=!f.hold;f.note('B2 HOLD '+Number(f.hold))}
   if(k==='detour'){f.bypass=!f.bypass;f.hold=false;f.note('BYPASS '+Number(f.bypass))}
   if(['slow','tow','sensor'].includes(k))incident(f,k);
   if(k==='reset'){f.clear();f.note('FMS • GO')}
  }
 }
 for(const b of document.querySelectorAll('[data-role]'))b.onclick=()=>enter(b.dataset.role);
 function bindExit(b){
  b.onclick=leave;
  b.addEventListener('touchend',e=>{
   if(e.cancelable)e.preventDefault();
   leave()
  },{passive:false})
 }
 bindExit($('exitRole'));
 addEventListener('keydown',e=>{
  if(!f.role)return;
  const k=e.key.toLowerCase();
  if(k==='escape')return leave();
  if(k.startsWith('arrow'))e.preventDefault();
  keys.add(k);if('wasdqe'.includes(k)||k.startsWith('arrow'))assist='';
  if(f.role==='tech'&&k===' '&&f.inc?.shop==='DIAGNOSE'){e.preventDefault();return}
  if(f.role==='tech'&&k===' '){e.preventDefault();if(!e.repeat)buttons.querySelector('button:not([hidden]):not([disabled]):not([data-key=w]):not([data-key=a]):not([data-key=s]):not([data-key=d])')?.click();return}
  if(f.role==='tech'&&f.inc?.shop==='DIAGNOSE'&&/^[1-3]$/.test(k)){command(parts[+k-1]);return}
  if(!e.repeat&&/^\d$/.test(k))buttons.children[(+k-1)+(f.role==='tech'?4:0)]?.click()
 });
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
 const canvas=document.querySelector('body>canvas');
 canvas.addEventListener('pointerdown',e=>{if(f.role){drag=e;canvas.setPointerCapture(e.pointerId)}});
 canvas.addEventListener('pointermove',e=>{if(drag?.pointerId===e.pointerId){pan=clamp(pan-(e.clientX-drag.clientX)*.004,-1.25,1.25);pitch=clamp(pitch-(e.clientY-drag.clientY)*.004,-.67,.64);drag=e}});
 for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,()=>drag=null);
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
 function input(dt){
  if(!f.role||f.emergency)return;
  const j=f.inc;
  if(f.role==='tech'&&j?.phase==='ON FOOT'){
   j.walk=clamp(j.walk+dt*(assist==='walk'?.65:axis('w','s')*.58));
   j.side=clamp((j.side||0)+dt*axis('a','d'),-.46,.46)
  }
  const m=f.manualLoader;if(!m)return;
  const approach=(a,b,k)=>a+clamp(b-a,-dt*k,dt*k);
  const drive=axis('w','s')*dt*2.4;
  m.yaw+=axis('a','d')*dt*1.52;
  const ox=m.x,oz=m.z;m.x+=drive*Math.cos(m.yaw);m.z-=drive*Math.sin(m.yaw);
  const dock=assist==='dock',park=assist==='park';
  if(assist){
   const dx=(park?-28.6:dock?-27.52:-29.62)-m.x,dz=(park?-6.12:dock?-7.12:-5.2)-m.z;
   const l=Math.hypot(dx,dz),a=park?m.yaw:dock?Math.PI/2:-Math.PI/2;
   m.yaw+=clamp(Math.atan2(Math.sin(a-m.yaw),Math.cos(a-m.yaw)),-dt*2.1,dt*2.1);
   const k=clamp(dt*1.72/Math.max(l,.001));m.x+=dx*k;m.z+=dz*k;if(park)m.tilt=approach(m.tilt,.12,1.6);
   if(park&&l<.25)m.arm=approach(m.arm,-.08,1.1);
   if(l<.025&&Math.cos(m.yaw-a)>.998&&(!park||Math.abs(m.arm+.08)<.01&&Math.abs(m.tilt-.12)<.01))assist=''
  }
  m.x=clamp(m.x,-33,-26);m.z=clamp(m.z,-7.15,-5.06);
  const moved=Math.hypot(m.x-ox,m.z-oz);
  m.travel+=(drive<0||park?-1:1)*moved;
  m.blocked=drive&&moved<Math.abs(drive)*.1;
  m.arm=clamp(m.arm+axis('arrowup','arrowdown')*dt*.89,-.3665,.768);
  m.tilt=clamp(m.tilt+axis('q','e')*dt*1.6,-1.04,.4);
  m.pour=Math.max(0,m.pour-dt);m.dust=Math.max(0,m.dust-dt);
  const reach=.14+1.36*Math.cos(m.arm)+.44*Math.cos(m.tilt);
  const x=m.x+Math.cos(m.yaw)*reach,z=m.z-Math.sin(m.yaw)*reach;
  m.bank=z> -3.88&&Math.abs(x+27.52)<3.25&&m.arm<-.22;
  m.dock=Math.abs(x+27.52)<.79&&Math.abs(z+8.52)<.67&&m.arm>.56;
  if(keys.has('q')&&m.bank&&m.tilt>.05){m.fill=clamp(m.fill+dt*1.85);m.dust=.48}
  const c=load();
  if(keys.has('e')&&m.dock&&m.tilt<-.48&&m.fill&&c){
   const amount=Math.min(dt*1.62,m.fill);m.fill-=amount;c.fill=clamp(c.fill+amount*.5);if(c.fill>.99999)c.fill=1;m.pour=.22
  }
 }
 const motion=['APPROACH','DISPATCH','DEPART','TOW','RETURN TO LINE','REJOIN','MERGE','RELEASE','SHOP','WINCH'];
 let fast=false,alternate=false,unit=-1,audio,muted=false,beat=-1;
 const sound=$('crewSound');
 function enableAudio(){
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{muted=true}
 }
 function tone(hz,delay=0,length=.105){
  if(!audio||muted||audio.state!=='running')return;
  const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
  o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.043,t+.012);
  g.gain.exponentialRampToValueAtTime(.0001,t+length);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+length+.01)
 }
 sound.onclick=()=>{muted=!muted;if(!muted){enableAudio();tone(680)}};

 const pace=$('crewRate'),view=$('crewCam');
 function rate(){return fast&&motion.includes(f.inc?.phase)?3:1}
 pace.onclick=()=>{fast=!fast};
 view.onclick=()=>{alternate=!alternate;pan=pitch=0};
 const parts=['power','signal','drive'];
 const partName=k=>({power:tr('供電','Power'),signal:tr('訊號','Signal'),drive:tr('驅動','Drive')})[k];
 let previousStage;
 function workOrder(j){
  const stage=j.shop,t=j.elapsed,unitName=partName(j.fault);
  if(stage!==previousStage){
   previousStage=stage;pan=pitch=0;
   if(stage==='PASS'){tone(740);tone(980,.12)}
   if(stage==='DIAGNOSE')tone(360)
  }
  $('shopTitle').textContent=tr('維修工單　/　模擬檢測','WORK ORDER  /  SIMULATED');
  const labels=parts.map((k,i)=>{
   const fault=k===j.fault;
   let state='wait',text='—';
   if(stage!=='RECEIVE'&&!(stage==='SCAN'&&t<(i+1)*.85)){
    if(j.repaired&&!j.verified&&(stage!=='TEST'||t<(i+1)*1.15)){
     text=tr('待驗','Pending')
    }else{
     const bad=fault&&!j.repaired;
     state=bad?'bad':'ok';text=bad?tr('異常','Fault'):tr('通過','Pass')
    }
   }
   return '<span class="'+state+'">'+partName(k)+'<b>'+text+'</b></span>'
  }).join('');
  if($('checks').innerHTML!==labels)$('checks').innerHTML=labels;
  const pct=seconds=>'　'+Math.round(100*clamp(t/seconds))+'%';
  switch(stage){
   case 'RECEIVE':return ['scan',tr('車輛已定位。讀取故障紀錄，檢查三個系統。','Truck docked. Scan the three systems.'),.05];
   case 'SCAN':return ['',tr('讀取診斷資料','Reading diagnostics')+pct(2.7),.06+.2*clamp(t/2.7)];
   case 'DIAGNOSE':return ['parts',j.feedback?partName(j.feedback)+tr('檢測正常，請找出異常項目。',' passed. Find the failed system.'):tr('依檢測結果選擇需要維修的模組。','Select the failed module.'),.27];
   case 'ISOLATE':return ['isolate',unitName+tr('模組異常。確認後執行模擬更換。',' module fault. Confirm simulated replacement.'),.35];
   case 'SWAP':return ['',tr('隔離電源並更換','Isolating and replacing ')+unitName+pct(3.2),.36+.24*clamp(t/3.2)];
   case 'READY':return ['test',tr('已完成更換。重新檢測三項功能。','Replacement complete. Retest all systems.'),.6];
   case 'TEST':return ['',tr('執行功能複測','Retesting')+pct(3.6),.61+.29*clamp(t/3.6)];
   case 'PASS':return ['approve',tr('三項複測通過。核准後由調度中心安排併道。','All checks passed. Approve return to service.'),.95];
   case 'CLOSE':return ['',tr('關閉檢修蓋，送出放行申請。','Closing hatch and requesting clearance.'),1]
  }
 }
 function technician(j){
  const p=j?.phase,walking=p==='ON FOOT',ready=walking&&j.walk>=.94;
  const tow=j?.type==='tow',auto=assist==='walk'&&!ready;
  if(lastPhase!==p){
   lastPhase=p;pan=pitch=0;last=-1;alternate=false;beat=-1;
   if(p==='CALL'||p==='SECURE'||p==='CLEAR'||!j){tone(640);tone(p==='CALL'?495:920,.13)}
   if(p==='LOCKING'){tone(156,0,.095);tone(1060,.04,.08)}

   if(!motion.includes(p))fast=false
  }
  if(j)unit=j.id;
  sound.textContent=muted?tr('開提示音','Unmute'):tr('關提示音','Mute');
  if(p==='HITCH'&&Math.floor(j.t/.78)!==beat){beat=Math.floor(j.t/.78);tone(885,0,.26)}
  const truck='AXL-0'+(unit+1);
  const work=({tow:tr('指揮拖吊車倒車對位','Guide the wrecker'),mud:tr('接上牽引索','Connect winch'),sensor:tr('校準感測器','Calibrate sensor'),heat:tr('檢修冷卻系統','Service cooling')})[j?.type];
  let key='',hint='',progress=0;
  const t=j?.t||0;
  switch(p){
   case 'APPROACH':
    hint=tr('調度中心　監看異常車輛，停妥後接單。','Dispatch · Monitoring the truck until it stops.');
    progress=.1*clamp(1-((j.target-f.cars[j.id].s+loop)%loop)/Math.max(1,j.dist));break;
   case 'CALL':
    hint=({tow:tr('窄道動力全失。請帶拖吊車前往。','Power loss in the pass. Take the wrecker.'),mud:tr('泥漿受困，請攜帶牽引索。','Bogged down. Bring the winch.'),heat:tr('車輛過熱，已停入避車袋。','Overheating in a pull-out bay.'),sensor:tr('車輛失聯，請到避車袋檢查。','Link down. Inspect the truck in the bay.')})[j.type];key='respond';progress=.1;break;
   case 'DISPATCH':
    hint=tow?tr('搶修車與拖吊車出勤中，抵達後下車。','Service crew and wrecker en route.'):tr('搶修車出勤中，抵達後下車。','Service van en route.');
    progress=.1+.17*clamp(j.van/routes[j.route].getLength());break;
   case 'SECURE':hint=tr('人員禁行區已啟動。先在故障車四周警戒。','Human zone active. Mark the work area.');key='cone';progress=.27;break;
   case 'MARKING':hint=tr('布設警示錐','Setting cones')+'　'+Math.min(4,Math.floor(t/.52)+1)+' / 4';progress=.27+.08*clamp(t/2.4);break;
   case 'ON FOOT':
    hint=ready?tr('已到作業位置。','In position.'):auto?tr('正走向故障車。','Approaching the truck.'):tr('點一下自動走近，或按住 W 前進。','Tap to walk or hold W.');
    key=ready?'work':auto?'':'walk';progress=.35+.1*j.walk;break;
   case 'HITCH':hint=tr('拖吊車倒車中，等拖架對準。','Reversing. Wait for alignment.');progress=.45+.09*clamp(t/3.45);break;
   case 'ALIGN':hint=tr('拖架已對準，尚未固定。','Aligned. Coupling still open.');key='pin';progress=.54;break;
   case 'LOCKING':hint=tr('插入固定銷，檢查連接。','Inserting pin and checking coupling.');progress=.55+.05*clamp(t/1.45);break;
   case 'REPAIR':hint=work+'　'+Math.round(clamp(t/6)*100)+'%';progress=.45+.15*clamp(t/6);break;
   case 'CLEAR':hint=tow?tr('拖架已鎖定，收錐後退回搶修車。','Coupling locked. Collect cones and board.'):tr('作業完成，可以撤離。','Work complete. Withdraw.');key='leave';progress=.6;break;
   case 'BOARD':hint=tr('收回警示錐，人員撤離中。','Retrieving cones and boarding.');progress=.63+.04*clamp(t/2.7);break;
   case 'WINCH':hint=tr('牽引索收緊，車輛正在脫困。','Winching the truck free.');progress=.68;break;
   case 'DEPART':hint=tow?tr('搶修車先撤離，接著拖回維修廠。','Van clearing the route for the wrecker.'):tr('搶修車返廠，等待礦卡重新併道。','Van returning. Truck waiting to merge.');progress=.71;break;
   case 'TOW':hint=tr('拖吊返廠中，沿途路口由調度中心管制。','Towing to the shop under dispatch control.');progress=.73+.14*clamp((j.tow-3.44)/(towPath.getLength()-3.44));break;
   case 'SHOP':
    if(j.shop)[key,hint,progress]=workOrder(j);
    else{hint=tr('卸除拖架，移入維修工位。','Uncoupling and positioning truck.');progress=.87}
    break;
   case 'RELEASE':case 'MERGE':hint=tr('等待主線淨空。','Waiting for a gap.');progress=.94;break;
   case 'REJOIN':case 'RETURN TO LINE':hint=tr('礦卡恢復動力，正在併回主線。','Power restored. Truck rejoining.');progress=.97;break;
   default:hint=truck+tr(' 已恢復勤務。',' back in service.');key='finish';progress=1
  }
  if(f.emergency){key='finish';hint=tr('全場急停。請退出並核准復歸。','Emergency stop. Exit to reset.')}
  $('taskHint').textContent=hint;$('taskMeter').value=progress;
  $('shopPanel').hidden=!j?.shop;buttons.classList.toggle('selectPart',key==='parts');
  pace.hidden=!!j?.shop||!motion.includes(p)||f.emergency;pace.textContent=fast?tr('回到原速','Normal speed'):tr('連續加速 3×','Speed up 3×');
  view.hidden=!['DISPATCH','DEPART','TOW'].includes(p);
  view.textContent=(p==='DISPATCH')!==alternate?tr('車外跟拍','Chase cam'):tr('車上視角','On board');
  for(const b of buttons.children){
   const k=b.dataset.key;
   b.hidden=key==='parts'?!parts.includes(k):k.length===1?(!walking||ready||auto):k!==key;b.disabled=b.hidden;
   if(k==='work')b.textContent=work||'';
   if(k==='walk')b.textContent=tr('自動走近故障車','Walk to truck')
  }
  return j?truck+' · '+status(p)+(j.human?tr(' · 人員禁行區',' · HUMAN ZONE'):''):tr('任務完成','Mission complete')
 }
 function crewCamera(j){
  const p=j?.phase,truck=fleet.trucks[unit].root;
  const look=(pos,at)=>{cam.position.copy(pos);cam.lookAt(at)};
  const onboard=(car,d)=>look(car.localToWorld(V(1.27*d,1.19,0)),car.localToWorld(V(5*d,.55,0)));
  const center=truck.position.clone().add(V(0,.66,0));
  const portrait=cam.aspect<.85;
  if(j?.human){
   const focus=j.type==='tow'?V(-1.7,.47,0):j.route==='sensor'?V(-1,.93,0):V(0,.68,0);
   const reach=j.walk*j.walk*(3-2*j.walk);
   look(j.tech.clone().add(V(0,1.21,0)),j.site.clone().add(V(focus.x*reach,.65+(focus.y-.65)*reach,0)));
  }else if(p==='DISPATCH'&&!alternate||p==='DEPART'&&alternate)onboard(rescue.van,p==='DISPATCH'?1:-1);
  else if(p==='TOW'&&alternate)look(rescue.tow.localToWorld(V(-1.58,1.82,.68)),center);
  else if(j?.shop){
   look(V(-6.36,5.83,portrait?-14.66:-15.57),V(portrait?-6.61:-6.95,4.75,-17.45))
  }else if(p==='SHOP'||p==='RELEASE'||p==='TOW'&&center.z< -15){
   look(V(-5.5,5.99,-15.25),V(-7,4.87,-18.3))
  }else if(p==='TOW'||p==='WINCH'){
   const at=center.clone().lerp((p==='TOW'?rescue.tow:rescue.van).position,.5);
   look(at.clone().add(V(-4,4.3,5).multiplyScalar(portrait?1.3:1)),at)
  }else if(p==='DISPATCH'||p==='DEPART'){
   const at=rescue.van.position.clone().add(V(0,.58,0));
   look(at.clone().add(V(3,3.55,4.3)),at)
  }else{
   if(center.z< -15)look(V(-5.5,5.99,-15.25),center);
   else look(center.clone().add(V(-3,3.25,4.1)),center)
  }
 }
 function render(now){
  paint(f,now);if(!f.role)return;
  const j=f.inc,role=f.role;
  let text='';
  if(role==='desk'){
   cam.position.set(-14.75,3.61,14.98);cam.lookAt(-14.75,3.29,13.62);
   text=tr('調度席','DISPATCH')+' · '+status(f.mode)+' · '+f.inputs.delay+' ms / '+f.inputs.loss+'% · C '+f.conf.toFixed(2)+' · '+(f.hold?'HOLD':f.bypass?'BYPASS':'AUTO')+' · '+(j?status(j.phase):'')
  }else if(role==='loader'){
   const m=f.manualLoader,wl=fleet.ops.machines[0];
   wl.cam.getWorldPosition(cam.position);wl.cam.getWorldQuaternion(cam.quaternion);
   text='WL-01 · '+(f.inputs.delay+8)+' ms · '+tr('臂','Arm')+' '+Math.round((.64+1.36*Math.sin(m.arm))*100)/100+' m · '+tr('斗','Tilt')+' '+Math.round(m.tilt*57.3)+'° · '+Math.round(m.fill*100)+'% · '+(load()?'AXL '+Math.round(load().fill*100)+'%':tr('等候車輛','Waiting'))+' · '+(m.blocked?tr('已到邊界，請退回待命位','At limit · Recenter'):m.bank?tr('可鏟土','Scoop ready'):m.dock?tr('可倒料','Tip ready'):tr('對位中','Align'))
  }else{
   text=technician(j);crewCamera(j)
  }
  cam.rotateY(pan);cam.rotateX(pitch);
  cam.updateMatrixWorld();
  if(now-last>.1){$('readout').textContent=text;last=now}
 }
 return {render,input,leave,enter,rate}
}
