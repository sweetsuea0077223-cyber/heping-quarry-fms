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
 if(c.id>=4)return northPose(c);
 if(c.custom)return c.custom;
 const a=pose(c.s);a.p.x+=c.back||0;a.p.addScaledVector(a.lat,c.shift||0);
 // The tight inside radius compresses station spacing. Pitch from the axle span.
 if(a.p.x< -11&&a.p.z>0&&a.p.z<8){
  const weight=smooth(0,1.4,a.p.z)*smooth(8,6,a.p.z)*smooth(-11,-13,a.p.x);
  const h=Math.hypot(a.dir.x,a.dir.z),axle=1.07;
  function heightAt(sign){
   let lo=0,hi=4;
   for(let i=0;i<9;i++){
    const d=(lo+hi)/2;
    if(point(c.s+sign*d).sub(a.p).dot(a.dir)*sign<axle)lo=d;else hi=d
   }
   return point(c.s+sign*hi).y
  }
  const front=heightAt(1),rear=heightAt(-1);
  a.p.y+=weight*((front+rear)/2-a.p.y);
  const pitch=Math.asin(a.dir.y)*(1-weight)+Math.asin(clamp((front-rear)/(2*axle),-.9,.9))*weight;
  a.dir.multiplyScalar(Math.cos(pitch)/h);a.dir.y=Math.sin(pitch)
 }
 if(c.detour){
  const delta=Math.abs(c.s-c.detour);
  if(delta<9){
   const z=s=>point(s).z+(3.64-point(s).z)*smooth(9,4,Math.abs(s-c.detour));
   a.p.z=z(c.s);a.dir.z=(z(c.s+.08)-z(c.s-.08))/.16;a.dir.normalize();a.lat=V(-a.dir.z,0,a.dir.x).normalize();
  }
 }
 return a
}
const def=()=>({slip:false,dust:false,ghost:false,delay:0,loss:0});
// Westbound haul route, position measured at the cab nose.
export const washX=5.95, gateX=4.6, truckLength=3.51, westEnd=-36.65, eastStart=31.35;
export class Fleet{
 constructor(){
  this.inc=null;this.hazard=false;this.recovered=0;this.slowTime=0;this.conf=.97;this.manualTech=false;this.bypass=false;this.hold=false;this.scores=[];this.shipped=0;this.stock=0;this.transit=[];this.roads=[10.5,15,19.5,24].map((x,id)=>({x,id,paint:id,fill:0,phase:'INBOUND',dist:0,v:0}));this.visit=4;this.haul=this.roads[0];this.radar=false;this.service=null;this.fixed=0;this.by=0;this.north=0;this.clock=0;
  this.time=0;this.logs=[];this.lock=this.returnLock=-1;this.trips=0;this.inputs=def();this.mode='NORMAL';this.emergency=false;
  this.cars=[loadS,pass[1]-32,half-26,loop-22].map((s,id)=>({id,s,work:0,fill:id===0||s>half?0:1,job:id===0?'LOADING':'',state:'',speed:0,distance:0,rear:0,cycles:0,back:0}));
  for(const [i,s] of [18,2,62,85].entries())this.cars.push({id:4+i,s,work:0,fill:i?0:1,job:i===1?'LOADING':'',state:'',speed:0,distance:0,rear:0,cycles:0,back:0,pull:0});
  this.note('裝載站授權 • AXL-01');this.step(0)
 }
 note(msg){this.logs.unshift([this.time,msg]);this.logs.length=Math.min(4,this.logs.length)}
 inject(v){Object.assign(this.inputs,v);this.step(0)}
 clear(){this.inputs=def();this.emergency=false;this.hold=this.bypass=this.radar=false;this.slowTime=0;this.conf=.97;this.note('人工核准復歸');this.step(0)}
 radarTest(){
  this.radar=true;this.radarEnd=this.clock+24;this.inputs.dust=true;this.note('粉塵遮蔽 • 雷達輔助續行 24 秒');this.step(0)
 }
 requestRepair(type){
  if(this.service||this.inc)return;
  const c=this.cars.slice(4).filter(a=>!a.job&&a.s<21&&a.fill).sort((a,b)=>b.s-a.s)[0];
  this.service={type,id:c?.id??-1,phase:'SELECT',t:0};this.note(type+' • 北線安排靠邊');
 }
 step(dt){
  if(dt>.041){while(dt>.04){this.step(.04);dt-=.04}}
  this.time+=dt;
  const u=this.inputs,one=this.cars[0],d=one.s;
  this.slip=u.slip?.84:.14*smooth(5,1,Math.abs(d-mid+12));
  this.lambda=u.dust?.14:1-.22*smooth(6,1,Math.abs(d-mid+21));
  const desired=clamp(.97+(this.radar?.24:0)-.36*this.slip-.36*(1-this.lambda)-.00096*u.delay-.014*u.loss);
  this.conf=desired<this.conf?desired:Math.min(desired,this.conf+.105*dt);
  this.gap=Math.round(55*Math.max(this.slip/.84,(1-this.lambda)/.86));
  if(this.conf<.40)this.emergency=true;
  let mode=this.emergency?'CRITICAL':this.conf<.75?'DEGRADED':'NORMAL';
  if(mode!==this.mode)this.note(mode==='CRITICAL'?'SAFE STOP • 全隊停讓':mode==='DEGRADED'?'降速 50% • 擴大包絡':'恢復調度');
  this.mode=mode;this.factor=this.emergency?2.55:1+clamp((.94-this.conf)/.3)*.8;
  if(this.emergency){this.cars.forEach((c,i)=>{c.speed=0;c.state=['SAFE STOP','HOLD PASSING','HOLD','DISPATCH HOLD'][i]||'HOLD'});return}
  this.clock+=dt;
  if(this.conf<.75&&!this.radar)this.slowTime+=dt;else this.slowTime=0;
  if(this.slowTime>=13&&!this.inc&&!this.service){
   incident(this,'heat',0);this.inputs.slip=this.inputs.dust=false;this.inputs.delay=this.inputs.loss=0;this.slowTime=0;this.note('13s • TRIAGE')
  }
  if(!this.hazard&&(this.slip>.1||this.lambda<.84)){this.hazard=true;this.note('SHARED MAP • SLIP ZONE')}
  incidentStep(this,dt);
  while(this.scores.length&&this.scores[0]<this.clock-120)this.scores.shift();
  northStep(this,dt);
  if(this.radar&&this.clock>=this.radarEnd){this.radar=false;this.inputs.dust=false;this.note('雷達輔助結束，光達復歸')}
  while(this.transit.length&&this.clock>=this.transit[0]){this.transit.shift();this.stock++;this.note('成品料入倉')}
  dispatchRoad(this,dt);
  const south=this.cars.slice(0,4);
  let degrade=mode==='DEGRADED';
  for(let c of south){
   const id=c.id,ds=Math.min(...pass.map(p=>Math.abs(c.s-p)));
   const j=this.inc,own=j&&j.id===id;
   if(c.detour&&c.s-c.detour>9.5)c.detour=0;
   const stopped=restrictions(this,c);
   if(c.off&&own||stopped){c.speed=0;c.state=stopped||j.phase;continue}
   if(this.returnLock===id&&ds>10.6)this.returnLock=-1;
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
    if(load&&this.manualLoader){c.work=0;if(c.fill>=1){c.job='';c.s+=.001;this.note('MANUAL LOAD • FULL')}continue}
    c.fill=load?Math.max(c.fill,.5*(smooth(6.6,7.5,c.work)+smooth(12.6,13.5,c.work))):1-smooth(1.3,2.6,c.work);
    if(c.work>=end){
     if(!load){this.transit.push(this.clock+4.76);this.trips++;this.scores.push(this.clock);c.cycles++}
     this.note('AXL-0'+(id+1)+(load?' 滿載放行':' 卸料完成'));
     c.job=load?'':'EXIT_BAY';c.work=0;if(load)c.s=wrap(c.s+.001);
    }
    continue
   }
   let max=id===0?3.04/this.factor:3.04;
   const slipDist=Math.abs(c.s-mid+12.5);
   c.shift=id&&this.hazard?.62*smooth(5,1,slipDist):0;
   if(c.shift)max-=c.shift*1.5;
   const approach=own&&j.phase==='APPROACH',dist=approach?wrap(j.target-c.s):Infinity;
   if(own&&j.bay>=0){
    if(approach&&dist<5){c.shift=slotShift[j.bay]*smooth(5,0,dist);max=1.25}
    if(j.phase==='REJOIN'){c.shift=slotShift[j.bay]*smooth(4.5,0,c.s-j.target);max=1.5}
   }
   if(c.s>L-3&&c.s<dumpS)max=Math.min(max,1.55);
   let state=c.fill?'HAUL_DOWN':'RETURN_CLIMB';
   const front=Math.min(...south.filter(a=>a!==c&&!a.off).map(a=>wrap(a.s-c.s)));
   let allowed=Math.min(front-(c.s>35&&c.s<57?5.35:4.35),dist);
   if(this.hold&&ds<=13&&ds>9.9&&this.lock!==id&&this.returnLock!==id)allowed=0;
   if(j&&j.id!==id&&j.phase==='REJOIN')allowed=Math.min(allowed,wrap(south[j.id].s-c.s)-4.35);
   // Reserve the turning apron and reversing spur until the preceding vehicle leaves.
   if(c.s<L&&c.s>L-18&&south.some(a=>a!==c&&a.s>L-4.3&&a.s<dumpS+2.4)){
    allowed=Math.min(allowed,L-5.25-c.s);
    if(allowed<.18)state='WAIT BAY';
   }
   if(allowed<.08&&state!=='WAIT BAY')state=wrap(loadS-c.s)<20?'QUEUING_LOAD':'HOLD';
   const entry=pass.find(p=>Math.abs(p-c.s)<10.7&&c.s<p+9.4);
   if(entry!==undefined){
    // Commit the lane on entry. A diversion waits for opposing traffic to clear.
    const empty=entry===pass[1], slot=empty?'returnLock':'lock';
    const other=this[empty?'lock':'returnLock'];
    const divert=this.bypass||!!(j?.type==='tow'&&j.site);
    const free=other<0||(!divert&&(empty?!south[other].detour:!!south[other].detour));
    if(this[slot]<0&&free&&!this.hold&&!reserveMiddle(j)&&c.s>=entry-10.3){
     this[slot]=id;
     c.detour=empty||divert&&!(own&&j.type==='tow')?entry:0;
     this.note((empty?'空車回程':c.detour?'主道改道':'滿載主道')+' • 0'+(id+1))
    }
    if(this[slot]!==id){allowed=Math.min(allowed,entry-10.1-c.s);state='WAIT_PASSING'}
    else state=empty?'EMPTY_RETURN':c.detour?'BYPASS':'CROSSING_PASSING'
   }
   const next=c.fill?dumpS:loadS,remaining=wrap(next-c.s);
   if(!c.fill&&remaining<12&&state==='RETURN_CLIMB')state='QUEUING_LOAD';
   c.speed=Math.min(max,c.speed+3.6*dt,Math.sqrt(6*Math.max(0,Math.min(allowed,remaining))));
   let step=Math.max(0,Math.min(c.speed*dt,allowed,remaining));
   c.s=wrap(c.s+step);c.distance+=step;c.rear+=step*(1+(id===0?this.slip:0));c.state=approach&&dist<5?j.type==='vr'?'VR TAKEOVER':'LIMP':state;
   if(j&&j.id!==id&&j.site&&c.s>=j.target&&c.s-step<j.target){j.passes++;this.by++}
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
  if(restrictions(f,c)){c.speed=0;c.state='HUMAN HOLD';continue}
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
    if(job==='DUMPING'){c.cycles++;f.north++;f.trips++;f.scores.push(f.clock);f.transit.push(f.clock+14);f.transit.sort((a,b)=>a-b);f.note('北線破碎 • AXL-0'+(c.id+1))}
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

export const bays=[15,mid+10,half+8];
const cut=(z)=>z<=-7?4.2:z< -3?2+(-3-z)*.55:z<=2?2:z>=5?0:2*(5-z)/3;
export const curve=(...nodes)=>new CatmullRomCurve3(nodes.map(([x,z,y])=>V(x,y??cut(z),z)),false,'catmullrom',.32);
export const towPath=curve([0,0],[-3.8,0],[-6,-.7],[-7,-2.8],[-7,-4,2.37],[-7,-6,3.52],[-7,-7.5,4.13],[-7,-12],[-7,-18.35],[-7,-21.7]);
export const homePath=curve([-7,-18.35],[-7,-15],[-7,-12],[-6.8,-10],[-5.3,-8.52],[-3,-8.52,4.13]);
const depot=[-4.5,-18.3],common=[depot,[-4.5,-12],[-4.5,-7.5,4.13],[-4.5,-6,3.52],[-4.5,-4,2.37],[-4.5,-2.65,2]];
export const routes={
 tow:curve(...common,[-3,-2.48,2]),
 upper:curve(depot,[-4.5,-13],[-5,-8.6],[-8.7,-8.18,4.2],[-11,-6.3,4.2]),
 sensor:curve(...common,[-5.65,-2.56,2],[-6.68,-2.61,2]),
 mud:curve(...common,[-3.2,-2.72,2],[1,-2.99,2],[5,-3.24,2.05]),
 lower:curve(...common,[-4.5,0],[-5.2,1.94,2],[-8.6,2.36,2],[-10.8,3.44,1.77],[-10.18,5.17,1.39],[-8.24,5.92,.65],[-7,6.1,.2],[-5.3,6.1,0],[-2,6.1],[1,6.1]),
};
export function routePose(path,d,reverse=false){
 const u=clamp(d/path.getLength()),p=path.getPointAt(u),dir=path.getTangentAt(u);
 if(reverse)dir.negate();
 return {p,dir,lat:V(-dir.z,0,dir.x).normalize()}
}
// Use the grade under both axles instead of pitching the whole chassis at a single knot.
export function travelPose(path,d){
 const a=routePose(path,d),l=path===towPath?1.24:.96,len=path.getLength();
 const lo=Math.max(0,d-l),hi=Math.min(len,d+l);
 const p=path.getPointAt(lo/len),q=path.getPointAt(hi/len);
 const tilt=Math.asin(clamp((q.y-p.y)/(hi-lo),-.95,.95));
 a.p.y=Math.max(a.p.y,p.y+(q.y-p.y)*(d-lo)/(hi-lo));
 a.dir.y=0;a.dir.normalize().multiplyScalar(Math.cos(tilt));a.dir.y=Math.sin(tilt);
 return a
}
const stationOf={tow:mid,mud:mid-12,sensor:bays[1],vr:bays[0],slow:bays[0],heat:bays[2]};
const slotShift=[2.14,2.12,2.14];
const near=(a,b,r)=>a&&b&&a.distanceToSquared(b)<r*r;
export function incident(f,type,id){
 if(f.inc||f.emergency||f.service)return false;
 let options=[];
 for(const c of f.cars.slice(0,4)){
  if(id!==undefined&&id!==c.id)continue;
  for(const target of (type==='slow'||type==='vr'||type==='heat')?bays:[stationOf[type]]){
   const dist=wrap(target-c.s);
   if(dist<5.1)continue;
   options.push({id:c.id,target,dist:dist+(c.job?20:0)})
  }
 }
 const pick=options.sort((a,b)=>a.dist-b.dist)[0];if(!pick)return false;
 const bay=bays.indexOf(pick.target),route=bay>=0?['upper','sensor','lower'][bay]:type;
 f.inc={...pick,type,bay,route,phase:'APPROACH',t:0,human:false,cones:false,van:0,tow:towPath.getLength(),walk:0,passes:0};
 f.note('AXL-0'+(pick.id+1)+' • '+type.toUpperCase()+' / '+route.toUpperCase());return true
}
function phase(f,p){
 const j=f.inc;j.phase=p;j.t=0;
 f.note('AXL-0'+(j.id+1)+' • '+p)
}
// Simulated workshop work order. Codes are local to this scenario.
const units=['power','signal','drive'];
function workStage(f,name){
 const j=f.inc;
 j.shop=name;j.elapsed=0;j.feedback='';
 f.note('AXL-0'+(j.id+1)+' · SHOP / '+name)
}
function workshop(f,j,dt){
 j.elapsed+=dt;
 const auto=!f.manualTech,t=j.elapsed;
 switch(j.shop){
 case 'RECEIVE':if(auto&&t>1)action(f,'scan');break;
 case 'SCAN':if(t>=2.7)workStage(f,'DIAGNOSE');break;
 case 'DIAGNOSE':if(auto&&t>1)action(f,j.fault);break;
 case 'ISOLATE':if(auto&&t>1)action(f,'isolate');break;
 case 'SWAP':if(t>=3.2){j.repaired=true;workStage(f,'READY')}break;
 case 'READY':if(auto&&t>1)action(f,'test');break;
 case 'TEST':if(t>=3.6&&j.repaired){j.verified=true;workStage(f,'PASS')}break;
 case 'PASS':if(auto&&t>1)action(f,'approve');break;
 case 'CLOSE':if(t>1.5){j.shop=null;phase(f,'RELEASE')}break
 }
}
export function action(f,key){
 const j=f.inc;if(!j||f.emergency)return;
 if(j.phase==='SHOP'){
  if(j.shop==='RECEIVE'&&key==='scan')workStage(f,'SCAN');
  else if(j.shop==='DIAGNOSE'&&units.includes(key)){
   if(key===j.fault)workStage(f,'ISOLATE');
   else j.feedback=key
  }else if(j.shop==='ISOLATE'&&key==='isolate')workStage(f,'SWAP');
  else if(j.shop==='READY'&&key==='test'&&j.repaired)workStage(f,'TEST');
  else if(j.shop==='PASS'&&j.verified&&key==='approve')workStage(f,'CLOSE');
  return
 }
 if(key==='respond'&&j.phase==='CALL')phase(f,'DISPATCH');
 if(key==='cone'&&j.phase==='SECURE'){j.cones=true;phase(f,f.manualTech?'MARKING':'ON FOOT')}
 if(key==='pin'&&j.phase==='ALIGN'){j.pinned=true;phase(f,'LOCKING')}
 if(key==='work'&&j.phase==='ON FOOT'&&j.cones&&j.walk>=.94)phase(f,j.type==='tow'?'HITCH':'REPAIR');
 if(key==='leave'&&j.phase==='CLEAR'){phase(f,'BOARD')}
}
function finishIncident(f){
 const c=f.cars[f.inc.id];c.off=false;c.custom=null;c.shift=0;c.speed=0;
 f.recovered++;f.note('AXL-0'+(c.id+1)+' • RESTORED');f.inc=null;f.manualTech=false
}
export function reserveMiddle(j){
 return j?.route==='lower'&&['DISPATCH','DEPART'].includes(j.phase)
}
function crossing(j){
 return j.phase==='DISPATCH'&&(j.vanPose?.p.z< -5.3||j.type==='tow'&&j.towPose?.p.z< -5.3)
  ||j.phase==='DEPART'&&j.vanPose?.p.z< -2.3&&j.vanPose.p.z> -15
  ||j.phase==='TOW'&&j.towPose?.p.z< -2.3&&j.towPose.p.z> -18
}
function inBox(p){return p.x>=-10.6&&p.x<=-.6&&p.z< -6.1&&p.z> -14}
function incidentStep(f,dt){
 const j=f.inc;if(!j)return;
 const c=f.cars[j.id],path=routes[j.route],len=path.getLength(),end=towPath.getLength(),heavy=j.type==='tow';
 if(reserveMiddle(j)&&(f.lock>=0||f.returnLock>=0))return;
 if(crossing(j)&&f.cars.slice(0,4).some(a=>a!==c&&inBox(drivePose(a).p)))return;
 j.t+=dt;const t=j.t;
 switch(j.phase){
 case 'APPROACH':
  if(Math.abs(c.s-j.target)<.0001&&!c.job){
   c.off=true;c.speed=0;j.site=drivePose(c).p.clone();
   if(f.lock===c.id)f.lock=-1;
   if(f.returnLock===c.id)f.returnLock=-1;
   c.detour=0;
   if(j.type==='mud')f.hazard=true;phase(f,j.type==='slow'?'YIELD':j.type==='vr'?'CALIBRATE':f.manualTech?'CALL':'DISPATCH')
  }break;
 case 'YIELD':if(t>=25||t>5&&j.passes)phase(f,'MERGE');break;
 case 'CALIBRATE':if(t>=7)phase(f,'MERGE');break;
 case 'DISPATCH':
  j.van=Math.min(len,t*2.55);
  if(heavy)j.tow=Math.max(5.8,end-2.13*t);
  if(j.van>=len&&(!heavy||j.tow<=5.8)){
   j.human=true;phase(f,'SECURE');f.note('技師現場作業中 · 鄰近無人車鎖定安全停讓')
  }break;
 case 'CALL':if(!f.manualTech)action(f,'respond');break;
 case 'MARKING':if(t>=2.4)phase(f,'ON FOOT');break;
 case 'ALIGN':if(!f.manualTech)action(f,'pin');break;
 case 'LOCKING':if(t>=1.45)phase(f,'CLEAR');break;
 case 'SECURE':if(!f.manualTech&&t>=1.5)action(f,'cone');break;
 case 'ON FOOT':
  if(!f.manualTech){j.walk=clamp(j.walk+dt/2.5);if(j.walk===1)action(f,'work')}
  break;
 case 'HITCH':j.tow=5.8-2.36*smooth(0,3.4,t);if(t>=3.45)phase(f,'ALIGN');break;
 case 'REPAIR':if(t>6)phase(f,'CLEAR');break;
 case 'CLEAR':if(!f.manualTech&&t>1.2)action(f,'leave');break;
 case 'BOARD':
  j.walk=1-smooth(0,2.5,t);
  if(t>2.7){j.cones=j.human=false;phase(f,j.type==='mud'?'WINCH':'DEPART')}
  break;
 case 'DEPART':
  j.van=Math.max(0,len-t*2.45);
  if(j.van===0)phase(f,heavy?'TOW':'MERGE');
  break;
 case 'TOW':{
  let d=Math.min(end-3.44,1.66*t);j.tow=d+3.44;
  c.custom=travelPose(towPath,d);c.distance+=1.66*dt;c.rear=c.distance;
  if(d>=end-3.44)phase(f,'SHOP');break}
 case 'SHOP':{
  const angle=Math.PI*smooth(2,5,t);
  c.custom.dir.set(Math.sin(angle),0,-Math.cos(angle));
  c.custom.lat.set(Math.cos(angle),0,Math.sin(angle));
  if(!j.shop&&t>=5.2){
   j.fault=units[(f.recovered+j.id)%units.length];
   j.pinned=false;workStage(f,'RECEIVE')
  }
  if(j.shop)workshop(f,j,dt);
  break}
 case 'RELEASE':
  if(f.cars.slice(0,4).every(a=>a===c||!near(drivePose(a).p,V(-6,4.2,-10),6)))phase(f,'RETURN TO LINE');
  break;
 case 'RETURN TO LINE':{
  const d=Math.min(t*1.7,homePath.getLength());
  c.custom=travelPose(homePath,d);c.distance+=dt*1.7;c.rear=c.distance;
  if(d>=homePath.getLength()){c.s=26;finishIncident(f)}break}
 case 'WINCH':{
  const next=j.target+1.64*smooth(0,3,t);
  c.distance+=next-c.s;c.rear+=next-c.s;c.s=next;
  if(t>=3)phase(f,'DEPART');break}
 case 'MERGE':
  if(f.cars.slice(0,4).every(a=>c===a||Math.min(wrap(c.s-a.s),wrap(a.s-c.s))>5.25)){
   if(j.bay<0)finishIncident(f);else phase(f,'REJOIN')
  }break;
 case 'REJOIN':
  c.off=false;
  if(c.s>=j.target+4.5)finishIncident(f);break
 }
 if(f.inc){
  j.vanPose=travelPose(path,j.van);j.towPose=travelPose(towPath,j.tow);
  if(j.site){
   const v=j.vanPose.p,q=j.site;
   const axis=q.clone().sub(v).normalize(),span=v.distanceTo(q);
   j.tech=v.clone().lerp(q,(1-j.walk)*Math.min(.42,1.25/span)+j.walk*(1-(Math.abs(axis.x)>.85?1.83:1.13)/span));
   if(j.type==='tow'){
    j.tech.x=-1.62-.13*j.walk+(j.side||0)*.35;
    j.tech.z=-1.9+.75*j.walk
   }else if(j.route==='sensor'){
    const u=smooth(0,.53,j.walk);
    j.tech.x=v.x-1.02-u*.49-smooth(.48,1,j.walk)*3.06;
    j.tech.z=v.z+.82-.54*u+(j.side||0)*.5
   }else j.tech.addScaledVector(V(-axis.z,0,axis.x),(j.side||0)+(Math.abs(axis.x)>.85?Math.sign(axis.x)*.92*j.walk:0));
   j.tech.y=q.y
  }
 }
}
function restrictions(f,c){
 const j=f.inc,other=j&&j.id!==c.id;
 const pos=drivePose(c).p;
 if(f.service&&['WALK','REPAIR','CHECK'].includes(f.service.phase)&&c.id!==f.service.id&&(near(pos,V(-4,4.2,-21),4.7)||near(pos,V(-4,4.2,-22.2),4.7)))return 'HUMAN HOLD';
 if(!other)return '';
 if(j.human&&(near(pos,j.tech,4.7)||near(pos,j.vanPose?.p,4.7)))return 'HUMAN HOLD';
 if(!j.site||c.id>=4||reserveMiddle(j)&&(f.lock===c.id||f.returnLock===c.id))return '';
 if(j.phase==='RETURN TO LINE'&&near(pos,V(-6,4.2,-10),5))return 'CROSSING HOLD';
 if(crossing(j)&&pos.z< -6.1&&pos.z> -14){
  if(inBox(pos))return '';
  if(pos.x< -10.6&&pos.x> -11.8&&c.fill||pos.x>-.6&&pos.x<.65&&!c.fill)return 'CROSSING HOLD'
 }
 if(j.van>0&&near(pos,j.vanPose?.p,3.65)||j.type==='tow'&&(near(pos,j.towPose?.p,4)||f.cars[j.id].custom&&near(pos,f.cars[j.id].custom.p,3.8)))return 'CROSSING HOLD';
 if(j.type==='mud'&&near(pos,j.site,5.8))return 'RECOVERY HOLD';
 return ''
}
