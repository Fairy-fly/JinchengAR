// Perspective drawing in metres. Simulation never requests location or writes a journey.
;(()=>{
const lights={
 dawn:{sky:['#92c9ef','#ffd7c7','#fff1b9'],hill:['#e8beb3','#b7b5ad','#679998'],water:['#f7cfad','#9fd8d5','#689fb1'],leaves:['#ffeaae','#efb889','#81aa77','#387c72'],path:['#ffe5c0','#ccb8ad'],grass:'#b9bd74',sun:'#ffdfac99'},
 day:{sky:['#75badd','#d1edf0','#fff8dc'],hill:['#b2d0c9','#94bcad','#659688'],water:['#70b8b2','#97d6cd','#4d9fa1'],leaves:['#dbe794','#99c182','#599672','#286b59'],path:['#eae0c9','#bdb7ac'],grass:'#91b476',sun:'#fff8d591'},
 dusk:{sky:['#7778c4','#ffad91','#ffe9a6'],hill:['#d69898','#9d7794','#625d87'],water:['#f1ab8d','#b987b1','#645f97'],leaves:['#ffcb81','#bd7774','#88566e','#36476b'],path:['#ffd8ae','#977e93'],grass:'#8b8762',sun:'#ffa97175',lit:true},
 night:{sky:['#152458','#345daa','#6dbcca'],hill:['#507bbb','#3d5696','#344878'],water:['#417eaf','#32598f','#163c69'],leaves:['#709bd0','#42879b','#305584','#12375a'],path:['#809cc9','#455c8b'],grass:'#34636a',sun:'#83d4ff33',lit:true,dark:true}
}
function horizon(light){
 const c=document.createElement('canvas');c.width=720;c.height=456
 const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,456)
 light.sky.forEach((color,i)=>sky.addColorStop([0,.72,1][i],color))
 g.fillStyle=sky;g.fillRect(0,0,720,456)
 if(light.dark){
  for(let i=0;i<112;i++){
   const x=(i*137)%720,y=(i*i*7+53*i)%282
   g.fillStyle=i%4?'#fff6cb80':'#d7f9ff'
   g.fillRect(x,y,1+i%3,1+i%3)
  }
 }
 const x=light.dark?392:305,y=light.dark?169:light.lit?268:216,r=light.dark?26:38
 const glow=g.createRadialGradient(x,y,r*.7,x,y,164)
 glow.addColorStop(0,light.dark?'#9eeaffae':'#fff2b4ba')
 glow.addColorStop(1,'#ffffee00')
 g.fillStyle=glow;g.fillRect(0,0,720,456)
 g.fillStyle=light.dark?'#e5fbff':'#fff7dd'
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
 return c
}
function street(light){
 const c=document.createElement('canvas');c.width=1000;c.height=450
 const g=c.getContext('2d')
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 const wall=light.dark?'#92afd1':light.lit?'#f5bda3':'#fff3d9'
 rect(40,244,920,193,wall)
 rect(40,212,920,44,'#385e74')
 for(let i=0;i<31;i++){
  const x=58+29*i
  rect(x,265,18,148,light.lit?'#344568':'#587e85');rect(x+2,265,3,148,'#375a69')
  for(let j=0;j<5;j++){
   if(light.lit&&(i*5+j*3)%7<5)rect(x+3,266+j*31,14,17,j%2?'#ffdb97':'#fff3bf')
   rect(x,282+j*31,19,4,wall)
  }
 }
 rect(310,244,380,174,'#35505e')
 for(let i=0;i<7;i++){
   rect(310+i*60,235,29,185,light.dark?'#5e7098':'#d4c9b6');rect(310+i*60,235,20,185,wall)
   if(light.lit&&i<6){
    rect(342+i*60,266,26,138,'#ffbd73')
    rect(345+i*60,276,20,124,'#fff0bf')
   }
 }
 rect(405,157,190,75,wall)
 rect(498,34,5,60,'#b79156')
 for(let i=0;i<9;i++)rect(423+i*18,168,10,28,light.lit?'#ffdb88':'#3b6273')
 for(let i=0;i<7;i++){
   g.beginPath();g.ellipse(500,160,100-i*13,85,0,Math.PI,Math.PI*2);g.fillStyle=i<3?'#375b71':'#4f7e92';g.fill();g.strokeStyle='#9ab9bb';g.lineWidth=2;g.stroke()
 }
 rect(295,203,410,49,'#fff5df');rect(290,199,420,7,'#d9c3a4')
 g.fillStyle='#996d43';g.font='bold 27px serif';g.fillText('图 书 馆',442,237)
 for(let i=0;i<5;i++)rect(280-i*9,414+7*i,440+i*18,7,i%2?'#e6d9c8':'#faf2e3')
 return c
}
function grove(seed,light){
 const c=document.createElement('canvas');c.width=320;c.height=460
 const g=c.getContext('2d'),rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.strokeStyle=light.lit?'#293453':'#685844';g.lineCap='round'
 for(let i=0;i<9;i++){
  g.lineWidth=i?8:18;g.beginPath();g.moveTo(160,i?330:460);g.lineTo(i?48+rand()*224:160,148+rand()*40);g.stroke()
 }
 for(let i=0;i<100;i++){
  const a=rand()*6.28,r=Math.sqrt(rand()),x=160+101*r*Math.cos(a),y=145+99*r*Math.sin(a)
  const f=g.createLinearGradient(x-24,y-48,x+24,y+35)
  f.addColorStop(0,light.leaves[y<100?0:1]);f.addColorStop(1,light.leaves[y<130?2:3])
  g.fillStyle=f;g.beginPath();g.arc(x,y,22+rand()*31,0,6.29);g.fill()
 }
 return c
}
// Paint a separate plate once so the reflected shore costs no readback per frame.
function shore(lib,trees,light,sky){
 const c=document.createElement('canvas');c.width=720;c.height=930
 const g=c.getContext('2d')
 let seed=743
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.drawImage(sky,0,0,720,416)
 for(let row=0;row<3;row++){
  g.fillStyle=light.hill[row]
  g.beginPath();g.moveTo(0,416)
  for(let x=0;x<=720;x+=6)g.lineTo(x,310+row*34+26*Math.sin(x/91+row)+8*Math.cos(x/52)+rand()*3)
  g.lineTo(720,416);g.fill()
 }
 g.drawImage(lib,382,285,272,122)
 for(let i=0;i<45;i++){
  const x=i*17,r=26+rand()*42
  if(x>437&&x<590&&i%4)continue
  g.drawImage(trees[i%3],x-r*.5,417-r,r,r*1.2)
 }
 g.fillStyle='#ecd8ad';g.fillRect(0,410,720,6)
 const water=g.createLinearGradient(0,416,0,705)
 light.water.forEach((color,i)=>water.addColorStop([0,.42,1][i],color))
 g.fillStyle=water;g.fillRect(0,416,720,300)
 for(let y=0;y<250;y+=2){
  g.globalAlpha=.58*(1-y/250)
  g.drawImage(c,0,413-y,720,2,(rand()-.5)*(2+y*.13),416+y,720,2)
 }
 g.globalAlpha=1
 for(let i=0;i<265;i++){
  const x=rand()*720,y=418+rand()*265
  g.fillStyle=i%4?'#fffbd541':'#13656625';g.fillRect(x,y,rand()*42+3,rand()*2+.5)
 }
 // Thin broken reflections from the dome windows and low sun.
 for(let i=0;i<52;i++){
  const dx=(rand()-.5)*(18+i*1.7)
  g.fillStyle=light.dark?'#d0faff87':'#ffefaca1'
  g.fillRect((light.dark?392:305)+dx,460+i*3,rand()*28,2)
  if(light.lit){
   g.fillStyle='#ffd17499'
   g.fillRect(502+dx,419+i*2,rand()*18,2)
  }
 }
 for(let i=0;i<3&&!light.dark;i++){
  const x=448+35*i,y=254-24*i+7*i*i
  g.strokeStyle='#516e72';g.lineWidth=2;g.beginPath();g.moveTo(x-11,y-5)
  g.quadraticCurveTo(x-3,y-5,x,y);g.quadraticCurveTo(x+4,y-6,x+11,y-6);g.stroke()
 }
 // Curved stone bank, warm paving and a shadow cast from the near tree.
 g.fillStyle='#c2b49e';g.beginPath();g.moveTo(0,533);g.quadraticCurveTo(252,754,720,672)
 g.lineTo(720,930);g.lineTo(0,930);g.fill()
 g.fillStyle=light.path[0];g.beginPath();g.moveTo(0,550);g.quadraticCurveTo(252,780,720,693)
 g.lineTo(720,930);g.lineTo(0,930);g.fill()
 for(let i=0;i<4;i++){
  g.fillStyle='#88765d30';g.fillRect(0,734+39*i+5*i*i,720,2)
 }
 g.fillStyle='#285f5524';g.beginPath();g.ellipse(17,741,290,27,.17,0,Math.PI*2);g.fill()
 g.drawImage(trees[2],-382,-343,782,1051)
 g.drawImage(trees[1],474,-363,600,687)
 return c
}
function scene(canvas){
 const g=canvas.getContext('2d')
 // Keep just one lighting set resident. Use a small shared sprite for lamp halos.
 const lamp=document.createElement('canvas');lamp.width=lamp.height=96
 const lg=lamp.getContext('2d'),halo=lg.createRadialGradient(48,48,0,48,48,48)
 halo.addColorStop(0,'#fff6ba');halo.addColorStop(.23,'#ffbc55a6');halo.addColorStop(1,'#ffad4900')
 lg.fillStyle=halo;lg.fillRect(0,0,96,96)
 let water,lib,trees,sky,light,place='',mix=0
 return (sweep,travel,landmark,dt,t,lighting='day')=>{
  const next=lights[lighting]||lights.day
  if(next!==light){
   light=next;water=null;sky=horizon(light)
   lib=street(light);trees=[23,577,9841].map(seed=>grove(seed,light))
  }
  if(!place&&landmark){place=landmark;mix=0}
  mix=Math.max(0,Math.min(1,mix+dt*(place===landmark?1.3:-2)))
  if(!mix)place=landmark
  const blend=mix*mix*(3-2*mix)
  const approach=place==='welcome'?blend:0
  const w=canvas.width,h=canvas.height,x=w*(.5+sweep+.16*approach),y=h*(.49-.055*approach),f=h*.89
  g.drawImage(sky,0,0,w,y+1)
  g.fillStyle=light.grass;g.fillRect(0,y,w,h)
  const depth=f/(55-Math.min(travel,38))*(1-approach)+34*approach,base=y+1.6*depth
  g.drawImage(lib,x-14*depth,base-12.6*depth,28*depth,12.6*depth)
  const path=g.createLinearGradient(0,y,0,h)
  path.addColorStop(0,light.path[0]);path.addColorStop(1,light.path[1])
  g.fillStyle=path;g.beginPath();g.moveTo(x-4*depth,base);g.lineTo(x+4*depth,base);g.lineTo(x+h*1.27,h);g.lineTo(x-h*1.27,h);g.fill()
  for(let i=Math.floor(travel)+2;i<travel+54;i++){
   const z=i-travel;if(z<2)continue
   const k=f/z,b=y+1.6*k
   g.fillStyle='#fff9df75';g.fillRect(x-4*k,b,8*k,.014*k)
  }
  g.globalAlpha=1-approach
  for(let i=50+4*Math.floor(travel/4);i>travel;i-=4){
   const z=i-travel;if(z<1.5)continue
   const k=f/z,b=y+1.6*k
   g.fillStyle='#24535319';g.beginPath();g.ellipse(x-1.7*k,b,3.5*k,.22*k,-.04,0,6.29);g.fill()
   for(const side of [-1,1]){
    const tx=x+side*4.5*k
    g.drawImage(trees[(i+side+3)%3],tx-3.3*k,b-9*k,6.6*k,9*k)
    g.fillStyle=light.lit?'#283551':'#446458';g.fillRect(x+side*3.65*k,b-2.1*k,.05*k,2.1*k)
    if(light.lit){
     g.drawImage(lamp,x+side*3.65*k-.85*k,b-3*k,1.7*k,1.7*k)
     g.drawImage(lamp,x+side*3.65*k-1.5*k,b-.12*k,3*k,.24*k)
    }
    g.fillStyle='#fffbd4';g.beginPath();g.arc(x+side*3.65*k,b-2.15*k,.13*k,0,6.29);g.fill()
   }
  }
  if(approach){
   g.globalAlpha=approach
   g.drawImage(trees[1],-426,-340,633,826)
   g.drawImage(trees[2],521,-285,583,785)
  }
  if(place==='lake'&&blend){
   water??=shore(lib,trees,light,sky)
   g.globalAlpha=blend
   g.drawImage(water,0,0)
   for(let i=0;i<36;i++){
    g.fillStyle='rgba(255,255,233,'+(.39+.36*Math.sin(2*t+i))+')'
    g.fillRect(430+(i*53)%266+4*Math.sin(t+i),435+(i*37)%207,4+i%11,2)
   }
  }
  g.globalAlpha=1
  const sun=g.createRadialGradient(w*.17,h*.22,0,w*.17,h*.22,h*.42)
  sun.addColorStop(0,light.sun);sun.addColorStop(1,'#ffedbc00');g.fillStyle=sun;g.fillRect(0,0,w,h)
 }
}
// A short-lived 2D reference for waiting in camera mode. Match against
// the original patch to avoid cumulative drift. No frames leave the page.
function surface(video,stage,label){
 const buffer=document.createElement('canvas'),w=160,r=7
 const ctx=buffer.getContext('2d',{willReadFrequently:true})
 let h,ref=null,point=null,last=0,miss=0
 function status(key,text){
  stage.dataset.surface=key
  label.textContent=text
 }
 function reset(){
  point=ref=null;miss=last=0
  buffer.width=0
  status('off','')
 }
 function read(){
  if(video.readyState<2||!video.videoWidth||!stage.clientWidth)return
  const height=Math.round(w*stage.clientHeight/stage.clientWidth)
  if(height!==h||buffer.width!==w){
   h=buffer.height=height;buffer.width=w
   if(ref){lost();return}
  }
  const s=Math.max(w/video.videoWidth,h/video.videoHeight)
  const dw=s*video.videoWidth,dh=s*video.videoHeight
  ctx.drawImage(video,(w-dw)/2,(h-dh)/2,dw,dh)
  const rgba=ctx.getImageData(0,0,w,h).data,gray=new Uint8Array(w*h)
  for(let i=0;i<gray.length;i++)gray[i]=(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])>>2
  return gray
 }
 function lost(){
  ref=null
  status('lost','跟踪中断 · 重新点选地面')
 }
 function place(x,y){
  reset()
  const data=read()
  if(!data||x<.2||x>.8||y<.59||y>.91){
   status('retry','请点画面下方中间的地面');return
  }
  const u=Math.round(w*x),v=Math.round(h*y),values=[]
  let mean=0,energy=0
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
   const a=data[(v+j)*w+u+i];values.push(a);mean+=a
  }
  mean/=values.length
  for(let i=0;i<values.length;i++){values[i]-=mean;energy+=values[i]**2}
  if(energy<values.length*36){status('retry','请选择有纹理的路面');return}
  ref={values,energy,u,v};point={x,y}
  status('locked','地面跟随 · 继续即解除')
 }
 function update(t){
  if(!ref||t-last<.065)return point
  last=t
  const data=read()
  if(!data||!ref)return point
  const {u,v,energy,values}=ref
  let best=-1,bx=u,by=v
  const scores=[]
  for(let y=v-9;y<=v+9;y++)for(let x=u-9;x<=u+9;x++){
   if(x<r||x>=w-r||y<r||y>=h-r)continue
   let sum=0,sq=0,dot=0,k=0
   for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const a=data[(y+j)*w+x+i]
    sum+=a;sq+=a*a;dot+=a*values[k++]
   }
   const score=dot/Math.sqrt(energy*Math.max(1,sq-sum*sum/values.length))
   scores.push([x,y,score])
   if(score>best){best=score;bx=x;by=y}
  }
  const ambiguous=scores.some(([x,y,s])=>Math.hypot(x-bx,y-by)>4&&s>best-.035)
  if(best<.74||ambiguous||bx/w<.15||bx/w>.85||by/h<.55||by/h>.94){
   if(++miss>=4)lost()
  }else{
   miss=0;ref.u=bx;ref.v=by;point={x:bx/w,y:by/h}
  }
  return point
 }
 return {update,place,reset}
}
window.flightStudio=(host,guide)=>{
 const find=s=>host.querySelector(s),stage=find('.fstage'),actor=find('.fpilot'),video=find('video'),panel=find('.fstatus')
 const bg=find('.froad'),draw=scene(bg),names=['春知意','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠']
 let who=window.currentGuide(),paused=false,turn=0,until=0,last=0,dist=0,side=0,pace=0,t=0,raf,clip='',refresh=0,stream,token=0,disposed=false,recall=0,prev=0
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('still')
 const shadow=find('.fshadow'),canvas=find('.fpilot canvas')
 const paceBar=document.createElement('div'),gap=document.createElement('button')
 const periods=['day','dusk','night','dawn'],labels=['午后','黄昏','夜间','清晨']
 const timeButton=document.createElement('button')
 timeButton.className='ftype'
 find('.ftype').replaceWith(timeButton)
 let period=Math.max(0,periods.indexOf(window.campusLight?.())),approach=false
 function illuminate(){
  stage.dataset.light=stream?'camera':periods[period]
  timeButton.disabled=!!stream
  timeButton.textContent=stream?'实时相机 · 路线模拟':'模拟街景 · '+labels[period]+' ⇄'
  timeButton.setAttribute('aria-label',stream?'实时相机':'切换时段，当前'+labels[period])
 }
 timeButton.onclick=()=>{period=(period+1)%periods.length;illuminate()}
 illuminate()
 gap.onclick=()=>{
  if(gap.disabled||stream||who||turn||example||inGesture()||t<recall)return
  approach=true;recall=t+5.5;clip=''
 }
 paceBar.className='pacebar'
 paceBar.setAttribute('role','group')
 paceBar.setAttribute('aria-label','模拟你的步速')
 paceBar.innerHTML='<span>你的步速</span>'+['停步','慢走','常速','快走'].map((s,i)=>
   '<button data-speed="'+i+'" aria-pressed="'+(i===2)+'">'+s+'</button>').join('')
 find('.fpad').prepend(paceBar)
 gap.className='fgap';stage.append(gap)
 const book=document.createElement('button')
 book.className='fbook'
 book.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>路过图书馆'
 const skirt=document.createElement('button'),examples=document.createElement('div')
 skirt.className='fskirt'
 skirt.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65" aria-hidden="true"><path d="M8 4h8v3l5 12q-9 3-18 0L8 7zM8 7h8m-5 3-2 10m4-10 2 10"/></svg>整理裙摆'
 examples.className='fexamples';examples.hidden=true
 const lake=document.createElement('button'),arrive=document.createElement('button')
 lake.className='flake';lake.textContent='湖畔侧望'
 arrive.className='farrive';arrive.textContent='抵达示意'
 examples.setAttribute('role','group');examples.setAttribute('aria-label','试试春知意的动作')
 examples.append(lake,arrive,skirt,book);stage.append(examples)
 let example=false,taps=0,restTime=0,nextQuiet=0,landmark=''
 book.onclick=()=>{
  if(examples.hidden||book.disabled)return
  guide.play('introduce')
  example=canvas.dataset.introducing==='1'
  if(example)nextQuiet=t+90
 }
 for(const [button,cue] of [[skirt,'skirt'],[lake,'lake'],[arrive,'welcome']])button.onclick=()=>{
  if(examples.hidden||button.disabled||turn||example||who)return
  paused=true;catchup=0;changeSpeed(0);toggle()
  guide.setPace(0);guide.play(cue)
  landmark=cue==='skirt'?'':cue
  nextQuiet=t+90
  // Consume the stop cue here. A second check would interrupt the gesture.
  clip='check';skirt.disabled=lake.disabled=arrive.disabled=true
 }
 // The demo has a synthetic pedestrian. It never reads the device location.
 let level=2,speed=1.12,stopped=false,quiet=0,waitTime=0,spacing=2.59,catchup=0
 function changeSpeed(i){
  if(stopped&&i)catchup=1.35
  level=i
  for(const b of paceBar.querySelectorAll('button'))b.setAttribute('aria-pressed',Number(b.dataset.speed)===level)
  if(i){stopped=false;quiet=waitTime=0}
 }
 paceBar.onclick=e=>{
  const button=e.target.closest('[data-speed]')
  if(!button)return
  unpin();paused=false;recall=turn=0
  changeSpeed(+button.dataset.speed)
  toggle()
 }
 const pin=document.createElement('button')
 pin.className='fpin';pin.hidden=true;stage.append(pin)
 const tracker=surface(video,stage,pin)
 function unpin(){
  tracker.reset()
  pin.textContent='点地停留'
 }
 pin.onclick=()=>{
  if(stage.dataset.surface==='aim'){unpin();return}
  unpin();stage.dataset.surface='aim';pin.textContent='点选下方路面 · 取消'
 }
 stage.addEventListener('click',e=>{
  if(!stream||stage.dataset.surface!=='aim'||pin.contains(e.target))return
  const rect=stage.getBoundingClientRect()
  tracker.place((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
  if(stage.dataset.surface==='locked'){
   paused=true;turn=recall=0;toggle()
  }
 })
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
   find('.fstop').textContent=paused||!level?(walk?'继续步行':'继续领飞'):'停下等我'
   if(!paused&&t>=recall)clip=''
 }
 window.addEventListener('travelmode',toggle)
 function character(){
   approach=false;recall=0
   find('.fwho').textContent=names[who]+'  ⇄';guide.setCharacter(who);guide.setTravelMode(travel);clip=''
 }
 function off(){
   unpin();pin.hidden=true
   lux=1;actor.style.filter='';meter.clearRect(0,0,12,8);token++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;bg.hidden=false
   find('.fcam').textContent='打开相机';illuminate()
 }
 async function camera(){
   if(stream){off();return}
   const v=++token
   try{
    const src=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}})
    if(v!==token||disposed){src.getTracks().forEach(t=>t.stop());return}
    stream=src;video.srcObject=src;video.hidden=false;await video.play()
    if(v!==token)return
    bg.hidden=true;find('.fcam').textContent='换回街景';illuminate()
    unpin();pin.hidden=false
    src.getVideoTracks()[0].onended=()=>{if(v===token)off()}
   }catch{if(v===token){off();timeButton.textContent='相机不可用 · 模拟街景'}}
 }
 function visibility(){if(document.hidden){off();paused=true;find('.fstop').textContent=walk?'继续步行':'继续领飞'}}
 document.addEventListener('visibilitychange',visibility)
 find('.fcam').onclick=camera
 find('.fwho').onclick=()=>{who=(who+1)%6;character()}
 find('.fstop').onclick=()=>{unpin();paused=!paused&&level!==0;if(!level)changeSpeed(2);turn=0;recall=0;toggle()}
 for(const dir of [-1,1])find(dir<0?'.fl':'.fr').onclick=()=>{
  unpin();if(!level)changeSpeed(2);turn=dir;until=t+2.5;paused=false;recall=0;find('.fstop').textContent='停下等我'
 }
 actor.onclick=()=>{
  if(stage.dataset.surface==='aim'||turn||t<recall||example||inGesture())return
  approach=false;recall=t+2.6;clip=''
 }
 actor.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();actor.click()}}
 // Sole row of the lower boot in each Spring walk frame, on a 512px canvas.
 const soles=[477,475,478,478,478,478,479,479,476,474,478,478,478,478,482,482]
 let previous=0,anchorX=.5,anchorY=.81,anchorScale=1,atRest=false
 function inGesture(){
  const d=canvas.dataset
  return d.tidying==='1'||d.lakeside==='1'||d.welcoming==='1'
 }
 function tick(now){
   if(disposed)return
   raf=requestAnimationFrame(tick)
   if(now-prev<31)return
   prev=now
   const dt=Math.min(.075,(now-last)/1000)
   last=now;t+=dt
   if(t>until)turn=0
   const near=t<recall,slow=reduced()
   if(!near)approach=false
   const target=paused||near?0:[0,.55,1.12,1.78][level]
   speed+=(target-speed)*(1-Math.exp(-dt*(target>speed?4:5)))
   quiet=level?0:quiet+dt
   if(quiet>.46)stopped=true
   waitTime=stopped?waitTime+dt:0
   catchup=Math.max(0,catchup-dt)
   const run=!paused&&!near&&!stopped
   restTime=run||near||stream||who||slow?0:restTime+dt
   if(restTime>=16&&restTime-dt<16&&t>=nextQuiet&&dist>5){
    guide.play('skirt')
    nextQuiet=t+90
   }
   const mode=near?'wave':!run?'check':turn<0?'bankLeft':turn>0?'bankRight':'lead'
   guide.setPace(run?Math.max(.45,speed/1.12):near?1:0)
   if(clip!==mode||(run&&t>refresh)){
    guide.play(approach?'reunion':near&&!who?['wave','curious','joy'][taps++%3]:mode);clip=mode;refresh=t+.8
   }
   if(example&&(!run||stream||turn||who||canvas.dataset.introducing!=='1')){
    if(canvas.dataset.introducing==='1'&&!turn&&run)guide.play('wait')
    example=false;clip=''
   }
   const glance=(example||canvas.dataset.glancing==='1')&&run&&!turn
   if(run||who||stream||slow||near)landmark=''
   examples.hidden=!!(stream||who||slow||stage.dataset.surface==='aim')
   skirt.disabled=lake.disabled=arrive.disabled=!!(inGesture()||near||glance||turn||catchup||t<until+.55)
   book.disabled=!!(glance||!run||turn||!level||catchup||t<until+.55)
   const title=approach?'你来啦':near?'我在这里':landmark==='lake'?'湖畔 · 看水光':landmark==='welcome'?'已抵达 · 图书馆':
     canvas.dataset.tidying==='1'?'整理裙摆':paused?'停下等你':stopped?(waitTime<.7?'收步等你':'我在等你'):
     turn<0?'↰  向左':turn>0?'↱  向右':glance?'回头等你':!level?'慢下来':
     catchup>0?'跟上啦，出发':level===1?'放慢脚步':level===3?'加快步伐':'↑  直行'
   const caption=example?'图书馆后方可以取快递':title+(run&&!glance&&level&&catchup<=0?(walk?' · 步行':' · 飞行'):'')
   if(panel.textContent!==caption)panel.textContent=caption
   stage.dataset.motion=near?'recall':paused?'hold':stopped?'waiting':glance?'glance':catchup?'resume':'moving'
   if(!glance&&atRest)clip=''
   atRest=glance
   pace+=((run&&!glance?1:0)-pace)*(1-Math.exp(-dt*3.4))
   const contact=Number(canvas?.dataset.ground??(walk?1:0))
   ground+=(contact-ground)*(1-Math.exp(-dt*18))
   const cycles=Number(canvas.dataset.walkCycles)||0
   const stride=Math.max(0,Math.min(.12,cycles-previous))
   previous=cycles
   // Pan on moving steps only. A planted foot stays put during a pause.
   const pan=ground*stride*3.9+(1-ground)*dt*3
   side+=(turn-side)*(1-Math.exp(-pan))
   const advance=stride*ground*foot*4.04+dt*pace*speed*(1-ground)
   // A short coast increases the gap when the observer stops. The observer
   // closes the gap while the guide turns forward again. Clamp near the camera.
   if(!slow){
    const start=spacing
    const goal=2.25+Math.min(.46,.31*speed)
    if(approach)spacing+=(1.70-spacing)*(1-Math.exp(-dt*1.9))
    else if(!level&&!paused&&!near)spacing+=advance*.67
    else if(near||paused||glance)spacing+=(2.05-spacing)*(1-Math.exp(-dt*2.4))
    else if(catchup>.88)spacing-=speed*dt*.78
    else if(advance)spacing+=(goal-spacing)*(1-Math.exp(-advance*1.8))
    spacing=Math.max(1.70,Math.min(3.36,spacing))
    dist+=Math.max(0,advance+start-spacing)
   }
   if(!stream)draw(side*.16,dist,landmark,dt,t,periods[period])
   else if(t>sample){sample=t+.25;ambient()}
   const point=stream&&tracker.update(t)
   gap.hidden=!!point||slow||stage.dataset.surface==='aim'
   gap.disabled=!!(near||who||turn||example||inGesture()||stream||glance)
   const value=(who||stream||near?'模拟间距  ':'走近 · ')+spacing.toFixed(1)+' m'
   if(gap.textContent!==value)gap.textContent=value
   const depth=point?Math.max(.63,Math.min(1.12,(point.y-.43)/.38)):1
   const ease=1-Math.exp(-dt*(point?19:8))
   anchorX+=((point?point.x:.5+side*(.17-ground*.08))-anchorX)*ease
   anchorY+=((point?point.y:Math.min(.86,.49+.74/spacing))-anchorY)*ease
   anchorScale+=((point?depth:2.06/spacing)-anchorScale)*ease
   const scale=anchorScale,x=100*anchorX,floor=anchorY
   const altitude=(1-ground)*(.102+(slow?0:.007*Math.sin(2.3*t)))
   const phase=-Number(canvas.dataset.frame)-54
   const stepping=!who&&phase>=0&&phase<16
   const sole=stepping?(soles[phase]/512-.5)/.433:1
   const y=100*(floor-foot*scale*sole-altitude)
   actor.style.left=x+'%';actor.style.top=y+'%'
   actor.style.transform='translate(-50%,-50%) scale('+scale+')'
   shadow.style.top=(100*floor)+'%'
   shadow.style.marginLeft=stepping?(-Math.cos(phase*Math.PI/8)*foot*scale*stage.clientHeight*.063)+'px':'0'
   shadow.style.opacity=.54+ground*.45
   shadow.style.width=((32-ground*10)*scale)+'%'
   shadow.style.height=(4.8-ground*2.1)+'%'
   stage.style.setProperty('--fx',x+'%')
   stage.style.setProperty('--gap',(dist%1)*16+'px')
 }
 character();toggle();raf=requestAnimationFrame(tick)
 return ()=>{disposed=true;resize.disconnect();window.removeEventListener('travelmode',toggle);cancelAnimationFrame(raf);off();document.removeEventListener('visibilitychange',visibility);guide.destroy()}
}
})()

// Independent of the studio. A bearing is a screen direction, not an AR plane.
;(() => {
 let layer,label,glyph,strip
 const icons={
  '左转':'M22 25V14Q22 9 17 9H4M10 3L4 9L10 15',
  '右转':'M6 25V14Q6 9 11 9H24M18 3L24 9L18 15',
  '折返':'M22 25V12C22 1 6 1 6 12V22M1 17L6 22L11 17'
 }
 window.routeGlow=({active,offset=0,turn,distance,near,reduced,pace}={})=>{
  const view=document.querySelector('main.camera #view')
  const trusted=active&&view&&Number.isFinite(offset)&&Math.abs(offset)<25
  if(!trusted){
   if(layer?.isConnected)layer.remove()
   return
  }
  if(!layer){
   layer=document.createElement('div')
   layer.className='route-glow'
   layer.innerHTML='<div class="rg-cue"><svg viewBox="0 0 28 28" aria-hidden="true"><path/></svg><span></span></div>'+
    '<div class="rg-strip" aria-hidden="true"><i></i><i></i><i></i></div>'
   label=layer.querySelector('span')
   glyph=layer.querySelector('path')
   strip=layer.querySelector('.rg-strip')
  }
  if(layer.parentElement!==view)view.append(layer)
  const kind=Object.hasOwn(icons,turn)?turn:''
  const advance=kind&&Number.isFinite(distance)&&distance>0&&distance<=80
  const stop=near||distance<=0
  const line=stop?(kind?'先停步核对 · '+kind:'请停步核对') :
    advance?Math.max(1,Math.round(distance))+' 米后'+kind:'沿路直行'
  if(label.textContent!==line)label.textContent=line
  const shape=(stop||advance)&&kind?icons[kind]:stop?'M5 14H23':'M14 25V4M5 13L14 4L23 13'
  if(glyph.getAttribute('d')!==shape)glyph.setAttribute('d',shape)
  layer.classList.toggle('rg-stop',!!stop)
  layer.classList.toggle('rg-calm',!!reduced||pace===0)
  layer.style.setProperty('--rg-aim',(50+.46*offset).toFixed(2)+'%')
  strip.style.setProperty('--rg-cycle',(1.9/Math.max(.65,Math.min(1.6,Number.isFinite(pace)?pace:1))).toFixed(2)+'s')
 }
})()
