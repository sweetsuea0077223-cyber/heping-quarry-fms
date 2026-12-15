import {Fleet,pass,loop,wrap,drivePose,clamp} from './fmsEngine.js';
// Synthetic longitudinal model. One world unit = 1 m. All times are simulation ms.
const start=pass[0]-12,back=pass[1]-12;
const station=d=>wrap(start+d);
const location=d=>drivePose({s:station(d)}).p;
const origin=location(0);
const axes=o=>[o.dir,o.lat];
function clearance(a,b){
 // Shortest horizontal distance between oriented 2.92 x 1.10 m envelopes.
 const corners=o=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>o.p.clone().addScaledVector(o.dir,x*1.46).addScaledVector(o.lat,z*.55));
 const u=corners(a),v=corners(b);
 const overlaps=axes(a).concat(axes(b)).every(t=>{
  const x=u.map(p=>p.dot(t)),y=v.map(p=>p.dot(t));
  return Math.min(Math.max(...x),Math.max(...y))>=Math.max(Math.min(...x),Math.min(...y))
 });
 if(overlaps)return 0;
 function dist(points,edges){
  let best=Infinity;
  for(const p of points)edges.forEach((q,i)=>{
   const d=edges[(i+1)%4].clone().sub(q),e=p.clone().sub(q);
   best=Math.min(best,e.addScaledVector(d,-clamp(e.dot(d)/d.lengthSq())).length())
  });
  return best
 }
 u.concat(v).forEach(p=>p.y=0);
 return Math.min(dist(u,v),dist(v,u))
}
export class Trial{
 constructor(config,adaptive){
  this.cfg={...config};this.adaptive=adaptive;this.f=new Fleet();this.f.testing=true;
  this.f.cars.slice(0,4).forEach((c,i)=>Object.assign(c,{job:'',fill:i?0:1,s:i?back:start,detour:i===1?pass[1]:0}));
  this.seed=config.seed;this.sync=0;this.ms=this.x=this.y=this.est=this.drop=this.sent=this.peak=this.wait=0;
  this.v=this.w=2.4;this.weight=.55;this.queue=[];this.last={time:0,pos:0,conf:1};
  this.min=Infinity;this.history=[];this.events=[];this.update()
 }
 event(name){this.events.push([this.ms,name])}
 tick(){
  if(this.done)return;
  this.ms+=10;
  const {delay,loss,fault}=this.cfg,t=this.ms;
  const on=fault!=='none'&&t>=1000&&t<5500,slip=on&&fault!=='dust',dust=on&&fault!=='slip';
  if(fault!=='none'&&t===1000)this.event('fault');
  if(fault!=='none'&&t===5500)this.event('clear');
  // Wheel over-read, scan under-read and an independent inertial increment.
  const wheel=1+(slip?.09:0),scan=1-(dust?.035:0);
  const conf=1-(slip?.38:0)-(dust?.34:0);
  const target=!this.adaptive?.55:slip&&dust?.35:slip?.12:dust?.93:.55;
  this.weight+=(target-this.weight)*.08;
  const imu=this.adaptive&&slip&&dust?.78:0;
  const gain=(wheel*this.weight+scan*(1-this.weight))*(1-imu)+imu*1.004;
  const held=this.adaptive&&this.alarm!=null&&this.x<18&&(this.brake!=null||this.y+this.w*this.w/4.8>=12-this.cfg.hold-.025);
  if(held&&this.brake==null){this.brake=t;this.event('yield')}
  if(!held&&this.brake!=null&&this.release==null){this.release=t;this.event('resume')}
  this.w=clamp(this.w+(held?-.024:.018),0,2.4);
  if(!this.w){this.wait+=10;if(!this.stop){this.stop=t;this.event('stop')}}
  this.v=this.adaptive&&this.last.conf<.75?1.85:2.4;
  const dx=Math.max(0,Math.min(this.v*.01,(loop-this.est)/gain));
  this.x+=dx;this.est+=dx*gain;this.y=Math.min(26,this.y+this.w*.01);
  if(t%100===0){
   this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;this.sent++;
   if(this.seed/4294967296<loss/100)this.drop++;
   else this.queue.push({time:t,pos:this.est,conf})
  }
  while(this.queue.length&&this.queue[0].time+delay<=t){
   this.last=this.queue.shift();
   if(this.last.conf<.75&&this.alarm==null){this.alarm=t;this.event('alert')}
  }
  this.sync=location(this.x).distanceTo(location(this.last.pos));
  this.peak=Math.max(this.sync,this.peak);
  this.f.lambda=dust?.2:1;this.f.slip=slip?.84:0;
  this.update();
  if(this.x<=25&&this.y<=25){
   const cars=this.f.cars.slice(0,2).map(c=>drivePose(c)),d=clearance(...cars);
   if(d<this.min-1e-8){this.min=d;this.closest=t;this.closestPoints=cars.map(c=>c.p)}
  }
  if(!this.crossA&&this.x>=22){this.crossA=t;this.event('axl01_exit')}
  if(!this.crossB&&this.y>=22){this.crossB=t;this.event('axl02_exit')}
  if(this.est>=loop-1e-7){
   this.done=true;this.error=location(this.x).distanceTo(origin);this.report=location(this.est).distanceTo(origin);this.gap=this.error-this.report;this.event('lap')
  }
  if(t%100===0||this.done)this.history.push([t,this.x,this.est,this.last.pos,this.weight,conf,this.last.conf,this.last.time,this.sync,this.peak,this.alarm,this.y,this.y>=26?null:this.w,this.min,this.wait,this.drop,this.error,this.report,this.gap,this.rate])
 }
 get progress(){return this.est/loop}
 get rate(){return [this.crossA,this.crossB].filter(t=>t&&t<=12000).length*50}
 update(){
  const f=this.f;f.time=f.clock=this.ms/1000;f.gap=0;f.inputs.delay=this.cfg.delay;f.inputs.loss=this.cfg.loss;
  f.conf=this.last.conf;f.lock=this.x<22?0:-1;f.returnLock=this.y<22&&this.w>0?1:-1;
  Object.assign(f.cars[0],{s:station(this.x),distance:this.x,rear:this.x,speed:this.v,state:'TEST'});
  Object.assign(f.cars[1],{s:back+this.y,distance:this.y,rear:this.y,speed:this.w,state:this.w?'RETURN':'HOLD'})
 }
 positions(){return [this.x,this.est,this.last.pos].map(location)}
}
