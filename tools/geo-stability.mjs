import assert from 'node:assert/strict'
import {tracker} from '../web/geo.js'
const point=(x,y,t,accuracy=5)=>({lat:y/111195,lng:x/111195,time:t*1000,accuracy})
const route=[point(0,0),point(0,80),point(80,80)]
// Rotating briefly on the corner should not flash the next cue.
const walk=tracker(route)
assert.equal(walk.update(point(0,79.8,0)).turn,'右转')
assert.equal(walk.update(point(.5,80,1)).turn,'右转')
assert.equal(walk.update(point(2,80,2)).turn,'')
assert(!walk.update(point(74,80,38)).arriving)
assert(walk.update(point(75.5,80,39)).arriving)
// A delayed fix cannot advance the wrong-way timer or rewind its clock.
const wrong=tracker(route)
for(const t of [0,2,1,2])assert(!wrong.update(point(20,30,t)).reroute)
assert(wrong.update(point(20,30,5)).reroute)
for(const t of [6,7,8,9,10,11,12])assert(!wrong.update(point(20,30,t)).reroute)
assert(wrong.update(point(20,30,13)).reroute)
assert(!wrong.update(point(0,30,14)).pause)
// After a real outage reacquire the return side of a long switchback,
// without jumping there while the previous position is still recent.
const bend=tracker([point(0,0),point(0,150),point(18,150),point(18,0)])
bend.update(point(0,20,0))
assert(bend.update(point(18,20,1)).pause)
assert(bend.update(point(18,20,175)).progress>290)
const gap=tracker(route)
gap.update(point(0,20,0))
assert(gap.update(point(80,80,16)).pause)
console.log('Corner jitter, arrival deadband, stale fixes, reroute cooldown and gap recovery passed')
