import * as T from 'three';
import {V,box,mesh,grp,sign} from './world.js';
import {action,incident,clamp,drivePose,point,loop} from './sim/fmsEngine.js';
const $=id=>document.getElementById(id);
export let english=document.documentElement.lang==='en';
export const tr=(zh,en)=>english?en:zh;
const titles=['Overview','Follow AXL','Loading','Passing','Crusher','Top view','VR room','R560','Highway','North pit','Workshop','Excavator','Staging','Control','North rescue','South rescue'];
const states={
 APPROACH:'駛向事發點',DISPATCH:'出勤中',SECURE:'警戒布設','ON FOOT':'技師接近',HITCH:'掛接拖架',REPAIR:'檢修中',CLEAR:'確認淨空',BOARD:'人員撤離',DEPART:'搶修車撤離',TOW:'拖回維修廠',SHOP:'進廠檢修',RELEASE:'等待放行','RETURN TO LINE':'返回主線',MERGE:'等待併道',REJOIN:'併道中',YIELD:'等待超車',WINCH:'牽引脫困',CALIBRATE:'VR 校準',
 LOADING:'裝載',HAUL_DOWN:'滿載下坡',RETURN_CLIMB:'空車回程',QUEUE:'排隊',HOLD:'停讓',BACK_IN:'倒車',DUMPING:'卸料',EXIT_BAY:'駛離','WAIT BAY':'等候入位','WAIT STOCK':'等待成品',INBOUND:'進場',OUTBOUND:'出場',HIGHWAY:'聯外道路',WASHING:'洗輪','TO WASH':'駛向洗輪台',RETURN:'返程',QUEUING_LOAD:'等候裝載',CROSSING_PASSING:'通過窄道',WAIT_PASSING:'窄道停讓',BYPASS:'繞行','HUMAN HOLD':'人員安全停讓','CROSSING HOLD':'路口停讓','RECOVERY HOLD':'救援停讓','VR TAKEOVER':'VR 接管','N • EMPTY':'北線空車','N • HAUL':'北線滿載',DIG:'鏟土',REVERSE:'倒車',LIFT:'舉臂',TIP:'翻斗',WAIT:'等候',READY:'待命',MANUAL:'手動',LIMP:'跛行',NORMAL:'正常',DEGRADED:'降階',CRITICAL:'緊急停車',RESTORED:'恢復勤務'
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
 '裝載站授權':'Loading granted','技師現場作業中 · 鄰近無人車鎖定安全停讓':'Crew on foot · Nearby AXL held','維修完成':'Repair complete','併回北線':'North rejoin','維修車出勤':'Crew dispatched','維修車':'Service','北線安排靠邊':'North pull-over','繞過待修車':'Passed disabled unit','北線破碎':'North crusher','裝車':'Load','外運出站':'Export','成品料入倉':'Stock received','人工核准復歸':'Restart approved','窄道預約':'Pass reserved','窄道釋放':'Pass released','滿載放行':'Loaded','卸料完成':'Unloaded','破碎站對位':'Crusher alignment','裝載鎖定':'Docked','全隊停讓':'Fleet hold','降速 50%':'Speed reduced','擴大包絡':'Extra margin','恢復調度':'Dispatch restored','粉塵遮蔽':'Dust','雷達輔助續行':'Radar assist','秒':'s','雷達輔助結束，光達復歸':'LiDAR restored','緊急停車':'Critical'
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
  if(f.role==='desk')f.hold=false;
  f.role='';f.manualLoader=null;f.manualTech=false;keys.clear();assist='';drag=null;
  document.body.classList.remove('playing','technician');ctl.enabled=true;resize();go(0)
 }
 const opts={
 loader:[['w','前進','Drive'],['s','後退','Back'],['a','左轉','Left'],['d','右轉','Right'],['arrowup','舉臂','Lift'],['arrowdown','降臂','Lower'],['q','鏟入','Scoop'],['e','倒料','Tip'],['bank','對準土堆','Face pile'],['dock','對準車斗','Dock']],
 tech:[['w','靠近','Forward'],['s','後退','Back'],['a','左移','Left'],['d','右移','Right'],['cone','1 放錐警戒','1 Cones'],['walk','2 走近故障車','2 Approach'],['work','3 檢修 / 掛架','3 Repair / Rig'],['leave','4　確認淨空並上車','4　Withdraw'],['advance','快轉到現場','Skip to site'],['finish','返回全景','Back to overview']],
 desk:[['fault','訊號異常','Drop link'],['relay','切換中繼','Relay'],['hold','窄道停讓','Hold'],['detour','開啟繞行','Bypass'],['slow','靠邊讓行','Yield'],['tow','派拖吊','Tow'],['sensor','派搶修','Repair'],['reset','核准復歸','Restart']]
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
   document.body.classList.add('technician');lastPhase=null;f.hold=false;
   if(!f.inc)incident(f,'tow');
   f.manualTech=true
  }
  buttons.replaceChildren();
  for(let [key,cn,en] of opts[role]){
   const b=document.createElement('button');b.dataset.key=key;b.textContent=tr(cn,en);
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(key);if(key.length===1)assist=''};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(key);
   b.onclick=()=>command(key);buttons.append(b)
  }
  if(role==='tech')technician(f.inc)
 }
 function command(k){
  if(f.role==='tech'&&k==='finish')return leave();
  if(f.role==='tech'&&k==='advance'){
   for(let n=0;n<4500&&f.inc&&!f.emergency&&!['SECURE','ON FOOT','CLEAR'].includes(f.inc.phase);n++)f.step(.04);
   return
  }
  if(f.role==='tech'){if(k==='walk'&&f.inc?.phase==='ON FOOT')assist=k;action(f,k)}
  if(f.role==='loader'&&['bank','dock'].includes(k))assist=k;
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
 $('exitRole').onclick=leave;
 addEventListener('keydown',e=>{
  if(!f.role)return;
  const k=e.key.toLowerCase();
  if(k==='escape')return leave();
  if(k.startsWith('arrow'))e.preventDefault();
  keys.add(k);if('wasd'.includes(k))assist='';
  if(f.role==='tech'&&k===' '){e.preventDefault();if(!e.repeat)buttons.querySelector('button:not([hidden]):not([disabled]):not([data-key=w]):not([data-key=a]):not([data-key=s]):not([data-key=d])')?.click();return}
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
  m.travel+=drive;m.x+=drive*Math.cos(m.yaw);m.z-=drive*Math.sin(m.yaw);
  const dock=assist==='dock';
  if(assist){
   const dx=(dock?-27.52:-29.62)-m.x,dz=(dock?-7.12:-5.2)-m.z;
   const l=Math.hypot(dx,dz),a=dock?Math.PI/2:-Math.PI/2;
   m.yaw+=clamp(Math.atan2(Math.sin(a-m.yaw),Math.cos(a-m.yaw)),-dt*2.1,dt*2.1);
   const k=clamp(dt*1.72/Math.max(l,.001));m.x+=dx*k;m.z+=dz*k;m.travel+=l*k;
   if(l<.025&&Math.cos(m.yaw-a)>.998)assist=''
  }
  m.x=clamp(m.x,-33,-26);m.z=clamp(m.z,-7.15,-5.06);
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
 function technician(j){
  const phase=j?.phase,approaching=phase==='APPROACH'||phase==='DISPATCH',walking=phase==='ON FOOT',busy=phase==='HITCH'||phase==='REPAIR';
  const ready=walking&&j.walk>=.94,auto=assist==='walk'&&!ready;
  const work=({tow:tr('掛接拖架','Attach tow bar'),mud:tr('接上牽引索','Connect winch'),sensor:tr('校準感測器','Calibrate sensor'),heat:tr('檢修冷卻系統','Service cooling')})[j?.type];
  let step=approaching?0:phase==='SECURE'?1:walking&&!ready?2:ready||busy?3:phase==='CLEAR'?4:5;
  let key=['advance','cone','walk','work','leave','advance'][step];
  if(busy||walking&&auto)key='';
  if(!j)key='finish';
  if(f.emergency)key='finish';
  const hint=f.emergency?tr('全場急停。退出後請在調度面板核准復歸。','Emergency stop. Exit and reset in Dispatch.'):
   !j?tr('救援完成，故障車已恢復勤務。','Recovery complete. Vehicle back in service.'):
   approaching?(phase==='APPROACH'?tr('等待礦卡到達故障點。可快轉，不用開車。','Waiting for the breakdown. Skip ahead or watch.'):tr('搶修車自動前往現場。抵達後再下車。','Automatic dispatch. Wait for arrival or skip ahead.')):
   step===1?tr('車隊已啟動停讓。先在故障車周圍放置警示錐。','Traffic protection active. Set cones around the truck.'):
   step===2?(auto?tr('正在步行靠近，抵達後會顯示作業按鈕。','Walking to the truck. Wait for the action button.'):tr('點一下自動走近，或按住 W 前進。','Tap to walk automatically or hold W to advance.')):
   busy?tr('作業中，請等候完成再撤離。','Work in progress. Wait before withdrawing.'):
   step===3?tr('已到作業位置。請按下方按鈕完成作業。','In position. Use the button below to start work.'):
   step===4?tr('作業完成。確認淨空後收錐、上車。','Work complete. Check clearance and return to the van.'):
   tr('人員撤離與車輛復歸由系統接手，可快轉看結果。','Automatic withdrawal and recovery. Watch or skip ahead.');
  const caption=step>0&&step<5?step+' / 4　':'';
  $('taskHint').textContent=caption+hint;
  $('taskMeter').value=!j?1:approaching?0:busy?.5+.25*clamp(j.t/(phase==='HITCH'?5:6)):walking?.25+.25*j.walk:Math.min(1,(step-1)/4);
  for(const b of buttons.querySelectorAll('button')){
   const k=b.dataset.key,move=k.length===1;
   b.hidden=move?(!walking||ready||auto):k!==key;b.disabled=b.hidden;
   if(k==='advance')b.textContent=approaching?tr('快轉到現場  »','Skip to site  »'):tr('快轉到復歸  »','Skip to result  »');
   if(k==='work')b.textContent='3　'+work;
   if(k==='walk')b.textContent=tr('2　自動走近故障車','2　Walk to truck');
   if(k==='finish')b.textContent=tr('返回全景','Back to overview')
  }
  if(lastPhase!==phase){lastPhase=phase;pan=pitch=0;last=-1}
  return j?'AXL-0'+(j.id+1)+' · '+status(phase)+(j.human?tr(' · 人員禁行區',' · HUMAN ZONE'):''):tr('任務完成','Mission complete')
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
   text='WL-01 · '+(f.inputs.delay+8)+' ms · '+tr('臂','Arm')+' '+Math.round((.64+1.36*Math.sin(m.arm))*100)/100+' m · '+tr('斗','Tilt')+' '+Math.round(m.tilt*57.3)+'° · '+Math.round(m.fill*100)+'% · '+(load()?'AXL '+Math.round(load().fill*100)+'%':tr('等候車輛','Waiting'))+' · '+(m.bank?tr('可鏟土','Scoop ready'):m.dock?tr('可倒料','Tip ready'):tr('對位中','Align'))
  }else{
   if(j?.human){
    cam.position.copy(j.tech).add(V(0,1.21,0));const focus=j.type==='tow'?V(-1.7,.47,0):j.route==='sensor'?V(-1,.93,0):V(0,.68,0);
    const reach=j.walk*j.walk*(3-2*j.walk);
    cam.lookAt(j.site.clone().add(V(focus.x*reach,.65+(focus.y-.65)*reach,0)))
   }else{
    const reverse=j?.phase==='DEPART'?-1:1;
    cam.position.copy(rescue.van.localToWorld(V(1.26*reverse,1.18,0)));cam.lookAt(rescue.van.localToWorld(V(5*reverse,.52,0)))
   }
   text=technician(j)
  }
  cam.rotateY(pan);cam.rotateX(pitch);
  cam.updateMatrixWorld();
  if(now-last>.1){$('readout').textContent=text;last=now}
 }
 return {render,input,leave,enter}
}
