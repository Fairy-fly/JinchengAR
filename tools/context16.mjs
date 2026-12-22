import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {vector} from '../web/geo.js'
import {lines,shapes} from '../web/data/outdoor.js'

const src=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
const actions=[]
const state={vector,step:0,spirit:{},play:a=>actions.push(a),cfg:{},low:false,dialog:{},document:{},inspected:null,
 marker:{moving:true,pace:1.2},start:{name:'起点'},place:{name:'终点'},Date:{now:()=>state.pos.time}}
vm.runInNewContext(src.slice(src.indexOf('function scenery('),src.indexOf('const outdoorReady=')),state)
const campus=state.scenery(lines,shapes)
assert.ok(campus.junctions.length>0)
assert.ok(campus.sights.length>=10)
// Find a straight stretch on the bundled campus network with a landmark ahead.
function sample(water=false){
 for(const [a,b] of lines){
  const from={lat:a[0],lng:a[1]},to={lat:b[0],lng:b[1]}
  const {distance,bearing}=vector(from,to)
  for(let i=12;i<distance;i++){
   const point=s=>({lat:a[0]+(b[0]-a[0])*(i+s-9)/distance,lng:a[1]+(b[1]-a[1])*(i+s-9)/distance})
   if(campus.junctions.some(j=>vector(point(9),j).distance<31))continue
   const at=s=>state.nearbySight({...point(s),accuracy:5},bearing,campus.sights)
   const name=at(9)
   if(name&&name.endsWith('湖')===water&&at(8)===name&&at(7)===name)return {point,name,bearing}
  }
 }
 throw Error('No observable landmarks')
}
const {point,name,bearing}=sample()
state.campus=campus
vm.runInNewContext('surroundings=campus',state)
function pass(t,accuracy=5,distance=98,clear=true){
 for(let s=0;s<=9;s++){
  state.pos={...point(s),time:(t+s)*1000,accuracy}
  state.guidance={bearing,distance,remaining:150,progress:s}
  state.noticeScenery(clear)
 }
}
pass(0,11)
pass(20,4,29)
pass(40,4,75,false)
state.dialog.open=true;pass(60);state.dialog.open=false
state.cfg.still=true;pass(80);state.cfg.still=false
campus.junctions.push(point(6));pass(100);campus.junctions.pop()
state.place.name=name;pass(120);state.place.name='终点'
assert.deepEqual(actions,[])
pass(140)
assert.deepEqual(actions,['introduce'])
vm.runInNewContext('greeted.clear()',state)
pass(180)
assert.equal(actions.length,1)
pass(240);pass(370)
assert.deepEqual(actions,['introduce','introduce'])
console.log('context16 OK',name)
function stop(t,rest,speed=0,accuracy=4){
 state.pos={...point(6),time:t*1000,accuracy,speed}
 state.marker.rest=rest
 state.noticeScenery(true)
}
state.marker={moving:false,walked:9}
stop(312,17) // still cooling down
stop(460,9)
stop(466,16,.5)
stop(467,17,0,8)
stop(468,18,NaN)
stop(474,24)
assert.equal(actions.length,2)
stop(490,16)
stop(491,17)
stop(590,18)
assert.deepEqual(actions,['introduce','introduce','skirt'])
console.log('One hem gesture after walking, shared cooldown and safety gates passed')
const lake=sample(true)
state.marker={moving:true,pace:1}
for(let s=0;s<10;s++){
 state.pos={...lake.point(s),time:(700+s)*1000,accuracy:5}
 state.guidance={bearing:lake.bearing,distance:70,remaining:90,progress:s}
 state.noticeScenery(true)
}
assert.deepEqual(actions,['introduce','introduce','skirt','lake'])
assert.notEqual(state.nearbySight(state.pos,lake.bearing+180,campus.sights),lake.name)
console.log('Right bank and reversed direction passed',lake.name)

{
 let ms=0
 const seen=[],home={Date:{now:()=>ms},resumeGPS:false,locating:false,silence(){},stopCamera(){},stopGps(){},draw(){},
  $:()=>null,mode:'home',live:false,document:{},dialog:{},cfg:{who:0},low:false,spirit:{},play:x=>seen.push(x)}
 for(const [start,end] of [['let awayAt=',"document.addEventListener('visibilitychange'"],['function arrivalGesture','function advance('],['function campusLight','window.campusLight=']]){
  const index=src.indexOf(start)
  vm.runInNewContext(src.slice(index,src.indexOf(end,index)),home)
 }
 function back(seconds){home.leave();ms+=seconds*1000;home.resume();home.resume()}
 back(11);assert.equal(seen.length,0)
 back(12);back(20);assert.deepEqual(seen,['reunion'])
 home.mode='walk';back(125);home.mode='home';back(1800)
 home.document.hidden=true;back(13);home.document.hidden=false;back(13)
 assert.deepEqual(seen,['reunion','reunion'])
 assert.deepEqual([4,5,9,17,20].map(h=>home.campusLight(h)),['night','dawn','day','dusk','night'])
 assert.deepEqual(['东园16栋','杏岛餐厅','体育馆','图书馆'].map(n=>home.arrivalGesture(n,0)),['reunion','joy','wave','welcome'])
 console.log('Reunion timing, lighting and destination gestures passed')
}
