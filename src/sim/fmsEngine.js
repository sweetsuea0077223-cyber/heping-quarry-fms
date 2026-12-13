import {CatmullRomCurve3,Vector3} from 'three';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
export function smooth(a,b,x){let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const V=(x,y,z)=>new Vector3(x,y,z), vec=(...q)=>q.map(p=>V(...p));
const spine=new CatmullRomCurve3(vec([-13,4.2,-10],[-10,4.2,-10],[-5,4.2,-10],[3,3.8,-10],[11,3.24,-10],[15,2.94,-9],[16.8,2.68,-6],[16.35,2.42,-2.6],[13.4,2.2,-.35],[9,2,0],[4,2,0],[0,2,0],[-6,2,0],[-11,1.86,0],[-15,1.53,1],[-16.7,1.22,4.45],[-15.7,.93,8.2],[-12,.6,10],[-6,.3,10],[0,0,10],[6,0,10],[12,0,10]));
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
const def=()=>({slip:false,dust:false,ghost:false,delay:0,loss:0});
export class Fleet{
 constructor(){
  this.time=0;this.logs=[];this.lock=-1;this.trips=0;this.inputs=def();this.mode='NORMAL';this.emergency=false;
  this.cars=[loadS,pass[1]-32,half-26,loop-22].map((s,id)=>({id,s,work:0,fill:id===0||s>half?0:1,job:id===0?'LOADING':'',state:'',speed:0,distance:0,rear:0,cycles:0}));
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
  let degrade=mode==='DEGRADED';
  for(let c of this.cars){
   const id=c.id,ds=Math.min(...pass.map(p=>Math.abs(c.s-p)));
   if(this.lock===id&&ds>10.6){this.lock=-1;this.note('窄道釋放 • 0'+(id+1))}
   if(c.job){
    c.state=c.job;c.speed=0;c.work+=dt;
    const load=c.job==='LOADING',end=load?8:4;
    c.fill=load?.5*(smooth(2,2.85,c.work)+smooth(6,6.85,c.work)):1-smooth(1.3,2.6,c.work);
    if(c.work>=end){
     if(!load){this.trips++;c.cycles++}
     this.note('AXL-0'+(id+1)+(load?' 滿載放行':' 卸料完成'));
     c.job='';c.work=0;c.s=wrap(c.s+.001);
    }
    continue
   }
   let max=degrade&&id===0?1.52:3.04;
   let state=c.fill?'HAUL_DOWN':'RETURN_CLIMB';
   const front=Math.min(...this.cars.filter(a=>a!==c).map(a=>wrap(a.s-c.s)));
   let allowed=front-(degrade&&id===2?6:4.35);
   if(allowed<.08)state=wrap(loadS-c.s)<20?'QUEUING_LOAD':'HOLD';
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
   if(remaining-step<.0001){c.s=next;c.job=c.fill?'DUMPING':'LOADING';c.work=0;c.speed=0;c.state=c.job;this.note('AXL-0'+(id+1)+(c.fill?' 破碎站對位':' 裝載鎖定'))}
  }
 }
}

