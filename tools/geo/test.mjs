import assert from 'node:assert/strict'
import {outdoor,targets} from '../../web/data/outdoor.js'
const base={lat:30.7308921,lng:103.9463018,accuracy:10}
const distance=(p,q)=>Math.hypot((p.lat-q.lat)*111200,(p.lng-q.lng)*95700)
const goals=targets.map(id=>outdoor(base,id).at(-1))
for(const start of goals)for(const [i,id] of targets.entries()){
 const route=outdoor(start,id)
 assert.ok(route?.length)
 assert.ok(distance(start,route[0])<.05)
 assert.ok(distance(goals[i],route.at(-1))<.05)
 assert.ok(route.every((p,j)=>p.accuracy===15&&(!j||distance(route[j-1],p)<=25)))
}
assert.equal(outdoor(base,0),null)
for(const p of [null,{},{lat:0,lng:0},{...base,accuracy:21},{...base,lng:NaN},
 {lat:30.7301,lng:103.94565}, // Inside library, too far from a mapped path
 {lat:30.73137,lng:103.94624} // Isolated bridge on 桃李湖
])assert.equal(outdoor(p,17),null)
assert.deepEqual(outdoor(base,12),outdoor(base,10))
assert.ok(distance(outdoor(base,17).at(-1),{lat:30.730488,lng:103.9450657})<1)
console.log(targets.length**2,'goal pairs passed, including library. Rejected disconnected and distant origins.')
