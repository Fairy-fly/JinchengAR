// Coordinates traced on the 1000 x 720 illustration. Each row is a path.
// A shared vertex is a junction. No edges have been surveyed.
const lines=[
 '716,641 720,564 720,522 720,480 797,480 848,493',
 '720,564 660,559 592,563 536,548 464,523 422,491 348,443 323,425 300,410 278,393 253,374 228,356 187,325',
 '720,522 675,493 630,452 564,395 523,363 466,321 412,279 386,255 360,230 310,190',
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
const nodes=[],edges=[]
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
  edges[a].push([b,d]);edges[b].push([a,d])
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
const clean=q=>String(q??'').normalize('NFKC').toUpperCase().replace(/[\s·.\-]/g,'').replace(/幢/g,'栋')
const terms=places.map(p=>[p.name,...p.aliases,p.category].map(clean))
function search(q){
 let s=clean(q)
 if(!s)return places.slice()
 const room=s.match(/^([ABCXZD])(?:教)?(\d{3,4})$/)
 if(room){
  const p=places[{A:3,B:4,C:5,X:7,Z:8,D:9}[room[1]]],num=room[2]
  return [{...p,room:room[1]+num,location:room[1]+num+' · '+(+num%2?'单号':'双号')+'，请按楼内导视核对教室。'+p.location}]
 }
 const dorm=s.match(/^([东西])?[园区]?(?:宿舍)?(\d+)(?:号楼|栋|号宿舍)$/)
 if(dorm)return places.filter(p=>p.category==='宿舍'&&p.name.slice(2)===dorm[2]+'栋'&&(!dorm[1]||p.name[0]===dorm[1]))
 if(s==='南门')return [places[1]]
 return places.map((p,id)=>({p,score:Math.min(...terms[id].map((term,i)=>term===s?(i?1:0):term.startsWith(s)?2:term.includes(s)?3:4))})).filter(r=>r.score<4).sort((a,b)=>a.score-b.score).map(r=>r.p)
}
function route(fromId,toId){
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
  for(const [v,d] of edges[u])if(cost[u]+d<cost[v]){cost[v]=cost[u]+d;prev[v]=u}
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
  if(!index)text=meters?'从'+a.name+'出发':'已在同一区域，请核对标志'
  else if(index===points.length-1)text='到达'+b.name+'附近'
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
 return {points,meters,minutes,steps,verified:false}
}
globalThis.Campus={places,search,route,roads}
})()
