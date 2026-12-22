import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const source=readFileSync(new URL('../web/landmark.js',import.meta.url),'utf8')
const saved=new Map()
const localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}
let frame
const ctx={drawImage(v){frame=v},getImageData(){return frame},clearRect(){}}
function open(){
 const window={}
 vm.runInNewContext(source,{window,localStorage,document:{createElement:()=>({getContext:()=>ctx})}})
 return window
}
function stripes(axis){
 const data=new Uint8Array(96*96*4)
 for(let i=0;i<96*96;i++)data.fill((Math.floor(i/axis)%6<3)?255:0,4*i,4*i+3)
 return {data,width:96,height:96}
}
const a=stripes(1),b=stripes(96)
let api=open()
assert(api.setLibraryTemplate(a))
assert(api.setLandmarkTemplate(18,a))
assert(api.setLandmarkTemplate(27,b))
assert(!api.setLandmarkTemplate(3,b))
api=open()
assert(api.matchLibrary(a))
assert(api.matchLandmark(27,b))
assert(api.matchLandmark(18,a))
assert(!api.matchLandmark(27,a))
assert(api.clearLandmarkTemplate(27))
api=open()
assert(!api.hasLandmarkTemplate(27))
assert(!api.matchLandmark(27,b))
assert(api.hasLandmarkTemplate(18))
assert(api.hasLibraryTemplate())
console.log('Three independent local references, legacy library API and selective removal passed')
