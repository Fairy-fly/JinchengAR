// Offline, directed outdoor routing. The caller verifies package provenance.
// No map fallback and no built-in survey records.
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9_.:-]{1,96}$/.test(s)
const text=s=>typeof s==='string'&&s.trim().length>0&&s.length<=180&&!/[<>\u0000-\u001f]/.test(s)
const number=n=>Number.isFinite(n)
const point=p=>p&&number(p.lat)&&Math.abs(p.lat)<=90&&number(p.lng)&&Math.abs(p.lng)<=180&&number(p.accuracy)&&p.accuracy>0&&p.accuracy<=20
const copy=p=>({lat:p.lat,lng:p.lng,accuracy:p.accuracy})
const distance=(a,b)=>111195*Math.hypot(a.lat-b.lat,(a.lng-b.lng)*Math.cos((a.lat+b.lat)*Math.PI/360))
const list=a=>Array.isArray(a)&&a.length>0
function check(ok,msg){if(!ok)throw new Error('核验路网 · '+msg)}
function instant(s){
 check(typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s)&&Number.isFinite(Date.parse(s))&&
  new Date(s).toISOString()===s.replace(/(\d\d)Z$/,(m,n)=>s.includes('.')?m:n+'.000Z'),'日期须为有效 UTC 时间')
 return Date.parse(s)
}
function audit(record){
 check(Array.isArray(record.reviewers)&&record.reviewers.every(id)&&new Set(record.reviewers.map(r=>r.toLowerCase())).size>=2,'缺少独立双人复核')
 check(list(record.evidence)&&record.evidence.every(id),'缺少凭据编号')
 const start=instant(record.reviewedAt),end=instant(record.expiresAt)
 check(start<end,'复核与到期时间错误')
 return {start,end,allowed:record.authorized===true&&record.revoked===false}
}
function minute(s){
 check(typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s),'通行时段格式错误')
 return +s.slice(0,2)*60 + +s.slice(3)
}
function policy(r,release){
 const auditInfo=audit(r)
 check(auditInfo.start<=release.start,'资料复核晚于发布复核')
 check(typeof r.night==='boolean'&&typeof r.stepFree==='boolean','缺少夜间或台阶信息')
 check(r.hours==='all'||list(r.hours),'缺少每日通行时段')
 const windows=r.hours==='all'?null:r.hours.map(w=>{
  check(Array.isArray(w)&&w.length===2,'时段缺少起止')
  const a=minute(w[0]),b=minute(w[1])
  check(a!==b,'起止时刻相同')
  return [a,b]
 })
 return (now,until,stepFree)=>{
  if(!auditInfo.allowed||auditInfo.start>now||Math.min(auditInfo.end,release.end)<=until||
   r.status!=='open'||r.access!=='public'||r.indoor!==false||r.level!==0||
   (stepFree&&!r.stepFree))return false
  // Continuous window, local campus clock UTC+8. No waiting for a gate to open.
  const t=(now/60000+480)%1440,d=(until-now)/60000
  if(!r.night&&(t<360||t+d>=1200))return false
  return !windows||windows.some(([a,b])=>(t-a+1440)%1440+d<(b-a+1440)%1440)
 }
}
export function verifiedNetwork(data,campus=null){
 // Campus callers supply the same bounds as the outdoor map. This is a coarse
 // coordinate sanity check, never a substitute for surveying the entrance.
 const inScope=p=>point(p)&&(!campus||(p.lat>=campus.south&&p.lat<=campus.north&&
  p.lng>=campus.west&&p.lng<=campus.east))
 check(data?.schema===1&&id(data.version)&&text(data.source),'格式、版本或来源错误')
 check(list(data.nodes)&&data.nodes.length<=5000&&list(data.edges)&&data.edges.length<=20000,'节点与道路数量错误')
 check(Array.isArray(data.withdrawn)&&data.withdrawn.every(id),'缺少停用清单')
 const pkg=JSON.parse(JSON.stringify(data))
 const release=audit(pkg),now=Date.now()
 check(release.allowed&&release.start<=now&&now<release.end,'未授权、已撤销或不在有效期')
 const withdrawn=new Set(pkg.withdrawn),ids=new Set(),nodes=new Map(),gateways=new Map()
 function register(r){
  check(id(r?.id)&&!ids.has(r.id),'节点或路段编号无效或重复')
  ids.add(r.id)
  return policy(r,release)
 }
 for(const n of pkg.nodes){
  const available=register(n)
  check(inScope(n)&&text(n.name)&&['junction','entrance'].includes(n.kind),'节点坐标超出校区范围或节点信息错误')
  const node={...n,available,out:[],degree:0}
  nodes.set(n.id,node)
  if(n.kind==='entrance'){
   check(Number.isSafeInteger(n.placeId)&&n.placeId>=0&&(!campus||campus.places[n.placeId]?.id===n.placeId)&&id(n.photo),'入口地点编号或来向照片编号无效')
   if(!gateways.has(n.placeId))gateways.set(n.placeId,[])
   gateways.get(n.placeId).push(node)
  }
 }
 check(gateways.size>=2,'需至少两个不同地点的入口')
 for(const e of pkg.edges){
  const available=register(e),a=nodes.get(e.from),b=nodes.get(e.to)
  check(a&&b&&a!==b,'路段端点缺失或重复')
  check(text(e.text)&&id(e.photo)&&['walk','ramp','steps','crossing'].includes(e.kind),'缺少行进提示、道路类型或来向照片')
  check(!(e.kind==='steps'&&e.stepFree),'楼梯不可标记为无台阶')
  check(Array.isArray(e.via)&&e.via.length<=200&&e.via.every(inScope),'折线坐标无效或超出校区范围')
  const geometry=[a,...e.via,b]
  let meters=0
  for(let i=1;i<geometry.length;i++){
   const d=distance(geometry[i-1],geometry[i])
   check(d>0&&d<=90,'采样点重复或间距过大')
   meters+=d
  }
  const cost=Math.round(meters*100)/100
  check(cost>0,'路段过短')
  a.out.push({id:e.id,available,to:b,cost,geometry,text:e.text,kind:e.kind,photo:e.photo})
  a.degree++;b.degree++
 }
 check([...nodes.values()].every(n=>n.degree>0),'存在孤立节点')
 function route(fromID,toID,{stepFree=false,blocked=[]}={}){
  const start=Date.now()
  if(start<release.start||start>=release.end||fromID===toID||!gateways.has(fromID)||!gateways.has(toID))return null
  if(typeof stepFree!=='boolean'||!(Array.isArray(blocked)||blocked instanceof Set))return null
  const stops=new Set([...withdrawn,...blocked])
  const open=new Set(),cost=new Map(),prev=new Map()
  const available=(r,end)=>!stops.has(r.id)&&r.available(start,end,stepFree)
  for(const n of gateways.get(fromID)){
   if(available(n,start)){cost.set(n,0);open.add(n)}
  }
  let goal
  while(open.size){
   let u
   for(const n of open)if(!u||cost.get(n)<cost.get(u))u=n
   open.delete(u)
   if(u.kind==='entrance'&&u.placeId===toID){goal=u;break}
   for(const e of u.out){
    const v=e.to
    // Never use another entrance as a through shortcut.
    if(v.kind==='entrance'&&v.placeId!==toID)continue
    const next=cost.get(u)+e.cost,end=start+Math.ceil(next*1000) // 1 m/s
    if(next>=(cost.get(v)??Infinity)||!available(e,end)||!available(v,end))continue
    cost.set(v,next);prev.set(v,{u,e});open.add(v)
   }
  }
  if(!goal)return null
  const path=[]
  let origin=goal
  while(prev.has(origin)){
   const {u,e}=prev.get(origin)
   path.push(e);origin=u
  }
  const points=[copy(origin)],steps=[],edgeIds=[]
  let elapsed=0
  for(const edge of path.reverse()){
   const warning=edge.kind==='crossing'?'过街前停步观察。':edge.kind==='steps'?'前方有台阶。':''
   edgeIds.push(edge.id)
   for(let i=1;i<edge.geometry.length;i++){
    const a=edge.geometry[i-1],b=edge.geometry[i],n=Math.ceil(distance(a,b)/22)
    for(let j=1;j<n;j++)points.push({lat:a.lat+(b.lat-a.lat)*j/n,lng:a.lng+(b.lng-a.lng)*j/n,accuracy:Math.max(a.accuracy,b.accuracy)})
    points.push(copy(b))
   }
   const before=Math.ceil(elapsed)
   elapsed+=edge.cost
   const elapsedSeconds=Math.ceil(elapsed)
   steps.push({kind:edge.kind,seconds:elapsedSeconds-before,elapsedSeconds,text:warning+edge.text,index:points.length-1,photo:edge.photo,edgeId:edge.id})
  }
  if(points.length>2500||cost.get(goal)>=7000)return null
  steps.push({kind:'entrance',seconds:0,elapsedSeconds:Math.ceil(elapsed),text:'请核对入口标志 · '+goal.name,index:points.length-1,photo:goal.photo,edgeId:null})
  return {points,steps,edgeIds,seconds:Math.ceil(elapsed),meters:Math.round(cost.get(goal)),minutes:Math.ceil(cost.get(goal)/60),entrance:goal.name,entranceId:goal.id}
 }
 return {route,version:pkg.version}
}
