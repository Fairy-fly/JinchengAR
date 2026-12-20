const assert = require('node:assert/strict')
require('../../web/data/campus.js')
const {places,route,search}=globalThis.Campus
for(const p of places){
 assert.equal(search(p.name)[0].id,p.id,p.name)
 assert(p.x>0&&p.x<1&&p.y>0&&p.y<1)
 assert.equal(p.verified,false)
 for(const q of places){
  const {points,steps,meters}=route(p.id,q.id)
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
