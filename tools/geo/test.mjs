import assert from 'node:assert/strict'
import {outdoor,outdoorToPoint,targets} from '../../web/data/outdoor.js'
const base={lat:30.7308921,lng:103.9463018,accuracy:10}
const distance=(p,q)=>Math.hypot((p.lat-q.lat)*111200,(p.lng-q.lng)*95700)
const goals=targets.map(id=>outdoor(base,id).at(-1))
for(const start of goals)for(const [i,id] of targets.entries()){
 const route=outdoor(start,id)
 assert.ok(route?.length)
 assert.ok(distance(start,route[0])<.05)
 assert.ok(distance(goals[i],route.at(-1))<.05)
 assert.ok(route.every((p,j)=>p.accuracy===15&&(!j||distance(route[j-1],p)<=25)))
 const back=outdoorToPoint(route.at(-1),route[0])
 assert.ok(back?.length&&distance(back.at(-1),start)<.05)
 assert.ok(back.every((p,j)=>!j||distance(back[j-1],p)<=22.01))
}
assert.equal(new Set(goals.map(g=>JSON.stringify(g))).size,28)
assert.equal(targets.length,43)
const west=[73,97,78,79,82,83,87].map(id=>outdoor(base,id).at(-1))
assert.ok(west.every((p,i)=>!i||west[i-1].lat>p.lat))
assert.ok(outdoor(base,88).at(-1).lng<west.at(-1).lng)
for(const id of [74,75,76,77,80,81,84,85,86])assert.equal(outdoor(base,id),null)
assert.equal(outdoor(base,2),null)
for(const id of [0,1,29,30,31,96,97])assert.ok(outdoor(base,id)?.length)
for(const id of [34,35,36,37,38])assert.deepEqual(outdoor(base,id),outdoor(base,id<37?96:97))
const mid=outdoor(base,1)[2]
const away=outdoor(mid,0)
assert.ok(distance(outdoorToPoint(away.at(-1),away[0]).at(-1),mid)<.05)
for(const delta of [1,2,3,4]){
 const off={lat:mid.lat+delta/111200,lng:mid.lng}
 assert.ok(outdoor(off,17))
 assert.equal(outdoorToPoint(base,off),null)
}
for(const goal of [null,{}, {lat:0,lng:0},{...base,lng:NaN}])assert.equal(outdoorToPoint(base,goal),null)
for(const p of [null,{},{lat:0,lng:0},{...base,accuracy:21},{...base,lng:NaN},
 {lat:30.7301,lng:103.94565}, // Inside library, too far from a mapped path
 {lat:30.7268787,lng:103.9443985}, // Inside West 18, 19 m from the road
 {lat:30.72742,lng:103.9442349}, // Inside West 17, 19 m from the road
 {lat:30.73137,lng:103.94624} // Isolated bridge on 桃李湖
]){
 assert.equal(outdoor(p,17),null)
 assert.equal(outdoorToPoint(p,mid),null)
}
assert.deepEqual(outdoor(base,12),outdoor(base,10))
assert.ok(distance(outdoor(base,17).at(-1),{lat:30.730488,lng:103.9450657})<1)
console.log(targets.length**2,'goal pairs passed, including library. Rejected disconnected and distant origins.')
