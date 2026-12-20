import {focus,zoom} from './map.js'
import {icon} from './icons.js'
import {paintGPS} from './gpsmap.js'
import {valid,check,follow,length,vector} from './geo.js'
const $=s=>document.querySelector(s),P=Campus.places,dialog=$('dialog'),article=$('article'),panel=$('section'),native=window.Jincheng
const names=['春知意','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠']
const voices=['风正好，一起走吧。','出发！我先去前面看看。','慢慢来，看清路口再转弯。','我会安静地陪着你。','路线已整理好，随时出发。','跟着星光，慢慢逛。']
const themes=['午后','黄昏','夜间'],art=['day','dusk','night']
const btn=(go,label,cls='',id='')=>`<button data-go="${go}" data-id="${id}" class="${cls}">${label}</button>`
const round=(go,k,title,cls='')=>`<button data-go="${go}" title="${title}" aria-label="${title}" class="icon ${cls}">${icon(k)}</button>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
const bar=(...items)=>'<div class="bar">'+items.join('')+'</div>'
let cfg={who:0,theme:0,fav:[],recent:[],reports:[],tracks:{},still:matchMedia('(prefers-reduced-motion: reduce)').matches,sound:false,origin:0}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('path2')||'{}'))}catch{}
function save(){try{localStorage.setItem('path2',JSON.stringify(cfg))}catch{note('本机存储空间不足，本次更改无法保留')}}
let timer,spirit,place=null,start=P[cfg.origin],route=null,step=-1,mode='home',isOrigin=false,results=[],query='',category='',cam=false,stream,request=0,overview=false
let pos,heading,headingTime=0,watch=null,record=null,guidance=null,track=null,cursor=0,live=false,lastOff=false
function note(s){
 const o=$('output')
 ;(dialog.open?article:document.body).append(o);o.textContent=s;clearTimeout(timer)
 timer=setTimeout(()=>{o.textContent='';document.body.append(o)},3000)
}
function show(title,content){
 document.body.append($('output'));article.innerHTML=bar('<h2>'+title+'</h2>',round('close','close','关闭'))+content
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function close(){document.body.append($('output'));dialog.close()}
dialog.oncancel=e=>{e.preventDefault();close()}
dialog.onclick=e=>{if(e.target===dialog)close()}
function speak(t){if(cfg.sound&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';speechSynthesis.speak(u)}}
function play(action){if(!cfg.still)spirit?.play(action)}
function theme(){
 $('main').className=art[cfg.theme]+(cam?' camera':'')
 $('#map').src='art/'+art[cfg.theme]+'.webp'
 document.body.classList.toggle('still',cfg.still)
 $('#sprite').hidden=cfg.still||overview
 spirit?.setStill(cfg.still)
 $('#terrain').hidden=live||cam
 $('#gpsmap').hidden=!live||cam
}
function sync(){focus(place,start,route,step,overview)}
const label=p=>p.name+(p.room?' · '+p.room:'')
function draw(move=true){
 theme()
 const avatar=btn('cast',`<img src="characters/${cfg.who}-face.webp" alt="更换向导 · ${names[cfg.who]}">`,'avatar icon')
 $('header').innerHTML=mode==='home'?btn('search',icon('search')+' 搜地点、教室或服务','search grow')+avatar:
 `<div class="bar grow">${round('back','back','返回')}<b class="grow">${label(place)}</b>${round('more','dots','更多操作')}</div>`+avatar
 $('aside').innerHTML=cam||live?'':round('overview','map','全景沙盘')+round('sun','sun','切换光照')+round('plus','plus','放大')+round('minus','minus','缩小')
 const dest=place&&label(place)
 let html=''
 if(mode==='home'){
  html=bar(`<div><div class="eyebrow">JINCHENG　/　${themes[cfg.theme]}</div><h1>锦城引路</h1></div>`,btn('more','我的','short'))+
   '<p>'+names[cfg.who]+'　'+voices[cfg.who]+'</p>'+row(...['上课','吃饭','取件','办事','更多'].map((t,i)=>btn('quick',icon(['class','food','box','card','dots'][i])+t,'home',i)))+
   '<nav>'+[...new Set([...cfg.recent,17,0,6,41])].slice(0,5).map(i=>btn('pick',P[i].name,'short',i)).join('')+'</nav>'
 }else if(mode==='detail'){
  html=bar('<h2>'+dest+'</h2>',round('fav','star',cfg.fav.includes(place.id)?'取消收藏':'收藏',cfg.fav.includes(place.id)?'primary':''))+
   '<p>'+place.location+'</p>'+row(btn('detail','认楼与说明'),btn('plan','去这里','primary'))
 }else if(mode==='plan'){
  html=bar(btn('origin',icon('pin')+' '+start.name+' 出发','link'),round('swap','swap','交换起终点'))+
   '<h2>到 '+dest+'</h2><p>沙盘估算约 '+route.meters+' 米 · '+route.minutes+' 分钟，入口与通行情况待核。</p>'+
   (track?btn('live','沿本地实走轨迹导航 · '+Math.round(length(track))+' 米','link'):'')+
   row(btn('steps','分步路书'),btn('walk','按地标出发','primary'))+
   (targets.includes(place.id)?btn('osm','从当前位置 GPS 引路 · 试用','link'):'')
 }else if(mode==='walk'&&live){
  html=bar('<b>'+(usingOSM?'GPS · 至地标附近':'本地实走轨迹')+'</b>',btn('back','退出定位','link'))+
   '<h2 id="liveHeading">等待定位</h2><p id="distance"></p>'+
   row(btn('plan','路书'),btn('cam',cam?'地图':'看前方'),...(native?[btn('ar','AR')]:[]),btn('reached','到了','primary'))
 }else if(mode==='walk'){
  const s=route.steps[step],end=step===route.steps.length-1
  html=bar(btn('steps',`地标 ${step+1} / ${route.steps.length} · 示意`,'link'),btn('lost','走错或不通','link'))+
  `<h2>${s.text}</h2><progress value="${step+1}" max="${route.steps.length}"></progress><p id="distance"></p>`+
  row(btn('prev',step?'上一步':'路线'),btn('cam',cam?'地图':'看前方'),btn('next',end?'确认到达':'下一步','primary'))
 }else if(mode==='arrive'){
  html='<div class="eyebrow">已确认到达</div><h2>'+dest+'</h2><p>'+place.location+'</p>'+row(btn('detail','楼内提示'),btn('return','返程'),btn('onward','下一程','primary'))
 }
 panel.innerHTML=html
 if(move&&!live)sync()
 updateStatus()
}
function pick(p){
 close();overview=false
 if(isOrigin){
  isOrigin=false
  if(p.id===place.id){note('起点和终点相同，请重新选择');return}
  start=p;plan();return
 }
 stopCamera();stopLive()
 place=p;route=null;mode='detail';step=-1
 cfg.recent=[p.id,...cfg.recent.filter(id=>id!==p.id)].slice(0,10)
 save();draw();play('curious')
}
function plan(){
 stopCamera();stopLive()
 if(start.id===place.id){isOrigin=true;search(true);return}
 route=Campus.route(start.id,place.id);step=-1;mode='plan'
 track=cfg.tracks[key()]||cfg.tracks[place.id+'-'+start.id]?.slice().reverse()||null
 draw();play('guide')
}
function key(){return start.id+'-'+place.id}
function home(){
 close();stopCamera();stopLive();place=null;route=null;step=-1;mode='home';isOrigin=false;overview=false;draw()
}
function back(){
 if(dialog.open){close();return}
 if(cam){stopCamera();draw();return}
 if(mode==='walk'){plan();return}
 if(mode==='plan'){route=null;mode='detail';draw();return}
 home()
}
function advance(i){
 close()
 if(i<0){plan();return}
 if(i>=route.steps.length){
  stopCamera();stopLive();mode='arrive';route=null;step=-1;draw();play('arrive');speak('已到达'+place.name);return
 }
 mode='walk';step=i;draw()
 const t=route.steps[i].text
 play(t.includes('左')?'left':t.includes('右')?'right':i===0?'fly':'guide');speak(t)
}
function search(origin=false,q='',cat=''){
 query=q;category=cat;isOrigin=origin
 show(origin?'从哪里出发':'找地点',`<input id="query" type="search" placeholder="试试 X305、老校门、饭卡丢了" autocomplete="off" aria-label="搜索校园" value="${esc(q)}"><nav id="categories"></nav><div id="list"></div>`)
 $('#query').oninput=e=>{query=e.target.value;category='';list()}
 list();if(!cat&&!q)$('#query').focus()
}
function list(){
 $('#categories').innerHTML=['全部','收藏','最近','教学','宿舍','食堂','生活','办事','商店','校门','运动','景观'].map(c=>btn('cat',c,'short '+((category||'全部')===c?'primary':''),c)).join('')
 results=query.trim()?Campus.search(query.trim()):category==='收藏'?cfg.fav.map(i=>P[i]):category==='最近'?cfg.recent.map(i=>P[i]):P.filter(p=>!category||category==='全部'||p.category===category)
 $('#list').innerHTML=(category==='最近'?btn('clear','清空最近记录','link'):'')+(results.map((p,i)=>btn('result',`<span>${p.category}</span><span class="grow">${label(p)}<small>${p.location}</small></span>${icon('next')}`,'item',i)).join('')||'<p>这里还没有地点。试试楼名或分区。</p>')
}
function steps(){
 show('步行路书',`<p>${start.name} → ${place.name} · 仅作示意，距离为沙盘估算。以现场道路、标牌和开放入口为准。</p>`+route.steps.map((s,i)=>btn('step',`<span>${i+1}</span><span class="grow">${s.text}<small>${s.meters?'至下一段约 '+s.meters+' 米':place.location}</small></span>${icon('next')}`,'item',i)).join(''))
}
function detail(){
 const imgs=({17:['library','front'],6:['hall'],11:['practice'],27:['gym']})[place.parentId??place.id]||(place.category==='宿舍'?['dorm']:[])
 show(label(place),`<p>${place.location}</p><small>别称　${place.aliases.join('、')||'无'}<br>位置示意 · 请现场核对门牌、入口及营业时间</small>`+
 P.filter(p=>p.parentId===place.id).map(p=>btn('pick',p.name,'item',p.id)).join('')+
 imgs.map(src=>`<h3>${src==='front'||src==='hall'?'正面特征':'建筑参考'} · 模型</h3><img class="preview" src="art/${src}.webp">`).join('')+
 '<h3>现场导视牌对照</h3><p>选取本机照片，仅当前查看，不上传。</p><input id="photo" type="file" accept="image/*"><img id="local" class="preview" hidden>'+btn('report','反馈地点信息','item'))
 $('#photo').onchange=e=>{const f=e.target.files[0];if(f){const local=$('#local');local.hidden=false;local.src=URL.createObjectURL(f);local.onload=()=>URL.revokeObjectURL(local.src)}}
}
function cast(){
 show('同行花灵','<p>轻触地图上的花灵，或长按试试。更换同伴会保留行程。</p><div class="cast">'+names.map((n,i)=>btn('who',`<img src="characters/${i}.webp">${n}`,cfg.who===i?'primary':'',i)).join('')+'</div><h3>互动</h3>'+row(btn('act','招手','','wave'),btn('act','接花瓣','','petal'),btn('act','飞行','','fly')))
}
function more(){
 show('我的锦城',row(btn('favorites','收藏地点'),btn('history','最近查看'),btn('cast','花灵'))+
 (place?btn('common','设为常用起点 · '+place.name,'item')+btn('detail','查看目的地与楼内提示','item')+btn('report','纠错或反馈道路封闭','item')+btn('home','结束并回到首页','item'):'')+
 '<h3>偏好</h3><p>常用起点　'+P[cfg.origin].name+'</p>'+row(...themes.map((t,i)=>btn('theme',t,cfg.theme===i?'primary':'',i)))+
 [['still','减少动态效果'],['sound','语音播报（需系统语音支持）']].map(([k,t])=>`<label class="item"><span class="grow">${t}</span><input type="checkbox" data-setting="${k}" ${cfg[k]?'checked':''}></label>`).join('')+
 btn('install','安装与离线使用','item')+btn('survey',record?'正在记录 · 点击查看':'定位与实走轨迹','item')+btn('reports','本地反馈 · '+cfg.reports.length,'item')+btn('help','使用帮助与权限','item')+'<p>AR 锦城引路　0.9 · 非官方校园导览<br>© OpenStreetMap contributors · ODbL<br>https://www.openstreetmap.org/copyright<br>沙盘依据校园资料制作，未完成实地标定。</p>')
}
function help(){
 show('使用帮助',`<h3>先选地点，再选起点</h3><p>双指缩放、拖动沙盘，或按课程代码搜索。地点页可收藏或查看楼内线索。在路线页点击起点即可更换。行走时按路口手动翻步，走错时从附近地标重新规划。</p>
 <h3>相机与 AR</h3><p>停在安全位置再打开「看前方」。示意路书只显示地标提示。沿自己记录的 GPS 轨迹可启用方向指示。在受支持的安卓设备上还可投放短距地面箭头。精度差时请回地图。</p>
 <h3>本机数据</h3><p>位置只在请求时用于轨迹，照片不上传。轨迹包含精确坐标，导出前请确认分享对象。浏览器请在网站设置中管理权限，清除站点数据会清除本机记录。</p>${native?btn('permissions','打开系统设置','item'):''}`)
}
let outdoor=null,targets=[],usingOSM=false,locating=false
import('./data/outdoor.js').then(m=>{outdoor=m.outdoor;targets=m.targets;if(mode==='plan')draw(false)}).catch(()=>{})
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
 (record?`<h3>${record.name}</h3><p id="count">已记录 ${record.pts.length} 点</p>`+row(btn('discard','放弃'),btn('finish','保存路线','primary')):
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
 if(Number.isFinite(h)){heading=h;headingTime=Date.now();updateStatus()}
}
function gps(){
 if(locating)return
 locating=true
 if(native)native.startLocation()
 else{
  if(!navigator.geolocation){locating=false;note('此环境无法定位');return}
  watch=navigator.geolocation.watchPosition(p=>onJincheng({type:'location',lat:p.coords.latitude,lng:p.coords.longitude,time:p.timestamp,accuracy:p.coords.accuracy}),err=>onJincheng({type:'error',source:'location',message:'定位暂不可用，请检查系统权限或移到室外'}),{enableHighAccuracy:true,timeout:18000,maximumAge:0})
  if(window.DeviceOrientationEvent?.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{})
  window.addEventListener('deviceorientationabsolute',compass)
  window.addEventListener('deviceorientation',compass)
 }
}
function stopGps(){
 if(native&&locating)native.stopLocation()
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 window.removeEventListener('deviceorientationabsolute',compass);window.removeEventListener('deviceorientation',compass)
 watch=null;locating=false;pos=null;headingTime=0
}
function stopLive(){
 if((live||usingOSM)&&!record)stopGps()
 live=false;guidance=null;cursor=0;track=null;usingOSM=false;lastOff=false
}
function reliable(){return valid(pos)&&Date.now()-pos.time<12000}
function followGPS(){
 if(!live||!reliable())return
 if(usingOSM&&!track){
  track=outdoor(pos,place.id)
  if(!track?.length){stopLive();plan();note('定位超出连通路网，请按地标出发');return}
 }
 if(!track)return
 guidance=follow(pos,track,cursor);cursor=guidance.near
 if(guidance.off&&!lastOff){
  if(usingOSM){
   const revised=outdoor(pos,place.id)
   if(revised?.length){track=revised;cursor=0;guidance=follow(pos,track);note('已重新规划附近步行路线')}
  }
  if(guidance.off){speak('偏离路线，请停下核对地标');note('偏离轨迹，请核对地标')}
 }
 lastOff=guidance.off
}
window.onJincheng=e=>{
 if(e.type==='location'&&locating){
  pos=e
  if(record&&reliable()&&record.pts.length<2500){
   const last=record.pts.at(-1)
   if(!last||vector(last,pos).distance>=6){
    record.pts.push({lat:e.lat,lng:e.lng,accuracy:e.accuracy})
    if($('#count'))$('#count').textContent='已记录 '+record.pts.length+' 点'
   }
  }
  followGPS()
 }else if(e.type==='heading'){heading=e.heading;headingTime=Date.now()}
 else if(e.type==='error'){
  if(e.source==='location'){stopGps();if(live)plan()}
  note(e.message)
 }else if(e.type==='saved')note('文件已保存')
 else if(e.type==='arClosed')draw(false)
 updateStatus()
}
function updateStatus(){
 if($('#fix'))$('#fix').innerHTML=status()
 if(!$('#distance')||mode!=='walk')return
 const g=guidance,good=live&&g&&reliable()
 if(live&&!cam)paintGPS($('#gpsmap'),track||[],reliable()?pos:null,Date.now()-headingTime<4000?heading:null)
 if($('#liveHeading'))$('#liveHeading').textContent=!good?'等待室外定位':g.arriving?'请核对入口':(g.off?'返回轨迹':'下一点')+' · '+Math.round(g.distance)+' 米'
 const t=good?(g.arriving?'已接近终点，请核对门牌':(g.off?'偏离轨迹 · 返回最近路段':'约剩 '+Math.round(g.remaining)+' 米')+' · 精度 ±'+Math.round(pos.accuracy)+' 米'):live?'定位精度不足或正在等待，请按地标走':'按现场标志手动翻步 · 路线未实测'
 $('#distance').textContent=(usingOSM?'© OpenStreetMap contributors · ':'')+t
 if(cam){
  const aligned=good&&!g.arriving&&Date.now()-headingTime<4000
  $('#compass').innerHTML=aligned?`<b style="transform:rotate(${g.bearing-heading}deg)">↑</b>${g.off?'返回路线':'下一轨迹点'} · ${Math.round(g.distance)} 米`:good&&!g.arriving?'方位约 '+Math.round(g.bearing)+'° · 请核对指北针':'请对照现场标牌'
 }
}
setInterval(updateStatus,1500)
function stopCamera(){
 request++;stream?.getTracks().forEach(t=>t.stop());stream=null
 $('video').srcObject=null;cam=false;$('#compass').hidden=$('video').hidden=true;$('main').classList.remove('camera')
}
async function camera(){
 if(cam){stopCamera();draw(false);return}
 const token=++request
 try{
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
  if(token!==request){media.getTracks().forEach(t=>t.stop());return}
  stream=media;$('video').srcObject=media;cam=true;$('#compass').hidden=$('video').hidden=false;draw(false);play('guide')
 }catch{if(token===request)note('相机不可用，请检查权限。可继续按地图走。')}
}
function ar(){
 if(!native||!live||!reliable()||!guidance||guidance.arriving||guidance.off){note('需安卓端、可靠的行走轨迹和实时定位');return}
 close();stopCamera();native.selectCharacter(cfg.who);native.openAR(guidance.bearing,guidance.distance,place.name)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cam){stopCamera();draw(false)}})
window.addEventListener('pagehide',()=>{stopCamera();stopGps()})
function run(go,id){
 const i=Number(id)
 switch(go){
 case 'close':close();break
 case 'back':back();break
 case 'home':home();break
 case 'overview':overview=!overview;theme();if(overview)focus(null,null,null,-1,true);else sync();break
 case 'plus':zoom(1.34);break
 case 'minus':zoom(.76);break
 case 'theme':case 'sun':cfg.theme=go==='sun'?(cfg.theme+1)%3:i;save();draw(false);close();break
 case 'cast':cast();break
 case 'who':cfg.who=i;save();spirit?.setCharacter(i);close();draw(false);play('wave');note(names[i]+'　'+voices[i]);break
 case 'act':close();if(cfg.still)note('请先在偏好里关闭减少动态效果');else play(id);break
 case 'search':search();break
 case 'history':search(false,'','最近');break
 case 'favorites':search(false,'','收藏');break
 case 'quick':search(false,i===2?'快递':'',['教学','食堂','','办事','全部'][i]);break
 case 'origin':search(true);break
 case 'cat':category=id;query='';$('#query').value='';list();break
 case 'pick':isOrigin=false;if(route&&i===place.id){detail();break}if(route&&!confirm('结束当前路线并查看新地点？'))break;pick(P[i]);break
 case 'result':pick(results[i]);break
 case 'common':cfg.origin=place.id;save();if(!route)start=place;close();note('已设置常用起点');break
 case 'clear':cfg.recent=[];save();list();draw(false);break
 case 'fav':cfg.fav=cfg.fav.includes(place.id)?cfg.fav.filter(n=>n!==place.id):[place.id,...cfg.fav];save();draw(false);break
 case 'detail':detail();break
 case 'more':more();break
 case 'install':install();break
 case 'download':downloadOffline();break
 case 'help':help();break
 case 'permissions':native.settings();break
 case 'plan':plan();break
 case 'swap':case 'return':[start,place]=[place,start];plan();break
 case 'steps':steps();break
 case 'walk':advance(0);break
 case 'prev':advance(step-1);break
 case 'next':advance(step+1);break
 case 'reached':advance(route.steps.length);break
 case 'step':advance(i);break
 case 'lost':show('重新找路','<p>先停下，核对最近的门牌。若道路封闭，请遵照现场指示。</p>'+btn('origin','从附近地标重新规划','item')+btn('report','记录封路或信息有误','item')+btn('steps','回看全部步骤','item'));break
 case 'onward':start=place;home();search();break
 case 'report':report();break
 case 'store':cfg.reports.unshift({name:place.name,date:new Date().toLocaleDateString(),kind:$('#kind').value,text:$('#desc').value});save();reports();break
 case 'reports':reports();break
 case 'export':download(cfg.reports);break
 case 'remove':cfg.reports.splice(i,1);save();reports();break
 case 'cam':camera();break
 case 'ar':ar();break
 case 'survey':survey();break
 case 'gps':if(locating){stopGps();if(live)plan()}else gps();survey();break
 case 'record':if(!route)break;record={name:start.name+' → '+place.name,key:key(),pts:[]};gps();survey();break
 case 'finish':if(!check(record.pts)){note('轨迹过短或中断超过 90 米，请重新检查');break}
 cfg.tracks[record.key]=record.pts;save();record=null;stopGps();if(mode==='plan')plan();survey();break
 case 'discard':record=null;if(!live)stopGps();survey();break
 case 'share':download({key:id,pts:cfg.tracks[id]});break
 case 'delete':if(confirm('删除本机的这条轨迹？')){delete cfg.tracks[id];save();if(mode==='plan')plan();survey()}break
 case 'use':close();[start,place]=id.split('-').map(k=>P[k]);plan();break
 case 'live':case 'osm':usingOSM=go==='osm';if(usingOSM)track=null;live=true;gps();advance(0);followGPS();updateStatus();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-go]');if(b)run(b.dataset.go,b.dataset.id)
})
document.addEventListener('change',e=>{
 const k=e.target.dataset.setting
 if(k){cfg[k]=e.target.checked;save();theme();if(k==='sound')speak('语音引路已开启')}
})
window.onJinchengBack=()=>{if(mode==='home'&&!dialog.open)return false;back();return true}
draw()
import('./characters/index.js').then(m=>{spirit=m.createSpirit($('#sprite'),cfg.who);spirit.setStill(cfg.still);play('wave')}).catch(()=>note('花灵资源暂不可用，地图可继续使用'))
if('serviceWorker' in navigator&&!native)navigator.serviceWorker.register('./sw.js').catch(()=>{})

let downloading=false,offlineState='下载完整离线资源 · 约 28 MB'
navigator.serviceWorker?.addEventListener('message',e=>{
 const {done,total,failed}=e.data||{}
 if(!total)return
 downloading=done!==total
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
  sw.active.postMessage('download')
 }catch{downloading=false;b.textContent='初始化未完成，请联网重试'}
}
function install(){
 show('安装与离线使用',native?'<p>安卓版已内置全部沙盘、路书和花灵资源，可断网运行。</p>':
 '<h3>iPhone / iPad</h3><p>在 Safari 中打开此页，点分享 → 添加到主屏幕 → 添加。如有「作为网页 App 打开」请开启。回到桌面打开锦城引路，再下载离线资源。</p><h3>Android</h3><p>可用浏览器安装网页应用，或下载安卓版获取原生 AR 功能。请使用系统浏览器打开下载链接。</p><a href="https://github.com/Fairy-fly/JinchengAR/releases/latest/download/JinchengAR.apk">下载安卓 APK ↗</a><h3>离线准备</h3><p>保持前台并等待下载完成。系统清除网站数据后需重新下载。</p>'+btn('download',offlineState,'primary'))
}


