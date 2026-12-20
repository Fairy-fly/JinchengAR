const assert = require('node:assert/strict')
require('../../web/data/campus.js')
const {places,route,search}=globalThis.Campus
for(const p of places){
 assert.equal(search(p.name)[0].id,p.id,p.name)
 assert(p.x>0&&p.x<1&&p.y>0&&p.y<1)
 assert.equal(p.verified,false)
 for(const q of places){
  const {points,steps,meters,segments}=route(p.id,q.id)
  assert.equal(segments.reduce((total,s)=>total+s.meters,0),meters)
  for(const [index,s] of segments.entries()){
   assert.equal(s.index,index)
   assert.equal(s.from,points[index])
   assert.equal(s.to,points[index+1])
   assert(s.label&&s.key&&s.meters>0)
  }
  assert.equal(steps[0].index,0)
  assert.equal(steps.at(-1).index,points.length-1)
  assert.equal(steps.reduce((n,s)=>n+s.meters,0),meters)
  assert(steps.every((s,i)=>s.meters>=0&&(!i||steps[i-1].index<s.index)))
 }
}
for(const [q,id] of Object.entries({'大门':0,'新校门':1,'小门':1,'老校门':0,'东门':2,'南门':1,'仁爱大楼南门':4,'顺丰':22,'饭卡丢了':12,'补办校园卡':12,'花园食堂':36,'五食堂':38,'59广场':19,'Ａ３０１':3,'b 205':4,'C-401':5,'ｘ３０５':7,'z203':8,'D教302':9,'东区5栋':56,'西园5号楼':77}))assert.equal(search(q)[0].id,id,q)
assert.equal(search('1栋').length,2)
assert.equal(search('5栋').length,2)
assert.equal(search('X305')[0].room,'X305')
for(const q of ['东北门','东园13栋','95广场','八食堂','E405','未知地点','111栋'])assert.deepEqual(search(q),[])
console.log('Passed',places.length,'places,',places.length**2,'routes')
const fixed=require('./cases.cjs')
const queries=Object.keys(fixed)
assert(queries.length>=100)
for(const [q,expected] of Object.entries(fixed)){
 const ids=search(q).map(p=>p.id)
 assert.deepEqual(Array.isArray(expected)?ids:ids[0],expected,q)
}
assert.match(search('Ｄ０１２室')[0].location,/D012 · 双号/)
assert.match(search('ｘ３０５')[0].location,/X305 · 单号/)
const pilot=route(0,17)
for(const s of pilot.segments){
 const [x,y]=s.from.map((v,i)=>(v+s.to[i])/2)
 for(const r of [pilot,undefined]){
  const nearest=Campus.nearestSegment(x,y,r)
  assert.equal(nearest.key,s.key)
  assert(nearest.distance<1e-6)
 }
 for(const alternative of [route(0,17,[s.key]),route(17,0,new Set([s.key]))]){
  assert(alternative.meters>pilot.meters)
  assert(!alternative.segments.some(item=>item.key===s.key))
 }
}
const first=pilot.segments[0].key
const second=route(0,17,[first]).segments[0].key
assert.equal(route(0,17,[first,second]),null)
assert.equal(route(17,0,[first,second]),null)
assert.deepEqual(route(0,17),pilot)
assert.deepEqual(route(7,9).segments,[])
assert.equal(Campus.nearestSegment(.5,.5,route(7,9)),null)
assert.equal(route(-1,1),null)
const samples=[]
for(let round=0;round<20;round++)for(const q of queries){
 const start=performance.now()
 search(q)
 samples.push(performance.now()-start)
}
samples.sort((a,b)=>a-b)
const p95=samples[Math.floor(.95*samples.length)]
console.log(queries.length,'fixed queries,',samples.length,'samples, Node',process.version,process.platform,process.arch,'P95',p95.toFixed(4),'ms')
assert(p95<200)
