// Synthetic unit test only. These positions and evidence references are invented.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
export function fixture(now=Date.now()){
 const review={
  reviewers:['unit-A','unit-B'],authorized:true,revoked:false,
  reviewedAt:new Date(now-60000).toISOString(),expiresAt:new Date(now+86400000).toISOString()
 }
 const common={...review,indoor:false,level:0,night:true,stepFree:true,hours:'all',access:'public',status:'open'}
 const vertex=(id,x,y,placeId)=>({...common,id,lat:30.729+y*.0001,lng:103.947+x*.0001,accuracy:3,
  evidence:['unit-node-'+id],kind:placeId===undefined?'junction':'entrance',placeId,
  photo:'unit-photo-'+id,name:'仅单元测试 · 虚构点 '+id})
 const edge=(id,from,to,kind='walk')=>({...common,id,from,to,via:[],kind,stepFree:kind!=='steps',
  photo:'unit-photo-'+id,evidence:['unit-edge-'+id],text:'测试路牌 '+from+' → '+to})
 return {testOnly:true,schema:1,version:'unit-only-1',source:'仅单元测试，非实测，禁止发布',...review,evidence:['unit-ref'],withdrawn:[],
  nodes:[vertex('A',0,0,0),vertex('B',0,4),vertex('C',4,4),vertex('D',4,6,17),vertex('E',0,6),vertex('F',6,6,17)],
  edges:[edge('ab','A','B'),edge('bc','B','C','steps'),edge('cd','C','D'),edge('be','B','E','ramp'),
   edge('ef','E','F'),edge('dc','D','C'),edge('cb','C','B','crossing'),edge('ba','B','A')]}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('请指定临时测试目录')
 const output=resolve(process.argv[2])
 mkdirSync(output,{recursive:true})
 const file=join(output,'unit-only.json')
 writeFileSync(file,JSON.stringify(fixture(),null,2),{flag:'wx'})
 console.log(file)
}
