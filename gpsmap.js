import {lines,boundary,shapes} from './data/outdoor.js'

const maps=new WeakMap()
const pair=p=>[p.lat,p.lng]
const valid=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)
const east=95700,north=111200
function init(el){
 Object.assign(el.style,{position:'absolute',inset:'0',overflow:'hidden',touchAction:'none',background:'#f5f4e8'})
 el.innerHTML=`
 <canvas style="display:block;width:100%;height:100%" role="img" aria-label="定位地图，北方朝上"></canvas>
 <div style="position:absolute;display:flex;gap:6px;left:16px;top:max(88px,env(safe-area-inset-top) + 70px)">
 <button class="icon glass" aria-label="放大定位地图" style="font-size:22px">＋</button>
 <button class="icon glass" aria-label="缩小定位地图" style="font-size:22px">−</button>
 <button class="glass" aria-label="跟随当前位置" aria-pressed="true">跟随</button>
 </div>
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" style="position:absolute;right:12px;top:max(143px,env(safe-area-inset-top) + 125px);border-radius:8px;background:#fffef7df;color:#365a55;padding:3px 7px;font-size:11px">© OpenStreetMap contributors</a>`
 const preview=el.id==='pathPreview'
 if(preview){
  el.querySelector('div').hidden=true
  el.querySelector('a').style.top='6px'
 }
 const canvas=el.firstElementChild,ctx=canvas.getContext('2d')
 const [plus,minus,follow]=el.querySelectorAll('button')
 const state={zoom:1.36,center:[30.729,103.947],follow:true,track:[]}
 let frame
 function redraw(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
 }
 function setFollow(on){
  state.follow=on
  follow.setAttribute('aria-pressed',String(on))
  redraw()
 }
 function zoom(f){state.zoom=Math.max(.18,Math.min(6,state.zoom*f));redraw()}
 plus.onclick=()=>zoom(1.45)
 minus.onclick=()=>zoom(1/1.45)
 follow.onclick=()=>setFollow(!state.follow)
 el.addEventListener('click',e=>e.stopPropagation())
 el.onwheel=e=>{e.stopPropagation();e.preventDefault();zoom(Math.exp(-e.deltaY*.0016))}
 const touches=new Map()
 const span=()=>{const [a,b]=touches.values();return b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0}
 el.onpointerdown=e=>{
  e.stopPropagation()
  if(e.target!==canvas)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,e)
 }
 el.onpointermove=e=>{
  e.stopPropagation()
  const old=touches.get(e.pointerId)
  if(!old)return
  const d=span()
  touches.set(e.pointerId,e)
  if(d>4){zoom(span()/d);return}
  const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
  if(!(dx||dy))return
  setFollow(false)
  state.center[0]+=dy/north/state.zoom
  state.center[1]-=dx/east/state.zoom
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{e.stopPropagation();touches.delete(e.pointerId)}
 new ResizeObserver(redraw).observe(el)
 function draw(){
  const w=el.clientWidth,h=el.clientHeight
  if(!(w&&h))return
  const ratio=Math.min(devicePixelRatio||1,2)
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  }
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.lineJoin=ctx.lineCap='round'
  const {pos,track,heading}=state
  let z=state.zoom
  if(state.follow&&valid(pos||track[0]))state.center=pair(pos||track[0])
  const panel=document.querySelector('section')?.offsetHeight||0
  let midX=w>=850?(w+370)/2:w/2,midY=w>=850?h/2:Math.max(h*.32,(h-panel+100)/2)
  if(preview&&track.length){
   const pts=pos?[...track,pos]:track
   const lat=pts.map(p=>p.lat),lng=pts.map(p=>p.lng)
   const a=Math.min(...lat),b=Math.max(...lat),c=Math.min(...lng),d=Math.max(...lng)
   state.center=[(a+b)/2,(c+d)/2]
   midX=w/2;midY=h/2+20
   z=Math.min(3,(w-72)/Math.max(1,(d-c)*east),(h-112)/Math.max(1,(b-a)*north))
  }
  const xy=([lat,lng])=>[midX+(lng-state.center[1])*east*z,midY-(lat-state.center[0])*north*z]
  function stroke(color,width){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function fill(color){ctx.fillStyle=color;ctx.fill()}
  function path(points){
   ctx.beginPath()
   points.forEach((p,i)=>i?ctx.lineTo(...xy(p)):ctx.moveTo(...xy(p)))
  }
  function circle(x,y,r,color,border,width){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);fill(color)
   if(border)stroke(border,width)
  }
  function label(s,x,y,color){
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='600 12px system-ui,sans-serif'
   ctx.lineWidth=4;ctx.strokeStyle='#fffef7eb';ctx.strokeText(s,x,y)
   ctx.fillStyle=color;ctx.fillText(s,x,y)
  }
  path(boundary);fill('#deefdb');ctx.setLineDash([5,5]);stroke('#8ab79b',1.5);ctx.setLineDash([])
  const labels=[]
  for(const [kind,name,points] of shapes){
   const water=kind==='water',field=kind==='field'
   path(points);ctx.closePath()
   fill(water?'#a2dfe7':field?'#c1de98':'#f7ead8')
   stroke(water?'#77c3d2':field?'#a1c579':'#decfb8',1.1)
   if(!name||z<.42&&name!=='图书馆')continue
   const ps=points.map(xy),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1])
   const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
   if(labels.every(([,u,v])=>Math.abs(u-x)>75||Math.abs(v-y)>21))labels.push([name,x,y,water?'#25738b':'#52665a'])
  }
  ctx.beginPath()
  for(const [a,b] of lines){ctx.moveTo(...xy(a));ctx.lineTo(...xy(b))}
  const road=Math.max(3,9*z)
  stroke('#c2d6bc',road+2);stroke('#fffef8',road)
  for(const l of labels)label(...l)
  if(track.length){
   path(track.map(pair));stroke('#fff',10);stroke('#16866b',6)
   ctx.setLineDash([1,15]);stroke('#c7ffe0',2);ctx.setLineDash([])
   const [x,y]=xy(pair(track.at(-1)))
   circle(x,y,9,'#ed7554','#fff',3)
   label('终点',x,y-23,'#9c452e')
  }
  if(pos){
   const [x,y]=xy(pair(pos))
   if(pos.accuracy>0&&Number.isFinite(pos.accuracy))circle(x,y,pos.accuracy*z,'#2488dd20','#2786de77',1)
   if(Number.isFinite(heading)){
    ctx.save();ctx.translate(x,y);ctx.rotate(heading*Math.PI/180)
    ctx.beginPath();ctx.moveTo(0,-31);ctx.lineTo(-12,-9);ctx.lineTo(12,-9);ctx.closePath()
    fill('#156ed1');stroke('#fff',2);ctx.restore()
   }
   circle(x,y,10,'#156ed1','#fff',3)
  }
  label('↑ 北',w-40,115,'#285549')
  if(preview)return
  const meters=[5,10,20,50,100,200,500].find(n=>n*z>=34)
  const length=meters*z
  ctx.beginPath();ctx.moveTo(20,160);ctx.lineTo(20,164);ctx.lineTo(20+length,164);ctx.lineTo(20+length,160)
  stroke('#fff',4);stroke('#285549',1.4);label(meters+' 米',20+length/2,151,'#285549')
 }
 return {state,redraw}
}
export function paintGPS(container,track,pos,heading){
 if(!maps.has(container))maps.set(container,init(container))
 const {state,redraw}=maps.get(container)
 state.track=Array.isArray(track)?track:[]
 state.pos=valid(pos)?pos:null
 state.heading=heading
 redraw()
}
