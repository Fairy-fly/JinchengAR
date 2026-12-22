// One persistent grade per campus landmark. Keep demo progress entirely in memory.
;(()=>{
'use strict'
const cards=[
 [17,'图书馆','穹顶下的书页','#b5dded','#285877'],
 [27,'锦城体育馆','弧光跃动','#f6cbac','#954a38'],
 [18,'劳动教育实践基地','一畦春色','#c6e4bb','#366954'],
 [6,'四维大楼','玻璃与光','#eec3c3','#793e50'],
 [3,'忠孝大楼','回廊听风','#bfd9cd','#315d55'],
 [4,'仁爱大楼','三角门楣','#cec9e8','#504c80']
]
const ids=cards.map(c=>c[0])
const points=[0,10,40], labels=['未发现','基础','完整']
const gestures=[[10,'wave','迎风挥手'],[40,'petal','掌心送花']]
const unlocked=score=>gestures.filter(([n])=>n<=score).map(g=>g[1])
const scoreOf=s=>ids.reduce((n,id)=>n+points[s[id]||0],0)
function validate(s){
 if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).some(k=>!ids.map(String).includes(k)||![1,2].includes(s[k])))throw Error('卡片数据无效')
 return s
}
let db,official={},temporary=null,session=0
const state=()=>temporary||official
const level=id=>state()[id]||0
const total=()=>scoreOf(state())
// Read, promote and commit within one readwrite transaction even across tabs.
function transaction(change){
 return new Promise((resolve,reject)=>{
  if(!db)return reject(Error('无法访问本机收藏，请检查存储权限'))
  const tx=db.transaction('records',change?'readwrite':'readonly')
  const store=tx.objectStore('records'), request=store.get('cards')
  let next,error
  request.onsuccess=()=>{
   try{
    const previous=validate(request.result??{})
    next=change?change(previous):previous
    if(change)store.put(next,'cards')
   }catch(e){error=e;tx.abort()}
  }
  tx.onabort=()=>reject(error||Error('保存失败，请检查本机空间'))
  tx.oncomplete=()=>{official=next;resolve()}
 })
}
const ready=new Promise((resolve,reject)=>{
 const opening=indexedDB.open('jincheng-album',1)
 opening.onerror=()=>reject(opening.error)
 opening.onupgradeneeded=()=>opening.result.createObjectStore('records')
 opening.onsuccess=()=>{db=opening.result;resolve(transaction())}
}).then(()=>true,()=>false)
async function earn(id,grade){
 if(!ids.includes(id)||![1,2].includes(grade))throw Error('未知收藏')
 const token=session
 let result
 function promote(s){
  if(token!==session)throw Error('探索已结束')
  const before=s[id]||0, after=Math.max(before,grade),next={...s,[id]:after}
  result={level:after,total:scoreOf(next),delta:points[after]-points[before]}
  return next
 }
 if(temporary)temporary=promote(temporary)
 else{
  await ready
  if(token!==session)throw Error('探索已结束')
  await transaction(promote)
 }
 return result
}
function demo(enabled){
 session++
 close()
 temporary=enabled?{}:null
}
function backup(){
 const bundle={format:'JinchengAR.album',version:1,cards:official,points:total(),unlocked:unlocked(total())}
 const json=JSON.stringify(bundle,null,2)
 if(window.Jincheng?.saveJson)return window.Jincheng.saveJson(json)
 const a=document.createElement('a')
 a.download='锦城收藏-'+Date.now()+'.json'
 a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
let overlay,filter=-1,spirit,revision=0,pending=null
function cleanup(){
 revision++
 spirit?.destroy()
 spirit=null
 pending=null
}
function close(){
 cleanup()
 overlay?.close()
}
const message=t=>{const node=overlay?.querySelector('[role=status]');if(node)node.textContent=t}
function render(title,content,back=false){
 cleanup()
 if(!overlay){
  overlay=document.createElement('dialog')
  overlay.id='jcJournal'
  overlay.setAttribute('aria-labelledby','jjTitle')
  overlay.onclick=onClick
  overlay.onchange=onFile
  overlay.oncancel=e=>{e.preventDefault();close()}
  document.body.append(overlay)
 }
 overlay.innerHTML=`<div class="jjShell"><div class="jjTop">
  ${back?'<button data-j="all" aria-label="返回收藏册">‹</button>':''}
  <strong id="jjTitle">${title}</strong>
  ${temporary?'<b>课堂演示</b>':''}
  <button data-j="close" aria-label="关闭收藏册">×</button></div>
  <div class="jjBody">${content}<div role="status"></div></div></div>`
 if(!overlay.open)overlay.showModal()
 overlay.scrollTop=0
}
function illustration([id,,title,sky,ink],grade){
 const shape={
  17:'M27 100V70H62V57H71Q73 35 90 34Q107 35 109 57H118V70H153V100ZM90 34V23M63 70H117M67 57H113',
  27:'M15 102V82Q90 0 165 82V102ZM15 82Q90 17 165 82M65 101V73H115V101',
  18:'M0 107L180 75V119H0ZM0 87L180 107M0 98L180 112M55 105L130 75M92 111L162 76M26 90V48L52 61L26 69',
  6:'M20 103V62H55V51H125V62H160V103ZM16 62L30 49H51L64 39H116L129 49H150L164 62H16',
  3:'M22 103V69H64V54H78V33Q90 16 102 33V54H116V69H158V103ZM78 33H102M64 54H116M20 69H160',
  4:'M23 101V66H157V101ZM16 66L27 53H153L164 66ZM53 65L90 37L127 65Z'
 }[id]
 const bars=Array.from({length:15},(_,i)=>`<path d="M${34+i*8} 80v14"/>`).join('')
 const petals=Array.from({length:8},(_,i)=>`<ellipse rx="4" ry="10" cy="-10" transform="rotate(${i*45})"/>`).join('')
 return `<svg viewBox="0 0 180 120" aria-hidden="true" style="background:${sky};color:${ink}">
 <circle cx="135" cy="38" r="23" fill="#ffefbf"/>
 <path d="M0 71Q29 54 90 79T180 66V120H0Z" fill="currentColor" opacity=".19"/>
 <path d="M0 86Q34 61 86 94T180 74V120H0Z" fill="currentColor" opacity=".45"/>
 <path d="${shape}" fill="#fffaeb" stroke="currentColor" stroke-width="2"/>
 ${id===18?'':`<g stroke="currentColor" stroke-width="4">${bars}</g>`}
 ${id===6?'<path d="M55 109L90 60L125 109ZM90 60V109" fill="#9ccbd1" stroke="currentColor" stroke-width="2"/>':''}
 <path d="M0 99Q96 110 180 97V120H0" fill="currentColor"/>
 ${grade===2?`<g class="jjFlower" transform="translate(135 38)"><g fill="#ffce63" stroke="#fff8d7">${petals}</g><circle r="5" fill="currentColor"/></g>`:''}
 </svg>`
}
function gallery(){
 const list=cards.filter(([id])=>filter<0||level(id)===filter)
 render('校园收藏册',`
 <div class="jjLead"><div><small>锦城 · 六处风景</small><div><b>${total()}</b> 积分</div></div><div>已发现 ${Object.keys(state()).length} / 6<br>已绽放 ${ids.filter(i=>level(i)===2).length} / 6</div></div>
 <div class="jjTabs">${['全部',...labels].map((l,i)=>`<button data-j="filter" data-k="${i-1}" aria-pressed="${filter===i-1}">${l}</button>`).join('')}</div>
 <div class="jjGrid">${list.map((c)=>`<button class="jjCard" data-j="card" data-k="${c[0]}" data-grade="${level(c[0])}">${illustration(c,level(c[0]))}<strong>${c[1]}</strong><small>${labels[level(c[0])]} · ${points[level(c[0])]} 分</small></button>`).join('')}</div>
 ${list.length?'':'<p>这一页还空着，去探索一处校园风景吧。</p>'}
 <button class="jjRow" data-j="guide">花灵互动 <small>已解锁 ${unlocked(total()).length} / 2　›</small></button>
 ${temporary?'<p>演示收藏独立保存，退出演示后清空。</p>':'<button class="jjRow" data-j="storage">备份与迁移 <small>导入 / 导出　›</small></button>'}`)
}
function detail(id){
 const c=cards.find(v=>v[0]===id),grade=level(id)
 render(c[1],`<div class="jjLarge" data-grade="${grade}">${illustration(c,grade)}
 <small>${labels[grade]} · ${points[grade]} / 40 分</small><h2>${c[2]}</h2>
 <p>${['在沙盘上解谜得 10 分，或直接到现场寻物得 40 分。','到现场寻找花瓣，点亮卡片并再得 30 分。','花已绽放。重游仍可欣赏这处风景，积分不再增加。'][grade]}</p></div>
 <button class="jjPrimary" data-j="${temporary?'close':'hunt'}" data-k="${id}">${temporary?'返回课堂演示':['查看线索','去现场探索','重温探索'][grade]}</button>
 <button class="jjRow" data-j="guide">花灵互动 <small>${total()} 积分　›</small></button>`,true)
}
async function guide(){
 render('花灵互动',`<div class="jjStage"><div></div><i></i></div>
 <p>已积累 ${total()} 分 · 互动不会消耗积分</p>
 ${gestures.map(([n,key,name])=>`<button class="jjRow" data-j="${key}" disabled>${name}<small>${total()<n?'还差 '+(n-total())+' 分':'试一试　›'}</small></button>`).join('')}`,true)
 const rev=revision
 try{
  const actor=await window.makeGuide(overlay.querySelector('.jjStage div'))
  if(rev!==revision)return actor.destroy()
  spirit=actor
  for(const key of unlocked(total()))overlay.querySelector('[data-j='+key+']').disabled=false
 }catch{if(rev===revision)message('花灵加载失败，请检查离线资源')}
}
function storage(){
 render('备份与迁移',`<p>收藏仅保存在当前设备。换机、卸载或清理网页数据前，请先导出文件并妥善保管。</p>
 <p>文件含卡片、积分与互动解锁记录，不含路线、定位或演示进度。</p>
 <button class="jjPrimary" data-j="backup">导出收藏 · ${total()} 分</button>
 <button class="jjRow" data-j="load">导入备份 <small>先预览　›</small></button>
 <input type="file" accept=".json,application/json" hidden>`,true)
}
function summary(s){
 return ids.filter(i=>s[i]).length+' 张 · '+scoreOf(s)+' 分 · '+unlocked(scoreOf(s)).length+' 项互动'
}
async function onFile(e){
 const file=e.target.files?.[0],rev=revision
 if(!file||temporary)return
 e.target.value=''
 try{
  if(file.size>65536)throw Error()
  const data=JSON.parse(await file.text())
  if(rev!==revision)return
  if(data.format!=='JinchengAR.album'||data.version!==1)throw Error()
  const next=validate(data.cards)
  if(scoreOf(next)!==data.points||JSON.stringify(data.unlocked)!==JSON.stringify(unlocked(data.points)))throw Error()
  render('确认替换',`<p>本机　${summary(official)}</p><p>备份　${summary(next)}</p>
  ${cards.map(([id,n])=>`<div class="jjDiff">${n}<small>${labels[level(id)]} → ${labels[next[id]||0]}</small></div>`).join('')}
  <p>导入将覆盖本机收藏，积分不叠加。请先备份需要保留的进度。</p><button class="jjPrimary" data-j="replace">确认替换本机收藏</button><button class="jjRow" data-j="storage">取消</button>`,true)
  pending={next,previous:JSON.stringify(official)}
 }catch{if(rev===revision)message('文件无效或版本不兼容。原有收藏未改变。')}
}
async function onClick(e){
 e.stopPropagation()
 const b=e.target.closest('[data-j]')
 if(!b)return
 const action=b.dataset.j,k=Number(b.dataset.k)
 switch(action){
  case 'close':return close()
  case 'all':return gallery()
  case 'filter':filter=k;return gallery()
  case 'card':return detail(k)
  case 'hunt':close();return window.dispatchEvent(new CustomEvent('hunt',{detail:k}))
  case 'guide':return guide()
  case 'storage':return storage()
  case 'backup':return backup()
  case 'load':return overlay.querySelector('input').click()
  case 'replace':{
   if(!pending||temporary)return
   const {next,previous}=pending,rev=revision
   b.disabled=true
   try{
    await transaction(s=>{
     if(rev!==revision||JSON.stringify(s)!==previous)throw Error('进度已变化，请重新导入')
     return next
    })
    if(rev===revision){filter=-1;gallery();message('已替换本机收藏')}
   }catch(err){if(rev===revision){message(err.message);b.disabled=false}}
   return
  }
  case 'wave':case 'petal':{
   if(!unlocked(total()).includes(action))return
   spirit?.play(action)
   const flower=overlay.querySelector('.jjStage i')
   flower.className=''
   void flower.offsetWidth
   flower.className=action
   message(action==='wave'?'风里捎来一声问候。':'一瓣春意，送给你。')
  }
 }
}
async function open(id){
 const token=session
 const ok=await ready
 if(token!==session)return
 if(!temporary){
  try{if(!ok)throw Error();await transaction()}
  catch{return render('校园收藏册','<p>无法读取本机收藏。请检查设备空间和存储权限后重试。</p>')}
 }
 if(token!==session)return
 filter=-1
 if(ids.includes(id))detail(id)
 else gallery()
}
window.Journal={ready,open,close,earn,demo,level,total}
})()

