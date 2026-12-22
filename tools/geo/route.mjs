// Goal points are on roads near buildings. They are not entrances.
const parents={7:6,8:6,9:6,12:10,14:3,15:3,16:5,34:96,35:96,36:96,37:97,38:97,91:10,92:10,93:10}
export const targets=Object.freeze([...Object.keys(goals),...Object.keys(parents)].map(Number).sort((a,b)=>a-b))
const delta=(a,b)=>[(a[0]-b[0])*111200,(a[1]-b[1])*95700]
const distance=(a,b)=>Math.hypot(...delta(a,b))
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function inside([y,x]){
 let ok=false
 for(let i=1;i<boundary.length;i++){
  const [v,u]=boundary[i-1],[t,s]=boundary[i]
  if((v>y)!==(t>y)&&x<(s-u)*(y-v)/(t-v)+u)ok=!ok
 }
 return ok
}
function snap(point){
 let found={d:Infinity}
 lines.forEach(([a,b],i)=>{
  const [x,y]=delta(point,a),[u,v]=delta(b,a)
  const t=Math.max(0,Math.min(1,(u*x+v*y)/(u*u+v*v)))
  const p=mix(a,b,t),d=distance(p,point)
  if(d<found.d)found={d,p,i,t}
 })
 return found
}
// Matching a nearby parallel road through a building or across a lake
// would silently put the walker on the wrong side. Do not invent a connector.
function obstructed(a,b){
 const side=([y,x],[v,u],[lat,lng])=>(v-y)*(lng-x)-(u-x)*(lat-y)
 function crosses(ring){
  for(let j=0,k=ring.length-1;j<ring.length;k=j++){
   const c=ring[k],d=ring[j]
   if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return true
  }
  return false
 }
 return crosses(boundary)||shapes.some(([kind,,ring])=>kind!=='field'&&crosses(ring))
}
// Split the two affected edges at their projections. Never join crossing roads.
function path(start,end){
 const vertices=[],edges=[],index=new Map()
 function vertex(p){
  const key=p.join(',')
  if(!index.has(key)){index.set(key,vertices.length);vertices.push(p);edges.push([])}
  return index.get(key)
 }
 const src=vertex(start.p),dst=vertex(end.p)
 lines.forEach(([a,b],i)=>{
  const chain=[a,...[start,end].filter(v=>v.i===i).sort((p,q)=>p.t-q.t).map(v=>v.p),b].map(vertex)
  for(let j=1;j<chain.length;j++){
   const u=chain[j-1],v=chain[j]
   edges[u].push(v);edges[v].push(u)
  }
 })
 const open=new Set([src]),cost=vertices.map(()=>Infinity),parent=[]
 cost[src]=0
 const score=i=>cost[i]+distance(vertices[i],vertices[dst])
 while(open.size){
  const u=[...open].reduce((i,j)=>score(i)<score(j)?i:j)
  if(u===dst){
   const list=[]
   for(let i=u;i!==undefined;i=parent[i])list.unshift(vertices[i])
   return list
  }
  open.delete(u)
  for(const v of edges[u]){
   const next=cost[u]+distance(vertices[u],vertices[v])
   if(next<cost[v]){parent[v]=u;cost[v]=next;open.add(v)}
  }
 }
 return null
}
export function outdoor(pos,destId){
 if(!targets.includes(destId))return null
 return routeTo(pos,goals[parents[destId]??destId],1)
}
// Only return to a saved road projection (track[0]), never a raw user fix.
export function outdoorToPoint(pos,goal){
 if(!goal||![goal.lat,goal.lng].every(Number.isFinite))return null
 return routeTo(pos,[goal.lat,goal.lng],.05)
}
function routeTo(pos,goal,tolerance){
 if(!pos||![pos.lat,pos.lng].every(Number.isFinite))return null
 if(pos.accuracy!==undefined&&(!Number.isFinite(pos.accuracy)||pos.accuracy>20||pos.accuracy<0))return null
 const p=[pos.lat,pos.lng]
 if(!inside(p)||!inside(goal))return null
 const start=snap(p),end=snap(goal)
 if(start.d>20||end.d>tolerance)return null
 if(start.d>.1&&obstructed(p,start.p))return null
 const route=path(start,end)
 if(!route)return null
 const output=[]
 function append([lat,lng]){output.push({lat,lng,accuracy:15})}
 append(route[0])
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],n=Math.ceil(distance(a,b)/22)
  for(let j=1;j<=n;j++)append(mix(a,b,j/n))
 }
 return output
}
