import {CatmullRomCurve3,Vector3} from 'three';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
export function smooth(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const V=(x,y,z)=>new Vector3(x,y,z), vec=(...q)=>q.map(p=>V(...p));
const spine=new CatmullRomCurve3(vec([-29,4.2,-10],[-21,4.2,-10],[-13,4.2,-10],[-10,4.2,-10],[-5,4.2,-10],[3,3.8,-10],[11,3.24,-10],[15,2.94,-9],[16.8,2.68,-6],[16.35,2.42,-2.6],[13.4,2.2,-.35],[9,2,0],[4,2,0],[0,2,0],[-6,2,0],[-11,1.86,0],[-15,1.53,1],[-16.7,1.22,4.45],[-15.7,.93,8.2],[-12,.6,10],[-6,.3,10],[0,0,10],[6,0,10],[12,0,10]));
spine.arcLengthDivisions=1800;
export const L=spine.getLength(), lane=1.48, turn=Math.PI*lane, half=L+turn, loop=2*half;
export const center=d=>spine.getPointAt(clamp(d/L)), tangent=d=>spine.getTangentAt(clamp(d/L));
export function across(d,w){let a=tangent(d);return center(d).addScaledVector(V(-a.z,0,a.x).normalize(),w)}
export const mid=Array.from({length:1201},(_,i)=>L*i/1200).sort((a,b)=>center(a).lengthSq()-center(b).lengthSq())[0];
export const offset=d=>lane*smooth(3,8,Math.abs(d-mid));
export const wrap=s=>(s%loop+loop)%loop;
export function point(s){
 s=wrap(s);const back=s>=half;let q=s%half;
 if(q<=L){let d=back?L-q:q;return across(d,(back?-1:1)*offset(d))}
 let angle=(q-L)/lane;return center(back?0:L).add(V(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(back?-lane:lane))
}
export function pose(s){
 const p=point(s),dir=point(s+.14).sub(point(s-.14)).normalize(),lat=V(-dir.z,0,dir.x).normalize();
 return {p,dir,lat}
}
export const loadS=2,dumpS=half+1.1, pass=[mid,half+L-mid],stations=[loadS,dumpS];
export const reverseLength=4.65, hopperX=18.35;
export function drivePose(c){
 if(c.id>=4)return northPose(c);const a=pose(c.s);a.p.x+=c.back||0;return a
}
const def=()=>({slip:false,dust:false,ghost:false,delay:0,loss:0});
// Westbound haul route, position measured at the cab nose.
export const washX=5.95, gateX=4.6, truckLength=3.51, westEnd=-36.65, eastStart=31.35;
export class Fleet{
 constructor(){
  this.shipped=0;this.stock=0;this.transit=[];this.roads=[10.5,15,19.5,24].map((x,id)=>({x,id,paint:id,fill:0,phase:'INBOUND',dist:0,v:0}));this.visit=4;this.haul=this.roads[0];this.radar=false;this.service=null;this.fixed=0;this.by=0;this.north=0;this.clock=0;
  this.time=0;this.logs=[];this.lock=-1;this.trips=0;this.inputs=def();this.mode='NORMAL';this.emergency=false;
  this.cars=[loadS,pass[1]-32,half-26,loop-22].map((s,id)=>({id,s,work:0,fill:id===0||s>half?0:1,job:id===0?'LOADING':'',state:'',speed:0,distance:0,rear:0,cycles:0,back:0}));
  for(const [i,s] of [18,2,62,85].entries())this.cars.push({id:4+i,s,work:0,fill:i?0:1,job:i===1?'LOADING':'',state:'',speed:0,distance:0,rear:0,cycles:0,back:0,pull:0});
  this.note('裝載站授權 • AXL-01');this.step(0)
 }
 note(msg){this.logs.unshift([this.time,msg]);this.logs.length=Math.min(4,this.logs.length)}
 inject(v){Object.assign(this.inputs,v);this.step(0)}
 clear(){this.inputs=def();this.emergency=false;this.radar=false;this.note('人工核准復歸');this.step(0)}
 radarTest(){
  this.radar=true;this.radarEnd=this.clock+24;this.inputs.dust=true;this.note('粉塵遮蔽 • 雷達輔助續行 24 秒');this.step(0)
 }
 requestRepair(type){
  if(this.service)return;
  const c=this.cars.slice(4).filter(a=>!a.job&&a.s<21&&a.fill).sort((a,b)=>b.s-a.s)[0];
  this.service={type,id:c?.id??-1,phase:'SELECT',t:0};this.note(type+' • 北線安排靠邊');
 }
 step(dt){
  if(dt>.041){while(dt>.04){this.step(.04);dt-=.04}}
  this.time+=dt;
  const u=this.inputs,one=this.cars[0],d=one.s;
  this.slip=u.slip?.84:.14*smooth(5,1,Math.abs(d-mid+12));
  this.lambda=u.dust?.14:1-.22*smooth(6,1,Math.abs(d-mid+21));
  this.conf=clamp(.97+(this.radar?.24:0)-.36*this.slip-.36*(1-this.lambda)-.00096*u.delay-.014*u.loss);
  this.gap=Math.round(55*Math.max(this.slip/.84,(1-this.lambda)/.86));
  if(this.conf<.40)this.emergency=true;
  let mode=this.emergency?'CRITICAL':this.conf<.75?'DEGRADED':'NORMAL';
  if(mode!==this.mode)this.note(mode==='CRITICAL'?'SAFE STOP • 全隊停讓':mode==='DEGRADED'?'降速 50% • 擴大包絡':'恢復調度');
  this.mode=mode;this.factor=this.emergency?2.55:mode==='DEGRADED'?1.8:1;
  if(this.emergency){this.cars.forEach((c,i)=>{c.speed=0;c.state=['SAFE STOP','HOLD PASSING','HOLD','DISPATCH HOLD'][i]||'HOLD'});return}
  this.clock+=dt;
  northStep(this,dt);
  if(this.radar&&this.clock>=this.radarEnd){this.radar=false;this.inputs.dust=false;this.note('雷達輔助結束，光達復歸')}
  while(this.transit.length&&this.clock>=this.transit[0]){this.transit.shift();this.stock++;this.note('成品料入倉')}
  dispatchRoad(this,dt);
  const south=this.cars.slice(0,4);
  let degrade=mode==='DEGRADED';
  for(let c of south){
   const id=c.id,ds=Math.min(...pass.map(p=>Math.abs(c.s-p)));
   if(this.lock===id&&ds>10.6){this.lock=-1;this.note('窄道釋放 • 0'+(id+1))}
   if(c.job==='BACK_IN'||c.job==='EXIT_BAY'){
    const reversing=c.job==='BACK_IN',before=c.back;
    c.work=Math.min(4,c.work+dt);c.state=c.job;
    c.back=reverseLength*(reversing?smooth(0,4,c.work):1-smooth(0,4,c.work));
    const dx=before-c.back;c.speed=dt?dx/dt:0;c.distance+=dx;c.rear+=dx;
    if(c.work>=4){c.job=reversing?'DUMPING':'';c.work=0;c.speed=0;if(!reversing)c.s=wrap(c.s+.001)}
    continue
   }
   if(c.job){
    c.state=c.job;c.speed=0;c.work+=dt;
    const load=c.job==='LOADING',end=load?16:4;
    c.fill=load?.5*(smooth(6.6,7.5,c.work)+smooth(12.6,13.5,c.work)):1-smooth(1.3,2.6,c.work);
    if(c.work>=end){
     if(!load){this.transit.push(this.clock+4.76);this.trips++;c.cycles++}
     this.note('AXL-0'+(id+1)+(load?' 滿載放行':' 卸料完成'));
     c.job=load?'':'EXIT_BAY';c.work=0;if(load)c.s=wrap(c.s+.001);
    }
    continue
   }
   let max=degrade&&id===0?1.52:3.04;
   if(c.s>L-3&&c.s<dumpS)max=Math.min(max,1.55);
   let state=c.fill?'HAUL_DOWN':'RETURN_CLIMB';
   const front=Math.min(...south.filter(a=>a!==c).map(a=>wrap(a.s-c.s)));
   let allowed=front-(degrade&&id===2?6:4.35);
   // Reserve the turning apron and reversing spur until the preceding vehicle leaves.
   if(c.s<L&&c.s>L-18&&south.some(a=>a!==c&&a.s>L-4.3&&a.s<dumpS+2.4)){
    allowed=Math.min(allowed,L-5.25-c.s);
    if(allowed<.18)state='WAIT BAY';
   }
   if(allowed<.08&&state!=='WAIT BAY')state=wrap(loadS-c.s)<20?'QUEUING_LOAD':'HOLD';
   const entry=pass.find(p=>Math.abs(p-c.s)<10.7);
   if(entry!==undefined){
    if(this.lock<0&&c.s>=entry-10.3&&!(degrade&&id===1)) {this.lock=id;this.note('窄道預約 • 0'+(id+1))}
    if(this.lock!==id){allowed=Math.min(allowed,entry-10.1-c.s);state='WAIT_PASSING'}
    else state='CROSSING_PASSING'
   }
   // DEGRADED：AXL-02 只在窄道入口外停讓（不再於任意位置急停）
   if(degrade&&id===1&&this.lock!==id&&entry!==undefined){allowed=Math.max(0,Math.min(allowed,entry-10.1-c.s));state='HOLD PASSING'}
   const next=c.fill?dumpS:loadS,remaining=wrap(next-c.s);
   if(!c.fill&&remaining<12&&state==='RETURN_CLIMB')state='QUEUING_LOAD';
   c.speed=Math.min(max,c.speed+3.6*dt,Math.sqrt(6*Math.max(0,Math.min(allowed,remaining))));
   let step=Math.max(0,Math.min(c.speed*dt,allowed,remaining));
   c.s=wrap(c.s+step);c.distance+=step;c.rear+=step*(1+(id===0?this.slip:0));c.state=state;
   if(remaining-step<.0001){c.s=next;c.job=c.fill?'BACK_IN':'LOADING';c.work=0;c.speed=0;c.state=c.job;this.note('AXL-0'+(id+1)+(c.fill?' 破碎站對位':' 裝載鎖定'))}
  }
 }
}


const B=41+turn,NL=2*B,tip=B+1.1;
const around=s=>(s+NL)%NL;
function northPoint(s,pull){
 s=around(s);const west=s>=B,q=s%B,sign=west?-1:1;
 if(q<=41)return V(west?12-q:q-29,4.2,-27+sign*lane+pull);
 const a=(q-41)/lane;
 return V((west?-29:12)+sign*lane*Math.sin(a),4.2,-27+sign*lane*Math.cos(a))
}
export function northPose(c){
 const p=northPoint(c.s,c.pull),dir=northPoint(c.s+.08,0).sub(northPoint(c.s-.08,0));
 dir.z+=.16*(c.slope||0);dir.normalize();p.x+=c.back;
 return {p,dir,lat:V(-dir.z,0,dir.x)}
}
function northStep(f,dt){
 const list=f.cars.slice(4),r=f.service;
 if(r){
  r.t+=dt;
  const change=phase=>{r.t=0;r.phase=phase;f.note('SRV-01 • '+phase)};
  if(r.phase==='SELECT'){
   const target=list.filter(a=>!a.job&&a.s<21&&a.fill).sort((a,b)=>b.s-a.s)[0];
   if(target){r.id=target.id;change('PULL OVER')}
  }else if(r.phase==='DISPATCH'&&r.t>=6)change('WALK');
  else if(r.phase==='WALK'&&r.t>=2)change('REPAIR');
  else if(r.phase==='REPAIR'&&r.t>=(r.type==='液壓異常'?26:19))change('CHECK');
  else if(r.phase==='CHECK'&&r.t>=3)change('RETURN');
  else if(r.phase==='RETURN'&&r.t>=6)change('MERGE');
  else if(r.phase==='MERGE'&&!list.some(a=>a.id!==r.id&&a.s>15&&a.s<31))change('REJOIN');
 }
 for(const c of list){
  const own=r?.id===c.id,old=c.s;
  if(own&&c.pull===2.65&&r.phase!=='REJOIN'){
   c.state='SERVICE '+r.phase;c.speed=0;c.slope=0;continue
  }
  if(c.job){
   const job=c.job,limit=job==='LOADING'?16:4,prev=c.back;
   c.work=Math.min(limit,c.work+dt);c.state=job;
   if(job==='LOADING')c.fill=.5*(smooth(6.6,7.5,c.work)+smooth(12.6,13.5,c.work));
   if(job==='BACK_IN')c.back=reverseLength*smooth(0,4,c.work);
   if(job==='DUMPING')c.fill=1-smooth(1.3,2.6,c.work);
   if(job==='EXIT_BAY')c.back=reverseLength*(1-smooth(0,4,c.work));
   c.speed=dt?(prev-c.back)/dt:0;c.distance+=prev-c.back;c.rear+=prev-c.back;
   if(c.work>=limit){
    if(job==='DUMPING'){c.cycles++;f.north++;f.trips++;f.transit.push(f.clock+14);f.transit.sort((a,b)=>a-b);f.note('北線破碎 • AXL-0'+(c.id+1))}
    c.job=({BACK_IN:'DUMPING',DUMPING:'EXIT_BAY'})[job]||'';c.work=0;c.speed=0;
    if(!c.job)c.s+=.001
   }
   continue
  }
  const next=c.fill?tip:2,remaining=around(next-c.s);
  let avail=remaining;
  for(const a of list)if(a!==c){
   if(r?.id===a.id&&a.pull===2.65&&r.phase!=='REJOIN')continue;
   avail=Math.min(avail,around(a.s-c.s)-4.35);
   if(c.s>27&&c.s<36&&a.s>36&&a.s<tip+2.4)avail=Math.min(avail,35.75-c.s)
  }
  if(own&&r.phase==='PULL OVER')avail=Math.min(avail,25-c.s);
  c.speed=Math.min(c.speed+dt*3,own?1.65:c.s>37&&c.s<tip?1.55:2.7,Math.sqrt(5*Math.max(0,avail)));
  const dx=clamp(c.speed*dt,0,Math.max(0,avail));
  c.s=around(c.s+dx);c.distance+=dx;c.rear+=dx;c.state=dx===0?'QUEUE':c.fill?'N • HAUL':'N • EMPTY';
  if(own){
   const prev=c.pull;c.state=r.phase;
   c.pull=2.65*(smooth(21,25,c.s)-smooth(25,30,c.s));
   c.slope=dx?(c.pull-prev)/dx:0;
   if(c.s>=25&&r.phase==='PULL OVER'){c.pull=2.65;c.speed=0;c.slope=0;r.phase='DISPATCH';r.t=0;f.note('維修車出勤 • '+r.type)}
   if(c.s>=30){f.fixed++;f.service=null;f.note('維修完成 • 併回北線')}
  }else if(r&&r.id>=4&&f.cars[r.id].pull===2.65&&c.s>19&&c.s<30){
   c.state='BYPASS';if(old<25&&c.s>=25){f.by++;f.note('AXL-0'+(c.id+1)+' 繞過待修車')}
  }
  if(remaining-dx<.00001){c.s=next;c.job=c.fill?'BACK_IN':'LOADING';c.work=0;c.speed=0}
 }
}
function dispatchRoad(f,dt){
 const sorted=[...f.roads].sort((a,b)=>a.x-b.x);
 let ahead=-100;
 for(const a of sorted){
  const prev=a.x;
  function move(goal,limit=2.2){
   goal=Math.max(goal,ahead+4.35);
   a.v=Math.min(limit,a.v+dt*1.55,Math.sqrt(3.5*Math.max(0,a.x-goal)));
   a.x=Math.min(a.x,Math.max(goal,a.x-a.v*dt))
  }
  switch(a.phase){
   case 'RETURN':
    if((a.timer-=dt)<=0&&f.roads.every(b=>b.x<eastStart-4.6)){
     a.x=eastStart;a.fill=a.v=0;a.phase='INBOUND';a.paint=f.visit++%5
    }
    continue;
   case 'INBOUND':case 'WAIT BAY':
    move(10.5);a.phase=a.x===10.5?'WAIT STOCK':a.v<.05?'WAIT BAY':'INBOUND';break;
   case 'WAIT STOCK':
    if(f.stock){a.phase='LOADING';f.note('裝車 R560-0'+(a.id+1))}break;
   case 'LOADING':
    a.fill=Math.min(1,a.fill+dt/4);
    if(a.fill===1){f.stock--;a.phase='TO WASH';a.v=0}break;
   case 'TO WASH':
    move(washX,1.9);
    if(a.x===washX){a.phase='WASHING';a.timer=3.8;a.v=0}break;
   case 'WASHING':
    if((a.timer-=dt)<=0){a.timer=0;a.phase='OUTBOUND'}break;
   default:
    move(westEnd);
    if(a.phase==='OUTBOUND'&&a.x+truckLength<gateX-.2){f.shipped++;a.phase='HIGHWAY';f.note('外運出站 • R560-0'+(a.id+1))}
    if(a.x===westEnd){a.phase='RETURN';a.timer=3}
  }
  a.dist+=prev-a.x;ahead=a.x
 }
 f.haul=sorted.find(a=>a.phase==='LOADING')||sorted.find(a=>a.x>=10.5)||sorted.at(-1)
}
