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

// A guidance session owns its projection and hysteresis; discard on route changes.
export function tracker(track){
 const segs=[]
 let total=0,last=null,lastFix=null,count=0,since=0,offFix=null
 let retryAt=-Infinity,latest=-Infinity
 for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i],{distance:d,bearing}=vector(a,b)
  if(d<.05)continue
  segs.push({a,b,d,bearing,at:total})
  total+=d
 }
 function project(p,s,i,continuous){
  const scale=111195*Math.cos(p.lat*Math.PI/180)
  const x=(s.b.lng-s.a.lng)*scale,y=(s.b.lat-s.a.lat)*111195
  const dx=(p.lng-s.a.lng)*scale,dy=(p.lat-s.a.lat)*111195
  const f=Math.max(0,Math.min(1,(dx*x+dy*y)/(x*x+y*y)))
  const cross=Math.hypot(dx-f*x,dy-f*y),at=s.at+f*s.d
  // History is only a tie breaker. An obsolete projection must not hide a
  // much closer segment after walking through a GPS shadow.
  const penalty=continuous?Math.min(4,Math.max(0,Math.abs(at-last.at)-10)*.12):0
  return {i,at,cross,score:cross+penalty}
 }
 function pause(reason){count=0;offFix=null;return {pause:reason}}
 function update(p){
  if(!valid(p)||!Number.isFinite(p.time))return pause('定位精度不足')
  if(p.time<=latest)return {pause:'等待新的定位'}
  latest=p.time
  const dt=lastFix?(p.time-lastFix.time)/1000:Infinity
  const continuous=dt<15
  if(continuous&&vector(lastFix,p).distance>Math.max(20,p.accuracy+lastFix.accuracy)+dt*3){
    return pause('定位跳动，请停步核对')
  }
  const options=segs.map((s,i)=>project(p,s,i,continuous)).sort((a,b)=>a.score-b.score)
  const c=options[0]||{at:0,cross:vector(p,track[0]).distance}
  const limit=Math.max(15,p.accuracy*1.4)
  if(c.cross>limit&&!options.some(o=>o.cross<=limit)){
   if(!offFix||p.time-offFix.time>12000||vector(offFix,p).distance>Math.max(16,p.accuracy)+3*(p.time-offFix.time)/1000){
    count=0;since=p.time
   }
   count++
   offFix=p
   // On successful replanning the caller creates a fresh tracker. Throttle
   // failed retries while standing outside the connected pedestrian graph.
   const reroute=count>=3&&p.time-since>=5000&&p.time>=retryAt
   if(reroute)retryAt=p.time+8000
   return {pause:'偏离路线，核对附近地标',reroute}
  }
  count=0;offFix=null
  if(options.some(o=>Math.abs(o.at-c.at)>Math.max(20,2*p.accuracy)&&o.cross<c.cross+Math.max(4,p.accuracy*.8))){
   return pause('路段难以区分，请核对地标')
  }
  if(last&&Math.abs(c.at-last.at)>Math.max(22,p.accuracy+lastFix.accuracy)+3*dt)
   return pause('进度跳动，请核对位置')
  // Suppress jitter within a segment, but never pin the old heading through
  // a corner or hold the user just outside the arrival radius.
  const radius=Math.min(9,Math.max(5,p.accuracy))
  if(continuous&&total-c.at>radius&&total-last.at>radius&&
     Math.abs(c.at-last.at)<Math.min(4,p.accuracy*.5)){
   if(c.i===last.i)c.at=last.at
   else if(Math.abs(c.i-last.i)===1){
    const corner=segs[Math.max(c.i,last.i)].at
    if(Math.abs(c.at-corner)<1.5&&Math.abs(last.at-corner)<1.5)
     Object.assign(c,{at:last.at,i:last.i})
   }
  }
  last=c;lastFix=p
  const remaining=total-c.at
  if(remaining<=radius&&c.cross<=10)
   return {remaining,arriving:true}
  if(!segs.length||c.cross>Math.max(7,p.accuracy*.8))return pause('请先确认所在路段')
  const segment=segs[c.i]
  let turn='',distance=remaining
  for(let j=c.i+1;j<segs.length;j++){
   const delta=(segs[j].bearing-segment.bearing+540)%360-180
   if(Math.abs(delta)<35)continue
   distance=segs[j].at-c.at
   turn=Math.abs(delta)>145?'折返':delta>0?'右转':'左转'
   break
  }
  const uncertain=p.accuracy>12||c.cross>7||distance<Math.max(4,p.accuracy*.65)
  return {bearing:segment.bearing,remaining,distance,turn,uncertain,progress:c.at}
 }
 return {update,pause}
}
