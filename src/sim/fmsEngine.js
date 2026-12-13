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
 const a=pose(c.s);a.p.x+=c.back||0;return a
}
const def=()=>({slip:false,dust:false,ghost:false,delay:0,loss:0});
// Westbound haul route, position measured at the cab nose.
export const washX=5.95, gateX=4.6, truckLength=3.51, westEnd=-36.65, eastStart=17.34;
export class Fleet{
 constructor(){
  this.shipped=0;this.stock=0;this.transit=[];this.haul={x:eastStart,fill:0,phase:'INBOUND',dist:0};this.clock=0;
  this.time=0;this.logs=[];this.lock=-1;this.trips=0;this.inputs=def();this.mode='NORMAL';this.emergency=false;
  this.cars=[loadS,pass[1]-32,half-26,loop-22].map((s,id)=>({id,s,work:0,fill:id===0||s>half?0:1,job:id===0?'LOADING':'',state:'',speed:0,distance:0,rear:0,cycles:0,back:0}));
  this.note('裝載站授權 • AXL-01');this.step(0)
 }
 note(msg){this.logs.unshift([this.time,msg]);this.logs.length=Math.min(4,this.logs.length)}
 inject(v){Object.assign(this.inputs,v);this.step(0)}
 clear(){this.inputs=def();this.emergency=false;this.note('人工核准復歸');this.step(0)}
 step(dt){
  if(dt>.041){while(dt>.04){this.step(.04);dt-=.04}}
  this.time+=dt;
  const u=this.inputs,one=this.cars[0],d=one.s;
  this.slip=u.slip?.84:.14*smooth(5,1,Math.abs(d-mid+12));
  this.lambda=u.dust?.14:1-.22*smooth(6,1,Math.abs(d-mid+21));
  this.conf=clamp(.97-.36*this.slip-.36*(1-this.lambda)-.00096*u.delay-.014*u.loss);
  this.gap=Math.round(55*Math.max(this.slip/.84,(1-this.lambda)/.86));
  if(this.conf<.40)this.emergency=true;
  let mode=this.emergency?'CRITICAL':this.conf<.75?'DEGRADED':'NORMAL';
  if(mode!==this.mode)this.note(mode==='CRITICAL'?'SAFE STOP • 全隊停讓':mode==='DEGRADED'?'降速 50% • 擴大包絡':'恢復調度');
  this.mode=mode;this.factor=this.emergency?2.55:mode==='DEGRADED'?1.8:1;
  if(this.emergency){this.cars.forEach((c,i)=>{c.speed=0;c.state=['SAFE STOP','HOLD PASSING','HOLD','DISPATCH HOLD'][i]});return}
  this.clock+=dt;
  while(this.transit.length&&this.clock>=this.transit[0]){this.transit.shift();this.stock++;this.note('成品料入倉')}
  const road=this.haul,prev=road.x;
  if(road.phase==='INBOUND'){
   road.x=Math.max(10.5,road.x-dt*Math.min(2.35,Math.sqrt(4*(road.x-10.5))));if(road.x<=10.5)road.phase='WAIT STOCK'
  }else if(road.phase==='WAIT STOCK'){
   if(this.stock>=1){road.phase='LOADING';this.note('R560-01 料倉放料')}
  }else if(road.phase==='LOADING'){
   road.fill=Math.min(1,road.fill+dt/4);
   if(road.fill>=1){this.stock--;road.phase='TO WASH';road.v=0}
  }else if(road.phase==='TO WASH'){
   road.v=Math.min(1.9,road.v+dt*1.45,Math.sqrt(3.4*(road.x-washX)));
   road.x=Math.max(washX,road.x-dt*road.v);
   if(road.x===washX){road.v=0;road.phase='WASHING';road.timer=3.8;this.note('R560-01 停車洗輪')}
  }else if(road.phase==='WASHING'){
   road.timer=Math.max(0,road.timer-dt);
   if(!road.timer){road.phase='OUTBOUND';this.note('R560-01 洗輪完成，放行')}
  }else if(road.phase==='OUTBOUND'||road.phase==='HIGHWAY'){
   road.v=Math.min(2.18,(road.v||0)+dt*1.45);road.x=Math.max(westEnd,road.x-dt*road.v);
   if(road.phase==='OUTBOUND'&&road.x+truckLength<gateX-.2){
    this.shipped++;road.phase='HIGHWAY';this.note('R560-01 車尾通過 OUT 01')
   }
   if(road.x<=westEnd){road.phase='RETURN';road.timer=3}
  }else if((road.timer-=dt)<=0){road.x=eastStart;road.fill=0;road.phase='INBOUND';road.v=0}
  if(road.x<=prev)road.dist+=prev-road.x;
  let degrade=mode==='DEGRADED';
  for(let c of this.cars){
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
   const front=Math.min(...this.cars.filter(a=>a!==c).map(a=>wrap(a.s-c.s)));
   let allowed=front-(degrade&&id===2?6:4.35);
   // Reserve the turning apron and reversing spur until the preceding vehicle leaves.
   if(c.s<L&&c.s>L-18&&this.cars.some(a=>a!==c&&a.s>L-4.3&&a.s<dumpS+2.4)){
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

