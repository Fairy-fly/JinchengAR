// Preflight uses the same directed routing implementation as the phone.
import {readFileSync} from 'node:fs'
import {verifiedNetwork} from '../../web/data/verified.js'
import {boundary} from '../../web/data/outdoor.js'
import '../../web/data/campus.js'

try {
 const pack=JSON.parse(readFileSync(0,'utf8'))
 const places=globalThis.Campus.places
 const ids=[...new Set(pack.nodes.filter(n=>n.kind==='entrance').map(n=>n.placeId))]
 if(ids.some(id=>places[id]?.id!==id))throw Error('入口地点编号不在应用内')
 const bounds=[0,1].map(i=>boundary.map(p=>p[i])).map(v=>[Math.min(...v),Math.max(...v)])
 const network=verifiedNetwork(pack,{places,south:bounds[0][0]-.00018,north:bounds[0][1]+.00018,
   west:bounds[1][0]-.00021,east:bounds[1][1]+.00021})
 const outside=[]
 for(const item of [...pack.nodes,...pack.edges]){
  if((Array.isArray(item.via)?item.via:[item]).some(p=>[p.lat,p.lng].some((v,i)=>v<bounds[i][0]||v>bounds[i][1])))outside.push(item.id)
 }
 const pairs=[]
 for(const from of ids)for(const to of ids)if(from!==to){
  const direct=network.route(from,to),flat=network.route(from,to,{stepFree:true})
  pairs.push({from,to,walk:direct?.meters??null,stepFree:flat?.meters??null})
 }
 process.stdout.write(JSON.stringify({outside,pairs,places:Object.fromEntries(ids.map(i=>[i,places[i].name]))}))
}catch(err){
 console.error(err.message.startsWith('核验路网 · ')||err.message==='入口地点编号不在应用内'?err.message:'路网结构无法计算')
 process.exitCode=1
}
