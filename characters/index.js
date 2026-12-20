// A single visible canvas, bounded frame cache and one animation clock per guide.
const src=(i,n)=>new URL('./'+i+'/'+n+'.webp',import.meta.url).href
const spring={idle:[1,60],wave:[61,60],guide:[121,72],joy:[228,44],curious:[273,56],petal:[330,72],fly:[403,56],land:[439,20],toGuide:[194,16],toWave:[211,16]}
const others={idle:[1,16],guide:[17,16],wave:[33,13],joy:[33,13],curious:[1,16],petal:[17,16],fly:[46,11],land:[52,5]}
const eyes=[null,[319,312,423,316],[340,327,436,327],[313,314,406,302],[342,344,450,336],[343,324,449,317]]
const palette=['#ffacc4','#b0e3a5','#ff9843','#9cdbff','#ffce76','#cdbaff']
const limit=x=>Math.max(-1,Math.min(1,x))
const smooth=x=>{x=Math.max(0,limit(x));return x*x*(3-2*x)}
const pi=Math.PI

export function createSpirit(container,index=0){
 const canvas=document.createElement('canvas')
 canvas.width=480;canvas.height=640
 canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;touch-action:manipulation;user-select:none;'
 canvas.setAttribute('aria-hidden','true')
 container.append(canvas)
 const g=canvas.getContext('2d'),cache=new Map(),low=matchMedia('(prefers-reduced-motion: reduce)')
 let i,clips,action='idle',mirrored=false,t=0,life=0,last=0,raf=0,visible=true,dead=false
 let tx=0,ty=0,gx=0,gy=0,hold=0,hover=false,auto=0,next='',lastDraw=''
 let still=false,press,origin,long=false,release=null
 const reduced=()=>still||low.matches
 function setStill(value){still=!!value;resume()}
 function frame(n){
  let im=cache.get(n)
  if(!im){
   im=new Image();im.decoding='async';im.src=src(i,n)
   if(cache.size>=20)cache.delete(cache.keys().next().value)
  }else cache.delete(n)
  cache.set(n,im);return im
 }
 function setCharacter(id){
  i=Number.isInteger(+id)&&+id>=0&&+id<6?+id:0
  clips=i?others:spring;cache.clear();lastDraw='';life=auto=gx=gy=hold=0;release=null;enter('idle')
  g.clearRect(0,0,480,640)
  frame(1);play('idle')
 }
 function enter(name,phase=0){
  action=name;t=phase;canvas.dataset.action=name
 }
 function play(name){
  if(dead)return
  if(reduced())name='idle'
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
  if(reduced())return
  tx=limit(x);ty=limit(y);hold=life+1.35
 }
 function track(e){
  if(origin&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>12)cancelPress()
  if(!visible||reduced())return
  const r=canvas.getBoundingClientRect()
  if(r.width)look((e.clientX-r.left-r.width*.5)/Math.max(55,r.width*.45),(e.clientY-r.top-r.height*.32)/Math.max(65,r.height*.32))
 }
 function cancelPress(){clearTimeout(press);origin=null}
 function startPress(e){
  if(!e.isPrimary)return
  cancelPress();long=false;origin=e;track(e)
  press=setTimeout(()=>{long=true;if(!hover)play('curious')},490)
 }
 function tap(){if(!hover&&!long)play('touch');long=false}
 function gaze(n,im){
  if(action!=='idle'||(!i&&n>=26&&n<=33)||Math.abs(gx)+Math.abs(gy)<.03)return
  const breath=i?smooth(n<=8?(n-1)/7:(16-n)/8):.5-.5*Math.cos((n-1)*pi/30)
  const roll=[0,1,-1,.7,.65,-.9][i]*.078*breath
  for(const j of [0,2]){
   const x=i?240+(eyes[i][j]-378-8.4*breath+(eyes[i][j+1]-420)*roll)*.552:j?264.6+.55*breath:209.4+.75*breath
   const y=i?320+(eyes[i][j+1]-525+4.8*breath+(378-eyes[i][j])*roll)*.552:j?196.5+.95*breath:201.7
   // Nested clips taper displacement towards the lashes without GPU readback.
   for(const k of [1,.74,.51]){
    g.save();g.beginPath();g.ellipse(x,y,11*k,5.7*k,(j?-.26:.21)-roll,0,2*pi);g.clip()
    g.drawImage(im,gx*(3.9-3.2*k),gy*(1.9-1.5*k),480,640);g.restore()
   }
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
  const key=[n,mirrored,action,gx.toFixed(2),gy.toFixed(2),action==='idle'?0:Math.round(life*30)].join('/')
  if(key===lastDraw)return
  lastDraw=key;canvas.dataset.frame=n
  const air=action==='fly'?smooth(p*3)*smooth((1-p)*3):action==='land'?smooth(1-p):0
  const lift=air*(22+5*Math.sin(life*5))+(i&&action==='joy'?14*Math.sin(p*pi)**2:0)
  g.clearRect(0,0,480,640);g.save()
  g.translate(240,320-lift);g.scale(mirrored?-1:1,1)
  if(i&&air)g.rotate(Math.sin(life*3)*air*.035)
  g.translate(-240,-320);g.drawImage(im,0,0,480,640)
  gaze(n,im);lights(p);g.restore()
 }
 function tick(now){
  raf=0
  if(dead||!visible||document.hidden)return
  const dt=last?Math.min(.075,(now-last)/1000):0
  last=now;life+=dt
  if(reduced()){
   mirrored=hover=false;next='';release=null
   if(action!=='idle'||t)enter('idle')
   gx=gy=0;draw(1,0);if(!lastDraw)wake();return
  }
  const ease=1-Math.exp(-dt*10)
  gx+=((life<hold?tx:0)-gx)*ease;gy+=((life<hold?ty:0)-gy)*ease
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
  t+=dt*fps*(next?1.65:1)
  if(next&&t>=32){enter(next==='guide'?'toGuide':'toWave');next=''}
  if(hover&&action==='fly'&&t>=(i?7:36))t-=i?3:20
  if(t>=clips[action][1]){
   if(action==='toGuide')enter('guide',27)
   else if(action==='toWave')enter('wave',21)
   else if(action==='idle'&&++auto%3===2)enter(auto%2?'curious':'petal')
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
 canvas.addEventListener('click',tap)
 canvas.addEventListener('pointerdown',startPress)
 for(const e of ['pointerup','pointercancel','pointerleave'])canvas.addEventListener(e,cancelPress)
 low.addEventListener('change',resume)
 setCharacter(index)
 return {setCharacter,setStill,look,play,destroy(){
  dead=true;cancelPress();cancelAnimationFrame(raf);observer.disconnect();cache.clear();canvas.remove()
  document.removeEventListener('pointermove',track);document.removeEventListener('visibilitychange',resume)
  low.removeEventListener('change',resume)
 }}
}
