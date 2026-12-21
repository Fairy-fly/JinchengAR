import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {verifiedNetwork} from '../../../web/data/verified.js'
const now=Date.parse('2026-05-01T03:00:00Z')
const clock=Date.now
test.beforeEach(()=>{Date.now=()=>now})
test.afterEach(()=>{Date.now=clock})
function network(change=()=>{}){
 const data=fixture()
 change(data)
 return verifiedNetwork(data)
}
const main=['ab','bc','cd'],alternate=['ab','be','ef']
test('directed routes, warnings and cumulative time',()=>{
 const graph=network(),r=graph.route(0,17)
 assert.equal(graph.version,'unit-only-1')
 assert.deepEqual(r.edgeIds,main)
 assert.equal(r.entrance,'仅单元测试 · 虚构点 D')
 assert.equal(r.entranceId,'D')
 assert.deepEqual(r.steps.map(s=>s.kind),['walk','steps','walk','entrance'])
 assert.deepEqual(r.steps.map(s=>s.edgeId),[...main,null])
 assert.deepEqual(r.steps.map(s=>s.index),[3,5,7,7])
 assert.equal(r.seconds,r.steps.reduce((n,s)=>n+s.seconds,0))
 assert.equal(r.steps.at(-1).elapsedSeconds,r.seconds)
 assert.equal(r.minutes,2)
 assert.match(r.steps[1].text,/台阶/)
 assert.match(graph.route(17,0).steps[1].text,/停步/)
 assert.deepEqual(graph.route(17,0).edgeIds,['dc','cb','ba'])
 assert.equal(graph.route(17,0,{blocked:['dc']}),null)
 assert.equal(graph.route(17,17),null)
 assert.equal(graph.route(0,99),null)
})
test('alternate entrances and step-free preference',()=>{
 const graph=network()
 for(const args of [{stepFree:true},{blocked:['D']},{blocked:new Set(['bc'])}]){
  assert.deepEqual(graph.route(0,17,args).edgeIds,alternate)
 }
 assert.equal(graph.route(0,17,{stepFree:true,blocked:['ef']}),null)
 assert.equal(graph.route(0,17,{blocked:['ab']}),null)
 assert.deepEqual(graph.route(0,17).edgeIds,main)
})
test('no indoor shortcuts, expired surveys, restrictions, unapproved data',()=>{
 for(const patch of [{indoor:true},{level:1},{revoked:true},{authorized:false},{status:'closed'},
  {access:'staff'},{status:'pending'},{expiresAt:new Date(now-1).toISOString()},{hours:[['09:00','11:01']]}]){
  for(const bucket of ['nodes','edges']){
   const graph=network(p=>Object.assign(p[bucket][2],patch))
   assert.deepEqual(graph.route(0,17).edgeIds,alternate)
  }
 }
 assert.equal(network(p=>p.withdrawn=['ab']).route(0,17),null)
 assert.equal(network(p=>Object.assign(p.nodes[1],{kind:'entrance',placeId:100})).route(0,17),null)
})
test('night, overnight opening, and release expiry checked at every call',()=>{
 const graph=network(p=>{
  p.nodes[3].night=false
  p.edges[4].hours=[['22:00','06:00']]
 })
 assert.deepEqual(graph.route(0,17).edgeIds,main)
 Date.now=()=>now+10*3600000
 assert.equal(graph.route(0,17),null)
 Date.now=()=>now+14*3600000
 assert.deepEqual(graph.route(0,17).edgeIds,alternate)
 Date.now=()=>now+86400000
 assert.equal(graph.route(0,17),null)
})
test('fail closed on invalid review and malformed releases',()=>{
 for(const change of [
  p=>p.schema=0,p=>p.revoked=true,p=>p.authorized=false,p=>delete p.withdrawn,
  p=>p.reviewers=['user','USER'],p=>p.edges[0].reviewers=['one'],
  p=>p.edges[0].evidence=[],p=>delete p.nodes[0].photo,p=>p.edges[1].stepFree=true,
  p=>p.nodes[0].id='B',p=>p.edges[1].id='ab',p=>p.nodes[0].accuracy=42,
  p=>p.edges[3].to='absent',p=>p.nodes[1].lat=30.3,p=>p.nodes[0].hours=[['25:30','26:00']],
  p=>p.expiresAt='2026-02-31T00:00:00Z',p=>p.expiresAt=new Date(now-10).toISOString(),
  p=>p.edges[0].text='<unsafe>',p=>p.edges[0].via=[p.nodes[0]]
 ])assert.throws(()=>network(change))
})
test('polyline points and snapshot isolation',()=>{
 const p=fixture()
 p.edges[0].via=[{lat:30.7292,lng:103.9471,accuracy:4}]
 const graph=verifiedNetwork(p)
 p.edges[0].via[0].lat=33
 const r=graph.route(0,17)
 assert(r.points.some(v=>v.lat===30.7292&&v.lng===103.9471))
 r.points[0].lat=2
 assert.equal(graph.route(0,17).points[0].lat,30.729)
})
test('campus bounds apply to every point and entry ID',()=>{
 const scope={south:30.7289,north:30.730,west:103.9469,east:103.948,places:{0:{id:0},17:{id:17}}}
 assert.equal(verifiedNetwork(fixture(),scope).route(0,17).entranceId,'D')
 for(const patch of [
  p=>p.nodes.forEach(v=>v.lat-=.7),
  p=>p.nodes[3].placeId=1117,
  p=>p.edges[0].via=[{lat:30.7292,lng:103.94685,accuracy:3}]
 ]){
  const p=fixture()
  patch(p)
  assert.doesNotThrow(()=>verifiedNetwork(p))
  assert.throws(()=>verifiedNetwork(p,scope))
 }
})
