// Perspective drawing in metres. Simulation never requests location or writes a journey.
;(()=>{
function street(){
 const c=document.createElement('canvas');c.width=1000;c.height=450
 const g=c.getContext('2d')
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 rect(40,244,920,193,'#fff3d9')
 rect(40,212,920,44,'#385e74')
 for(let i=0;i<31;i++){
  const x=58+29*i
  rect(x,265,18,148,'#587e85');rect(x+2,265,3,148,'#375a69')
  for(let j=0;j<5;j++)rect(x,282+j*31,19,4,'#fae6c5')
 }
 rect(310,244,380,174,'#35505e')
 for(let i=0;i<7;i++){
   rect(310+i*60,235,29,185,'#d4c9b6');rect(310+i*60,235,20,185,'#fff8e5')
 }
 rect(405,157,190,75,'#f7e8ce')
 rect(498,34,5,60,'#b79156')
 for(let i=0;i<9;i++)rect(423+i*18,168,10,28,'#3b6273')
 for(let i=0;i<7;i++){
   g.beginPath();g.ellipse(500,160,100-i*13,85,0,Math.PI,Math.PI*2);g.fillStyle=i<3?'#375b71':'#4f7e92';g.fill();g.strokeStyle='#9ab9bb';g.lineWidth=2;g.stroke()
 }
 rect(295,203,410,49,'#fff5df');rect(290,199,420,7,'#d9c3a4')
 g.fillStyle='#996d43';g.font='bold 27px serif';g.fillText('图 书 馆',442,237)
 for(let i=0;i<5;i++)rect(280-i*9,414+7*i,440+i*18,7,i%2?'#e6d9c8':'#faf2e3')
 return c
}
function grove(seed){
 const c=document.createElement('canvas');c.width=320;c.height=460
 const g=c.getContext('2d'),rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.strokeStyle='#685844';g.lineCap='round'
 for(let i=0;i<9;i++){
  g.lineWidth=i?8:18;g.beginPath();g.moveTo(160,i?330:460);g.lineTo(i?48+rand()*224:160,148+rand()*40);g.stroke()
 }
 for(let i=0;i<100;i++){
  const a=rand()*6.28,r=Math.sqrt(rand()),x=160+101*r*Math.cos(a),y=145+99*r*Math.sin(a)
  const f=g.createLinearGradient(x-24,y-48,x+24,y+35)
  f.addColorStop(0,y<100?'#dbe794':'#99c182');f.addColorStop(1,y<130?'#599672':'#286b59')
  g.fillStyle=f;g.beginPath();g.arc(x,y,22+rand()*31,0,6.29);g.fill()
 }
 return c
}
function scene(canvas){
 const lib=street(),trees=[grove(23),grove(577),grove(9841)],g=canvas.getContext('2d')
 return (sweep,travel)=>{
  const w=canvas.width,h=canvas.height,x=w*(.5+sweep),y=h*.49,f=h*.89
  const sky=g.createLinearGradient(0,0,0,y)
  sky.addColorStop(0,'#75afd0');sky.addColorStop(1,'#fff9df')
  g.fillStyle=sky;g.fillRect(0,0,w,y+1)
  g.fillStyle='#91b476';g.fillRect(0,y,w,h)
  const depth=f/(55-Math.min(travel,38)),base=y+1.6*depth
  g.drawImage(lib,x-14*depth,base-12.6*depth,28*depth,12.6*depth)
  const path=g.createLinearGradient(0,y,0,h)
  path.addColorStop(0,'#ddd7bf');path.addColorStop(1,'#bdb7ac')
  g.fillStyle=path;g.beginPath();g.moveTo(x-4*depth,base);g.lineTo(x+4*depth,base);g.lineTo(x+h*1.27,h);g.lineTo(x-h*1.27,h);g.fill()
  for(let i=Math.floor(travel)+2;i<travel+54;i++){
   const z=i-travel;if(z<2)continue
   const k=f/z,b=y+1.6*k
   g.fillStyle='#fff9df75';g.fillRect(x-4*k,b,8*k,.014*k)
  }
  for(let i=50+4*Math.floor(travel/4);i>travel;i-=4){
   const z=i-travel;if(z<1.5)continue
   const k=f/z,b=y+1.6*k
   g.fillStyle='#24535319';g.beginPath();g.ellipse(x-1.7*k,b,3.5*k,.22*k,-.04,0,6.29);g.fill()
   for(const side of [-1,1]){
    const tx=x+side*4.5*k
    g.drawImage(trees[(i+side+3)%3],tx-3.3*k,b-9*k,6.6*k,9*k)
    g.fillStyle='#446458';g.fillRect(x+side*3.65*k,b-2.1*k,.05*k,2.1*k)
    g.fillStyle='#fffbd4';g.beginPath();g.arc(x+side*3.65*k,b-2.15*k,.13*k,0,6.29);g.fill()
   }
  }
  const sun=g.createRadialGradient(w*.17,h*.22,0,w*.17,h*.22,h*.42)
  sun.addColorStop(0,'#fff8d591');sun.addColorStop(1,'#ffedbc00');g.fillStyle=sun;g.fillRect(0,0,w,h)
 }
}
window.flightStudio=(host,guide)=>{
 const find=s=>host.querySelector(s),stage=find('.fstage'),actor=find('.fpilot'),video=find('video'),panel=find('.fstatus')
 const bg=find('.froad'),draw=scene(bg),names=['春知意','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠']
 let who=window.currentGuide(),paused=false,turn=0,until=0,last=0,dist=0,side=0,pace=0,t=0,raf,clip='',refresh=0,stream,token=0,disposed=false,recall=0,prev=0
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('still')
 const shadow=find('.fshadow'),canvas=find('.fpilot canvas')
 const light=document.createElement('canvas')
 light.width=12;light.height=8
 const meter=light.getContext('2d',{willReadFrequently:true})
 let lux=1,sample=0,foot=.24,ground=1,travel=window.travelMode(),walk=travel==='walk'
 const resize=new ResizeObserver(()=>{
  foot=.433*Math.min(actor.clientHeight,actor.clientWidth*4/3)/Math.max(stage.clientHeight,1)
 })
 resize.observe(stage)
 function ambient(){
   // Read only small luminance samples, never retain a camera frame.
   if(video.readyState<2)return
   try{
    meter.drawImage(video,0,0,12,8)
    const pixels=meter.getImageData(0,0,12,8).data
    let value=0
    for(let i=0;i<pixels.length;i+=4)value+=(pixels[i]*.21+pixels[i+1]*.72+pixels[i+2]*.07)
    lux+=(Math.min(1.08,.76+value/96/650)-lux)*.24
    actor.style.filter='brightness('+lux+') drop-shadow(0 5px 7px #23455325)'
   }catch{}
 }
 function toggle(){
   travel=window.travelMode();walk=travel==='walk'
   guide.setTravelMode(travel)
   find('.fstop').textContent=paused?(walk?'继续步行':'继续领飞'):'停下等我'
   if(!paused&&t>=recall)clip=''
 }
 window.addEventListener('travelmode',toggle)
 function character(){
   find('.fwho').textContent=names[who]+'  ⇄';guide.setCharacter(who);guide.setTravelMode(travel);clip=''
 }
 function off(){
   lux=1;actor.style.filter='';meter.clearRect(0,0,12,8);token++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;bg.hidden=false
   find('.fcam').textContent='打开相机';find('.ftype').textContent='模拟街景 · 路线演示'
 }
 async function camera(){
   if(stream){off();return}
   const v=++token
   try{
    const src=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}})
    if(v!==token||disposed){src.getTracks().forEach(t=>t.stop());return}
    stream=src;video.srcObject=src;video.hidden=false;await video.play()
    if(v!==token)return
    bg.hidden=true;find('.fcam').textContent='换回街景';find('.ftype').textContent='实时相机 · 路线模拟'
    src.getVideoTracks()[0].onended=()=>{if(v===token)off()}
   }catch{if(v===token){off();find('.ftype').textContent='相机不可用 · 已用模拟街景'}}
 }
 function visibility(){if(document.hidden){off();paused=true;find('.fstop').textContent=walk?'继续步行':'继续领飞'}}
 document.addEventListener('visibilitychange',visibility)
 find('.fcam').onclick=camera
 find('.fwho').onclick=()=>{who=(who+1)%6;character()}
 find('.fstop').onclick=()=>{paused=!paused;turn=0;recall=0;find('.fstop').textContent=paused?(walk?'继续步行':'继续领飞'):'停下等我'}
 for(const dir of [-1,1])find(dir<0?'.fl':'.fr').onclick=()=>{
  turn=dir;until=t+2.5;paused=false;recall=0;find('.fstop').textContent='停下等我'
 }
 actor.onclick=()=>{recall=t+2.6;turn=0;clip=''}
 actor.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();actor.click()}}
 function tick(now){
   if(disposed)return
   raf=requestAnimationFrame(tick)
   if(now-prev<31)return
   prev=now
   const dt=Math.min(.075,(now-last)/1000)
   last=now;t+=dt
   if(t>until)turn=0
   const near=t<recall,slow=reduced(),run=!paused&&!near
   const mode=near?'wave':paused?'check':turn<0?'bankLeft':turn>0?'bankRight':'lead'
   if(clip!==mode||(run&&t>refresh)){
    guide.play(mode);clip=mode;refresh=t+.8
    panel.textContent=near?'我在这里':paused?'停下等你':(turn<0?'↰  向左':turn>0?'↱  向右':'↑  直行')+(walk?' · 步行':' · 飞行')
   }
   pace+=((run?1:0)-pace)*(1-Math.exp(-dt*3.4))
   side+=(turn-side)*(1-Math.exp(-dt*3))
   const contact=Number(canvas?.dataset.ground??(walk?1:0))
   ground+=(contact-ground)*(1-Math.exp(-dt*18))
   if(!slow)dist+=dt*pace*(1.65-.58*ground)
   if(!stream)draw(side*.16,dist)
   else if(t>sample){sample=t+.25;ambient()}
   const scale=1.05-.25*pace
   const x=50+side*(17-ground*8)
   const floor=.81-.034*pace
   const altitude=(1-ground)*(.102+(slow?0:.007*Math.sin(2.3*t)))
   const y=100*(floor-foot*scale-altitude)
   actor.style.left=x+'%';actor.style.top=y+'%'
   actor.style.transform='translate(-50%,-50%) scale('+scale+')'
   shadow.style.top=(100*floor)+'%'
   shadow.style.opacity=.54+ground*.45
   shadow.style.width=(32-ground*10)+'%'
   shadow.style.height=(4.8-ground*2.1)+'%'
   stage.style.setProperty('--fx',x+'%')
   stage.style.setProperty('--gap',(dist%1)*16+'px')
 }
 character();toggle();raf=requestAnimationFrame(tick)
 return ()=>{disposed=true;resize.disconnect();window.removeEventListener('travelmode',toggle);cancelAnimationFrame(raf);off();document.removeEventListener('visibilitychange',visibility);guide.destroy()}
}
})()
