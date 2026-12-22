import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const js=read('../../web/app.js')
function part(start,end){
 const a=js.indexOf(start),b=js.indexOf(end,a+start.length)
 assert(a>=0&&b>a,'Cannot locate '+start)
 return js.slice(a,b)
}
function harness(){
 const app={
  warming:false,watchEpoch:0,usingOSM:false,returnTrip:false,clearTimeout(){},firstFixTimer:null,
  CustomEvent:class {constructor(type,{detail}){this.type=type;this.detail=detail}},
  dispatchEvent(event){app.lastEvent=event},
  navigator:{},native:{startLocation(){},stopLocation(){}},route:{},dialog:{open:true},
  cfg:{tracks:{}},record:null,pos:null,watch:null,locating:true,live:false,inspected:null,resumeGPS:true,
  request:0,cam:false,stream:null,headingTime:0,addEventListener(){},removeEventListener(){},
  btn:(key,text)=>text,row:(...items)=>items.join(' '),show:(_,html)=>{app.panel=html},
  $:()=>({classList:{remove(){}}}),note:msg=>{app.message=msg},updateStatus(){},draw(){},
  reliable:()=>true,vector:()=>({distance:8}),followGPS(){}
 }
 app.window=app
 vm.runInNewContext([
   part('function status(){','function gps('),
   part('function gps(){','function stopLive('),
   part('window.onJincheng=e=>{','function updateStatus('),
   part('function stopCamera(){','function canPoint(')
 ].join('\n'),app)
 return app
}
const failure={type:'error',source:'location',message:'定位失败'}
test('Denied start clears an empty recording and updates the open controls',()=>{
 const a=harness()
 a.record={name:'Route',pts:[]}
 a.onJincheng(failure)
 assert.equal(a.lastEvent.type,'campusfix')
 assert.equal(a.lastEvent.detail,failure)
 assert.equal(a.record,null)
 assert.equal(a.locating,false)
 assert.equal(a.resumeGPS,false)
 assert.match(a.panel,/获取定位/)
 assert.doesNotMatch(a.panel,/关闭定位/)
})
test('Interrupted recording retries without erasing points',()=>{
 const a=harness(),first={lat:1,lng:2,accuracy:4}
 a.record={name:'Route',pts:[first]}
 a.onJincheng(failure)
 assert.match(a.panel,/重试定位并继续/)
 assert.equal(a.record.pts[0],first)
 a.gps();a.survey()
 assert.equal(a.locating,true)
 assert.doesNotMatch(a.panel,/重试定位并继续/)
 a.onJincheng({type:'location',time:Date.now(),lat:1.001,lng:2,accuracy:3})
 assert.equal(a.record.pts.length,2)
 assert.equal(a.record.pts[0],first)
})
for(const facingMode of ['user',undefined,'environment']){
 test('Camera direction '+facingMode,async()=>{
  const a=harness()
  let stopped=0,end
  const track={getSettings:()=>({facingMode}),stop:()=>stopped++,addEventListener:(event,cb)=>{end=cb}}
  a.navigator.mediaDevices={getUserMedia:async constraints=>{
    assert.equal(constraints.video.facingMode.exact,'environment')
    return {getVideoTracks:()=>[track],getTracks:()=>[track]}
  }}
  await a.camera()
  assert.equal(a.cam,facingMode==='environment')
  if(a.cam)end()
  assert.equal(a.cam,false)
  assert.equal(stopped,1)
 })
}
test('Native AR layout and foreground power subscription source guards',()=>{
 const java=read('../src/main/java/cn/jincheng/guide/GuideActivity.java')
 assert.match(java,/button\.setMinHeight\(dp\(52\)\)/)
 assert.match(java,/if\(stacked\)actions\.setOrientation\(LinearLayout.VERTICAL\)/)
 assert.doesNotMatch(java,/LayoutParams\(0,dp\(52\)/)
 assert.match(java,/new PowerWatch\(this,this::applyPower\)/)
 assert.match(java,/power\.start\(\)/)
 assert.match(java,/power\.stop\(\)/)
 assert.match(java,/reduced=low\|\|preferStill/)
})
