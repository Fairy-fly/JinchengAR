// The hunt never advances the underlying navigation session.
;(()=>{
const root=document.createElement('dialog')
root.id='hunt'
root.setAttribute('aria-label','校园寻宝')
document.body.append(root)
const q=s=>root.querySelector(s), P=Campus.places, ids=[17,27,18,6,3,4]
const clues={
 17:['穹顶藏书','蓝色穹顶下，成千上万本书在等你翻开。','library'],
 27:['弧光跃动','弧形屋顶下，听得见乒乓球的清脆回响。','gym'],
 18:['春日耕作','教学楼对面，金色花田旁写着「劳动光荣」。','day'],
 6:['四季一隅','广进门旁，有一座分为西、中、东三区的大楼。','day'],
 3:['湖畔初课','爱心湖边，找找课程表里写作 A 教的地方。','day'],
 4:['仁者相逢','沿着教学区寻找 B 教，名字中有一个「爱」字。','day']
}
window.artURL=path=>typeof assets==='undefined'?path:assets[path]
const art=i=>window.artURL('art/'+clues[i][2]+'.webp')
const btn=(a,t,c='hsub')=>'<button class="'+c+'" data-h="'+a+'">'+t+'</button>'
const native=window.Jincheng
let demo=false,id=17,epoch=0,guide,frame,media,watch,timeout,proof=0,closing=false,first=0,last=0,seen=false,busy=false,orientation,fixHandler,phase=''
const target={3:[30.7288706,103.9477192],4:[30.7295996,103.948687],6:[30.7326707,103.9453646],17:[30.730488,103.9450657],18:[30.7293706,103.9453898],27:[30.7291568,103.9501921]}
let unmount,cameraRequest=0
function releaseCamera(){
 cameraRequest++
 clearTimeout(timeout)
 if(orientation)removeEventListener('deviceorientation',orientation)
 orientation=null
 media?.getTracks().forEach(track=>{track.onended=null;track.stop()})
 media=null
 const video=q('.hcam video')
 if(video)video.srcObject=null
}
function stop(){
 unmount?.();unmount=null
 epoch++;cancelAnimationFrame(frame);releaseCamera();guide?.destroy();guide=null
 if(fixHandler)removeEventListener('campusfix',fixHandler)
 if(watch!=null){if(native)native.stopLocation();else navigator.geolocation.clearWatch(watch)}
 watch=null;proof=first=last=0
}
function close(){
 if(!root.open)return false
 if(busy)return true
 stop();root.close();root.innerHTML='';phase=''
 if(demo)Journal.demo(false)
 demo=false
 return true
}
window.closeHunt=close
root.oncancel=e=>{e.preventDefault();close()}
function screen(name,body,action=''){
 phase=name
 root.innerHTML='<div class="hbar">'+btn('exit',demo?'退出演示':'返回校园')+'<strong class="'+(demo?'hdemo':'')+'">'+(demo?'课堂演示':'校园寻宝')+'</strong>'+btn(demo?'reset':'book',demo?'重置':'收藏册')+'</div>'+body
 root.scrollTop=0
 const host=q('.hguide'),token=epoch
 if(host)window.makeGuide(host).then(g=>{
   if(token!==epoch||!host.isConnected){g.destroy();return}
   guide=g;if(action)g.play(action)
 }).catch(()=>host.remove())
}
const pad=html=>'<div class="hbody">'+html+'</div>'
const hero=(k,t)=>'<div class="hhero" style="background-image:url('+art(id)+')"><div class="hcopy"><small>'+k+'</small><b>'+t+'</b></div><div class="hguide"></div></div>'
function list(){
 stop();id=17
 screen('list',hero('JINCHENG   /   06','花迹寻踪')+pad('<p>读一条线索，在沙盘找出地标。到现场收集花瓣，让卡片绽放。</p>'+ids.map((i,n)=>btn('select'+i,'<img alt="" src="'+art(i)+'"><span>0'+(n+1)+'　'+clues[i][0]+'<small>'+['沙盘解谜　＋10','已收藏 · 实地升级　＋30','已绽放 · 可回看'][Journal.level(i)]+'</small></span><i>›</i>','hline')).join('')+btn('reset','进入课堂演示')),'wave')
}
function clue(){
 stop()
 const level=Journal.level(id)
 screen('clue',hero('线索  /  0'+(ids.indexOf(id)+1),clues[id][0])+pad('<h2>'+clues[id][1]+'</h2><p>'+['解开谜题获得 10 分，或直接到访获得 40 分。','已有基础卡，完成实地寻物再得 30 分。','这张卡已经绽放，可以再次体验。'][level]+'</p>'+btn('map','在沙盘找答案','hmain')+btn('gps','我在现场 · AR 寻物')+btn('visit','查看地点与路线')+btn('list','其他线索')),'curious')
}
function puzzle(){
 stop()
 const choices=[id,41,29, id===6?17:6].sort((a,b)=>P[a].x-P[b].x)
 const pin=(i,n)=>'<button data-h="answer'+i+'" class="hpin" style="left:'+P[i].x*100+'%;top:'+P[i].y*100+'%">'+(n+1)+'</button>'
 screen('map','<div class="hmap" style="background-image:url('+window.artURL('art/day.webp')+')">'+choices.map(pin).join('')+'</div>'+pad('<span class="hk">点选地图编号或下方地名</span><h2>'+clues[id][1]+'</h2><div class="hgrid">'+choices.map((i,n)=>btn('answer'+i,(n+1)+' · '+P[i].name)).join('')+'</div><p role="status"></p>'+btn(demo?'flight':'clue',demo?'重播引路':'返回线索')))
}
async function studio(){
 stop()
 const token=epoch
 screen('studio','<div class="fstage"><canvas class="froad" width="720" height="930"></canvas><video playsinline muted hidden></video><div class="ftype">模拟街景 · 路线演示</div><div class="fstatus">准备起飞</div><div class="fshadow"></div><div class="ftrail"></div><div class="fpilot" role="button" tabindex="0" aria-label="召回花灵"></div></div>'+
  '<div class="fpad"><div><button class="fwho">切换花灵</button>'+window.travelOptions()+'</div><div><button class="fl">↰ 左转</button><button class="fstop hmain">停下等我</button><button class="fr">右转 ↱</button></div><div><button class="fcam">打开相机</button>'+btn('flight','回到沙盘')+'</div></div>')
 const host=q('.fpilot')
 try{
  const g=await window.makeGuide(host)
  if(token!==epoch){g.destroy();return}
  unmount=window.flightStudio(root,g)
 }catch{if(token===epoch)q('.fstatus').textContent='角色加载失败，请返回重试'}
}
function flight(){
 stop();id=17
 const r=Campus.route(1,17),pts=r.points.map(([x,y])=>[x*1000,y*720]),d=pts.map((p,i)=>i?Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0)
 for(let i=1;i<d.length;i++)d[i]+=d[i-1]
 screen('flight','<div class="hmap" style="background-image:url('+window.artURL('art/day.webp')+')"><svg viewBox="0 0 1000 720"><polyline points="'+pts.join(' ')+'" fill="none" stroke="white" stroke-width="19"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="#007e9b" stroke-linecap="round" stroke-width="11" stroke-dasharray="19 14"/><circle r="16" fill="#ffb43a" stroke="white" stroke-width="6"/></svg><div class="hguide"></div></div>'+pad('<div class="hk">01　模拟行程 · 严出门 → 图书馆</div><h2>准备出发</h2><p>演示沿沙盘路线自动行进。这里的积分与正式收藏分开。</p>'+btn('studio','体验引路 · 飞行与步行')+btn('pause','停下等我')+btn('map','下一步 · 解开图书馆线索','hmain')),'lead')
 const host=q('.hguide'),dot=q('circle'),pause=q('[data-h=pause]')
 let refresh=0,progress=0,prev=performance.now(),paused=false,act='',done=false
 pause.onclick=()=>{if(done)return flight();paused=!paused;pause.textContent=paused?(window.travelMode()==='walk'?'继续步行':'继续领飞'):'停下等我'}
 function tick(now){
   if(!paused)progress=Math.min(1,progress+Math.min(65,now-prev)/14500)
   prev=now
   const s=progress*d.at(-1),i=Math.max(1,d.findIndex(v=>v>=s)),t=(s-d[i-1])/(d[i]-d[i-1]||1)
   const [x,y]=pts[i].map((v,j)=>pts[i-1][j]*(1-t)+v*t)
   dot.setAttribute('cx',x);dot.setAttribute('cy',y);host.style.left=x/10+'%';host.style.top=(y/7.2+4*(Number(host.querySelector("canvas")?.dataset.ground??0)))+"%"
   const turn=d[4]-s
   done=progress===1
   const next=done?'arrive':paused?'wait':turn<90&&turn>0?'bankLeft':'lead'
   if(guide&&(act!==next||(!paused&&now>refresh))){refresh=now+800;guide.play(next);act=next}
   q('h2').textContent=paused?'我在这里等你':next==='bankLeft'?'前方路口左转':r.steps.filter(a=>a.index<=i-1+(done?1:0)).at(-1).text
   if(done){pause.textContent='重新领飞';return}
   frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}

function locate(){
 stop()
 const token=epoch
 screen('gps',hero('实地寻宝',P[id].name)+pad('<h2>在地标附近停稳</h2><p>试用点位取自地图道路，未经现场核验。请留在公共步行区，留意周围通行情况。</p><div class="hwin" role="status">正在确认位置…</div>'+btn('camera','开启相机寻物','hmain')+btn('map','先玩沙盘解谜')+btn('clue','返回线索')),'wait')
 const label=q('[role=status]'),cam=q('[data-h=camera]')
 cam.disabled=true
 const update=p=>{
   if(token!==epoch)return
   const now=Date.now(),[a,b]=target[id],d=Math.hypot((p.lat-a)*111200,(p.lng-b)*95700)
   if(!Number.isFinite(d)||!(p.accuracy>=0&&p.accuracy<=18&&Math.abs(p.time-now)<10000)||d>35){
     first=proof=0;cam.disabled=true
     label.textContent=d>35?'尚未到达，先查看路线或体验沙盘。':'定位不稳定，请检查权限或稍后重试。'
     return
   }
   if(p.time<=last)return
   if(!first||p.time-last>12000)first=p.time
   last=p.time;proof=p.time-first>=3000?p.time:0
   cam.disabled=!proof
   label.textContent=proof?'已确认在附近，停稳后开启相机。':'正在确认停留，请稍候…'
 }
 if(native){
   watch=true;fixHandler=e=>update(e.detail)
   addEventListener('campusfix',fixHandler);native.startLocation()
 }else if(navigator.geolocation){
   watch=navigator.geolocation.watchPosition(p=>update({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy,time:p.timestamp}),()=>update({}),{enableHighAccuracy:true,timeout:15000,maximumAge:0})
 }else update({})
}
const valid=()=>demo||proof>0&&Math.abs(Date.now()-proof)<15000
const views={17:['穹顶与门廊','穹顶之光'],27:['拱顶与正门','银弧之光'],18:['劳动光荣标牌','田野之光']}
function visualControls(){
 const saved=window.hasLandmarkTemplate?.(id)
 return '<p>实验匹配 · 对准'+views[id][0]+'，仅本机保存轮廓特征。未匹配也可获完整奖励。</p>'+btn('calibrate',saved?'重新记住外观':'记住此处外观')+(saved?btn('forget','清除此处特征'):'')
}
async function camera(sim=false){
 if(!valid())return locate()
 // A late permission response must not replace a simulation or a new round.
 releaseCamera()
 const token=cameraRequest
 if(!sim){
   // iOS requires this optional request in the original tap. Denial keeps
   // the flower at its static screen position and never blocks collection.
   try{window.DeviceOrientationEvent?.requestPermission?.().catch(()=>{})}catch{}
   const button=q('[data-h=camera]')
   if(button)button.disabled=true
   try{
     const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
     if(token!==cameraRequest||!root.open){s.getTracks().forEach(t=>t.stop());return}
     if(!s.getVideoTracks().length){s.getTracks().forEach(t=>t.stop());throw Error('无视频轨道')}
     media=s
   }catch{
     if(token!==cameraRequest)return
     if(!demo){if(button)button.disabled=!valid();q('[role=status]').textContent='相机不可用，请检查权限。可以先完成沙盘解谜。';return}
     sim=true
   }
 }
 guide?.destroy();guide=null
 screen('camera','<div class="hcam" style="background-image:url('+art(id)+')">'+(sim?'':'<video muted playsinline autoplay></video>')+'<div class="hguide"></div><div class="htoast">'+(sim?'模拟场景':'相机叠加')+' · '+P[id].name+'</div>'+btn('collect','✿','hgem')+'</div>'+pad('<h2>寻找光里的花瓣</h2><p role="status">停在原地，轻触发光的花瓣。无需靠近建筑。</p>'+(sim||demo||!views[id]?'':'<div class="hvisual">'+visualControls()+'</div>')+btn(demo?'map':'clue','返回线索')),'guide')
 const video=q('video'),gem=q('.hgem'),status=q('[role=status]')
 gem.setAttribute('aria-label','收集花瓣');gem.style.left='63%';gem.style.top='41%'
 if(video){
   const lost=()=>{if(token===cameraRequest&&!busy)demo?camera(true):locate()}
   video.srcObject=media
   media.getVideoTracks()[0].onended=lost
   video.play().catch(lost)
 }
 let base=null,hits=0
 const controls=q('.hvisual')
 if(controls)controls.onclick=e=>{
   const op=e.target.closest('[data-h]')?.dataset.h
   if(!['calibrate','forget'].includes(op))return
   const clear=op==='forget'
   const ok=clear?window.clearLandmarkTemplate?.(id):window.setLandmarkTemplate?.(id,video)
   if(!ok){status.textContent='操作失败，请检查存储权限和画面清晰度。';return}
   hits=0;q('.hflash')?.remove()
   q('.htoast').textContent='相机叠加 · '+P[id].name
   controls.innerHTML=visualControls()
   status.textContent=clear?'已清除此处特征。':'已在本机记住外观特征，未保存照片。'
 }
 orientation=e=>{
   if(![e.alpha,e.beta].every(Number.isFinite))return
   if(!base)base=[e.alpha,e.beta]
   gem.style.left=Math.max(15,Math.min(85,63+((e.alpha-base[0]+540)%360-180)*.85))+'%'
   gem.style.top=Math.max(20,Math.min(78,41+(e.beta-base[1])*.8))+'%'
 }
 addEventListener('deviceorientation',orientation)
 function scan(){
   if(token!==cameraRequest)return
   if(!valid()){gem.disabled=true;status.textContent='到访定位已失效，请返回线索重新确认位置。'}
   else {if(gem.disabled)status.textContent='已恢复定位，请轻触花瓣。';gem.disabled=false}
   if(views[id]&&!q('.hflash')){
     if(sim||video?.readyState>=2&&window.matchLandmark?.(id,video))hits++
     else hits=0
     if(hits>=2){
       q('.hcam').insertAdjacentHTML('beforeend','<div class="hflash"></div>')
       q('.htoast').textContent=(sim?'课堂模拟 · ':'实验匹配 · ')+views[id][1]
       guide?.play('petal')
     }
   }
   timeout=setTimeout(scan,1000)
 }
 scan()
}
async function reward(level){
 if(busy||level===2&&!valid())return
 busy=true
 let r
 try{r=await Journal.earn(id,level)}
 catch{q('[role=status]').textContent='存储不可用，请检查剩余空间后重试。';return}
 finally{busy=false}
 stop()
 const surprise=!seen&&r.delta>0&&(demo&&level===2||!demo&&Math.random()<.22)
 if(surprise)seen=true
 screen('win',hero(r.level===2?'完整收藏':'基础收藏',P[id].name)+pad('<div class="hk">'+(demo?'演示积分':'探索积分')+'　'+r.total+' 分</div><h2>'+(r.delta?'花迹入册　＋'+r.delta:'已经收藏 · 回看花迹')+'</h2>'+(surprise?'<div class="hwin">奇遇 · 顺风来信<br>「你发现的每个角落，都会成为下次见面的路标。」'+btn('petal','接住花灵的礼物')+'</div>':'')+(demo&&level===1?btn('simulate','模拟现场 · 寻找花瓣','hmain')+btn('camera','用课堂相机演示'):btn('detail','查看收藏与互动','hmain'))+(demo?btn('reset','再演示一次'):btn('list','继续探索'))),'arrive')
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(let i=0;i<9;i++){
     const petal=document.createElement('span')
     petal.textContent='✿';petal.style.cssText='position:absolute;color:#ffe7a6;left:50%;top:50%;font-size:26px;pointer-events:none'
     q('.hhero').append(petal)
     petal.animate([{transform:'scale(.3)'},{transform:'translate('+Math.cos(i*2.4)*116+'px,'+Math.sin(i*2.4)*90+'px) rotate(120deg)'},{transform:'translateY(120px)',opacity:0}],{duration:1450,delay:i*45,fill:'forwards'})
   }
 }
}
root.onclick=e=>{
 const a=e.target.closest('[data-h]')?.dataset.h
 if(!a||busy)return
 if(a.startsWith('select')){id=Number(a.slice(6));clue();return}
 if(a.startsWith('answer')){
   if(Number(a.slice(6))===id)reward(1)
   else q('[role=status]').textContent='再看看线索，试试另一个地方。'
   return
 }
 const actions={exit:close,book:()=>Journal.open(),detail:()=>Journal.open(id),reset:()=>{demo=true;seen=false;Journal.demo(false);Journal.demo(true);flight()},studio,flight,list,clue,map:puzzle,gps:locate,visit:()=>{close();window.visitPlace(id)},camera:()=>camera(),simulate:()=>camera(true),collect:()=>reward(2),petal:()=>guide?.play('petal')}
 actions[a]?.()
}
window.exploreCampus=async input=>{
 await Journal.ready
 if(root.open&&!close())return
 seen=false;demo=input==='demo'||input==='flight'
 if(demo)Journal.demo(true)
 root.showModal()
 if(input==='flight')studio()
 else if(demo)flight()
 else if(ids.includes(input)){id=input;clue()}
 else list()
}
addEventListener('hunt',e=>{
 if(demo){Journal.close();return}
 Journal.close();window.exploreCampus(e.detail)
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&root.open&&['gps','camera'].includes(phase)&&!busy){
   if(demo){stop();puzzle()}else clue()
 }
})
})()

