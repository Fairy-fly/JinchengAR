const $=s=>document.querySelector(s),view=$('#view'),plane=$('#terrain')
let x=0,y=0,w=0,selected=null,from=null,route=null,step=-1,frame=0,animate=0,preview=null
const points=new Map(),places=Campus.places
const desktop=()=>innerWidth>=850
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const dims=()=>({left:desktop()?425:0,width:innerWidth-(desktop()?425:0),height:innerHeight-(desktop()?65:$('section').offsetHeight+36)-90})
function paint(){
 const {left,width,height}=dims()
 x=clamp(x,left-w+60,innerWidth-60);y=clamp(y,140-.72*w,90+height-50)
 plane.style.width=w+'px';plane.style.transform=`translate3d(${x}px,${y}px,0)`
 cancelAnimationFrame(frame);frame=requestAnimationFrame(pins)
}
function pins(){
 const list=[],bounds=[],{left,height}=dims()
 const tools=$('aside').getBoundingClientRect(),avatar=$('#sprite').getBoundingClientRect()
 const add=(p,kind='')=>{
  if(!p)return
  const a=x+p.x*w,b=y+p.y*w*.72,label=p.name.replace('锦城物流服务中心','物流中心').replace('大楼 · ',' · '),r=label.length*7+13
  if(a<left-20||a>innerWidth+20||b<70||b>height+135)return
  // Labels outside the viewport or under floating controls are not usable.
  if(b<128||b>height+95)return
  let lo=left+r,hi=innerWidth-r
  for(const o of [tools,avatar]){
   if(!o.width||b<o.top||b-46>o.bottom)continue
   if(o.left<innerWidth/2)lo=Math.max(lo,o.right+r+4)
   else hi=Math.min(hi,o.left-r-4)
  }
  const center=clamp(a,lo,hi),offset=center-a
  if(lo>hi||Math.abs(offset)>(kind?r-12:0))return
  // Destination has priority when both places share a building.
  if(bounds.some(([u,v,l])=>Math.abs(center-u)<r+l&&Math.abs(b-v)<42))return
  bounds.push([center,b,r])
  list.push(`<button class="pin ${kind}" style="--tip:${-offset}px;left:calc(${100*p.x}% + ${offset}px);top:${100*p.y}%" data-go="pick" data-id="${p.id}">${label}</button>`)
 }
 add(selected,'chosen')
 if(from&&route&&from.id!==selected?.id)add(from,'start')
 for(const id of [17,0,3,6,1,29,19,41,21,27,11,10,18,30,5,23,40,4,34,26,49,51,50,...(w>1150?places.filter(p=>p.parentId==null).map(p=>p.id):[])])
  if(id!==selected?.id&&(!route||id!==from?.id))add(places[id])
 const html=list.join('')
 if($('#pins').innerHTML!==html)$('#pins').innerHTML=html
}
function draw(){
 const pt=p=>[p[0]*1000,p[1]*720].join(',')
 const line=(a,c,r)=>`<polyline points="${a.map(pt).join(' ')}" stroke="${c}" stroke-width="${r}" fill="none" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`
 let h=''
 if(route){
  const a=route.points
  h=line(a,'#fffef4',10)+line(a,'#007c69',6)
  if(step>=0){
   const i=route.steps[step].index,[u,v]=a[i]
   if(i)h+=line(a.slice(0,i+1),'#dd7d45',5)
   h+=`<circle cx="${u*1000}" cy="${v*720}" r="7" fill="#f58645" stroke="#fff" stroke-width="3"/>`
  }
 }
 if(preview){
  const a=[preview.from,preview.to]
  h+=line(a,'#fffbeb',13)+line(a,'#be3124',7).replace('<polyline','<polyline stroke-dasharray="10 7"')
 }
 $('#trace').innerHTML=h
}
export function focus(p=null,origin=null,path=null,index=-1,overview=false,block=null){
 preview=block
 selected=p;from=origin;route=path;step=index
 draw()
 const {left,width,height}=dims()
 let u=.5,v=.51,z=overview?Math.min(width*1.04,height/.73):Math.min(1800,Math.max(775,width*1.47))
 if(p){u=p.x;v=p.y;z=Math.max(z,1250)}
 if(path){
  const a=block?[block.from,block.to]:index<0?path.points:path.points.slice(path.steps[index].index,(path.steps[index+1]?.index??path.points.length)+1)
  // A doorway and its building centre can be some distance apart.
  const fit=a.slice()
  if(!block){
   if(origin&&index<=0)fit.push([origin.x,origin.y])
   if(p&&(index<0||index>=path.steps.length-2))fit.push([p.x,p.y])
  }
  const xs=fit.map(t=>t[0]),ys=fit.map(t=>t[1]),range=b=>Math.max(...b)-Math.min(...b)
  u=Math.min(...xs)+range(xs)/2;v=Math.min(...ys)+range(ys)/2
  z=Math.min(index<0?1340:1880,Math.max(85,width-(desktop()?180:208))/(range(xs)+.008),Math.max(95,height-124)/(.72*range(ys)+.008))
 }
 if(!p&&!overview){u=.59;v=.63}
 z=Math.max(z,240)
 const ox=x,oy=y,ow=w,tx=left+width/2-u*z,ty=104+height*.5-v*z*.72,start=performance.now()
 cancelAnimationFrame(animate)
 function tick(t){
  const k=!ow||document.body.classList.contains('still')?1:1-Math.pow(1-clamp((t-start)/420,0,1),3)
  x=ox+(tx-ox)*k;y=oy+(ty-oy)*k;w=ow+(z-ow)*k;paint()
  if(k<1)animate=requestAnimationFrame(tick)
 }
 tick(start)
}
export function zoom(f,a=innerWidth/2,b=innerHeight*.43){
 if(!w)return
 cancelAnimationFrame(animate)
 f=clamp(w*f,260,3950)/w;x=a-(a-x)*f;y=b-(b-y)*f;w*=f;paint()
}
view.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)}
const span=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0}
view.onpointerdown=e=>{
 if(e.target.closest('button')||$('main').classList.contains('camera'))return
 cancelAnimationFrame(animate);view.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
}
view.onpointermove=e=>{
 const old=points.get(e.pointerId)
 if(!old)return
 const s=span();points.set(e.pointerId,e)
 if(s>5){const [a,b]=points.values();zoom(span()/s,(a.x+b.x)/2,(a.y+b.y)/2)}
 else{x+=e.x-old.x;y+=e.y-old.y;paint()}
}
view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>points.delete(e.pointerId)
new ResizeObserver(()=>document.documentElement.style.setProperty('--panel',($('section').offsetHeight+20)+'px')).observe($('section'))
window.addEventListener('resize',()=>focus(selected,from,route,step,false,preview))
