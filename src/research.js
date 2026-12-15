import * as T from 'three';
import {Trial} from './sim/trial.js';
import {tr} from './cockpit.js';
const $=id=>document.getElementById(id);
const fmt=(n,u='',d=0)=>n==null||!Number.isFinite(n)?'—':n.toFixed(d)+u;
export function research(scene,cam,ctl,resize,go){
 const button=document.createElement('button');button.id='study';button.textContent='RQ 實驗';
 $('roles').prepend(button);
 const ui=document.createElement('div');ui.id='lab';ui.hidden=true;document.body.append(ui);
 const rings=[0xff993b,0xfff8ca,0x00efff].map((color,i)=>{
  const o=new T.Mesh(new T.RingGeometry(.21+i*.12,.30+i*.12,48),new T.MeshBasicMaterial({color,side:T.DoubleSide,depthTest:false}));
  o.rotation.x=-Math.PI/2;o.visible=false;o.renderOrder=100+i;scene.add(o);return o
 });
 const mark=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xf73952,depthTest:false}));
 mark.geometry.setFromPoints([new T.Vector3(),new T.Vector3()]);mark.renderOrder=99;mark.visible=false;mark.frustumCulled=false;scene.add(mark);
 let pair,sel=1,paused=false,acc=0,config,last=-1;
 const opt=(id,name,values)=>'<label>'+name+'<select id="'+id+'">'+values.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></label>';
 function open(rq=0){
  ui.hidden=false;document.body.classList.add('research');ctl.enabled=false;
  const t=tr;
  ui.innerHTML=`<div id="labHead"><b>AXL　/　${t('窄道實驗','B2 TRIAL')}</b><span id="labTime"></span><button id="labExit">${t('返回礦場','Exit')} ×</button></div>
  <div id="labBody"><strong>${t('同趟任務　／　兩組同步模擬','Matched runs · simulation')}</strong>
  <div class="labControls">${opt('lf',t('感測異常','Fault'),[['both',t('打滑＋粉塵','Both')],['slip',t('打滑','Slip')],['dust',t('粉塵','Dust')],['none',t('無異常','None')]])}
  ${opt('ld',t('單向延遲','Delay'),[0,50,150,300].map(n=>[n,n+' ms']))}
  ${opt('ll',t('丟包率','Loss'),[0,1,5,10].map(n=>[n,n+'%']))}
  ${opt('lp',t('停讓點','Hold at'),[7,6,4].map(n=>[n,'−'+n+' m']))}</div>
  <div class="labActions"><button id="again">${t('重跑','Run')}</button><button id="freeze"></button><button id="finish">${t('算至終點','Finish')}</button><button id="csv">CSV ↓</button></div>
  <table><thead><tr><th>${t('切換觀察車隊 →','Watch →')}</th><th><button id="va">A ${t('固定','Fixed')}</button></th><th><button id="vb">B ${t('調適','Aware')}</button></th></tr></thead><tbody id="vals"></tbody></table>
  <button id="near">${t('回看最小間距','Replay closest')}</button>
  <details><summary>${t('如何判讀？模型與限制','Model and limits')}</summary><p>${t('兩車從 B2 前 12 m 同時出發。第 1–5.5 秒注入所選故障。A 用輪速 55% 及掃描 45%，只記錄告警。B 依故障降低可疑訊號權重，兩者退化時加入慣性估計。位置由沿路增量積分，非完整 EKF。','Both start 12 m before B2. Fault from 1 to 5.5 s. A uses 55% wheel and 45% scan, logging only. B reweights faulty inputs and adds inertial estimates for dual degradation. Increment model, not EKF.')}</p>
  <p>${t('01 估計走完一圈時，量模擬終點、估計終點各自距起點多遠。樂觀落差＝真值閉合誤差減回報值。','At estimated lap end, gap = true minus estimated closure error.')}</p>
  <p>${t('每 100 ms 發包，兩組共用種子 8。同步誤差比較真值和中控最後收到的位置。告警延遲從故障開始算至首個低信心封包抵達。','10 Hz, seed 8. Sync compares truth and last delivered estimate. Alert latency starts at fault onset and ends at first low confidence receipt.')}</p>
  <p>${t('B 在信心低於 0.75 時減速，02 在選定位置前制動，01 通過中心 6 m 後放行。間距用兩車 2.92 × 1.10 m 矩形包絡估算。12 秒內通過中心 10 m 的車數除以 2 為準時完成率。','Below 0.75 B slows and 02 yields until 01 clears center by 6 m. Clearance uses 2.92 × 1.10 m rectangles. On time = fraction passing +10 m by 12 s.')}</p>
  <p>${t('僅為教學模型，使用預設故障旗標。非實車量測、真實網路或安全驗證。','Synthetic flags and network. No physical or safety validation.')}</p></details></div>
  <div id="labStatus"><span id="labMsg"></span><div>${t('橘 真值　白 車載　青 中控','Orange truth · White onboard · Cyan FMS')}</div><progress id="labProg" max="1"></progress></div>`;
  $('ld').value=150;$('ll').value=5;
  $('labExit').onclick=close;
  $('va').onclick=()=>{sel=0;draw()};$('vb').onclick=()=>{sel=1;draw()};
  $('freeze').onclick=()=>{paused=!paused;draw()};
  $('again').onclick=reset;ui.querySelectorAll('select').forEach(o=>o.onchange=reset);
  $('finish').onclick=()=>{while(!pair.every(a=>a.done))advance();draw()};
  $('near').onclick=()=>{const end=pair[sel].closest;reset();while(pair[sel].ms<end)advance();paused=true;draw()};
  $('csv').onclick=save;resize();reset()
  if(rq===2)$('ld').value=300;
  if(rq===1)$('lf').value='slip';
  if(rq)reset();
  if(rq===3){$('labBody').scrollTop=$('vals').offsetHeight}

 }
 function reset(){
  config={fault:$('lf').value,delay:+$('ld').value,loss:+$('ll').value,hold:+$('lp').value,seed:8};
  pair=[false,true].map(a=>new Trial(config,a));paused=false;acc=0;last=-1;draw()
 }
 function close(){
  ui.hidden=true;ui.replaceChildren();pair=null;document.body.classList.remove('research');ctl.enabled=true;
  rings.concat(mark).forEach(o=>o.visible=false);resize();go(0)
 }
 function save(){
  const rows=['mode,fault,delay_ms,loss_pct,hold_before_m,seed,time_ms,true_progress_m,estimate_m,remote_m,wheel_mix,local_conf,remote_conf,last_sent_ms,sync_m,peak_sync_m,alert_at_ms,return_progress_m,return_mps,min_gap_m,wait_ms,dropped,true_closure_m,estimated_closure_m,optimism_m,on_time_pct,alert_latency_ms,brake_at_ms,stop_at_ms,closest_at_ms'];
  pair.forEach((a,i)=>a.history.forEach(row=>rows.push([i?'B':'A',config.fault,config.delay,config.loss,config.hold,config.seed,...row,row[10]!=null?row[10]-1000:null,...[a.brake,a.stop,a.closest].map(v=>v<=row[0]?v:null)].join(','))));
  const url=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'})),link=document.createElement('a');
  link.href=url;link.download='B2-'+config.fault+'-'+config.delay+'ms-'+config.loss+'pct-'+config.hold+'m.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 function draw(){
  const a=pair[sel],t=tr,done=pair.every(x=>x.done);
  last=a.ms;$('labTime').textContent=fmt(a.ms/1000,' s',2)+(paused||done?'':a.ms>=18000?' ×12':' ×1');
  $('freeze').textContent=paused?t('繼續','Play'):t('暫停','Pause');$('freeze').disabled=$('finish').disabled=done;
  $('near').disabled=!a.closest;$('csv').disabled=!a.history.length;
  ['va','vb'].forEach((id,i)=>$(id).setAttribute('aria-pressed',sel===i));
  const row=(label,get)=>'<tr><td>'+label+'</td>'+pair.map(x=>'<td>'+get(x)+'</td>').join('')+'</tr>';
  const head=(i,v)=>'<tr><th colspan="3">RQ 0'+i+'　'+v+'</th></tr>';
  const cm=n=>n==null?'—':fmt(100*n,'',1);
  $('vals').innerHTML=head(1,t('偏了多少？　cm','Position · cm'))+
   row(t('即時定位誤差','Position error'),x=>cm(Math.abs(x.est-x.x)))+
   row(t('閉合 真值 / 回報','Closure T / E'),x=>cm(x.error)+' / '+cm(x.report))+
   row(t('樂觀落差','Optimism'),x=>cm(x.gap))+
   head(2,t('晚了多久？','Remote lag'))+
   row(t('同步 / 峰值 cm','Sync / max cm'),x=>cm(x.sync)+' / '+cm(x.peak))+
   row(t('告警延遲 ms','Alert ms'),x=>x.alarm?x.alarm-1000:'—')+
   row(t('丟包 / 已送','Lost / sent'),x=>x.drop+' / '+x.sent)+
   head(3,t('何時停讓？','Yield'))+
   row(t('02 開始制動 s','Braking s'),x=>x.brake?fmt(x.brake/1000,'',2):'—')+
   row(t('02 停妥時間 s','Stopped s'),x=>x.stop?fmt(x.stop/1000,'',2):'—')+
   row(t('最小車距 m','Min gap m'),x=>fmt(x.min,'',2))+
   row(t('12 s 準時完成率','On time 12 s'),x=>x.ms>=12000?x.rate+'%':'—');
  $('labMsg').textContent=(sel?'B':'A')+' · '+(a.done?t('閉合完成，請比對兩組','Lap complete'):a.ms>=18000?t('沿礦道繞回起點','Returning to origin'):a.release?t('02 恢復通行','02 released'):a.brake?(a.w?t('02 制動中','02 braking'):t('02 停讓中','02 stopped')):a.alarm?t('已告警','Alert received'):a.ms>=1000&&config.fault!=='none'?t('感測退化，等待告警','Fault · awaiting alert'):t('靠近窄道','Approaching B2'))+'　C '+a.last.conf.toFixed(2);
  $('labProg').value=a.progress
 }
 function advance(){pair.forEach(a=>a.tick())}
 function step(dt){
  if(!pair)return null;
  if(!paused){acc+=dt*1000*(pair[1].ms>=18000?12:1);while(acc>=10&&!pair.every(x=>x.done)){advance();acc-=10}}
  const a=pair[sel];if(a.ms-last>=100||a.done&&last!==a.ms)draw();return a.f
 }
 function frame(){
  if(!pair)return;
  const a=pair[sel],p=a.positions(),mob=innerWidth<=760;
  rings.forEach((o,i)=>{o.visible=true;o.position.copy(p[i]);o.position.y+=1.46});
  const b=a.closestPoints;mark.visible=!!b&&Math.abs(a.ms-a.closest)<110&&paused;
  if(mark.visible){b.forEach((v,i)=>mark.geometry.attributes.position.setXYZ(i,v.x,v.y+1.55,v.z));mark.geometry.attributes.position.needsUpdate=true}
  const k=clamp01((a.ms-17000)/1700);
  ctl.target.set(0,2,1.4).lerp(p[0],k);
  const z=mob?Math.max(23,innerHeight/innerWidth*17.8):Math.max(21,innerHeight/(innerWidth-360)*37);
  cam.position.copy(ctl.target).add(new T.Vector3(0,z*.88,z*.48).lerp(new T.Vector3(4,6,8),k));
  cam.setViewOffset(innerWidth,innerHeight,mob?0:174,mob?innerHeight*.20:0,innerWidth,innerHeight);
  cam.lookAt(ctl.target)
 }
 button.onclick=()=>open();window.addEventListener('keydown',e=>{if(pair&&e.key==='Escape')close()});
 return {open,close,step,frame,get active(){return !!pair},get pair(){return pair}}
}
const clamp01=x=>Math.max(0,Math.min(1,x));
