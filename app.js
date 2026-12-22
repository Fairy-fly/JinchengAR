import {focus,zoom} from './map.js'
import {verifiedNetwork} from './data/verified.js'
import {icon} from './icons.js'
import {paintGPS} from './gpsmap.js'
import {valid,check,tracker,length,vector} from './geo.js'
const $=s=>document.querySelector(s),P=Campus.places,dialog=$('dialog'),article=$('article'),panel=$('section'),native=window.Jincheng
const names=['春知意','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠']
const voices=['风正好，一起走吧。','出发！我先去前面看看。','慢慢来，看清路口再转弯。','我会安静地陪着你。','路线已整理好，随时出发。','跟着星光，慢慢逛。']
const themes=['午后','黄昏','夜间'],art=['day','dusk','night']
const btn=(go,label,cls='',id='')=>`<button data-go="${go}" data-id="${id}" class="${cls}">${label}</button>`
const round=(go,k,title,cls='')=>`<button data-go="${go}" title="${title}" aria-label="${title}" class="icon ${cls}">${icon(k)}</button>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
const bar=(...items)=>'<div class="bar">'+items.join('')+'</div>'
let cfg={who:0,theme:0,fav:[],recent:[],reports:[],tracks:{},still:matchMedia('(prefers-reduced-motion: reduce)').matches,haptics:true,sound:false,origin:0}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('path2')||'{}'))}catch{}
function save(){try{localStorage.setItem('path2',JSON.stringify(cfg))}catch{note('本机存储空间不足，本次更改无法保留')}}
// Resolve interior services and teaching zones before starting or restoring a trip.
function building(p){
 if(!p)return p
 if([7,8,9,12,13,14,15,16,24,25,34,35,36,37,38].includes(p.id))return P[p.parentId]
 return p
}
for(const k of ['fav','recent'])cfg[k]=[...new Set(cfg[k].map(Campus.savedPlace).filter(Boolean).map(p=>building(p).id))]
cfg.origin=building(P[cfg.origin])?.id??0
let timer,spirit,place=null,start=P[cfg.origin],route=null,step=-1,mode='home',isOrigin=false,results=[],query='',category='',cam=false,stream,request=0,overview=false
let pos,heading,headingTime=0,watch=null,record=null,guidance=null,track=null,matching=null,live=false,cameraFacing=false,spoken="",low=native?.lowPower?.()||false,resumeGPS=false
let gpsIssue='',firstFixTimer,warming=false,warmUntil,warmFix=null,watchEpoch=0
let blocked=new Map(), previewBlock=null
function note(s){
 const o=$('output')
 ;(dialog.open?article:document.body).append(o);o.textContent=s;clearTimeout(timer)
 timer=setTimeout(()=>{o.textContent='';document.body.append(o)},3000)
}
function show(title,content){
 endWarmup()
 document.body.append($('output'));article.innerHTML=bar('<h2>'+title+'</h2>',round('close','close','关闭'))+content
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function close(){
 if($('#fix')&&!live&&!record)stopGps()
 document.body.append($('output'));dialog.close()
}
dialog.oncancel=e=>{e.preventDefault();close()}
dialog.onclick=e=>{if(e.target===dialog)close()}
function silence(){native?.stopSpeech?.();window.speechSynthesis?.cancel()}
function speak(t,once=false){if(!cfg.sound&&!once)return
 if(once&&!native?.speak&&!window.speechSynthesis)return note('当前设备没有可用的语音服务')
 if(native?.speak){native.speak(t);return}
 if(window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';speechSynthesis.speak(u)}}
function play(action){if(!cfg.still&&!low)spirit?.play(action)}
function signal(action,then){if(!cfg.still&&!low)spirit?.signal(action,then)}
function buzz(event){
 if(!cfg.haptics)return
 if(native?.haptic)native.haptic(event)
 else navigator.vibrate?.(event==='stop'?[26,60,26]:18)
}
let marker=null,gestureUntil=0
function resetPace(){
 marker=null;gestureUntil=0
 spirit?.setPace(1)
 $('#sprite').style.removeProperty('--pace-scale')
}
function accompany(safe){
 if(!safe){
  if(marker){resetPace();play('wait')}
  return
 }
 const now=pos.time,at=guidance.progress
 if(!Number.isFinite(at))return
 if(!marker||now-marker.time>9000||at<marker.at-3){
  resetPace();marker={time:now,at,seen:now,moving:false};play('wait');return
 }
 if(now<=marker.seen)return
 marker.seen=now
 const elapsed=(now-marker.time)/1000,delta=at-marker.at
 const measured=Number.isFinite(pos.speed)&&pos.speed>=0&&pos.accuracy<=15
 if(elapsed<(measured?.72:1.5))return
 if(!measured&&delta<1.6&&elapsed<3.5)return
 const speed=measured?pos.speed:delta<1.6?0:delta/elapsed
 if(speed>=.32&&speed<3.6&&delta>=-1){
  if(!marker.moving){marker.departure=marker.at;marker.tidied=false}
  marker.rest=0
  const easing=guidance.turn?Math.max(.60,Math.min(1,.6+(guidance.distance-6)/40)):1
  const pace=speed*easing
  marker.pace=marker.moving?.45*marker.pace+.55*pace:pace
  marker.moving=true
  spirit?.setPace(marker.pace/1.12)
  $('#sprite').style.setProperty('--pace-scale',(2.14/(2.25+Math.min(.46,.31*marker.pace))).toFixed(3))
  if(performance.now()>=gestureUntil)play('lead')
 }else if((marker.rest=(marker.rest||0)+elapsed)>=1.2||speed>=3.6){
  if(marker.moving){
   marker.walked=at-marker.departure
   spirit?.setPace(0);play('check')
  }
  marker.moving=false
 }
 marker.time=now;marker.at=at
}
function campusLight(hour=new Date().getHours()){
 if(cfg.theme||cfg.manualLight)return art[cfg.theme]
 return hour<5||hour>=20?'night':hour<9?'dawn':hour>=17?'dusk':'day'
}
window.campusLight=campusLight
function theme(){
 $('main').dataset.light=campusLight()
 for(const k of ['large','contrast','lefty'])document.body.classList.toggle(k,!!cfg[k])
 document.body.dataset.mode=mode
 $('main').className=art[cfg.theme]+(cam?' camera':'')
 $('#map').src='art/'+art[cfg.theme]+'.webp'
 document.body.classList.toggle('still',cfg.still)
 $('#sprite').hidden=cfg.still||overview
 spirit?.setStill(cfg.still||low)
 $('#terrain').hidden=live||cam
 $('#gpsmap').hidden=!live||cam
}
function sync(){focus(place,start,route,step,overview,previewBlock)}
const label=p=>returnTrip&&p===place?'出发点附近':p.name
const {placeKey,savedPlace}=Campus
const restored=keys=>keys.map(savedPlace).filter(Boolean)
window.currentGuide=()=>cfg.who
window.visitPlace=id=>{isOrigin=false;chooseDestination(P[id])}
window.travelMode=()=>cfg.travel==='walk'?'walk':'fly'
function setTravelMode(value){
 cfg.travel=value==='walk'?'walk':'fly'
 spirit?.setTravelMode(cfg.travel)
 document.body.dataset.travel=cfg.travel
 save()
}
window.makeGuide=async el=>{
 const g=(await import('./characters/index.js')).createSpirit(el,cfg.who)
 g.setTravelMode(window.travelMode())
 return g
}
window.travelOptions=()=>'<div class="travel-options" role="group" aria-label="引路方式">'+
 ['fly','walk'].map(k=>'<button data-travel="'+k+'" aria-pressed="'+(k===window.travelMode())+'">'+(k==='fly'?'飞行':'步行')+'</button>').join('')+'</div>'
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-travel]')
 if(!b)return
 setTravelMode(b.dataset.travel)
 document.querySelectorAll('button[data-travel]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.travel===cfg.travel))
 window.dispatchEvent(new CustomEvent('travelmode',{detail:cfg.travel}))
})
const journeys={
 dorm:['找寝室','2栋、东园2栋','按园区和楼号查楼，未标定的楼栋按地标找路。','pin'],
 class:['找教学楼','X305、A教、信义大楼','可用教室号查楼，导航到教学楼为止。','class'],
 meeting:['找会场','101会议室、500报告厅','按会议通知查找所在建筑，导航到楼为止。','card']
}
const halls=[94,95,20,11,10]
let mission=''
function missionResults(raw){
 let q=raw.normalize('NFKC').replace(/\s/g,'').replace(/((?:号楼|栋))(?:[-–]?[0-9]{3,4}(?:室|寝室)?)$/,'$1')
 if(mission==='dorm'&&/^([东西][园区]?)?\d{1,2}$/.test(q))q+='栋'
 if(mission==='meeting'&&['101','500'].includes(q))q+=q==='101'?'会议室':'报告厅'
 if(mission==='meeting'&&!q)return halls.map(i=>P[i])
 const items=q?Campus.search(q):P
 return mission?items.filter(p=>p.category===(mission==='dorm'?'宿舍':'教学')):items
}
function draw(move=true){
 theme()
 const avatar=btn('cast',`<img src="characters/${cfg.who}-face.webp" alt="更换向导 · ${names[cfg.who]}">`,'avatar icon')
 $('header').innerHTML=mode==='home'?btn('search',icon('search')+' 想去哪里？','search grow')+avatar:
 `<div class="bar grow">${round('back','back','返回')}<b class="grow">${label(place)}</b>${round('more','dots','更多操作')}</div>`+avatar
 $('aside').innerHTML=cam||live?'':round('overview','map','全景沙盘')+round('sun','sun','切换光照')+round('plus','plus','放大')+round('minus','minus','缩小')
 const dest=place&&label(place)
 let html=''
 if(mode==='home'){
  const dorm=P[cfg.dormId]?.category==='宿舍'?P[cfg.dormId]:null
  html=bar('<h1>锦城引路</h1>',btn('locate','<span id="startStatus">'+homeStatus()+'</span>','link'))+
   '<div class="route-door">'+(dorm?btn('pick',icon('bed')+'我的宿舍','',placeKey(dorm)):btn('journey',icon('bed')+'找宿舍','','dorm'))+
    btn('journey',icon('class')+'教学楼','','class')+btn('food',icon('food')+'食堂')+'</div>'+
   bar('<b>'+(cfg.recent.length?'最近查看':'常用地点')+'</b>',btn('favorites','收藏地点','link'))+
   '<nav>'+restored([...new Set([...cfg.recent,17,6,21,23])]).slice(0,4).map(p=>btn('pick',p.id===21?'物流中心':label(p),'short',placeKey(p))).join('')+'</nav>'+
   '<div class="tabs"><span aria-current="page">'+icon('map')+'导航</span>'+btn('explore',icon('compass')+'探索')+btn('more',icon('user')+'我的')+'</div>'
 }else if(mode==='detail'){
  const ready=!blocked.size&&targets.includes(place.id)
  const tip=gpsIssue||(blocked.size?'已避开部分道路，请手动选择地标起点。':!outdoor?'暂未载入户外路网，可手动选择起点。':!ready?'此处暂无 GPS 路线，请选择附近地标作为起点。':estimatedDorm()?'楼号依据校图推断，导航到附近道路，请核对楼牌。':'从我的位置出发，导航至附近道路。')
  html=bar('<h2>'+dest+'</h2>',btn('fav',icon('star')+(cfg.fav.includes(placeKey(place))?'已收藏':'收藏'),'link'))+
   '<div class="stops">'+btn('plan',(ready?'我的位置':'选择地标起点')+icon('next'),'link')+btn('search',dest+icon('next'),'link')+'</div>'+
   (ready&&!gpsIssue?'<div id="estimate"></div>':'')+
   '<div class="fix-strip'+(gpsIssue?' issue':'')+'" role="status">'+esc(tip)+'</div>'+
   (ready?row(btn('plan','换起点'),btn('osm',gpsIssue?'重新定位':'开始导航','primary')):row(btn('gate','从校门出发'),btn('plan','选择地标起点','primary')))+
   row(btn('detail','认楼与说明','link'),...(place.category==='宿舍'?[btn('saveDorm',cfg.dormId===place.id?'取消我的宿舍':'设为我的宿舍','link')]:[]),...(gpsIssue&&native?.settings?[btn('permissions','定位权限','link')]:[]))
 }else if(mode==='blocked'){
  html='<h2>没有可用的绕行路线</h2><p>已避开 '+blocked.size+' 段道路。请停下查看现场标志，改选起点或检查避开列表。</p>'+row(btn('avoid','查看避开列表'),btn('origin','更换起点','primary'))
 }else if(mode==='plan'){
  html=bar(btn('origin',icon('pin')+' '+start.name+' 出发','link'),round('swap','swap','交换起终点'))+
   '<h2>到 '+dest+'</h2><p>'+(route.meters?'沙盘估算约 '+route.meters+' 米 · '+route.minutes+' 分钟，入口与通行情况待核。':'两处共用示意接近点，无法估算距离，请按现场标志核对入口。')+'</p>'+
   (blocked.size?btn('avoid','已避开 '+blocked.size+' 段 · 查看','link'):'')+
   (track&&!blocked.size?btn('live','沿本地实走轨迹导航 · '+Math.round(length(track))+' 米','link'):'')+
   row(btn('steps','分步路书'),btn('walk','按地标出发','primary'))+
   row(btn('verified','入口与无台阶','link'),...(!blocked.size&&targets.includes(place.id)?[btn('osm','从当前位置出发 · GPS 试用','link')]:[]))+
   (!blocked.size&&!targets.includes(place.id)&&!track?'<p>此处暂无 GPS 路线，请按地标找路。</p>':'')
 }else if(mode==='walk'&&inspected){
  html=showInspected()
 }else if(mode==='walk'&&live){
  html=bar('<b>'+(returnTrip?'返回出发路段':dest)+'</b>',btn('back',cam?'退出实景':'结束导航','link'))+
   '<h2 id="liveHeading">等待定位</h2><p id="distance"></p>'+
   row(returnTrip?btn('home','结束'):usingOSM?btn('locOptions','路线'):btn('plan','路书'),cam?btn('cam','返回地图','primary'):btn(native?'immersive':'cam',legNotice?'继续 AR':'实景引路','primary'),btn('cast',icon('user')+' 花灵'),btn('reached','到了','primary'))+
   (legNotice?'<p id="legNotice">'+esc(legNotice)+'</p>':'')
 }else if(mode==='walk'){
  const s=route.steps[step],end=step===route.steps.length-1
  html=bar(btn('steps',`地标 ${step+1} / ${route.steps.length} · 示意`,'link'),btn('lost','走错或不通','link'))+
  `<h2>${s.text}</h2><progress value="${step+1}" max="${route.steps.length}"></progress><p id="distance"></p>`+
  row(btn('prev',step?'上一步':'路线'),btn('cam',cam?'地图':'看前方'),btn('next',end?'确认到达':'下一步','primary'))
 }else if(mode==='arrive'){
  html='<div class="eyebrow">已确认到达</div><h2>'+dest+'</h2><p>'+(gpsOrigin?'返程会从当前位置重新规划，带你回到出发时的路段附近。':'本次引导已结束。')+'</p>'+row(btn('return',gpsOrigin?'GPS 返程':'返程'),btn('onward','下一程','primary'))+
   ([17,27,18,6,3,4].includes(place.parentId??place.id)?btn('clue',icon('target')+' 看看此处的寻宝线索','link'):'')
 }
 panel.innerHTML=html
 document.body.classList.toggle('guiding',live&&mode==='walk'&&!inspected&&!cam)
 const cue=mode==='walk'&&panel.querySelector('h2')
 if(cue){
  const line=document.createElement('div')
  line.className='bar cue'
  cue.replaceWith(line)
  line.append(cue)
  line.insertAdjacentHTML('beforeend',round('replay','speaker','重听本步提示'))
  panel.scrollTop=0
 }
 if(move&&!live)sync()
 try{
  if(route&&!inspected&&!usingOSM)sessionStorage.setItem('journey',JSON.stringify({from:start.id,to:place.id,blocked:[...blocked],step:live?-1:step,time:Date.now()}))
  else sessionStorage.removeItem('journey')
 }catch{}
 updateStatus();showFix()
}
function chooseDestination(p){
 p=building(p)
 if(!p)return
 if(route||live||mode==='blocked'){
  if(placeKey(p)===placeKey(place)){detail();return}
  if(!confirm('结束当前路线、清除本次避让并查看新地点？'))return
 }
 isOrigin=false
 pick(p)
}
function pick(p){
 endWarmup()
 p=building(p)
 close();overview=false
 if(isOrigin){
  isOrigin=false
  if(p.id===place.id){note('起点和终点相同，请重新选择');return}
  gpsIssue='';start=p;plan();return
 }
 stopCamera();stopLive();blocked.clear();closedEdges.clear();previewBlock=null
 gpsIssue='';place=p;route=null;mode='detail';step=-1
 cfg.recent=[placeKey(p),...cfg.recent.filter(id=>id!==placeKey(p))].slice(0,10)
 save();draw();play('curious')
}
function plan(){
 if(returnTrip){home();return}
 if(live&&start.id===place.id){stopCamera();stopLive();mode='detail';route=null;draw();return}
 stopCamera();stopLive()
 if(start.id===place.id){isOrigin=true;search(true);return}
 previewBlock=null;overview=false
 route=Campus.route(start.id,place.id,Array.from(blocked.keys()));step=-1
 if(!route){mode='blocked';draw();return}
 mode='plan'
 track=cfg.tracks[key()]||cfg.tracks[place.id+'-'+start.id]?.slice().reverse()||null
 draw();play('idle')
}
function key(){return start.id+'-'+place.id}
function home(){
 play('idle')
 blocked.clear();closedEdges.clear();previewBlock=null;close();stopCamera();stopLive();place=null;route=null;step=-1;mode='home';isOrigin=false;overview=false;draw()
}
function back(){
 if(dialog.open){close();return}
 if(previewBlock){previewBlock=null;draw();return}
 if(cam){stopCamera();draw();return}
 if(mode==='walk'&&usingOSM&&!returnTrip){gpsDetail('');return}
 if(mode==='walk'){plan();return}
 if(mode==='plan'||mode==='blocked'){route=null;mode='detail';draw();return}
 home()
}
function arrivalGesture(name,who){
 if(who)return 'arrive'
 if(/宿舍|[东西]园.*栋/.test(name))return 'reunion'
 if(/食堂|餐厅/.test(name))return 'joy'
 if(/球场|运动场|体育馆|田径场/.test(name))return 'wave'
 return 'welcome'
}
function advance(i){
 close()
 if(i<0){plan();return}
 if(i>=route.steps.length){
  finishTrip();return
 }
 mode='walk';step=i;draw()
 const t=route.steps[i].text
 if(live){play('wait');return}
 const turn=t.includes('左')?'left':t.includes('右')?'right':''
 if(i===route.steps.length-1)play('check')
 else if(turn){signal(turn,'lead');buzz('turn')}
 else play('lead')
 speak(t)
}
function finishTrip(){
 const departure=usingOSM?gpsOrigin:null
 stopCamera();stopLive();gpsOrigin=departure;overview=false;mode='arrive';route=null;step=-1;draw()
 play(arrivalGesture(place.name,cfg.who));speak('已到达'+place.name)
}
function search(origin=false,q='',cat='',task=''){
 mission=task
 query=q;category=cat;isOrigin=origin
 show(origin?'从哪里出发':'你想去哪儿？',`<input id="query" type="search" placeholder="试试 X305、老校门、饭卡丢了" autocomplete="off" aria-label="搜索校园" value="${esc(q)}"><nav id="categories"></nav><div id="list"></div>`)
 if(origin){
  $('#query').placeholder='输入你所在的建筑或地标'
  const usual=P[cfg.origin]
  if(usual.id!==place.id)$('#query').insertAdjacentHTML('afterend',btn('manualStart',usual.name+' 出发 · 地标路书','item',usual.id))
 }
 if(mission){
  const [title,hint,explanation]=journeys[mission]
  article.querySelector('h2').textContent=title
  $('#query').placeholder=hint
  $('#query').insertAdjacentHTML('afterend','<p>'+explanation+'</p>')
 }
 $('#query').oninput=e=>{query=e.target.value;category='';list()}
 list();if(!cat&&!q)$('#query').focus()
}
function list(){
 $('#categories').hidden=!!mission
 $('#categories').innerHTML=['全部','收藏','最近','教学','宿舍','食堂','生活','办事','商店','校门','运动','景观'].map(c=>btn('cat',c,'short '+((category||'全部')===c?'primary':''),c)).join('')
 results=mission||query.trim()?missionResults(query.trim()):category==='收藏'?restored(cfg.fav):category==='最近'?restored(cfg.recent):P.filter(p=>!category||category==='全部'||p.category===category)
 $('#list').innerHTML=(category==='最近'?btn('clear','清空最近记录','link'):'')+(results.map((p,i)=>btn('result',`<span>${p.category}</span><span class="grow">${label(p)}<small>${p.location}</small></span>${isOrigin?icon('next'):'<em>'+(targets.includes(building(p).id)?'可用 GPS':'地标指路')+'</em>'}`,'item',i)).join('')||'<p>这里还没有地点。试试楼名或别称。</p>')
 if(!isOrigin&&results.length===1){
  const p=building(results[0]),src=({17:'library',6:'hall',11:'practice',27:'gym'})[p.id]||(p.category==='宿舍'?'dorm':'')
  $('#list').insertAdjacentHTML('beforeend','<div class="match">'+(src?'<img alt="建筑示意" src="'+window.artURL('art/'+src+'.webp')+'">':'')+'<b>'+label(p)+'</b><p>'+p.location+'</p>'+btn('previewResult','预览路线','primary')+'</div>')
 }
}
function steps(){
 show('步行路书',`<p>${start.name} → ${place.name} · 仅作示意，距离为沙盘估算。以现场道路、标牌和开放入口为准。</p>`+route.steps.map((s,i)=>btn('step',`<span>${i+1}</span><span class="grow">${s.text}<small>${s.meters?'至下一段约 '+s.meters+' 米':place.location}</small></span>${icon('next')}`,'item',i)).join(''))
}
function detail(){
 const imgs=({17:['library','front'],6:['hall'],11:['practice'],27:['gym']})[place.parentId??place.id]||(place.category==='宿舍'?['dorm']:[])
 show(label(place),`<p>${place.location}</p><small>别称　${place.aliases.join('、')||'无'}<br>位置示意 · 请现场核对建筑标志、入口及营业时间</small>`+
 P.filter(p=>p.parentId===place.id).map(p=>btn('pick',p.name,'item',p.id)).join('')+
 imgs.map(src=>`<h3>${src==='front'||src==='hall'?'正面特征':'建筑参考'} · 模型</h3><img class="preview" src="art/${src}.webp">`).join('')+
 '<h3>现场导视牌对照</h3><p>选取本机照片，仅当前查看，不上传。</p><input id="photo" type="file" accept="image/*"><img id="local" class="preview" hidden>'+btn('report','反馈地点信息','item'))
 $('#photo').onchange=e=>{const f=e.target.files[0];if(f){const local=$('#local');local.hidden=false;local.src=URL.createObjectURL(f);local.onload=()=>URL.revokeObjectURL(local.src)}}
}
function cast(){
 show('同行花灵',window.travelOptions()+(!live&&!cam?btn('atelier','花灵近影 · 放大看动作','item'):'')+btn('portrait','春知意 · 查看精修立绘','item')+'<p>轻触地图上的花灵，或长按试试。更换同伴会保留行程。</p><div class="cast">'+names.map((n,i)=>btn('who',`<img src="characters/${i}.webp">${n}`,cfg.who===i?'primary':'',i)).join('')+'</div><h3>互动</h3>'+row(btn('act','招手','','wave'),btn('act','接花瓣','','petal'),btn('act','飞行','','fly'))+
 '<h3>带路动作预览</h3>'+row(btn('act','转身带路','','lead'),btn('act','快步','','brisk'),btn('act','停等','','wait'))+
 row(btn('act','回头看看','','check'),btn('act','面向我','','idle')))
}
function more(){
 show('我的锦城',row(btn('favorites','收藏地点'),btn('history','最近查看'),btn('cast','花灵'))+
 (!place?row(btn('journal','收藏册'),btn('demo','课堂演示'))+row(btn('journey','找会场','','meeting'),btn('journey','查找或更换宿舍','','dorm')):'')+
 (place?btn('common','设为常用起点 · '+place.name,'item')+btn('detail','查看目的地','item')+btn('report','纠错或反馈道路封闭','item')+btn('home','结束并回到首页','item'):'')+
 (low?'<p>正在省电，花灵动作已暂停。</p>':'')+'<h3>偏好</h3><p>常用起点　'+P[cfg.origin].name+'</p>'+row(...themes.map((t,i)=>btn('theme',t,cfg.theme===i?'primary':'',i)))+
 [['large','放大路书文字'],['contrast','高对比路书'],['lefty','左手操作'],['still','减少动态效果'],['haptics','路口振动提醒（设备支持时）'],['sound','语音播报（需系统语音支持）']].map(([k,t])=>`<label class="item"><span class="grow">${t}</span><input type="checkbox" data-setting="${k}" ${cfg[k]?'checked':''}></label>`).join('')+
 (location.protocol!=='file:'?btn('field','实地核验与试走记录','item'):'')+btn('install','安装与离线使用','item')+btn('packages','入口与通行资料','item')+btn('survey',record?(locating?'正在记录 · 点击查看':'记录暂停 · 点击继续'):'定位与实走轨迹','item')+btn('reports','本地反馈 · '+cfg.reports.length,'item')+btn('help','使用帮助与权限','item')+'<p>AR 锦城引路　0.24.0 · 非官方校园导览<br>© OpenStreetMap contributors · ODbL<br>https://www.openstreetmap.org/copyright<br>沙盘依据校园资料制作，未完成实地标定。</p>')
}
function help(){
 show('使用帮助',`<h3>先选地点，再选起点</h3><p>双指缩放、拖动沙盘，或按课程代码搜索。地点页可收藏或查看建筑说明。在路线页点击起点即可更换。行走时按路口手动翻步，走错时从附近地标重新规划。</p>
 <h3>当前位置与返程</h3><p>选择地点后，点「去这里 · GPS」从我的位置出发。没有 GPS 时，点「选择起点」查看地标路书。只引到附近路段，未实走核验。到达后核对标牌，点「到了」确认。GPS 返程从当前位置重新规划至出发路段，此点仅本次保留。</p>
 <h3>相机与 AR</h3><p>在安全处停稳再打开「看前方」，将手机竖起对准道路。相机画面提供方向提示，示意路书只显示地标。支持的安卓设备可点「AR」识别地面。路口请先收起手机核对现场，再继续引导。</p>
 <h3>本机数据</h3><p>位置只在请求时用于轨迹，照片不上传。轨迹包含精确坐标，导出前请确认分享对象。浏览器请在网站设置中管理权限，清除站点数据会清除本机记录。</p>${native?btn('permissions','打开系统设置','item'):''}`)
}
let outdoor=null,outdoorToPoint=null,targets=[],usingOSM=false,locating=false
let gpsOrigin=null,returnTrip=false,legNotice=''
let campusScope=null
// Use road junctions and landmark outlines in the same WGS84 frame as the tracker.
function scenery(lines,shapes){
 const degree=new Map()
 for(const line of lines)for(const p of line)degree.set(String(p),(degree.get(String(p))||0)+1)
 const junctions=[...degree].filter(([,n])=>n>=3).map(([key])=>{
  const [lat,lng]=key.split(',').map(Number);return {lat,lng}
 })
 const sights=shapes.filter(([,name])=>['苹果湖','爱心湖','桃李湖','锦城农场','图书馆','体育馆','忠孝大楼','仁爱大楼','信义大楼','四维大楼','和平大楼'].includes(name))
 return {junctions,sights}
}
function nearbySight(p,bearing,sights){
 const scale=111195*Math.cos(p.lat*Math.PI/180),angle=bearing*Math.PI/180
 let best=32,name=''
 for(const [kind,label,outline] of sights){
  let nearest=Infinity,forward=0,right=0
  for(let i=0;i<outline.length;i++){
   const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length]
   const x=(b-p.lng)*scale,y=(a-p.lat)*111195,u=(d-b)*scale,v=(c-a)*111195
   const t=Math.max(0,Math.min(1,-(x*u+y*v)/(u*u+v*v||1)))
   const dx=x+t*u,dy=y+t*v,dist=Math.hypot(dx,dy)
   if(dist<nearest){
    nearest=dist;forward=dx*Math.sin(angle)+dy*Math.cos(angle)
    right=dx*Math.cos(angle)-dy*Math.sin(angle)
   }
  }
  // The side profile looks right. Suppress it on the opposite bank or
  // when the position fix cannot distinguish the side of the path.
  const inView=kind==='water'?right>Math.max(4,p.accuracy||0)&&forward>=-4&&forward<right*1.5:forward>=2
  if(nearest<best&&inView){best=nearest;name=label}
 }
 return name
}
let surroundings=null,quiet=null,lastGreeting=-Infinity
const greeted=new Set()
function noticeScenery(clear){
 // One silent acknowledgement, only after a continuous stretch of easy walking.
 if(!clear||!surroundings||!spirit||cfg.still||low||dialog.open||document.hidden||
    !marker||pos.accuracy>9||Date.now()-pos.time>3200||
    guidance.distance<37||guidance.remaining<48||pos.time-lastGreeting<90000||
    (inspected&&length(inspected.points.slice(0,inspected.steps[step].index+1))-guidance.progress<30)){
  quiet=null;return
 }
 if(quiet?.time===pos.time)return
 if(surroundings.junctions.some(j=>vector(pos,j).distance<16+pos.accuracy)){quiet=null;return}
 if(!marker.moving){
  quiet=null
  // A single quiet beat after a walk. Do not queue a missed gesture.
  if(!cfg.who&&!marker.tidied&&marker.walked>=5&&marker.rest>=16&&marker.rest<=23&&
     pos.accuracy<=7&&Number.isFinite(pos.speed)&&pos.speed>=0&&pos.speed<.25){
   marker.tidied=true;lastGreeting=pos.time;play('skirt')
  }
  return
 }
 if(marker.rest||marker.pace>2.1){quiet=null;return}
 if(!quiet||pos.time-quiet.time>3500||quiet.step!==step){
  quiet={time:pos.time,since:pos.time,at:guidance.progress,step};return
 }
 quiet.time=pos.time
 if(pos.time-quiet.since<7000||guidance.progress-quiet.at<4)return
 const name=nearbySight(pos,guidance.bearing,surroundings.sights)
 if(!name||greeted.has(name)||name===place.name||name===start.name){quiet.name=null;return}
 if(quiet.name!==name){quiet.name=name;quiet.first=pos.time;return}
 if(pos.time-quiet.first<750)return
 greeted.add(name);lastGreeting=pos.time;quiet=null
 play(name.endsWith('湖')?'lake':'introduce')
}
const outdoorReady=import('./data/outdoor.js').then(m=>{
 surroundings=scenery(m.lines,m.shapes)
 const lat=m.boundary.map(p=>p[0]),lng=m.boundary.map(p=>p[1])
 // Approx. 20 m to accommodate gate measurements at the map boundary.
 campusScope={south:Math.min(...lat)-.00018,north:Math.max(...lat)+.00018,
  west:Math.min(...lng)-.00021,east:Math.max(...lng)+.00021,places:P}
 outdoor=m.outdoor;outdoorToPoint=m.outdoorToPoint;targets=m.targets;if(mode==='plan'||mode==='detail')draw(false)
}).catch(()=>{})
function report(){
 show('记录现场情况',`<p>${place.name} · 记录只保存在本机，不修改他人的路线。</p><select id="kind"><option>位置错误</option><option>道路封闭</option><option>入口变更</option><option>门店搬迁</option><option>其他</option></select><textarea id="desc" rows="4" maxlength="500" placeholder="路口名称、变化和日期"></textarea>`+btn('store','保存到本地','primary'))
}
function reports(){
 show('本地反馈',cfg.reports.map((r,i)=>bar(`<p>${r.date} · ${r.name}<br>${r.kind}　${esc(r.text)}</p>`,btn('remove','删除','short',i))).join('')+(cfg.reports.length?btn('export','导出以上记录','primary'):'<p>暂无反馈。在地点右上角菜单中可以记录。</p>'))
}
function download(obj){
 const json=JSON.stringify(obj,null,2)
 if(native)return native.saveJson(json)
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download='jincheng-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
function status(){
 if(!pos)return locating?'正在等待定位…':'未开启定位'
 return `纬度 ${pos.lat.toFixed(5)}　经度 ${pos.lng.toFixed(5)}<br>精度约 ${Math.round(pos.accuracy)} 米 · ${Date.now()-pos.time>12000?'定位已过期':valid(pos)?'可用':'误差过大'}`
}
function survey(){
 const list=Object.keys(cfg.tracks).map(k=>{
  const [a,b]=k.split('-')
  return bar(`<small>${P[a].name} → ${P[b].name}<br>${Math.round(length(cfg.tracks[k]))} 米</small>`,btn('use','使用','short',k),btn('share','导出','short',k),btn('delete','删除','short',k))
 }).join('')
 show('定位与实走轨迹',`<p id="fix">${status()}</p><p>在路线预览页打开本面板，从起点开始记录，到达后结束。请保持屏幕常亮，在安全位置操作。仅存于本机，可反向使用。精度超过 20 米的点会被忽略。</p>`+
 (record?`<h3>${record.name}</h3><p id="count">已记录 ${record.pts.length} 点</p>`+
  (locating?'':'<p>记录已暂停，已有点已保留。请回到中断处再继续。</p>'+row(btn('gps','重试定位并继续','primary')))+
  row(btn('discard','放弃'),btn('finish','保存路线','primary')):
 row(btn('gps',locating?'关闭定位':'获取定位'),...(route?[btn('record','开始记录','primary')]:[])))+
 '<h3>本地轨迹</h3>'+list+'<p>导出的 JSON 包含精确位置，请谨慎分享。仅导入自己信任的路线。</p><input type="file" accept=".json,application/json" id="import">')
 $('#import').onchange=async e=>{
  try{
   const f=e.target.files[0];if(!f)return
   if(f.size>600000)throw Error()
   const {key:k,pts}=JSON.parse(await f.text())
   if(typeof k!=='string'||!/^\d{1,3}-\d{1,3}$/.test(k)||!k.split('-').every(i=>P[i])||!check(pts))throw Error()
   if(!confirm('保存这条轨迹？同起终点的本地记录会被替换。'))return
   cfg.tracks[k]=pts.map(({lat,lng,accuracy})=>({lat,lng,accuracy}));save();survey()
  }catch{note('无法导入，请检查路线格式、坐标精度和断点')}
 }
}
function compass(e){
 const h=e.webkitCompassHeading??(e.absolute&&e.alpha!=null?(360-e.alpha)%360:null)
 if(Number.isFinite(h)){cameraFacing=Number.isFinite(e.beta)&&Math.abs(e.beta)>40&&Math.abs(e.beta)<140&&Math.abs(e.gamma)<44;heading=h;headingTime=Date.now();updateStatus()}
}
function estimatedDorm(){return [73,78,79,82,83,87,88].includes(place?.id)}
function homeStatus(){
 return warming?'正在获取我的位置…':warmFix&&Date.now()-warmFix.time<12000?'已定位 · 精度约 '+Math.round(warmFix.accuracy)+' 米':'定位我的位置'
}
function showFix(){
 if($('#startStatus'))$('#startStatus').textContent=homeStatus()
 const box=$('#estimate')
 if(!box)return
 const fresh=warmFix&&Date.now()-warmFix.time<12000
 const path=fresh&&outdoor?.(warmFix,place.id)
 const meters=path?.length?Math.round(length(path)):0
 box.innerHTML=meters?bar('<b>步行约 '+Math.ceil(meters/70)+' 分钟　'+meters+' 米</b>',btn('pathPreview','路线详情','link')):btn('locate',warming?'正在定位…':fresh?'未接入路网 · 重新定位':'定位后预估步行时间','link')
}
function endWarmup(){
 if(!warming)return
 warming=false;clearTimeout(warmUntil)
 if(!live&&!record)stopGps()
 showFix()
}
async function warmup(explicit=false){
 if(explicit){
  if(warming||locating||live||record)return
  warming=true;showFix();warmUntil=setTimeout(()=>{if(warming){endWarmup();note('未能定位，请在室外重试')}},9000)
  gps();return
 }
 if(location.hash||document.hidden||mode!=='home')return
 try{
  const allowed=native?native.locationGranted?.():(await navigator.permissions?.query({name:'geolocation'}))?.state==='granted'
  if(!allowed||document.hidden||mode!=='home'||dialog.open||locating||$('#hunt')?.open)return
  warming=true;showFix();warmUntil=setTimeout(endWarmup,9000)
  gps()
 }catch{endWarmup()}
}
function gpsDetail(reason){
 clearTimeout(firstFixTimer)
 if(dialog.open)close()
 stopCamera();stopLive();gpsIssue=reason;mode='detail';route=null;step=-1;draw();play('idle')
}
function gps(){
 if(locating)return
 locating=true
 if(native)native.startLocation()
 else{
  if(!navigator.geolocation){onJincheng({type:'error',source:'location',message:'此环境无法定位'});return}
  const epoch=++watchEpoch
  watch=navigator.geolocation.watchPosition(p=>epoch===watchEpoch&&onJincheng({type:'location',lat:p.coords.latitude,lng:p.coords.longitude,time:p.timestamp,speed:p.coords.speed,accuracy:p.coords.accuracy}),err=>epoch===watchEpoch&&onJincheng({type:'error',source:'location',message:err.code===1?'请在系统或浏览器设置中允许精确定位，再点重新定位。':err.code===3?'定位超时，请移到室外开阔处再试。':'无法获取位置，请检查定位服务并移到室外。'}),{enableHighAccuracy:true,timeout:18000,maximumAge:0})
  if(!warming&&window.DeviceOrientationEvent?.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{})
  window.addEventListener('deviceorientationabsolute',compass)
  window.addEventListener('deviceorientation',compass)
 }
}
function stopGps(){
 watchEpoch++
 if(native&&locating)native.stopLocation()
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 window.removeEventListener('deviceorientationabsolute',compass);window.removeEventListener('deviceorientation',compass)
 watch=null;locating=false;pos=null;headingTime=0
}
function stopLive(){
 clearTimeout(firstFixTimer)
 gpsOrigin=null;returnTrip=false;legNotice=''
 quiet=null;greeted.clear()
 resetPace()
 if((live||usingOSM)&&!record)stopGps()
 live=false;inspected=null;guidance=null;matching=null;track=null;usingOSM=false;spoken='';silence()
}
function reliable(){return valid(pos)&&pos.precise!==false&&Date.now()-pos.time<12000&&Date.now()-pos.time>=-1000}
// Keep the departure on the walkable graph in memory only. Never substitute
// the selected landmark for a missing GPS origin or reverse a stale path.
function armFixTimeout(){
 clearTimeout(firstFixTimer)
 if(!usingOSM||track||returnTrip)return
 firstFixTimer=setTimeout(()=>{
  if(live&&usingOSM&&!track&&!document.hidden)gpsDetail('定位不稳定，请开启精确定位，移到室外后重试。')
 },20000)
}
function beginGPS(back){
 if(blocked.size||live||!place||(back?!gpsOrigin:!targets.includes(place.id)))return
 endWarmup();close();stopCamera()
 gpsIssue='';clearTimeout(timer);$('output').textContent=''
 if(!back)gpsOrigin=null
 returnTrip=back;usingOSM=live=true
 route=null;track=null;matching=null;guidance=null;legNotice=''
 mode='walk';step=0;overview=false
 armFixTimeout()
 draw(false);play('wait');gps()
 if(locating&&warmFix&&Date.now()-warmFix.time<5000&&!pos)pos=warmFix
 warmFix=null;followGPS();updateStatus()
}
function currentPath(){return returnTrip?outdoorToPoint(pos,gpsOrigin):outdoor(pos,place.id)}
function lastMeters(){
 if(returnTrip)return '已靠近出发路段，请核对周边地标。'
 if(usingOSM){
  if(estimatedDorm())return '楼号按校图推断。请在附近道路核对宿舍楼牌和实际入口。'
  if(place.id===0)return '终点在校内路段。请找和平大楼与四维大楼之间的广进门，核对门名。'
  if(place.id===1)return '终点在校内路段。请找体育馆与至善大楼之间的严出门，核对门名。'
  if([31,34,35,36,96].includes(place.id))return '篮球场和食堂的定位点仅差约 5 米。'+(place.id===31?'请找田径场和食堂之间的篮球架。':'请核对田径场旁的食堂楼招牌。')
 }
 return '请根据现场标志确认「'+esc(place.name)+'」。'+esc(place.location||'')
}
function checkArrival(confirm){
 if(!live||inspected)return
 const ok=reliable()&&pos.accuracy<=12&&!(pos.speed>=3.6)
 if(!ok||!guidance?.arriving||!track?.length||vector(pos,track.at(-1)).distance>12){
  const remain=ok&&Number.isFinite(guidance?.remaining)?'路线约剩 '+Math.ceil(guidance.remaining)+' 米。':'请等待稳定的室外定位。'
  show('还不能确认到达','<p>'+remain+'请在终点附近核对现场标志。可随时结束导航。</p>'+row(btn('home','结束导航'),btn('close','继续导航','primary')))
  return
 }
 if(!confirm){
  show('核对终点','<p>'+lastMeters()+'</p>'+row(btn('close','继续导航'),btn('confirmGPS','确认到达','primary')))
  return
 }
 close()
 if(returnTrip){home();play('arrive');note('已回到出发点附近，返程结束');return}
 finishTrip()
}
function nearTurn(g){return !!g?.turn&&g.distance<=Math.max(6,pos.accuracy*1.5)}
function followGPS(){
 if(!live)return
 if(!reliable()){guidance=null;matching?.pause('定位不稳定');return}
 if(usingOSM&&!track){
  track=currentPath()
  if(!track?.length){
   if(returnTrip){home();note('无法连通出发路段，已结束返程。请核对现场路标。')}
   else gpsDetail('当前位置无法接入校园路网。请到校内道路重试，或手选起点。')
   return
  }
  clearTimeout(firstFixTimer)
  if(!gpsOrigin)gpsOrigin={lat:track[0].lat,lng:track[0].lng}
 }
 if(!track)return
 matching??=tracker(track)
 guidance=matching.update(pos)
 if(guidance.reroute&&usingOSM){
  const next=currentPath()
  if(next?.length){
   track=next;matching=tracker(track);guidance=matching.update(pos)
   resetPace();note(returnTrip?'已重新规划返程路线':'已重新规划至地标附近的路线');spoken=''
  }
 }
 const cue=guidance.pause||guidance.uncertain||nearTurn(guidance)?'请停下核对地标':guidance.arriving?(returnTrip?'请核对出发路段':'请核对建筑标志'):guidance.distance<=22&&guidance.turn?'前方路口'+guidance.turn:''
 if(cue!==spoken&&cue&&!(pos.speed>=3.6)){
  speak(cue)
  const turn=cue.includes('左')?'left':cue.includes('右')?'right':''
  if(turn&&canPoint()&&Date.now()-headingTime<2500){
   // Let the first turn animation finish before the next position heartbeat.
   updateStatus()
   gestureUntil=performance.now()+(cam?1100:1650)
   if(cam)play(turn==='left'?'bankLeft':'bankRight')
   else signal(turn,marker?.moving?'lead':'wait')
   buzz('turn')
  }else{resetPace();play('check');buzz('stop')}
 }
 spoken=pos.speed>=3.6?'':cue
}
window.onJincheng=e=>{
 if(['location','error','weakLocation'].includes(e.type))window.dispatchEvent(new CustomEvent('campusfix',{detail:e}))
 if(e.type==='location'&&locating){
  if(!Number.isFinite(e.time)||pos&&e.time<=pos.time)return
  pos=e
  if(warming&&reliable()){warmFix=e;endWarmup();setTimeout(()=>{if(warmFix===e){warmFix=null;showFix()}},12000);return}
  if(record&&reliable()&&record.pts.length<2500){
   const last=record.pts[record.pts.length-1]
   if(!last||vector(last,pos).distance>=6){
    record.pts.push({lat:e.lat,lng:e.lng,accuracy:e.accuracy})
    if($('#count'))$('#count').textContent='已记录 '+record.pts.length+' 点'
   }
  }
  followGPS()
 }else if(e.type==='heading'){heading=e.heading;cameraFacing=e.cameraFacing;headingTime=Date.now()}
 else if(e.type==='headingLost'){headingTime=0;cameraFacing=false}
 else if(e.type==='weakLocation'){guidance=null;pos=null;matching?.pause();note(e.message)}
 else if(e.type==='arCharacter'&&Number.isInteger(e.index)&&names[e.index]){
  cfg.who=e.index;save();spirit?.setCharacter(e.index);draw(false)
 }else if(e.type==='arLegEnd'&&live){
  const action=({'-1':'左转','1':'右转','2':'折返'})[e.turn]
  legNotice=action?'停步核对路口，确认'+action+'后可继续 AR。':e.message||'请核对现场标志。'
  guidance=null;matching=null;pos=null;headingTime=0;resetPace();play('check');draw(false)
  if(inspected)note(legNotice)
 }
 else if(e.type==='power'){low=e.low;spirit?.setStill(cfg.still||low)}
 else if(e.type==='error'){
  if(e.source==='location'){
   if(warming){endWarmup();note('未能获取位置，可在系统设置中检查定位权限');return}
   stopGps();resumeGPS=false
   if(record&&!record.pts.length)record=null
   if(inspected){guidance=null;draw(false)}else if(usingOSM&&!returnTrip){gpsDetail(e.message||'无法定位，请检查权限。');return}else if(live)plan()
   if(dialog.open&&$('#fix'))survey()
  }
  note(e.message)
 }else if(e.type==='saved')note('文件已保存')
 else if(e.type==='arClosed')draw(false)
 updateStatus()
}
function updateStatus(){
 if($('#fix'))$('#fix').innerHTML=status()
 if(!$('#distance')||mode!=='walk')return
 if(inspected&&Date.now()>(inspected.nextCheck||0)){
  const r=approved()
  if(!r||JSON.stringify(r.edgeIds)!==JSON.stringify(inspected.edgeIds)){
   plan();inspectRoute();note('通行条件已变化，请重新核对');return
  }
  inspected.nextCheck=Date.now()+10000
 }
 const g=guidance,good=live&&g&&reliable()
 const arrived=panel.querySelector('[data-go=reached]')
 if(arrived)arrived.hidden=!(good&&g.arriving&&pos.accuracy<=12&&!(pos.speed>=3.6)&&track?.length&&vector(pos,track.at(-1)).distance<=12)
 if(live&&!cam)paintGPS($('#gpsmap'),track||[],reliable()?pos:null,Date.now()-headingTime<4000?heading:null)
 const near=good&&nearTurn(g)
 const safe=good&&!g.pause&&!g.arriving&&!g.uncertain&&!(pos.speed>=3.6)&&canPoint()
 const aligned=safe&&cameraFacing&&Date.now()-headingTime<2500&&Number.isFinite(heading)
 const offset=aligned?(g.bearing-heading+540)%360-180:0
 if(live){
  const clear=safe&&!near&&Date.now()-headingTime<2500&&Number.isFinite(heading)&&(!cam||aligned&&Math.abs(offset)<25)
  accompany(clear)
  noticeScenery(clear&&!spoken)
 }
 const d=good?Math.round(g.distance):0
 if($('#liveHeading'))$('#liveHeading').textContent=!good?'等待室外定位':g.pause||(
  pos.speed>=3.6?'请停稳后核对位置':g.arriving?(returnTrip?'请核对出发路段':'请核对现场标志'):g.uncertain?'停步核对现场标志':near?'停步核对 · '+g.turn:g.turn?d+' 米后'+g.turn:'沿路前行约 '+d+' 米')
 const cue=panel.querySelector('.cue h2')
 if(cue){
  const turn=cue.textContent.match(/左转|右转|向左转|向右转/)
  cue.dataset.turn=turn?(turn[0].includes('左')?'left':'right'):''
 }
 const t=good?(g.pause?'自动进度已暂停':g.arriving?(pos.accuracy>12?'等待定位精度提高至 12 米内':'接近终点，确认后再点「到了」'):'约剩 '+Math.round(g.remaining)+' 米 · '+Math.max(1,Math.ceil(g.remaining/70))+' 分钟')+' · 精度 ±'+Math.round(pos.accuracy)+' 米':live?(pos?.precise===false?'请在系统设置中开启精确位置':pos?.accuracy>20?'当前误差约 '+Math.ceil(pos.accuracy)+' 米，请移至开阔处，等待精度达到 20 米以内':'请在室外开启精确定位，等待信号稳定'):'按现场标志手动翻步 · 路线未实测'
 $('#distance').textContent=inspected&&!locating?'按实测路书手动翻步，未开启定位':(usingOSM&&cam?'© OpenStreetMap contributors · ':'')+t
 if(cam){
  const cue=$('#compass'),actor=$('#sprite')
  // At a corner the heading crosses the old leg's visibility limit. Keep
  // a stationary companion, without projecting a forward path or guessing a turn.
  const holding=near&&pos.accuracy<=12&&!(pos.speed>=3.6)&&canPoint()&&cameraFacing&&
   Date.now()-headingTime<2500&&Number.isFinite(heading)
  const facing=aligned&&Math.abs(offset)<25
  const visible=(facing||holding)&&!cfg.still&&!low
  window.routeGlow?.({active:!!(facing||holding),offset:holding?0:offset,turn:facing?g.turn:'',distance:g?.distance,near,reduced:cfg.still||low,pace:marker?.moving?marker.pace:0})
  actor.classList.toggle('leading',visible)
  if(visible){
   const aim=(holding?50:50+offset*.46).toFixed(1)+'%'
   actor.style.setProperty('--aim',aim)
   $('main').style.setProperty('--aim',aim)
  }
  $('main').classList.toggle('onpath',!!visible&&!near)
  if(holding){
   cameraLost=0;cue.textContent='停步核对现场路标'
  }else if(aligned){
   cameraLost=0
   if(!cue.querySelector('b'))cue.innerHTML='<b>↑</b><span></span>'
   cue.querySelector('b').style.transform='rotate('+offset+'deg)'
   cue.querySelector('span').textContent=facing?'方向提示 · 沿路前行':offset<0?'向左转动手机':'向右转动手机'
  }else{
   cue.textContent=safe?'请竖持手机并核对朝向':'请对照现场标牌'
   if(live){
    cameraLost||=Date.now()
    if(Date.now()-cameraLost>4500){
     stopCamera();draw(false);note('方向或位置不稳定，已切回地图并保留路线')
    }
   }
  }
 }
}
let cameraLost=0
setInterval(updateStatus,1500)
function stopCamera(){
 window.routeGlow?.({active:false})
 cameraLost=0;$('#sprite').classList.remove('leading');$('#compass').textContent=''
 request++;stream?.getTracks().forEach(t=>t.stop());stream=null
 $('video').srcObject=null;cam=false;$('#compass').hidden=$('video').hidden=true;$('main').classList.remove('camera','onpath')
}
async function camera(){
 if(cam){stopCamera();draw(false);return}
 const token=++request
 try{
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:'environment'}},audio:false})
  if(token!==request){media.getTracks().forEach(t=>t.stop());return}
  const videoTrack=media.getVideoTracks()[0]
  if(videoTrack?.getSettings?.()?.facingMode!=='environment'){
   media.getTracks().forEach(t=>t.stop())
   note('无法确认后置相机，请按地图引导。');return
  }
  videoTrack.addEventListener('ended',()=>{
   if(token===request&&stream===media){stopCamera();draw(false);note('相机已中断，请按地图引导。')}
  },{once:true})
  stream=media;$('video').srcObject=media;cam=true;$('#compass').hidden=$('video').hidden=false;draw(false)
 }catch{if(token===request)note('相机不可用，请检查权限。可继续按地图走。')}
}
function canPoint(){
 if(!inspected)return true
 const current=inspected.steps[step]
 if(!current.edgeId||['steps','crossing'].includes(current.kind)||!guidance||guidance.progress==null)return false
 const begin=step?inspected.steps[step-1].index:0
 return guidance.progress>=length(inspected.points.slice(0,begin+1))-2&&guidance.progress<length(inspected.points.slice(0,current.index+1))
}
function ar(){
 if(!canPoint()){note('请先核对路段，台阶和过街处暂停指引');return}
 if(!native||!live||!reliable()||pos.speed>=3.6||!guidance||guidance.arriving||guidance.pause||guidance.uncertain||!Number.isFinite(heading)||Date.now()-headingTime>2500){note('请停步，确认设备方向和室外定位稳定');return}
 if(guidance.distance<Math.max(10,pos.accuracy*2)){note('距转弯或终点过近，请直接核对地标');return}
 close();stopCamera();native.setTravelMode?.(window.travelMode());native.selectCharacter(cfg.who);native.prepareGuide?.(inspected?.steps?.[step]?.text||'',!!cfg.still,!!cfg.haptics)
 native.prepareFlight?.(JSON.stringify({points:track.map(p=>[p.lat,p.lng]),
  lakes:surroundings?.sights.filter(([kind])=>kind==='water').map(([,name,outline])=>outline),
  progress:guidance.progress,end:inspected?length(inspected.points.slice(0,inspected.steps[step].index+1)):length(track)}))
 legNotice='';native.openAR(guidance.bearing,guidance.distance,label(place))
}
let awayAt=null,lastReunion=-Infinity
function leave(){
 awayAt??=Date.now()
 quiet=null
 endWarmup();resumeGPS=resumeGPS||locating
 silence();stopCamera();stopGps();guidance=null;matching=null
}
function resume(){
 const now=Date.now(),away=awayAt===null?0:now-awayAt
 awayAt=null
 if(resumeGPS){resumeGPS=false;armFixTimeout();gps()}
 draw(false)
 if(away>=12000&&away<1800000&&now-lastReunion>=120000&&mode==='home'&&!live&&
    !cfg.who&&!cfg.still&&!low&&!dialog.open&&!document.hidden&&!$('#hunt')?.offsetWidth&&spirit){
  lastReunion=now;play('reunion')
 }
}
document.addEventListener('visibilitychange',()=>document.hidden?leave():resume())
window.addEventListener('pagehide',leave)
window.addEventListener('pageshow',e=>{if(e.persisted)resume()})
function avoid(){
 const list=route?.segments||[]
 const selected=step<0?0:route.steps[step].index
 show('本次行程避开路段',
 '<p>选一段路，在沙盘上看清位置后再确认。只影响本次示意路线。离开本次行程后恢复。</p>'+
 [...blocked.values()].map(e=>btn('unblock',e.label+' · 撤销避开','item',e.key)).join('')+
 list.map(e=>btn('preview',`<span>${e.index===selected?'当前':e.index+1}</span><span class="grow">${e.label}<small>约 ${e.meters} 米</small></span>${icon('next')}`,'item',e.index)).join('')+
 (list.length?'':'<p>没有可避开的其他路段。</p>'))
}
function preview(i){
 close();stopCamera();previewBlock=route.segments[i];overview=false;theme()
 $('aside').innerHTML=''
 panel.innerHTML='<h2>'+previewBlock.label+'</h2><p>红色虚线为待避开路段，仅对本次行程生效。请确认这是遇到封闭的路段。</p>'+row(btn('cancelBlock','取消'),btn('block','避开并重算','primary'))
 sync()
}
function run(go,id){
 const i=Number(id)
 switch(go){
 case 'close':close();break
 case 'back':back();break
 case 'home':home();break
 case 'overview':overview=!overview;theme();if(overview)focus(null,null,null,-1,true);else sync();break
 case 'plus':zoom(1.34);break
 case 'minus':zoom(.76);break
 case 'theme':case 'sun':cfg.theme=go==='sun'?(cfg.theme+1)%3:i;cfg.manualLight=true;save();draw(false);close();break
 case 'portrait':show('春知意 · 花间拾玉','<img alt="春知意精修立绘" style="width:100%;height:55dvh;object-fit:contain;background:linear-gradient(150deg,#dceee5,#fff0df);border-radius:20px" src="'+window.artURL('characters/portrait.webp')+'"><p>眉间花钿、腰间碧玉与珍珠链。春知意 4.7 · 同一造型用于飞行与步行。</p>'+btn('cast','返回花灵'));break
 case 'atelier':{
  if(live||cam||document.querySelector('.atelier'))break
  const d=document.createElement('dialog')
  d.className='atelier';d.setAttribute('aria-label','花灵近影')
  document.body.append(d);d.showModal()
  let destroy
  d.onclose=()=>{destroy?.();d.remove()}
  import('./characters/index.js').then(({createSpirit})=>{
   if(!d.open)return
   const faces=names.map((_,i)=>window.artURL('characters/'+i+'-face.webp'))
   destroy=window.mountAtelier(d,createSpirit,cfg.who,faces,()=>d.close(),cfg.still||low)
  }).catch(()=>{d.close();note('花灵近影暂不可用')})
  break
 }
 case 'cast':cast();break
 case 'who':cfg.who=i;save();spirit?.setCharacter(i);close();draw(false);if(mode==='walk')signal('wave','wait');else play('wave');note(names[i]+'　'+voices[i]);break
 case 'replay':{
  updateStatus()
  const cue=panel.querySelector('.cue h2')
  if(mode==='walk'&&cue)speak(cue.textContent,true)
  break
 }
 case 'act':close();if(cfg.still)note('请先在偏好里关闭减少动态效果');else play(id);break
 case 'pathPreview':{
  const path=warmFix&&Date.now()-warmFix.time<12000&&outdoor?.(warmFix,place.id)
  if(!path?.length){showFix();note('位置已过期，请重新定位');break}
  show('到'+label(place),'<p>蓝点是定位时的位置，橙点是目的地附近道路。请以现场入口和路标为准。</p><div class="path-frame"><div id="pathPreview"></div></div>'+row(btn('close','返回'),btn('osm','开始导航','primary')))
  paintGPS($('#pathPreview'),path,warmFix,null)
  break
 }
 case 'locate':warmup(true);break
 case 'gate':search(true,'','校门');break
 case 'food':search(false,'','食堂');break
 case 'saveDorm':cfg.dormId=cfg.dormId===place.id?null:place.id;save();draw(false);break
 case 'immersive':show('实景引路','<p>请停步后举起手机，注意周围车辆和行人。</p>'+btn('ar','地面 AR · 花灵带路','item')+btn('cam','相机方向指引','item'));break
 case 'search':search();break
 case 'journey':search(false,'','',id);break
 case 'explore':endWarmup();window.exploreCampus();break
 case 'clue':window.exploreCampus(place.parentId??place.id);break
 case 'demo':close();endWarmup();window.exploreCampus('demo');break
 case 'journal':close();window.Journal.open();break
 case 'history':search(false,'','最近');break
 case 'favorites':search(false,'','收藏');break
 case 'quick':search(false,i===2?'快递':'',['教学','食堂','','办事','全部'][i]);break
 case 'origin':search(true);break
 case 'cat':category=id;query='';$('#query').value='';list();break
 case 'pick':chooseDestination(savedPlace(Number.isInteger(i)?i:id));break
 case 'previewResult':chooseDestination(results[0]);break
 case 'result':if(isOrigin)pick(results[i]);else chooseDestination(results[i]);break
 case 'common':cfg.origin=place.id;save();if(!route&&!live)start=place;close();note('已设置常用起点');break
 case 'clear':cfg.recent=[];save();list();draw(false);break
 case 'fav':{const k=placeKey(place);cfg.fav=cfg.fav.includes(k)?cfg.fav.filter(n=>n!==k):[k,...cfg.fav];save();draw(false);break}
 case 'detail':detail();break
 case 'more':more();break
 case 'install':install();break
 case 'download':downloadOffline();break
 case 'help':help();break
 case 'permissions':native.settings();break
 case 'plan':if(mode==='detail')search(true);else plan();break
 case 'manualStart':if(isOrigin)pick(P[i]);break
 case 'locOptions':{
  const dist=Number.isFinite(guidance?.remaining)&&reliable()?Math.round(guidance.remaining):null
  show('我的位置 → '+label(place),'<p>'+(dist!==null?'剩余约 '+dist+' 米 · 步行约 '+Math.max(1,Math.ceil(dist/70))+' 分钟':esc(guidance?.pause||'正在获取当前位置'))+'</p><p>'+lastMeters()+'</p>'+window.travelOptions()+btn('retryFix','重新定位','item')+btn('manualGPS','改用地标起点','item')+btn('search','更换目的地','item'))
  break
 }
 case 'manualGPS':close();gpsDetail('');search(true);break
 case 'retryFix':close();gpsDetail('');beginGPS(false);break
 case 'return':if(gpsOrigin){beginGPS(true);break}
 case 'swap':[start,place]=[place,start];plan();break
 case 'steps':steps();break
 case 'walk':advance(0);break
 case 'prev':advance(step-1);break
 case 'next':advance(step+1);break
 case 'reached':case 'confirmGPS':checkArrival(go==='confirmGPS');break
 case 'step':advance(i);break
 case 'packages':packages();break
 case 'rollback':reviewPack(localBank.backup);break
 case 'disablePack':if(writeBank({...localBank,backup:activePack?localBank.current:localBank.backup,current:null},null))packages();break
 case 'verified':inspectRoute();break
 case 'closeEdge':{
  const r=confirmedPreview()
  if(!r)break
  if(r.edgeIds[i])closedEdges.add(r.edgeIds[i])
  inspectRoute();break
 }
 case 'resetEdges':closedEdges.clear();inspectRoute();break
 case 'approved':inspected=confirmedPreview();if(inspected)followInspected(0);break
 case 'reviewGPS':if(locating){stopGps();guidance=null;matching=null}else gps();draw(false);break
 case 'reviewPhoto':photoGuide();break
 case 'clearPhotos':if(confirm('移除本机保存的全部来向照片？'))localPhoto('clear').then(()=>note('已移除本机来向照片')).catch(()=>note('未能移除，请检查存储'));break
 case 'reviewPrev':followInspected(step-1);break
 case 'reviewNext':followInspected(step+1);break
 case 'reviewAvoid':{
  const item=inspected?.steps[step]
  if(item)closedEdges.add(item.kind==='entrance'?inspected.entranceId:item.edgeId)
  plan();inspectRoute();break
 }
 case 'reviewBack':plan();inspectRoute();break
 case 'field':if(live||record){note('请先结束定位引导或保存轨迹');break}location.assign('./field/index.html');break
 case 'avoid':avoid();break
 case 'preview':preview(i);break
 case 'cancelBlock':previewBlock=null;draw();break
 case 'block':if(previewBlock){blocked.set(previewBlock.key,previewBlock);plan()}break
 case 'unblock':blocked.delete(id);close();plan();break
 case 'lost':play('check');show('重新找路','<p>先停下，核对最近的建筑标志。若道路封闭，请遵照现场指示。</p>'+btn('avoid','避开封闭路段','item')+btn('origin','从附近地标重新规划','item')+btn('report','记录封路或信息有误','item')+btn('steps','回看全部步骤','item'));break
 case 'onward':start=place;home();search();break
 case 'report':report();break
 case 'store':cfg.reports.unshift({name:place.name,date:new Date().toLocaleDateString(),kind:$('#kind').value,text:$('#desc').value});save();reports();break
 case 'reports':reports();break
 case 'export':download(cfg.reports);break
 case 'remove':cfg.reports.splice(i,1);save();reports();break
 case 'cam':if(dialog.open)close();camera();break
 case 'ar':if(dialog.open)close();ar();break
 case 'survey':endWarmup();survey();break
 case 'gps':if(locating){stopGps();if(inspected){guidance=null;draw(false)}else if(live)plan()}else gps();survey();break
 case 'record':if(!route)break;record={name:start.name+' → '+place.name,key:key(),pts:[]};gps();survey();break
 case 'finish':if(!check(record.pts)){note('轨迹过短或中断超过 90 米，请重新检查');break}
 cfg.tracks[record.key]=record.pts;save();record=null;stopGps();if(mode==='plan')plan();survey();break
 case 'discard':record=null;if(!live)stopGps();survey();break
 case 'share':download({key:id,pts:cfg.tracks[id]});break
 case 'delete':if(confirm('删除本机的这条轨迹？')){delete cfg.tracks[id];save();if(mode==='plan')plan();survey()}break
 case 'use':close();blocked.clear();[start,place]=id.split('-').map(k=>P[k]);plan();break
 case 'osm':beginGPS(false);break
 case 'live':if(blocked.size)break;live=true;advance(0);gps();followGPS();updateStatus();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-go]');if(b)run(b.dataset.go,b.dataset.id)
})
document.addEventListener('change',e=>{
 const k=e.target.dataset.setting
 if(k){cfg[k]=e.target.checked;save();theme();if(k==='sound')cfg.sound?speak('语音引路已开启'):silence()}
})
window.onJinchengBack=()=>{
 const overlay=Array.from(document.querySelectorAll('dialog[open]')).reverse().find(d=>d!==dialog&&d.id!=='hunt')
 if(overlay){
  if(overlay.requestClose)overlay.requestClose()
  else if(overlay.dispatchEvent(new Event('cancel',{cancelable:true})))overlay.close()
  return true
 }
 if(window.closeHunt?.())return true
 if(mode==='home'&&!dialog.open)return false
 back();return true
}

// Signed files carry the exact bytes reviewed by the publisher. Never use
// envelope metadata for routing. The first key is checked out of band.
const bankKey='jincheng-road-pack-1'
let bankRaw=null,bankError='',activePack=null,checking=false
let localBank=readBank(), noStairs=false, inspected=null,closedEdges=new Set()
function readBank(){
 try{
  bankRaw=localStorage.getItem(bankKey)
  if(bankRaw!==null){
   const loaded=JSON.parse(bankRaw)
   if(Array.isArray(loaded?.withdrawn)&&loaded.withdrawn.every(v=>typeof v==='string')&&
     (loaded.pin===undefined||/^[0-9a-f]{64}$/.test(loaded.pin)))return loaded
   throw Error()
  }
 }catch{bankError='无法读取停用清单，已暂停本地路网。请先恢复原始资料。'}
 return {current:null,backup:null,withdrawn:[]}
}
function writeBank(bank,usable){
 try{
  if(bankError||localStorage.getItem(bankKey)!==bankRaw){
   note('本地路网已变化，请重新打开应用后核对');return false
  }
  const raw=JSON.stringify(bank)
  localStorage.setItem(bankKey,raw)
  bankRaw=raw;localBank=bank;activePack=usable;inspected=null
  return true
 }catch{note('本机空间不足，原有资料仍保留');return false}
}
function unpackBytes(value){
 if(typeof value!=='string'||!value.length)throw Error('签名资料不完整')
 const raw=atob(value)
 if(btoa(raw)!==value)throw Error('文件编码异常')
 return Uint8Array.from(raw,c=>c.charCodeAt(0))
}
async function authenticate(file,restore=false){
 const signed=file?.format==='jincheng-road-signed-v1'
 if(!signed){
  if(localBank.pin||['format','signature','publicKey','payload'].some(k=>Object.prototype.hasOwnProperty.call(file||{},k)))
   throw Error('请使用已绑定发布方的签名包')
  return {pack:file}
 }
 if(Object.keys(file).length!==4)throw Error('签名包有多余字段')
 const subtle=globalThis.crypto?.subtle
 if(!subtle)throw Error('请使用支持验签的安全浏览器或安卓客户端')
 const spki=unpackBytes(file.publicKey),sig=unpackBytes(file.signature),bytes=unpackBytes(file.payload)
 if(sig.length!==64||bytes.length>1500000)throw Error('签名或文件长度异常')
 const key=await subtle.importKey('spki',spki,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 if(!await subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,bytes))throw Error('签名不匹配，请重新获取原件')
 const pin=Array.from(new Uint8Array(await subtle.digest('SHA-256',spki)),n=>n.toString(16).padStart(2,'0')).join('')
 if((restore||localBank.pin)&&pin!==localBank.pin)throw Error('发布方与本机绑定的指纹不一致')
 return {pack:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),pin}
}
function campusNetwork(pack){
 if(!campusScope)throw Error('缺少校区范围，已暂停路网')
 if((pack?.testOnly||/^unit-only/.test(pack?.version))&&
    !(location.hostname==='127.0.0.1'&&navigator.webdriver===true))throw Error('虚构测试包不能用于实际引路')
 return verifiedNetwork(pack,campusScope)
}
async function restoreBank(){
 if(!localBank.current)return
 checking=true
 try{
  await outdoorReady
  const {pack}=await authenticate(localBank.current,true)
  campusNetwork(pack)
  if(!bankError)activePack=pack
 }catch{activePack=null}
 finally{checking=false}
}
restoreBank()
window.addEventListener('storage',e=>{
 if(e.storageArea!==localStorage||e.key!==null&&e.key!==bankKey)return
 bankError='路网资料已在其他页面更改，请重新打开应用。'
 activePack=null
 if(inspected){plan();note(bankError)}
})
async function reviewPack(file){
 const origin=$('#importPack')
 try{
  await outdoorReady
  const {pack,pin}=await authenticate(file)
  if(!origin?.isConnected||bankError||live||record||checking)return
  const network=campusNetwork(pack),first=pin&&!localBank.pin
  const proof=first?'<p>文件签名有效。请从发布方独立获取 64 位公钥指纹，核对后本机只接受同一发布方的签名包。绑定后不能恢复未签名包。</p><input id="fingerprint" aria-label="发布方公钥指纹" placeholder="粘贴发布方公钥指纹" style="width:100%;box-sizing:border-box" autocomplete="off" spellcheck="false">':
   pin?'<p>签名有效，发布方与绑定指纹一致。</p>':'<p>未签名的本地资料，仅限人工核对。无法验证发布方身份。</p>'
  show('确认本地路网来源',
   `<h3>${esc(pack.source)} · ${esc(network.version)}</h3><p>${pack.nodes.length} 个节点，${pack.edges.length} 条路径。有效至 ${esc(pack.expiresAt)}。</p>`+proof+
   '<p>签名无法证明道路开放。请确认授权、复核人员和现场证据。历史停用清单会保留。</p>'+
   '<label class="item"><input id="trusted" type="checkbox">我已核实来源及现场证据</label><button id="applyPack" class="primary" disabled>使用该路网</button>')
  const ready=()=>$('#trusted').checked&&(!first||$('#fingerprint').value.replace(/[:\s]/g,'').toLowerCase()===pin)
  const refresh=()=>$('#applyPack').disabled=!ready()
  if(first)$('#fingerprint').oninput=refresh
  $('#trusted').onchange=refresh
  $('#applyPack').onclick=()=>{
   if(!ready())return
   try{campusNetwork(pack)}catch{note('资料已失效');return}
   const backup=first?null:activePack?localBank.current:localBank.backup
   if(writeBank({current:file,backup,pin,withdrawn:[...new Set([...localBank.withdrawn,...(pack.withdrawn||[])])]},pack))packages()
  }
 }catch(err){if(origin?.isConnected)note('无法导入 · '+err.message.slice(0,90))}
}

function packages(){
 if(live||record){note('请先退出定位或结束记录');return}
 if(checking){note('正在核对本机资料，请稍后再试');return}
 if(bankError){show('入口与通行资料','<p>'+bankError+'</p>');return}
 if(activePack){try{campusNetwork(activePack)}catch{activePack=null}}
 const current=activePack
 show('入口与通行资料',`<p>${current?'已导入 '+esc(current.version)+' · '+esc(current.source):'未安装现场复核路网。沙盘和公开路网不能证明入口开放或全程无台阶。'}</p>
 ${localBank.current&&!current?'<p>当前文件损坏、过期或未通过验签，已停用。请恢复备份或导入有效文件。</p>':''}
 ${localBank.pin?'<p style="overflow-wrap:anywhere">已绑定发布方 · '+esc(localBank.pin)+'</p>':''}
 <p>仅导入经过现场双人复核的 JSON 发布包。试走记录、个人轨迹和现场记录均不能直接充当发布包。</p>
 <input type="file" id="importPack" accept=".json,application/json">`+
 (localBank.backup?btn('rollback','检查并恢复备份','item'):'')+
 (current?btn('disablePack','停用此包','item'):'')+
 (mode==='plan'?btn('verified','检查当前行程','item'):'')+
 btn('clearPhotos','移除本机所有来向照片','item'))
 $('#importPack').onchange=async e=>{
  try{
   const file=e.target.files[0]
   if(!file)return
   if(file.size>2100000)throw Error('文件超过 2.1 MB')
   const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))
   if(!e.target.isConnected)return
   e.target.value=''
   if(!parsed?.format&&file.size>1500000)throw Error('文件超过 1.5 MB')
   reviewPack(parsed)
  }catch(err){note('无法导入 · '+err.message.slice(0,90))}
 }
}
function approved(){
 if(bankError||!activePack||blocked.size)return null
 try{
  return campusNetwork(activePack).route(start.id,place.id,
   {stepFree:noStairs,blocked:[...localBank.withdrawn,...closedEdges]})
 }catch{return null}
}
let routePreview=null
function confirmedPreview(){
 const latest=approved()
 if(!latest||routePreview?.pack!==activePack||latest.entranceId!==routePreview.route.entranceId||
    JSON.stringify(latest.edgeIds)!==JSON.stringify(routePreview.route.edgeIds)){
  inspectRoute()
  note('路线或入口已变化，请重新核对')
  return null
 }
 return latest
}
function inspectRoute(){
 const r=approved()
 routePreview=r?{pack:activePack,route:r}:null
 let message=blocked.size?'已避开示意路段，无法确定它与实测道路的对应关系。':!activePack?'尚无实测包，无法确认通往开放入口的路线。':'没有满足条件的有效路线。请核对资料有效期、开放时段和封闭路段。'
 show('入口与通行',`<label class="item"><span class="grow">只看全程确认无台阶的路线</span><input id="stepfree" type="checkbox" ${noStairs?'checked':''}></label>`+
 (r?`<h3>${esc(r.entrance)}</h3><p>本地资料 · ${esc(activePack.version)}　约 ${Math.round(r.meters)} 米 · ${Math.ceil(r.minutes)} 分钟</p>`+
  btn('approved','对照实测路线','primary')+
  r.steps.map((s,i)=>bar(`<span class="grow">${i+1}　${esc(s.text)}</span>`,(s.edgeId||r.edgeIds[i])?btn('closeEdge','本次避开','short',i):'')).join(''):
  '<p>'+message+'</p>')+
 (closedEdges.size?btn('resetEdges','清除本次实测路段与入口避让','item'):'')+
 btn('packages','管理本地路网包','item'))
 $('#stepfree').onchange=e=>{noStairs=e.target.checked;inspectRoute()}
}
function followInspected(i){
 close()
 const r=approved()
 if(!r||!inspected||JSON.stringify(r.edgeIds)!==JSON.stringify(inspected.edgeIds)){
  stopCamera();stopGps();plan();inspectRoute();return
 }
 if(i<0){plan();inspectRoute();return}
 if(i>=r.steps.length){advance(route.steps.length);return}
 inspected=r
 step=i;mode='walk';live=true;track=r.points
 draw();speak(r.steps[i].text);play('wait')
}
function showInspected(){
 const item=inspected.steps[step],n=inspected.steps.length
 return bar(btn('reviewBack','‹ 实测路书','link'),btn('reviewGPS',locating?'停用 GPS':'开启 GPS','link'),btn('reviewAvoid','这里不通','link'))+
  `<h2>${esc(item.text)}</h2>`+bar(`<small>${step+1} / ${n} · ${esc(inspected.entrance)}</small>`,btn('reviewPhoto','来向照片','link'))+'<p id="distance"></p>'+
  row(btn('reviewPrev','上一步'),btn('cam',cam?'地图':'看前方'),...(native?[btn('ar',legNotice?'继续 AR':'AR')]:[]),btn('reviewNext',step===n-1?'到达':'下一步','primary'))
}


function restoreTrip(){
 try{
  const j=JSON.parse(sessionStorage.getItem('journey'))
  if(!j||Date.now()-j.time>3600000||!P[j.from]||!P[j.to]||j.from===j.to)return false
  start=building(P[j.from]);place=building(P[j.to])
  if(start.id===place.id){place=null;sessionStorage.removeItem('journey');return false}
  if(start.id!==j.from||place.id!==j.to){plan();return true}
  blocked=new Map(j.blocked)
  plan()
  if(route&&Number.isInteger(j.step)&&route.steps[j.step])advance(j.step)
  note('已恢复上次行程，相机与定位需手动开启')
  return true
 }catch{return false}
}
if(!restoreTrip()){draw();warmup()}
import('./characters/index.js').then(m=>{spirit=m.createSpirit($('#sprite'),cfg.who);document.body.dataset.travel=window.travelMode();spirit.setTravelMode(window.travelMode());spirit.setStill(cfg.still||low);play('wave')}).catch(()=>note('花灵资源暂不可用，地图可继续使用'))
if('serviceWorker' in navigator&&!native)navigator.serviceWorker.register('./sw.js').catch(()=>{})

let downloading=false,downloadWatch,offlineState='下载完整离线资源 · 约 42 MB'
function watchDownload(){
 clearTimeout(downloadWatch)
 if(downloading)downloadWatch=setTimeout(()=>{
  downloading=false
  offlineState='下载进度中断，点击继续检查'
  const button=$('[data-go="download"]')
  if(button)button.textContent=offlineState
 },90000)
}
navigator.serviceWorker?.addEventListener('message',e=>{
 const {done,total,failed}=e.data||{}
 if(!total)return
 downloading=done!==total;watchDownload()
 offlineState=downloading?'离线准备中 '+Math.floor(done/total*100)+'%':failed?'有 '+failed+' 项未完成，点击重试':'离线资源已就绪 · 可断网检查'
 const b=$('[data-go="download"]')
 if(b)b.textContent=offlineState
 if(!downloading)note(offlineState)
})
async function downloadOffline(){
 if(downloading)return
 if(!navigator.serviceWorker){note('需要在 Safari 或 Chrome 中通过 HTTPS 打开');return}
 downloading=true
 const b=$('[data-go="download"]')
 b.textContent='正在准备，请保持页面打开…'
 try{
  const sw=await Promise.race([navigator.serviceWorker.ready,new Promise((_,fail)=>setTimeout(fail,25000))])
  sw.active.postMessage('download');watchDownload()
 }catch{downloading=false;b.textContent='初始化未完成，请联网重试'}
}
function install(){
 show('安装与离线使用',native?'<p>安卓版已内置全部沙盘、路书和花灵资源，可断网运行。</p>':
 '<h3>iPhone / iPad</h3><p>在 Safari 中打开此页，点分享 → 添加到主屏幕 → 添加。如有「作为网页 App 打开」请开启。回到桌面打开锦城引路，再下载离线资源。</p><h3>Android</h3><p>可用浏览器安装网页应用，或下载安卓版获取原生 AR 功能。请使用系统浏览器打开下载链接。</p><a href="https://github.com/Fairy-fly/JinchengAR/releases/latest/download/JinchengAR.apk">下载安卓 APK ↗</a><h3>离线准备</h3><p>保持前台并等待下载完成。系统清除网站数据后需重新下载。</p>'+btn('download',offlineState,'primary'))
}



// Users link a local photo to one version and direction. Bundles contain IDs only.
function localPhoto(op,key,value){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('jc-directions',1)
  open.onerror=()=>reject(open.error)
  open.onupgradeneeded=()=>open.result.createObjectStore('photos')
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('photos',op==='get'?'readonly':'readwrite'),table=tx.objectStore('photos')
   const request=op==='put'?table.put(value,key):op==='clear'?table.clear():table[op](key)
   tx.oncomplete=()=>{db.close();resolve(request.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function photoGuide(){
 if(!inspected)return
 const item=inspected.steps[step],key=JSON.stringify([activePack.source,activePack.version,item.photo])
 show('路口照片',`<h3>${esc(item.text)}</h3><p>来向照片编号 · ${esc(item.photo)}</p>
 <img alt="本机保存的路口参考照片" id="refimg" class="preview" hidden>
 <p id="photoState">正在检查本机照片…</p>
 <input aria-label="添加本地照片" id="photoFile" type="file" accept="image/*">
 <p>请核对照片编号、站位与朝向。只选有权使用且不含人脸、车牌的照片。照片会保存在此设备，随时可以移除。</p>
 <button id="forgetPhoto" hidden>移除此照片</button>`)
 const img=$('#refimg'),label=$('#photoState'),file=$('#photoFile'),forget=$('#forgetPhoto')
 function display(blob){
  img.hidden=forget.hidden=!blob
  if(blob){
   const src=URL.createObjectURL(blob)
   img.onload=img.onerror=()=>URL.revokeObjectURL(src)
   img.src=src
  }
  label.textContent=blob?'本机对照图 · 请以现场标志为准':'暂无对应照片。可从相册添加。'
 }
 file.disabled=true
 try{
  const saved=await localPhoto('get',key)
  display(saved?new Blob([saved.bytes],{type:saved.type}):null)
 }catch{label.textContent='本机存储不可用，只能临时查看'}
 file.disabled=false
 file.onchange=async()=>{
  const f=file.files[0]
  if(!f)return
  if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024){
   label.textContent='请使用不超过 12 MB 的 JPEG、WebP 或 PNG 照片';return
  }
  if(!confirm('将这张照片关联到 '+item.photo+'？若已有照片将替换。'))return
  label.textContent='保存中…'
  try{
   await localPhoto('put',key,{bytes:await f.arrayBuffer(),type:f.type})
   display(f)
  }catch{display(f);label.textContent='保存失败，仅临时显示'}
 }
 forget.onclick=async()=>{
  try{await localPhoto('delete',key);file.value='';display(null)}catch{label.textContent='移除失败，请检查设备存储'}
 }
}


// Direct classroom preview only on explicit links. Never opens the camera automatically.
if(mode==='home'&&['#demo','#flight'].includes(location.hash))window.exploreCampus(location.hash.slice(1))
