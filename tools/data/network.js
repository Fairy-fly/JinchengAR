// Coordinates traced on the 1000 x 720 illustration. Each row is a path.
// A shared vertex is a junction. No edges have been surveyed.
const lines=[
 '716,641 720,564 720,522 720,480 797,480 848,493',
 '720,564 660,559 592,563 536,548 464,523 422,491 348,443 323,425 300,410 278,393 253,374 228,356 187,325',
 '720,522 675,493 630,452 564,395 523,363 466,321 412,279 386,255 360,230 310,190',
 '675,493 720,480',
 '630,452 713,391 759,351',
 '564,395 622,345 662,309',
 '523,363 564,331 588,313 613,292 622,285',
 '466,321 490,301 506,289 523,276 546,259 567,242 585,227 603,211 635,187',
 '412,279 429,263 449,245 470,228 487,214 508,198 530,183',
 '360,230 381,212 404,192 426,172 447,153',
 '310,190 355,157 403,122',
 '360,230 322,260 275,294 228,330 187,325',
 '412,279 380,305 358,322 328,345 306,368 285,393 260,422 226,450 178,494 133,532 90,565 59,593',
 '466,321 435,348 425,373 416,401 422,491',
 '523,363 516,400 466,440 416,401 367,366 328,345 275,294',
 '464,523 536,471 593,426',
 '592,563 626,542',
 '720,522 775,530',
 '716,641 628,644 540,644 481,644 415,644 361,644 279,644 222,656 157,656 108,656',
 '415,644 410,581 418,543 464,523',
 '418,543 379,557 333,599 279,644',
 '348,443 332,456 316,469 305,482 292,495 269,509 226,529 190,554 154,582 130,606 108,630 108,656',
 '90,565 92,601 108,630',
 '133,532 154,582',
 '178,494 226,529',
 '269,509 315,547 333,599',
 '59,510 115,534 133,532',
 '190,554 209,572 231,590 254,610 279,644',
 '367,366 336,395 300,410',
 '187,325 173,394 226,450'
]
const roads=lines.map(line=>line.split(' ').map(pair=>pair.split(',').map((n,i)=>n/(i?720:1000))))
const nodes=[],edges=[],links=[]
const pointKey=([x,y])=>Math.round(x*1000)+','+Math.round(y*720)
const edgeKey=(a,b)=>[pointKey(a),pointKey(b)].sort().join('|')
function node(xy){
 let i=nodes.findIndex(n=>n[0]===xy[0]&&n[1]===xy[1])
 if(i<0){i=nodes.push(xy)-1;edges.push([])}
 return i
}
function distance(a,b){return Math.hypot((a[0]-b[0])*1000,(a[1]-b[1])*720)*1.65}
for(const line of roads){
 const ids=line.map(node)
 ids.slice(1).forEach((b,i)=>{
  const a=ids[i],d=distance(nodes[a],nodes[b])
  const key=edgeKey(nodes[a],nodes[b])
  edges[a].push([b,d,key]);edges[b].push([a,d,key])
  links.push({key,index:links.length,from:nodes[a],to:nodes[b],meters:Math.round(d)})
 })
}
// Public approach points keep routes off the water and out of dorm interiors.
const access={
 0:[716,641],1:[415,644],3:[516,400],4:[536,471],5:[592,563],6:[720,564],10:[660,559],11:[464,523],17:[720,480],18:[622,345],19:[523,363],20:[713,391],21:[848,493],23:[416,401],27:[410,581],29:[269,509],31:[315,547],34:[418,543],39:[540,644],49:[466,440],50:[660,559],51:[775,530],52:[260,422],53:[305,482],54:[292,495],55:[416,401],56:[348,443],57:[323,425],58:[306,368],59:[278,393],60:[435,348],61:[358,322],62:[386,255],63:[228,356],64:[322,260],65:[360,230],66:[108,656],67:[92,601],68:[328,345],69:[231,590],70:[209,572],71:[190,554],72:[154,582],73:[564,331],74:[613,292],75:[588,313],76:[567,242],77:[585,227],78:[490,301],79:[429,263],80:[523,276],81:[508,198],82:[449,245],83:[412,279],84:[487,214],85:[470,228],86:[530,183],87:[381,212],88:[426,172],89:[635,187],90:[603,211],96:[418,543],97:[523,363]
}
function anchor(p){
 if(p.parentId!=null)return anchor(places[p.parentId])
 if(access[p.id])return node([access[p.id][0]/1000,access[p.id][1]/720])
 const xy=[p.x,p.y]
 return nodes.reduce((best,n,i)=>distance(n,xy)<distance(nodes[best],xy)?i:best,0)
}
const anchors=places.map(anchor)
// Use nearby diagram landmarks as hints only. They do not imply surveyed roads.
function landmark(pt){
 let best=Infinity,name=''
 for(const p of places){
  if(p.parentId!=null||['商店','办事'].includes(p.category))continue
  const d=distance(pt,[p.x,p.y])
  if(d<best){best=d;name=p.name}
 }
 return name
}
const labels=new Map()
for(const l of links){
 const [a,b]=[l.from,l.to].map(landmark)
 l.label=a===b?a+'附近':a+'与'+b+'之间'
 labels.set(l.key,l.label)
}
function nearestSegment(x,y,r){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null
 let result=null
 for(const segment of (r?r.segments:links)){
  const {from:a,to:b}=segment
  const dx=(b[0]-a[0])*1000,dy=(b[1]-a[1])*720
  const u=(x-a[0])*1000,v=(y-a[1])*720
  const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)))
  const d=Math.hypot(u-dx*t,v-dy*t)
  if(!result||d<result.distance)result={...segment,distance:d}
 }
 return result
}
const clean=q=>String(q??'').normalize('NFKC').toUpperCase().replace(/[\s·.\-]/g,'').replace(/幢/g,'栋')
const terms=places.map(p=>[p.name,...p.aliases,p.category].map(clean))
const numerals='零一二三四五六七八九'
const dormNumbers=new Map(Array.from({length:22},(_,i)=>{
 const n=i+1
 const name=n<10?numerals[n]:(n>=20?'二':'')+'十'+(n%10?numerals[n%10]:'')
 return [name,String(n)]
}))
// Preserve room numbers without changing legacy numeric IDs in saved lists.
const placeKey=p=>p.room||p.id
function savedPlace(key){
 if(Number.isInteger(key))return places[key]
 if(typeof key==='string'&&/^[ABCXZD]\d{3,4}$/.test(key))return search(key)[0]
}
function search(q){
 let s=clean(q)
 if(!s)return String(q??'').trim()?[]:places.slice()
 if(/^[ABCXZD]$/.test(s))s+='教'
 if(/^[0-9]+$/.test(s)&&s!=='59')return []
 if(/^(?:[东西][园区]?)?\d+(?:栋|号楼)宿舍$/.test(s))s=s.slice(0,-2)
 s=s.replace(/[一二三四五六七八九十]+(?=栋|号楼|号宿舍|号公寓)/,name=>dormNumbers.get(name)??name)
 const laundry=s.match(/^([东西])?[区园]?(?:宿舍)?(\d+)(?:栋|号楼)(?:洗衣房|洗衣点|洗衣|干洗店|干洗)$/)
 if(laundry){
  const [,side,n]=laundry
  if(n==='22'&&side!=='西')return [places[25]]
  if(n==='2'&&side==='西')return [places[24]]
  return []
 }
 if(s==='仁爱南门')return [places[4]]
 const meal=s.match(/^(?:学生|第)?([一二三四五六七1-7])食堂(?:([一二三123])楼)?$/)
 if(meal){
  const n=Number(meal[1])||numerals.indexOf(meal[1])
  const floor=Number(meal[2])||numerals.indexOf(meal[2])
  if(meal[2]&&![[],[1],[2],[3],[1],[2],[1,2],[1,2]][n].includes(floor))return []
  return [places[33+n]]
 }
 const room=s.match(/^([ABCXZD])(?:教)?(\d{3,4})(?:室|教室)?$/)
 if(room){
  const p=places[{A:3,B:4,C:5,X:7,Z:8,D:9}[room[1]]],num=room[2]
  return [{...p,room:room[1]+num,location:room[1]+num+' · '+(+num%2?'单号':'双号')+'，请按楼内导视核对教室。'+p.location}]
 }
 const dorm=s.match(/^([东西])?[园区]?(?:宿舍)?(\d+)(?:号楼|栋|号宿舍|号公寓)$/)
 if(dorm)return places.filter(p=>p.category==='宿舍'&&p.name.slice(2)===dorm[2]+'栋'&&(!dorm[1]||p.name[0]===dorm[1]))
 if(s==='南门')return [places[1]]
 if(s==='北门')return [places[0]]
 if(s==='库迪'||s==='库迪咖啡')return [places[46],places[14]]
 if(s==='一二三食堂'||s==='123食堂')return [96,34,35,36].map(i=>places[i])
 if(s==='四五食堂'||s==='45食堂')return [97,37,38].map(i=>places[i])
 if(s==='东区洗衣房')return [places[25],places[26]]
 if(s==='快递')return [places[21],places[22]]
 if(s==='自习')return [places[17],places[14],places[16]]
 if(s==='宿舍')return places.filter(p=>p.category==='宿舍')
 if(/^([A-Z]|[0-9])/.test(s)&&s.length<2)return []
 return places.map((p,id)=>({p,score:Math.min(...terms[id].map((term,i)=>term===s?(i?1:0):term.startsWith(s)?2:term.includes(s)&&(!/^\d/.test(s)||!/[0-9]/.test(term[term.indexOf(s)-1]))?3:4))})).filter(r=>r.score<4).sort((a,b)=>a.score-b.score).map(r=>r.p)
}
function route(fromId,toId,blocked=[]){
 const closed=blocked instanceof Set?blocked:new Set(Array.isArray(blocked)?blocked:[])
 if(!Number.isInteger(fromId)||!Number.isInteger(toId))return null
 const a=places[fromId],b=places[toId]
 if(!a||!b)return null
 const start=anchors[fromId],end=anchors[toId],cost=nodes.map(()=>Infinity),prev=[],seen=new Set()
 cost[start]=0
 for(;;){
  let u=-1
  cost.forEach((c,i)=>{if(!seen.has(i)&&c<(cost[u]??Infinity))u=i})
  if(u<0)return null
  if(u===end)break
  seen.add(u)
  for(const [v,d,key] of edges[u])if(!closed.has(key)&&cost[u]+d<cost[v]){cost[v]=cost[u]+d;prev[v]=u}
 }
 const path=[end]
 while(path[0]!==start)path.unshift(prev[path[0]])
 const points=path.map(i=>nodes[i])
 if(points.length===1)points.push(points[0])
 const meters=Math.round(cost[end]),minutes=Math.ceil(meters/75)
 const heading=(p,q)=>Math.atan2((q[1]-p[1])*720,(q[0]-p[0])*1000)
 const steps=[]
 points.forEach((pt,index)=>{
  let text
  if(!index)text=meters?'从'+a.name+'出发':'示意图未区分这两处入口，请核对标志'
  else if(index===points.length-1)text=meters?'到达'+b.name+'附近':'请核对'+b.name+'的现场标志'
  else{
   const diff=heading(pt,points[index+1])-heading(points[index-1],pt)
   if(Math.abs(Math.sin(diff/2))<.27){
    if(pt[0]===.72&&pt[1]===.725)text='从苹果湖与桃李湖之间直行'
    else if(pt[0]===.72&&pt[1]===564/720)text='经过和平大楼与四维大楼之间'
    else return
   }else
   text=Math.sin(diff)>0?'在路口右转':'在路口左转'
  }
  if(steps.length)steps[steps.length-1].meters=Math.round(cost[path[index]??end])-Math.round(cost[path[steps[steps.length-1].index]])
  steps.push({index,text,meters:0})
 })
 const segments=path.slice(1).map((v,index)=>{
  const from=points[index],to=points[index+1],key=edgeKey(from,to)
  const meters=Math.round(cost[v])-Math.round(cost[path[index]])
  return {key,index,meters,from,to,label:labels.get(key)}
 })
 return {points,meters,minutes,steps,segments,verified:false}
}
globalThis.Campus={places,search,route,roads,nearestSegment,placeKey,savedPlace}
})()
