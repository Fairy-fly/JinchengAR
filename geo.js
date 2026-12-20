// All sensor and recorded coordinates use WGS84. Never interpret model axes as north.
export function vector(a,b){
 const x=(b.lng-a.lng)*111195*Math.cos((a.lat+b.lat)*Math.PI/360),y=(b.lat-a.lat)*111195
 return {distance:Math.hypot(x,y),bearing:(Math.atan2(x,y)*180/Math.PI+360)%360}
}
export function valid(p){
 return p&&[p.lat,p.lng,p.accuracy].every(Number.isFinite)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180&&p.accuracy>=0&&p.accuracy<=20
}
export function check(track){
 if(!Array.isArray(track)||track.length<2||track.length>2500||!track.every(valid))return false
 let sum=0
 for(let i=1;i<track.length;i++){
  const d=vector(track[i-1],track[i]).distance
  if(d>90)return false
  sum+=d
 }
 return sum>=12&&sum<7000
}
export function length(track){
 return track.slice(1).reduce((s,p,i)=>s+vector(track[i],p).distance,0)
}
export function follow(pos,track,cursor=0){
 let best=Infinity,near=cursor
 for(let i=Math.max(0,cursor-2);i<track.length;i++){
  const d=vector(pos,track[i]).distance
  if(d<best){best=d;near=i}
 }
 let i=near,off=best>Math.max(23,pos.accuracy*1.6)
 if(!off)while(i<track.length-1&&vector(pos,track[i]).distance<Math.max(13,pos.accuracy))i++
 const goal=track[i],v=vector(pos,goal)
 return {...v,near,goal,off,remaining:v.distance+length(track.slice(i)),arriving:!off&&i===track.length-1&&v.distance<=Math.max(9,pos.accuracy)}
}
