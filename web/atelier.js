// Share the app's real animation clock, hit testing and frame cache.
window.mountAtelier=function(host,createSpirit,start,faces,leave,still=false){
 const profiles=[
  ['春知意','海棠','桃粉卷发与金边花瓣裙','#9a464f','#f3d2c5'],
  ['夏日花涧','荷叶','荷叶帽与掌心莲灯','#396749','#cfdfb8'],
  ['秋叶漫舞','红枫','枫叶发冠与琥珀裙摆','#974d2b','#efce9f'],
  ['冬雪灵','初雪','冰蓝发饰与雪花袖口','#405f93','#c5dcf3'],
  ['时见','流光','银发与掌心时钟','#476573','#c9dadb'],
  ['星眠','夜星','紫色长发与掌心星光','#65538b','#d4c7eb']
 ]
 const button=(type,id,name)=>'<button type="button" data-'+type+'="'+id+'">'+name+'</button>'
 host.innerHTML='<div class="at-top"><div><small>锦城引路　/　花灵近影</small><h2></h2></div>'+
  (leave?button('exit',1,'返回'):'<span class="at-counter"></span>')+'</div>'+
  '<div class="at-window"><div class="at-ring"></div><div class="at-body"></div><div class="at-tabs">'+
  ['面容','衣饰','全身','足部'].map((name,j)=>button('zoom',j,name)).join('')+'</div></div>'+
  '<div class="at-row">'+profiles.map(([name],j)=>button('actor',j,'<img alt="" src="'+faces[j]+'"><span>'+name+'</span>')).join('')+'</div>'+
  '<div class="at-actions">'+[['idle','注视'],['wave','招手'],['guide','指路'],['joy','回应'],['fly','飞行'],['lead','步行'],['check','回望']].map(a=>button('motion',...a)).join('')+'</div>'+
  '<div class="at-tip" aria-live="polite"></div>'
 const q=s=>host.querySelector(s),body=q('.at-body'),stage=q('.at-window')
 const guide=createSpirit(body,start,{detailScale:1.2})
 guide.setTravelMode('walk');guide.setStill(still)
 let i=start,z=0,action='idle'
 function mark(key,value){
  for(const el of host.querySelectorAll('[data-'+key+']'))el.setAttribute('aria-pressed',String(el.dataset[key]===String(value)))
 }
 function layout(){
  const w=stage.clientWidth,h=stage.clientHeight-53
  if(!w||h<=0)return
  const [ratio,focus]=[[2.08,.291],[1.73,.479],[1,.5],[2.22,.754]][z]
  const height=Math.min(h*ratio,w*(z===0?1.94:z===1?1.72:z===3?2.15:1.34))
  body.style.height=height+'px'
  body.style.width=height*.75+'px'
  body.style.top=(h*.5-height*focus)+'px'
 }
 function zoom(n){z=n;mark('zoom',z);layout()}
 function pose(value){
  action=value
  if(action==='fly')zoom(2)
  else if(action==='lead'||action==='check'){
   if(z!==3)zoom(2)
  }else if(z===3)zoom(0)
  else if(action==='guide'||action==='wave')zoom(1)
  guide.play(action);mark('motion',action)
 }
 function choose(id){
  i=id
  const [name,flower,desc,ink,tint]=profiles[i]
  host.style.setProperty('--at-ink',ink);host.style.setProperty('--at-tint',tint)
  q('h2').textContent=name
  if(q('.at-counter'))q('.at-counter').textContent='0'+(i+1)+' / 06'
  q('.at-tip').textContent=still||matchMedia('(prefers-reduced-motion:reduce)').matches?'已减少动态效果 · 可切换视角':desc+'　·　轻触或长按花灵'
  mark('actor',i);guide.setCharacter(i);pose(action)
 }
 const observer=new ResizeObserver(layout)
 const canvas=q('canvas')
 const changes=new MutationObserver(()=>{
  const actual=canvas.dataset.action
  if(['idle','wave','guide','joy','fly','lead','check'].includes(actual)){
   action=actual
   mark('motion',actual)
  }
 })
 changes.observe(canvas,{attributes:true,attributeFilter:['data-action']})
 observer.observe(stage)
 host.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.actor!==undefined)choose(+d.actor)
  if(d.zoom!==undefined){
   if(+d.zoom<2&&(action==='lead'||action==='check'))pose('idle')
   zoom(+d.zoom)
  }
  if(d.motion)pose(d.motion)
  if(d.exit)leave()
 }
 zoom(0);choose(start)
 return ()=>{changes.disconnect();observer.disconnect();host.onclick=null;guide.destroy();host.replaceChildren()}
}
