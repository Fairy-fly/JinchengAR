import assert from 'node:assert/strict'
import {tracker,check} from '../web/geo.js'
const point=(x,y,t=0,a=5)=>({lat:y/111195,lng:x/111195,time:t*1000,accuracy:a})
const path=[point(0,0),point(0,80),point(80,80)]
assert(check(path))
const session=tracker(path)
const straight=session.update(point(0,40))
assert.equal(straight.turn,'右转')
assert(Math.abs(straight.remaining-120)<.01)
assert(Math.abs(straight.bearing)<.01)
assert.equal(session.update(point(0,41,1)).progress,straight.progress)
assert(session.update(point(100,42,2)).pause)
assert(!session.update(point(0,42,3)).pause)
assert(session.update(point(0,40,4,35)).pause)
assert(session.update(point(0,78,20)).uncertain)
assert(Math.abs(session.update(point(9,80,24)).bearing-90)<.01)
assert(session.update(point(80,80,55)).arriving)
const skew=tracker(path)
assert(!skew.update(point(22,0,0)).reroute)
assert(!skew.update(point(21,0,1)).reroute)
assert(!skew.update(point(20,0,3)).reroute)
assert(skew.update(point(22,0,5)).reroute)
assert(!skew.update(point(4,0,8)).reroute)
assert(!skew.update(point(22,0,10)).reroute)
const loop=tracker([point(0,0),point(0,70),point(7,70),point(7,0)])
assert.match(loop.update(point(3,30)).pause,/区分/)
assert.equal(tracker(path.slice().reverse()).update(point(30,80)).turn,'左转')
assert(!check([point(0,0),point(100,0)]))
assert(tracker([point(0,0)]).update(point(0,0)).arriving)
console.log('Position replay passed: projection, drift, jump, turn, arrival, parallel paths, deviation timer, reversal')

// Run the actual public guide API against a deterministic animation clock.
import {createSpirit} from '../web/characters/index.js'
const inert={addEventListener(){},removeEventListener(){}}
let callback,now=0,angle=0
globalThis.requestAnimationFrame=fn=>{callback=fn;return 1}
globalThis.cancelAnimationFrame=()=>{callback=null}
globalThis.matchMedia=()=>({...inert,matches:false})
globalThis.IntersectionObserver=class{observe(){}disconnect(){}}
globalThis.Image=class{complete=true;naturalWidth=384}
const ctx=new Proxy({rotate(x){angle=x}}, {get:(o,k)=>o[k]||(()=>{})})
const canvas={...inert,dataset:{},style:{},setAttribute(){},remove(){},getContext:()=>ctx}
globalThis.document={...inert,createElement:()=>canvas}
function run(n){
 for(let j=0;j<n;j++){
  const fn=callback;callback=null
  fn(now+=1000/60)
  assert(Number.isFinite(angle))
 }
}
for(let i=0;i<6;i++){
 const spirit=createSpirit({append(){}},i)
 spirit.play('lead');run(85)
 assert.equal(canvas.dataset.action,'walk')
 spirit.play('bankLeft');run(30)
 assert(angle<-.10)
 spirit.play('bankRight');run(1)
 assert(angle<-.06,'heading must not flip instantaneously')
 run(29);assert(angle>.10)
 spirit.play('wait');run(48)
 assert.equal(canvas.dataset.action,'wait')
 assert(Math.abs(angle)<.025)
 spirit.play('check');run(45)
 assert.equal(canvas.dataset.action,'lookBack')
 spirit.play('brisk');run(112)
 assert.equal(canvas.dataset.action,'brisk')
 spirit.play('idle');run(110)
 assert.equal(canvas.dataset.action,'idle')
 spirit.setStill(true);spirit.play('bankLeft');run(1)
 assert.equal(canvas.dataset.action,'idle')
 assert.equal(Number(canvas.dataset.frame),1)
 spirit.destroy()
}
console.log('Six guides passed turn reversal, banking, hold, glance, resume and reduced motion')

const guide=createSpirit({append(){}},0)
guide.setTravelMode('walk')
for(let i=0;i<6;i++){
 guide.setCharacter(i)
 guide.play('lead');run(82)
 assert.equal(canvas.dataset.travelMode,'walk')
 const frames=new Set()
 for(let k=0;k<103;k++){
  run(1)
  frames.add(-Number(canvas.dataset.frame))
  assert.equal(+canvas.dataset.ground,1)
 }
 const base=i?14:54
 assert.equal(frames.size,16)
 assert([...frames].every(n=>n>=base&&n<base+16))
 guide.play('lead');guide.setTravelMode('fly')
 let ground=1
 for(let k=0;k<50;k++){
  run(1)
  const current=+canvas.dataset.ground
  assert(current<=ground&&ground-current<.08)
  ground=current
 }
 assert.equal(ground,0)
 guide.setTravelMode('walk');run(17)
 const partial=+canvas.dataset.ground
 assert(partial>0&&partial<1)
 guide.setTravelMode('fly');run(1)
 assert(Math.abs(+canvas.dataset.ground-partial)<.08)
 guide.setTravelMode('walk');run(56)
 assert.equal(+canvas.dataset.ground,1)
 guide.play('wait');run(40)
 assert.equal(canvas.dataset.action,'wait')
}
guide.destroy()
console.log('Walk cycles, neutral foot transitions, mid-landing reversals and selection across six guides passed')

const spring=createSpirit({append(){}},0)
spring.setTravelMode('walk')
const data=canvas.dataset
let previous=0,stationary=0,looking=false,resumed=false
for(let k=0;k<720;k++){
 if(k%48===0)spring.play('lead')
 run(1)
 const delta=+data.walkCycles-previous
 assert(delta>=0&&delta<.025)
 assert(+data.stridePhase>=0&&+data.stridePhase<1)
 if(data.glancing==='1' && data.action==='lookBack'){
  if(looking){assert.equal(delta,0);stationary++}
  looking=true
 }
 if(looking&&delta>0&&data.glancing==='0')resumed=true
 previous=+data.walkCycles
}
assert(stationary>45&&resumed)
for(let k=0;k<1000&&data.action!=='lookBack';k++){
 if(k%48===0)spring.play('lead')
 run(1)
}
assert.equal(data.glancing,'1')
spring.play('bankRight');run(32)
assert.equal(data.glancing,'0')
assert.equal(data.action,'walk')
spring.play('wait');run(60)
const stopped=data.walkCycles
run(500)
assert.equal(data.walkCycles,stopped)
spring.destroy()
for(const mode of ['walk','fly']){
 const host=createSpirit({append(){}},0)
 host.setTravelMode(mode)
 host.play('lead');run(99)
 host.play('introduce')
 const poses=new Set()
 for(let i=0;i<330;i++){
  if(i%45===0)host.play('lead')
  run(1)
  if(data.expression==='introduce')poses.add(-Number(data.frame))
 }
 assert(poses.has(130)&&poses.size>=22,mode)
 assert.equal(data.introducing,'0')
 host.play('introduce')
 for(let i=0;i<240&&data.expression!=='introduce';i++)run(1)
 assert.equal(data.expression,'introduce')
 host.play('bankLeft');run(1)
 assert.equal(data.introducing,'0')
 assert.equal(data.expression,'')
 host.destroy()
}
console.log('Spring checked back, kept her feet planted, resumed and yielded to a turn')
for(const mode of ['walk','fly']){
 const g=createSpirit({append(){}},0)
 g.setTravelMode(mode)
 g.play('lead');run(110)
 g.setPace(0);g.play('skirt')
 const hemFrames=new Set()
 let fixed
 for(let i=0;i<350;i++){
  g.setPace(0);run(1)
  if(data.expression==='skirt'){
   fixed??=data.walkCycles
   assert.equal(data.walkCycles,fixed)
   assert.equal(+data.ground,1)
   hemFrames.add(-Number(data.frame))
  }
 }
 assert.equal(hemFrames.size,32)
 assert.equal(data.tidying,'0')
 assert.equal(data.walkCycles,fixed)
 for(const phase of [148,162]){
  g.play('skirt')
  for(let i=0;i<200&&+data.frame!==-phase;i++)run(1)
  assert.equal(+data.frame,-phase)
  g.setPace(1);g.play(phase===148?'lead':'bankRight');run(1)
  assert.equal(data.tidying,'0')
  run(95);assert.equal(data.action,'walk')
  g.setPace(0)
 }
 g.destroy()
}
console.log('Hem poses, planted feet and early/late interruptions passed')
for(const mode of ['walk','fly']){
 const g=createSpirit({append(){}},0)
 g.setTravelMode(mode)
 for(const [cue,first,count] of [['lake',175,24],['welcome',199,32]]){
  g.setPace(1);g.play('lead');run(105)
  g.setPace(0);g.play(cue)
  const poses=new Set()
  for(let k=0;k<420;k++){
   run(1)
   const n=-Number(data.frame)
   if(cue==='welcome'&&poses.size===count&&n>0)assert(n>=230,'unnecessary rear turn after arrival')
   if(n>=first&&n<first+count){poses.add(n);assert.equal(+data.ground,1)}
  }
  assert.equal(poses.size,count,cue)
  assert.equal(data.lakeside,'0')
  assert.equal(data.welcoming,'0')
  assert.equal(data.action,cue==='lake'?'wait':'idle')
 }
 g.play('lake')
 for(let k=0;k<200&&+data.frame!==-186;k++)run(1)
 assert.equal(+data.frame,-186)
 g.play('welcome')
 for(let k=0;k<220&&+data.frame!==-214;k++)run(1)
 assert.equal(+data.frame,-214)
 g.setPace(1);g.play('bankLeft');run(95)
 assert.equal(data.welcoming,'0')
 assert.equal(data.action,'walk')
 g.destroy()
}
console.log('Lakeside, arrival, handover and interruption passed')

const adaptive=createSpirit({append(){}},0)
adaptive.setTravelMode('walk')
adaptive.setPace(.45)
adaptive.play('lead');run(90)
function cyclesOver(frames){
 const before=+data.walkCycles
 run(frames)
 return +data.walkCycles-before
}
assert(Math.abs(cyclesOver(60)-.45*.95)<.01)
adaptive.setPace(1.55)
adaptive.play('lead')
const accelerating=cyclesOver(12)/.2
assert(accelerating>.45&&accelerating<1.2)
run(55)
adaptive.setPace(NaN)
assert(Math.abs(cyclesOver(60)-1.55*.95)<.01)
adaptive.setPace(0)
adaptive.play('check')
const finish=cyclesOver(60)
assert(finish>=0&&finish<.5)
assert.equal(data.action,'lookBack')
for(let i=0;i<4;i++){
 if(i===1)assert.equal(data.expression,'wave')
 adaptive.setPace(0)
 adaptive.play('lead')
 assert.equal(cyclesOver(48),0)
}
adaptive.setPace(1.4)
adaptive.play('lead')
const reactions=new Set()
for(let i=0;i<91;i++){run(1); reactions.add(data.expression)}
assert(reactions.has('nod'))
assert.equal(data.action,'walk')
assert(cyclesOver(60)>1.24)
adaptive.setPace(0)
run(22)
adaptive.setPace(.8)
adaptive.play('lead')
run(70)
assert(Math.abs(cyclesOver(60)-.8*.95)<.02)
adaptive.destroy()
console.log('Adaptive gait passed speed ramp, support stop, stationary heartbeat and interrupted wait')
