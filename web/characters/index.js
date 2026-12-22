// A single visible canvas, bounded frame cache and one animation clock per guide.
const src=(i,n)=>new URL((n<0?'./rear/':'./')+i+'/'+Math.abs(n)+'.webp',import.meta.url).href
const spring={idle:[1,60],wave:[61,60],guide:[121,72],joy:[228,44],curious:[273,56],petal:[330,72],fly:[403,56],land:[439,20],toGuide:[194,16],toWave:[211,16]}
// Logical front frames 459–490 use the same compact camera as the turn.
spring.reunion=[459,32]
const others={idle:[1,16],guide:[17,16],wave:[33,13],joy:[33,13],curious:[1,16],petal:[17,16],fly:[46,11],land:[52,5]}
const eyes=[null,[319,312,423,316],[340,327,436,327],[313,314,406,302],[342,344,450,336],[343,324,449,317]]
// Lid centres, tilt and half-width measured on the neutral renders.
// The first guide already has skinned eyelids in her baked idle loop.
const lids=[null,
 [[202,203,.29,18,11],[271,203,-.28,18,11],'#513835'],
 [[216,210,.34,17,8],[275,210,-.32,17,8],'#663424'],
 [[196,201,.29,18,8],[260,195,-.43,18,8],'#642e43'],
 [[214,218,.37,18,8],[284,214,-.44,18,8],'#554648'],
 [[216,209,.22,18,8],[284,205,-.37,18,8],'#392535']]
const palette=['#ffacc4','#b0e3a5','#ff9843','#9cdbff','#ffce76','#cdbaff']
const limit=x=>Math.max(-1,Math.min(1,x))
const smooth=x=>{x=Math.max(0,limit(x));return x*x*(3-2*x)}
const pi=Math.PI

// Travel poses use the same canvas, image cache and clock as gestures.
// Reverse the turning sequence on interruption rather than cutting to the face.
const paces=[1,1.12,.95,.87,.92,.89]
// Shoulder gestures use pose 41. The lakeside glance starts at rear pose 13.
const introduction={first:119,count:24,fps:15,name:'introduce'}
const hem={first:143,count:32,fps:14,name:'skirt'}
const lake={first:175,count:24,fps:13,name:'lake'}
const welcome={first:199,count:32,fps:14,name:'welcome'}
const details=new Map([introduction,hem,lake,welcome].map(d=>[d.name,d]))
function journey(id,frame,canvas,mode){
 let state='front',intent='face',phase=0,clock=0,speed=1,glanceIn=0,waiting=0,stalled=0,pending=0
 let bank=0,roll=0,shift=0,bankTime=0,air=0,beat=0
 // The shared stand, pivot and glance poses all have planted feet.
 // A reversible takeoff connects them to the rear flight cycle.
 let ground=1
 let requested=1,adaptive=false
 let gesture=0,ack=0,present=null,lower=0,detail=introduction,finish=false
 const navigating=!!canvas.closest?.('#sprite')
 function presentation(value){
  present=value
  canvas.dataset.introducing=value!==null&&detail===introduction?'1':'0'
  canvas.dataset.tidying=value!==null&&detail===hem?'1':'0'
  canvas.dataset.lakeside=value!==null&&detail===lake?'1':'0'
  canvas.dataset.welcoming=(value!==null&&detail===welcome)||finish?'1':'0'
 }
 presentation(null)
 function setPace(value){
  if(!Number.isFinite(value)||value<0)return
  adaptive=true
  requested=value===0?0:Math.min(1.55,Math.max(.45,value))
  if(!requested&&(moving()||(present!==null&&detail===introduction)))request('check')
 }
 // Keep the street odometer tied to poses that actually reached the canvas.
 let cycles=0,unshown=0,stepPhase=0,straight=0,curious=false,encounters=0
 function footsteps(){
  canvas.dataset.walkCycles=cycles.toFixed(5)
  canvas.dataset.stridePhase=(stepPhase/16).toFixed(5)
  canvas.dataset.glancing=curious?'1':'0'
 }
 function releaseGlance(){
  finish=false
  canvas.dataset.welcoming='0'
  lower=0
  if(present!==null){presentation(null);intent='wait'}
  curious=false;straight=0
  if(state==='peek'){
   pending=stalled=unshown=0
   switchTo('return',phase)
  }
  footsteps()
 }
 footsteps()
 const moving=()=>intent==='lead'||intent==='brisk'
 const target=()=>moving()&&mode==='fly'?0:1
 const name=()=>({go:'turn',back:'turnBack',stride:speed>1.16?'brisk':'walk',altitude:target()?'land':'takeoff',hold:'wait',peek:'lookBack',return:'resume',front:'idle'})[state]
 function report(){
  canvas.dataset.ground=smooth(ground).toFixed(3)
  canvas.dataset.travelMode=mode
 }
 function setMode(next){
  if(next!==mode){
   if(present!==null)request('wait')
   else releaseGlance()
  }
  mode=next
  report()
 }
 report()
 function switchTo(next,t=0){
  state=next;phase=t;canvas.dataset.action=next==='faceUser'?'turnBack':name()
  gesture=ack=0;canvas.dataset.expression=''
 }
 function request(command){
  if(state==='faceUser'&&present===null)canvas.dataset.welcoming='0'
  if(command==='welcome'&&(lower||present!==null&&detail!==welcome)){
   request('wait')
   if(lower){finish=true;canvas.dataset.welcoming='1';return}
  }
  if(finish){finish=false;canvas.dataset.welcoming='0'}
  if(details.has(command)){
   if(id||present!==null||lower)return
   if(command==='introduce'&&(!requested||bankTime>0||gesture||ack))return
   detail=details.get(command)
   presentation(0)
   if(detail===welcome&&state==='front')switchTo('faceUser',11)
   if(detail===lake)for(let i=0;i<4;i++)frame(-lake.first-i)
   if(detail===lake&&state==='peek')switchTo('return',phase)
   command='check'
  }else if(present!==null){
   if(command==='lead'&&(detail===introduction||detail===lake&&navigating||!requested))return
   lower=present
   presentation(null)
   pending=stalled=unshown=0
   if(state==='peek')switchTo('return',phase)
   else if(state==='hold')canvas.dataset.expression=''
  }
  // A route heartbeat cannot cancel a wait while the user is stationary.
  if(!requested&&(command==='lead'||command==='brisk'))return
  bank=command==='bankLeft'?-1:command==='bankRight'?1:command==='lead'&&bankTime>0?bank:0
  if(command!=='lead'){
   straight=0
   if(curious){
    if(command==='check'||command==='wait'){curious=false;footsteps()}
    else releaseGlance()
   }
  }
  if(bank&&command!=='lead'){command='lead';bankTime=1.1}
  if(intent!==command){pending=0;stalled=unshown=0}
  intent=command
  const mode=intent
  if(mode==='lead'||mode==='brisk'){
   clock=mode==='lead'?2.8:2.15
   if(!curious)waiting=0
  }
  if(state==='front'&&mode!=='face'){
   glanceIn=mode==='wait'?3:0
   for(let k=1;k<7;k++)frame(-k)
   switchTo('go')
  }
  if(state==='back'&&mode!=='face')switchTo('go',phase)
  if(state==='go'&&mode==='face')switchTo('back',phase)
  if(mode==='face'&&state==='peek')switchTo('return',phase)
  if(!curious&&moving()&&state==='peek'&&(id||phase<11||bank))switchTo('return',phase)
  if(state==='hold'&&mode==='check')glanceIn=0
 }
 // On cold mobile connections keep the current pose until the next frame
 // arrives. New navigation commands must be able to cancel a pending step.
 function awaitPose(n,dt){
  const im=frame(-n)
  if(im.complete&&im.naturalWidth){
   pending=stalled=0
   cycles+=unshown/16;unshown=0;footsteps()
   return -n
  }
  pending=n;stalled+=dt
  if(im.complete||stalled>12){
   pending=stalled=unshown=stepPhase=0;ground=1;report();switchTo('front');releaseGlance();intent='face';return 0
  }
  return null
 }
 function tick(dt){
  if(pending)return awaitPose(pending,dt)
  if(state==='front')return 0
  const pace=paces[id],turn=dt*17*pace,step=dt*12*pace
  // The torso leans into the bend before the centre of mass follows.
  // The final turn frames ease the guide back to the front pose at rest.
  bankTime-=dt
  // Withdraw via the closer end of the gesture. Never wait for a cold
  // decorative frame while the user needs a turn instruction.
  if(lower){
   lower=lower<detail.count/2?Math.max(0,lower-dt*44):Math.min(detail.count,lower+dt*44)
   const pose=detail.first+Math.floor(lower)
   if(lower&&lower<detail.count&&frame(-pose).naturalWidth)return -pose
   lower=0
   if(finish)request('welcome')
  }
  if(curious&&state!=='stride'&&(clock-=dt)<=0){
   // A lost position heartbeat must not trigger a fresh step on return.
   intent='wait';curious=false
  }
  const active=moving()&&state==='stride'
  roll+=((active&&bankTime>0?bank:0)-roll)*(-Math.expm1(-dt*7.5))
  shift+=(roll-shift)*(-Math.expm1(-dt*4.9))
  air+=((active?1:0)-air)*(-Math.expm1(-dt*4.6))
  beat+=dt*pace*(2.8+air*.65)
  let n=13,direction=1
  if(state==='faceUser'){
   // Interpolate directly between shoulder and front. Reverse the same
   // transition if another journey starts before the hand has settled.
   direction=intent==='face'?1:-1
   phase=Math.max(0,Math.min(11,phase+dt*14*direction))
   n=231+Math.round(phase)
   if(phase===11&&direction===1){
    canvas.dataset.welcoming='0';switchTo('front');return 0
   }
   if(phase===0&&direction===-1){
    switchTo(present!==null&&detail===welcome?'peek':'return',11)
    waiting=0
   }
  }else if(state==='go'||state==='back'){
   direction=state==='go'?1:-1
   phase=Math.max(0,Math.min(12,phase+direction*turn))
   n=1+Math.round(12*smooth(phase/12))
   if(phase>=12&&direction>0)switchTo('hold')
   if(!phase&&direction<0){switchTo('front');return 0}
  }else if(state==='altitude'){
   direction=target()?1:-1
   ground=Math.max(0,Math.min(1,ground+direction*dt/.37))
   report()
   canvas.dataset.action=name()
   n=id?13:70+Math.round(8*ground)
   if(ground===target()){
    if(moving()){switchTo('stride');speed=adaptive?Math.min(.7,requested):.82}
    else{switchTo('hold');glanceIn=intent==='check'?0:1.25}
   }
  }else if(state==='stride'){
   clock-=dt
   if(clock<=0&&moving()){intent='wait';straight=0;curious=false}
   // Only pause on a long, uneventful walk. Repeated lead signals keep the
   // route alive, but turns, acceleration and gestures take priority.
   if(!navigating&&!id&&ground===1&&target()===1&&intent==='lead'&&bankTime<=0){
    straight+=dt
    if(straight>=[7.3,14.8,11.6][encounters%3]&&clock>1.9)curious=true
   }else straight=0
   const goal=moving()&&!curious?(intent==='brisk'?Math.max(1.36,requested):requested):.45
   const response=adaptive?(goal<speed?5.8:4.3):6
   speed+=(goal-speed)*(-Math.expm1(-dt*response))
   const before=phase
   const base=ground?54:14
   phase+=dt*(ground?15.2:11.4)*pace*speed
   canvas.dataset.action=name()
   n=base+Math.floor(phase)%16
   // Finish a step forward before taking off. A floating pose can settle
   // towards either neutral, but a planted foot must never run backwards.
   if(!moving()||ground!==target()||curious){
    const neutral=(ground?Math.ceil(before/8):Math.round(before/8))*8
    const delta=neutral-before
    // Settle through the next support pose without speeding up the last step.
    // Keep a lower bound so a very slow walk can still yield to a turn.
    const finish=ground&&adaptive?Math.max(9,15.2*speed*pace):23
    phase=before+Math.sign(delta)*Math.min(Math.abs(delta),dt*finish)
    if(ground){unshown=phase-before;stepPhase=phase%16}
    n=base+Math.round(phase)%16
    if(Math.abs(phase-neutral)<.001){
     if(curious){switchTo('peek');waiting=straight=0;encounters++}
     else if(ground!==target())switchTo('altitude')
     else{switchTo('hold');glanceIn=intent==='check'?0:1.25}
    }
   }else{
    if(ground){unshown=phase-before;stepPhase=phase%16}
    phase%=16
   }
  }else if(state==='hold'){
   if(intent==='face')switchTo('back',12)
   else if(moving()){switchTo(ground===target()?'stride':'altitude');speed=adaptive?Math.min(.62,requested):.79}
   else if(present!==null&&detail===lake){
    present+=dt*lake.fps
    n=lake.first+Math.min(lake.count-1,Math.floor(present))
    canvas.dataset.expression='lake'
    if(present>=lake.count){
     presentation(null);intent='wait';glanceIn=Infinity;switchTo('hold')
    }
   }
   else if(intent==='check'||glanceIn<=0){switchTo('peek');waiting=0}
   else{phase=(phase+dt*(6+.7*Math.sin(beat*.44))*pace)%12;glanceIn-=dt;n=42+Math.floor(phase)}
  }else{
   direction=state==='peek'?1:-1
   phase=Math.max(0,Math.min(11,phase+direction*step*1.4))
   n=30+Math.round(11*smooth(phase/11))
   if(state==='peek'&&phase===11){
    waiting+=dt
    // Only a real stop invites a wave. Keep the ordinary route glance brief.
    if(present!==null&&gesture>0&&gesture<29){
     // A manual request during a wave first returns the hand to rest.
     gesture=gesture<10?Math.max(0,gesture-dt*30):Math.min(29,gesture+dt*36)
     n=78+Math.max(1,Math.min(28,Math.round(gesture)))
    }else if(present!==null){
     present+=dt*detail.fps
     n=detail.first+Math.min(detail.count-1,Math.floor(present))
     canvas.dataset.expression=detail.name
     if(present>=detail.count){
      presentation(null)
      if(detail===welcome){
       intent='face';canvas.dataset.welcoming='1';switchTo('faceUser')
      }else{intent='wait';switchTo('return',11)}
     }
    }else if(!id&&!curious&&(gesture||ack||intent==='check'||moving())){
     if(!ack&&!moving()&&waiting>.16&&gesture<29)gesture=Math.min(29,gesture+dt*14)
     if(moving()&&gesture>0&&gesture<29){
      // Lower a half-raised hand via the nearest relaxed pose.
      gesture=gesture<10?Math.max(0,gesture-dt*35):Math.min(29,gesture+dt*42)
     }
     if(gesture>0&&gesture<29){
      n=78+Math.max(1,Math.min(28,Math.round(gesture)))
      canvas.dataset.expression='wave'
     }else if(moving()||ack){
      ack=Math.min(13,ack+dt*23)
      n=106+Math.max(1,Math.min(12,Math.round(ack)))
      canvas.dataset.expression='nod'
      if(ack===13)switchTo('return',11)
     }else if(waiting>3.3){
      intent='wait';switchTo('return',11)
     }else canvas.dataset.expression=''
    }else if(waiting>(curious?.48:.86+.12*Math.sin(beat*.22))||(!curious&&moving())||intent==='face'){
     if(intent==='check')intent='wait'
     switchTo('return',11)
    }
   }
   if(phase===0&&direction<0){
    curious=false
    // On a live stop only a verified, new cue should invite another glance.
    glanceIn=!id?Infinity:(navigating?22:5.3)+id*.33+1.4*Math.sin(beat*.39)
    switchTo('hold')
   }
  }
  const pose=awaitPose(n,dt)
  for(let k=1;k<=7;k++){
   let preload=n+k*direction
   if(n>=14&&n<=29)preload=14+(n-14+k)%16
   else if(n>=54&&n<=69)preload=54+(n-54+k)%16
   else if(n>=231){if(preload<231)preload=199+k-1;else if(preload>242)preload=1}
   else if(n>=119&&n<199){if(preload>=detail.first+detail.count)preload=detail===lake?13:41}
   else if(n>=199){if(preload>242)preload=1}
   else if(n>=79){if(preload>118)preload=41}
   else if(n>=70&&(preload<70||preload>78))preload=(target()?54:14)+k-1
   else if(!id&&state==='peek'&&n>=38&&preload>41&&!curious)preload=(present!==null?detail.first:moving()||gesture>=29?107:79)+k-1
   else if(n<=53&&preload>53)preload=42+preload-54
   if(preload>0&&preload<=(id?69:242))frame(-preload)
  }
  if(state==='go'&&phase>7)for(let k=0;k<4;k++)frame(target()?-54-k:id?-14-k:-78+k)
  return pose
 }
 function pose(){
  const blend=state==='front'?0:state==='go'||state==='back'?smooth(phase/12):1
  const lift=1-smooth(ground)
  const sway=Math.sin(beat*.57+id)*blend*lift
  const angle=blend*roll*(.032+.107*lift)+sway*.012
  return {
   // Move the pivot down to the soles as the feet meet the surface.
   x:blend*shift*19*lift+sway*3+(1-lift)*Math.sin(angle)*264,
   y:blend*lift*(12+air*5+Math.sin(beat)*(3+air*2)+2*Math.sin(beat*1.73)),
   angle
  }
 }
 return {request,tick,pose,setMode,setPace,active:()=>state!=='front',clear(){ground=1;report();bank=roll=shift=air=beat=bankTime=pending=stalled=stepPhase=unshown=0;intent='face';switchTo('front');releaseGlance()}}
}


export function createSpirit(container,index=0,{detailScale=1}={}){
 const canvas=document.createElement('canvas')
 const density=Number.isFinite(detailScale)?Math.max(1,Math.min(2,detailScale)):1
 canvas.width=Math.round(480*density);canvas.height=Math.round(640*density)
 canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;touch-action:manipulation;user-select:none;'
 canvas.setAttribute('aria-hidden','true')
 container.append(canvas)
 const g=canvas.getContext('2d'),cache=new Map(),low=matchMedia('(prefers-reduced-motion: reduce)')
 g.scale(canvas.width/480,canvas.height/640)
 let i,clips,action='idle',mirrored=false,t=0,life=0,last=0,raf=0,visible=true,dead=false
 let tx=0,ty=0,gx=0,gy=0,hold=0,hover=false,auto=0,next='',lastDraw=''
 let travel,afterTurn='',afterGesture='',still=false,press,origin,long=false,release=null
 let travelMode='fly',withdraw=null
 let blinkAt=0,blinkCount=0,dragged=false
 function setTravelMode(mode){
  if(mode!=='fly'&&mode!=='walk')return
  travelMode=mode
  travel.setMode(mode)
  wake()
 }
 const reduced=()=>still||low.matches
 function setStill(value){still=!!value;resume()}
 function frame(n){
  let im=cache.get(n)
  if(!im){
   im=new Image();im.decoding='async'
   if(n<0||n===1)im.fetchPriority='high'
   im.src=src(i,!i&&n>=459?-(243+n-459):n)
   if(cache.size>=20)cache.delete(cache.keys().next().value)
  }else cache.delete(n)
  cache.set(n,im);return im
 }
 function setCharacter(id){
  // life restarts for the incoming guide, so its tap deadline must restart too.
  cancelPress();long=false;response=tapAfter=0;delete canvas.dataset.frame
  withdraw=null;tx=ty=0;dragged=false;blinkCount=0
  i=Number.isInteger(+id)&&+id>=0&&+id<6?+id:0
  blinkAt=2.1+.27*i
  travel=journey(i,frame,canvas,travelMode);afterTurn=afterGesture='';hover=false;mirrored=false;clips=i?others:spring;cache.clear();lastDraw='';life=auto=gx=gy=hold=0;release=null;enter('idle')
  g.clearRect(0,0,480,640)
  frame(1);play('idle')
 }
 function enter(name,phase=0){
  action=name;t=phase;canvas.dataset.action=name
 }
 function play(name,resuming=false){
  if(!resuming)afterGesture=''
  if(dead)return
  if(name==='reunion'&&!i&&!reduced()){
   if(action==='reunion'||afterTurn==='reunion'&&!resuming)return
   for(let k=459;k<465;k++)frame(k)
  }
  if(reduced()){name='idle';travel.clear();afterGesture=afterTurn=''}
  if(details.has(name)||['lead','brisk','wait','check','bankLeft','bankRight'].includes(name)){
   if(action==='reunion'&&!travel.active()&&!withdraw){
    withdraw={from:t,to:t<16?0:31,elapsed:0}
   }
   afterTurn=afterGesture='';release=null;next='';hover=mirrored=false
   travel.request(name);wake();return
  }
  if(travel.active()){
   afterTurn=name;travel.request('face');wake();return
  }
  release=null
  if(name==='hover'&&hover)return
  hover=name==='hover';next=''
  const flip=name==='left'
  name=({left:'guide',right:'guide',arrive:'joy',touch:'joy',hover:'fly'})[name]||name
  if(!Object.prototype.hasOwnProperty.call(clips,name))name='idle'
  const len=clips[action][1]
  // Ease an interrupted gesture to its nearest resting pose. Keep the eyes open on exit.
  if(!i&&!mirrored&&!flip&&((action==='wave'&&name==='guide')||(action==='guide'&&name==='wave'))&&t<32)next=name
  else if(!reduced()&&name!=='idle'&&name!=='land'&&action!=='fly'&&t>1&&t<len-1){
   const end=action==='idle'&&!i&&t>=25&&t<33?33:t<len*.5?0:len-1
   release={time:0,duration:Math.min(.205,Math.abs(t-end)*.035),start:t,end,name,flip}
   for(let k=0;k<4;k++)frame(clips[name][0]+k)
  }else{mirrored=flip;enter(name)}
  wake()
 }
 function look(x,y){
  if(reduced()||!Number.isFinite(x)||!Number.isFinite(y))return
  const radius=Math.max(1,Math.hypot(x,y))
  tx=x/radius;ty=y/radius;hold=life+1.35
 }
 function track(e){
  if(origin&&origin.pointerId===e.pointerId&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>12){dragged=true;cancelPress()}
  if(!visible||reduced()||travel.active()||e.isPrimary===false)return
  const r=canvas.getBoundingClientRect()
  const scale=Math.min(r.width/480,r.height/640)
  if(scale>0)look((e.clientX-r.left-r.width*.5)/Math.max(55,216*scale),
   (e.clientY-r.top-r.height*.5+scale*115)/Math.max(65,205*scale))
 }
 function cancelPress(){clearTimeout(press);origin=null}
 function startPress(e){
  if(!e.isPrimary)return
  cancelPress();dragged=long=false;origin=e;track(e)
  press=setTimeout(()=>{long=true;if(!hover&&!reduced()&&life>=tapAfter){
   play(travel.active()?'check':'curious');tapAfter=life+1.6
  }},490)
 }
 let response=0,tapAfter=0
 function tap(){
  if(!hover&&!long&&!dragged&&!reduced()&&life>=tapAfter){
   if(travel.active())play('check')
   else play(i?'touch':['joy','curious','wave'][response++%3])
   tapAfter=life+1.6
  }
  dragged=long=false
 }
 function blink(n){
  if(!i||n<0||action!=='idle'||reduced())return 0
  const time=life-blinkAt
  if(time<0)return 0
  if(time>.205){
   blinkAt=life+[3.4,5.1,4.4,3.85,5.7][(i+blinkCount++)%5]
   return 0
  }
  return smooth(time/.073)*smooth((.205-time)/.118)
 }
 function lid(im,eye,breath,roll,amount){
  const [x,y,angle,w,h]=eye
  const ax=x-4.64*breath+(y-262)*roll,ay=y+2.65*breath+(240-x)*roll
  const tilt=angle-roll
  g.save();g.translate(ax,ay);g.rotate(tilt)
  // Keep the outer corners still. Sample the model's own skin immediately
  // above the lashes and close the upper eyelid faster than it opens.
  const height=h*(-1.15+1.64*amount)
  function edge(){
   g.moveTo(-w,0);g.quadraticCurveTo(0,2*height,w,0)
  }
  g.globalAlpha=smooth(amount*3)
  g.save();g.beginPath();edge()
  g.bezierCurveTo(w,-1.78*h,-w,-1.78*h,-w,0);g.clip()
  g.translate(0,-1.34*h);g.scale(1,5);g.translate(0,1.66*h)
  g.rotate(-tilt);g.drawImage(im,-ax,-ay,480,640);g.restore()
  if(amount>.55){
   g.save();g.globalAlpha=smooth((amount-.55)/.4);g.beginPath();edge()
   g.bezierCurveTo(w*.85,1.19*h,-w*.85,1.19*h,-w,0);g.clip()
   g.translate(0,.9*h);g.scale(1,4);g.translate(0,-1.23*h)
   g.rotate(-tilt);g.drawImage(im,-ax,-ay,480,640);g.restore()
  }
  g.beginPath();edge();g.quadraticCurveTo(0,2*height-4.2,-w,0)
  g.fillStyle=lids[i][2];g.fill()
  g.restore()
 }
 function gaze(n,im,amount){
  if(n<0||action!=='idle'||(!i&&n>=26&&n<=33)||(!amount&&Math.abs(gx)+Math.abs(gy)<.03))return
  const breath=i?smooth(n<=8?(n-1)/7:(16-n)/8):.5-.5*Math.cos((n-1)*pi/30)
  const roll=[0,1,-1,.7,.65,-.9][i]*.078*breath
  for(const j of [0,2]){
   const x=i?240+(eyes[i][j]-378-8.4*breath+(eyes[i][j+1]-420)*roll)*.552:j?264.6+.55*breath:209.4+.75*breath
   const y=i?320+(eyes[i][j+1]-525+4.8*breath+(378-eyes[i][j])*roll)*.552:j?196.5+.95*breath:201.7
   // Nested clips taper displacement towards the lashes without GPU readback.
   for(const k of [1,.74,.51]){
    if(amount>.6||Math.abs(gx)+Math.abs(gy)<.03)break
    g.save();g.beginPath();g.ellipse(x,y,11*k,5.7*k,(j?-.26:.21)-roll,0,2*pi);g.clip()
    g.drawImage(im,gx*(3.9-3.2*k),gy*(1.9-1.5*k),480,640);g.restore()
   }
   if(amount)lid(im,lids[i][j/2],breath,roll,amount)
  }
 }
 function lights(p){
  if(!['guide','joy','wave','petal','fly'].includes(action))return
  const guide=action==='guide'||action==='petal'
  const a=smooth(p*4)*smooth((1-p)*4)
  const x=guide?(i>=4?267:367):240,y=guide?(i>=4?275:i?314:227):236
  g.save();g.globalAlpha=a
  if(guide&&i>=4){
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(335,179,442,246)
   g.strokeStyle=i===4?'#ffcc78':'#cbb2ff';g.lineWidth=3;g.stroke()
  }
  for(let j=0;j<6;j++){
   let v=(p+j/6)%1,dx=x+(guide?75*v:173*Math.cos(v*2*pi)),dy=y+(guide?-55*Math.sin(v*pi):105*Math.sin(v*2*pi))-25*p
   if(i>=4&&guide){dx=267+175*v;dy=275-192*v+163*v*v}
   if(!i&&action==='petal'){
    if(j)break
    const drift=smooth(p*3),curl=smooth((p-.63)*2.7)
    dx=384-15*drift+25*Math.sin(drift*pi*2)+86*curl;dy=134+105*drift-60*curl
   }
   g.save();g.translate(dx,dy);g.rotate(v*pi)
   g.fillStyle=palette[i];g.strokeStyle='#fff7da';g.lineWidth=1.7;g.shadowColor=palette[i];g.shadowBlur=9
   const r=(!i&&action==='petal')?13:3+6*Math.sin(v*pi)
   g.beginPath()
   if(i<=2){
    g.moveTo(0,-r);g.bezierCurveTo(r,-r*.45,r*.5,r*.8,0,r);g.bezierCurveTo(-r*.8,r*.42,-r*.72,-r*.7,0,-r)
   }else{
    let points=i===3?6:4
    for(let k=0;k<2*points;k++){
     const q=k*pi/points,R=k%2?r*.26:r
     g.lineTo(R*Math.cos(q),R*Math.sin(q))
    }
   }
   g.closePath();g.fill();g.stroke();g.restore()
  }
  g.restore()
 }
 function draw(n,p){
  let im=frame(n)
  if(!im.complete||!im.naturalWidth){
   if(lastDraw)return
   im=frame(1);if(!im.complete||!im.naturalWidth)return
  }
  const amount=blink(n)
  const key=[n,mirrored,action,gx.toFixed(2),gy.toFixed(2),amount.toFixed(2),action==='idle'&&n>=0?0:Math.round(life*30)].join('/')
  if(key===lastDraw)return
  lastDraw=key;canvas.dataset.frame=n
  const air=action==='fly'?smooth(p*3)*smooth((1-p)*3):action==='land'?smooth(1-p):0
  const lift=air*(22+5*Math.sin(life*5))+(i&&action==='joy'?14*Math.sin(p*pi)**2:0)
  g.clearRect(0,0,480,640);g.save()
  const pose=n<0?travel.pose():null
  g.translate(240+(pose?.x||0),320-lift-(pose?.y||0))
  if(pose)g.rotate(pose.angle)
  g.scale(mirrored?-1:1,1)
  if(i&&air)g.rotate(Math.sin(life*3)*air*.035)
  g.translate(-240,-320);g.drawImage(im,0,0,480,640)
  if(n>=0){gaze(n,im,amount);lights(p)}g.restore()
 }
 function tick(now){
  raf=0
  if(dead||!visible||document.hidden)return
  const dt=last?Math.min(.075,(now-last)/1000):0
  last=now;life+=dt
  if(reduced()){
   withdraw=null
   mirrored=hover=false;next='';release=null;afterTurn=afterGesture='';if(travel.active())travel.clear()
   if(action!=='idle'||t)enter('idle')
   gx=gy=tx=ty=hold=0;draw(1,0);if(!lastDraw)wake();return
  }
  if(travel.active()){
   if(withdraw){
    const q=withdraw
    q.elapsed+=dt
    const n=459+Math.round(q.from+(q.to-q.from)*smooth(q.elapsed/.23))
    if(q.elapsed<.23&&frame(n).naturalWidth){draw(n,0);wake();return}
    withdraw=null
   }
   const image=travel.tick(dt)
   if(image!==0){
    if(image){action='idle';t=0;gx=gy=0;draw(image,0)}
    else if(!lastDraw)draw(1,0)
    wake();return
   }
   const name=afterTurn||'idle';afterTurn='';enter('idle');play(name,true)
  }
  // Follow quickly, then release fixation gently and let the eyes settle.
  const focus=smooth((hold-life)/.45)
  const ease=-Math.expm1(-dt*(focus?14:6))
  gx+=(focus*tx-gx)*ease;gy+=(focus*ty-gy)*ease
  if(release){
   const r=release
   r.time+=dt
   t=r.start+(r.end-r.start)*smooth(r.time/r.duration)
   if(r.time<r.duration){
    draw(clips[action][0]+Math.round(t),t/clips[action][1]);wake();return
   }
   release=null;mirrored=r.flip;enter(r.name)
  }
  const fps=i?(action==='idle'?7:action==='fly'?6:action==='land'?7:action==='guide'?9:11)*[1,1,.94,.91,.8,.84][i]:24
  if(!lastDraw&&!frame(1).complete){wake();return}
  if(action==='reunion'){
   const img=frame(459+Math.floor(t))
   if(!img.complete){wake();return}
   if(!img.naturalWidth)enter('idle')
  }
  t+=dt*(action==='reunion'?14:fps)*(next?1.65:1)
  if(next&&t>=32){enter(next==='guide'?'toGuide':'toWave');next=''}
  if(hover&&action==='fly'&&t>=(i?7:36))t-=i?3:20
  if(t>=clips[action][1]){
   if(afterGesture){const pending=afterGesture;afterGesture='';play(pending);wake();return}
   if(action==='toGuide')enter('guide',27)
   else if(action==='toWave')enter('wave',21)
   else if(action==='idle'&&!i){
    // Keep idle flourishes out of the navigation and classroom controllers.
    if(++auto%18===0&&canvas.closest?.('#sprite')&&document.body.dataset.mode==='home'&&!document.querySelector('dialog[open]')){
     enter(auto%36?'reunion':'curious')
    }else enter('idle')
   }
   else if(action==='idle'&&++auto%(10+i)===0&&canvas.closest?.('#sprite')&&
      document.body.dataset.mode==='home'&&!document.querySelector('dialog[open]'))enter(auto%(2*(10+i))?'curious':'petal')
   else{mirrored=false;enter('idle')}
  }
  const [start,len]=clips[action]
  const n=start+Math.floor(t)
  draw(n,t/len)
  for(let k=1;k<=5;k++)frame(n+k<start+len?n+k:1)
  wake()
 }
 function wake(){if(!dead&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(tick)}
 function resume(){last=0;wake()}
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()})
 observer.observe(canvas)
 document.addEventListener('pointermove',track,{passive:true})
 document.addEventListener('visibilitychange',resume)
 // The street controller owns taps, including the turn and ground-lock guards.
 if(!canvas.closest?.('.fpilot')){
  canvas.addEventListener('click',tap)
  canvas.addEventListener('pointerdown',startPress)
 }
 for(const e of ['pointerup','pointercancel','pointerleave'])canvas.addEventListener(e,cancelPress)
 low.addEventListener('change',resume)
 setCharacter(index)
 return {setCharacter,setTravelMode,setPace:value=>travel.setPace(value),setStill,look,play,signal(name,then){
  if(reduced())return
  afterGesture='';play(name);afterGesture=then
 },destroy(){
  dead=true;cancelPress();cancelAnimationFrame(raf);observer.disconnect();cache.clear();canvas.remove()
  document.removeEventListener('pointermove',track);document.removeEventListener('visibilitychange',resume)
  low.removeEventListener('change',resume)
 }}
}
