'use strict'
;(()=>{
const $=s=>document.querySelector(s), store='jincheng-field-v1'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
function today(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const common={date:['日期','date'],author:['采测人代号'],app:['应用版本'],data:['数据版本'],device:['机型与系统'],light:['光照',['日间','逆光','阴影','傍晚','夜间','室内']],first:['操作者首次到访',['是','否','不涉及']]}
const location={place:['地点或路口','place']}
const route={start:['来向或起点','place'],...location}
const entry={sign:['现场门牌与入口特征','long'],access:['现场通行',['开放','限时或有门禁','关闭','阻断','无法确认']]}
const mode=['地图','地图加 AR']
const checks={
 '地点 POI':{...location,...entry,result:['核对结果',['与资料一致','位置有误','名称有误','入口有误','已搬迁','未确认']]},
 '路线':{...route,...entry,check:['检查项',['正向实走','反向实走','断路','关闭入口','穿楼近路','跨层','手动封路']],result:['路线结果',['全程实走可通行','正确避让','未核验道路被推荐','误导','阻断','崩溃']]},
 'AR 路口':{...route,expected:['现场正确方向'],seconds:['响应秒数','number'],result:['实际表现',['正确指向','明确退回路书','反向指引','危险引导','错误指向','无提示']]},
 '独立试走':{...route,...entry,person:['试走者代号'],familiar:['熟悉路线',['否','是']],mode:['试走方式',mode],category:['目的地类型',['教学','生活','办事','校门','其他']],turns:['误转次数','integer'],stop:['停留秒数','number'],calibration:['校准秒数','number'],doubt:['最犹豫的位置和看到的提示','long'],result:['试走结果',['到对入口','到错入口','未到达','危险引导','阻断','崩溃']]},
 '兼容与降级':{...location,level:['设备类别',['支持 AR','仅相机','仅地图']],check:['测试场景',['断网','低电量','权限拒绝','大致定位','服务缺失','前后台切换','来电','追踪丢失','关相机']],result:['结果',['保留进度可继续','进度丢失','无法继续','崩溃']]},
 '性能':{...route,mode:['模式',mode],minutes:['步行分钟','number'],fps:['稳态 FPS','number'],p95:['P95 帧耗时 ms','number'],ram:['峰值内存 MB','number'],heat:['温升 ℃','number'],power:['耗电百分比','number'],result:['降档后路书',['可用','不可用','未降档','崩溃']]}
}
const tail={note:['现场依据、限制或失败原因','long']}
const review={reviewer:['复核人代号'],reviewDate:['复核日期','date'],decision:['复核意见',['已复核','退回']],reason:['复核依据或退回原因','long']}
const spec=k=>({...common,...checks[k],...tail})
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
const status=r=>r.review?.decision||'待复核'
const dialog=$('dialog'), form=$('form')
const opts=values=>values.map(v=>'<option>'+esc(v)+'</option>').join('')
const size=arr=>new Set(arr.map(norm)).size
const pairs=obj=>'<dl>'+Object.entries(obj).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'
function fields(schema,defaults={}){
 return '<div class="grid">'+Object.entries(schema).map(([key,[title,type]])=>{
  const attr=' required name="'+key+'"'
  const v=esc(defaults[key]??(type==='date'?today():''))
  let input
  if(Array.isArray(type))input='<select'+attr+'><option value="">请选择</option>'+opts(type)+'</select>'
  else if(type==='long')input='<textarea maxlength="500"'+attr+'></textarea>'
  else input='<input value="'+v+'"'+attr+(type==='date'?' type="date" max="'+today()+'"':type==='number'||type==='integer'?' type="number" min="0" step="'+(type==='number'?'any':'1')+'"':' maxlength="80"'+(type==='place'?' list="places"':''))+'>'
  return '<label class="'+(['long','place'].includes(type)?'full':'')+'">'+title+input+'</label>'
 }).join('')+'</div>'
}
function validFields(d,schema){
 if(!d||typeof d!=='object'||Object.keys(d).length!==Object.keys(schema).length)throw Error('记录字段不完整')
 const out={}
 for(const [key,[title,type]] of Object.entries(schema)){
  const v=d[key]
  let ok=typeof v==='string'&&v.trim()&&v===v.trim()&&v.length<=(type==='long'?500:80)
  if(ok&&Array.isArray(type))ok=type.includes(v)
  if(ok&&type==='date')ok=/^\d{4}-\d\d-\d\d$/.test(v)&&v<=today()&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
  if(ok&&(type==='number'||type==='integer'))ok=/^\d+(\.\d+)?$/.test(v)&&+v<=1e7&&(type!=='integer'||Number.isInteger(+v))&&(key!=='power'||+v<=100)
  if(!ok)throw Error('请核对「'+title+'」')
  out[key]=v
 }
 return out
}
function validate(r){
 if(!r||typeof r.id!=='string'||!/^[a-z0-9-]{12,60}$/.test(r.id)||typeof r.kind!=='string'||!own(checks,r.kind))throw Error('记录类型或编号无效')
 const d=validFields(r.data,spec(r.kind))
 if(d.start&&norm(d.start)===norm(d.place))throw Error('请区分起点和终点')
 if(d.result==='全程实走可通行'&&['关闭','阻断','无法确认'].includes(d.access))throw Error('请核对通行情况与路线结果')
 const v=r.review===null?null:validFields(r.review,review)
 if(v&&norm(d.author)===norm(v.reviewer))throw Error('复核人须与采测人不同')
 if(v&&v.reviewDate<d.date)throw Error('复核日期早于采测日期')
 return {id:r.id,kind:r.kind,data:d,review:v}
}
const hazards=['反向指引','危险引导','错误指向','阻断','崩溃','未核验道路被推荐','误导']
function stats(rows){
 const selected=rows.filter(r=>status(r)==='已复核')
 const data=k=>selected.filter(r=>r.kind===k).map(r=>r.data)
 const poi=data('地点 POI').filter(d=>d.access==='开放'&&d.result==='与资料一致')
 const routes=data('路线').filter(d=>d.result==='全程实走可通行')
 const ar=data('AR 路口'),walks=data('独立试走')
 const firsts=new Map()
 for(const d of [...walks].sort((a,b)=>a.date.localeCompare(b.date)))if(d.familiar==='否'&&!firsts.has(norm(d.person)))firsts.set(norm(d.person),d)
 const good=arr=>arr.filter(d=>d.result==='到对入口').length
 const pending=rows.filter(r=>!r.review).length
 const res={
  '全部记录':rows.length,'待复核':pending,'退回':rows.length-pending-selected.length,'已复核':selected.length,
  '曾核准开放地点 / 目标 30':size(poi.map(d=>d.place)),
  '已走通路线（区分方向）':size(routes.map(d=>d.start+' → '+d.place)),
  '陌生路线首次独立试走 · 到对 / 人数':good([...firsts.values()])+' / '+firsts.size,
  '全部独立试走 · 到对 / 次数':good(walks)+' / '+walks.length,
  '试走类别':Array.from(new Set(walks.map(d=>d.category))).join('、')||'暂无',
  '试走校门数':size(walks.filter(d=>d.category==='校门').map(d=>d.place)),
  'AR 路口数 / 来向组合数':size(ar.map(d=>d.place))+' / '+size(ar.map(d=>d.place+' ← '+d.start)),
  'AR 10 秒内正确 / 总次数':ar.filter(d=>d.result==='正确指向'&&+d.seconds<=10).length+' / '+ar.length,
  'AR 明确退回路书':ar.filter(d=>d.result==='明确退回路书').length,
  '兼容设备类别 / 测试场景':size(data('兼容与降级').map(d=>d.level))+' / '+size(data('兼容与降级').map(d=>d.check)),
  '性能测试满 20 分钟':data('性能').filter(d=>+d.minutes>=20).length,
  '复核覆盖机型与系统':size(selected.map(r=>r.data.device))
 }
 for(const m of mode){
  const w=walks.filter(d=>d.mode===m&&d.familiar==='否')
  res[m+' · 陌生路线误转总数 / 试走次数']=w.reduce((a,d)=>a+Number(d.turns),0)+' / '+w.length
 }
 return res
}
let rows=[],snapshot=null,timer,locked=false
function note(s){clearTimeout(timer);$('output').textContent=s;timer=setTimeout(()=>$('output').textContent='',4600)}
function persist(records){
 if(locked||localStorage.getItem(store)!==snapshot)throw Error('本机数据已变化或不可读，请刷新后重试')
 const raw=JSON.stringify(records)
 if(raw.length>1800000)throw Error('记录空间不足，请先导出备份')
 localStorage.setItem(store,raw);snapshot=raw;rows=records;render()
}
function render(){
 const s=stats(rows),danger=rows.filter(r=>hazards.includes(r.data.result)||['关闭','阻断'].includes(r.data.access))
 $('#summary').innerHTML='<h1>现场验收</h1><p>本机记录 · 仅统计通过复核的观察结果。复核确认记录可信，测试仍可能失败。</p>'+
 '<div class="grid"><div><strong>'+s.待复核+'</strong>待复核</div><div><strong>'+s.已复核+'</strong>已复核</div></div>'+
 (danger.length?'<p class="warn">暂停相关点位并复查，含待复核与历史记录</p>'+danger.map(r=>'<button data-id="'+r.id+'">'+esc(r.data.place+' · '+r.data.result+' / '+(r.data.access||r.kind))+'</button>').join(' '):'')+
 '<details><summary>查看验收统计与目标</summary>'+pairs(s)+'<p>试点目标为 5 人中至少 4 人到对门。AR 目标为两个路口、不同来向合计至少 20 次，至少 16 次在 10 秒内正确，其余明确退回路书。发布目标为至少 30 个核验地点、20 次独立行程中至少 18 次到对入口，并覆盖教学、生活、办事与两处校门。</p><p>统计合并所有版本的历史记录，按地点名称去重，不能证明当前通行。发布前还需逐条核对在用路线、问题清零、样本独立性和设备覆盖。此页不会自动发布或修改地图。</p></details>'
 list()
}
function list(){
 const subset=rows.filter(r=>($('#kind').value==='全部'||r.kind===$('#kind').value)&&($('#status').value==='全部'||status(r)===$('#status').value))
 $('#list').innerHTML=subset.slice().reverse().map(r=>'<button data-id="'+r.id+'"><span>'+status(r)+'</span>'+esc(r.data.place)+'<small>'+r.kind+' · '+r.data.date+' · '+esc(r.data.author)+'</small>'+esc(r.data.result)+'</button>').join('')||'<p>当前没有记录。请完成现场观察后再填写。</p>'
}
function open(title,content,save){
 $('#title').textContent=title;$('#content').innerHTML=content;$('#error').textContent=''
 $('#save').hidden=!save
 form.onsubmit=e=>{
  e.preventDefault()
  try{save?.(Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()])));dialog.close();note('已保存在本机')}
  catch(err){$('#error').textContent=err.message}
 }
 dialog.showModal();dialog.scrollTop=0
}
$('#add').onclick=()=>{
 open('新增现场记录','<label>检查项目<select id="type">'+opts(Object.keys(checks))+'</select></label><div id="inputs"></div>',d=>{
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('')
  persist([...rows,validate({id,kind:$('#type').value,data:d,review:null})])
  $('#kind').value=$('#status').value='全部';list()
 })
 const type=$('#type'),prev=rows.at(-1)?.data||{}
 if($('#kind').value!=='全部')type.value=$('#kind').value
 $('#inputs').innerHTML=fields(common,{author:prev.author||'',app:prev.app||'',data:prev.data||'',device:prev.device||''})+'<div id="specific"></div>'+fields(tail)
 type.onchange=()=>$('#specific').innerHTML=fields(checks[type.value])
 type.onchange()
 $('#save').textContent='保存，交给另一人复核'
}
function inspect(r){
 const labels={...spec(r.kind),...review}
 const details=Object.entries({...r.data,...r.review}).map(([k,v])=>[labels[k][0],v])
 open(r.kind+' · '+status(r),pairs(Object.fromEntries(details))+(r.review?'':'<h3>另一人复核</h3><p>核查原始依据后再签注。代号由团队管理，页面无法核实人员身份。</p>'+fields(review))+'<button type="button" id="remove">删除本机此条</button>',r.review?null:v=>{
  persist(rows.map(row=>row.id===r.id?validate({...r,review:v}):row))
 })
 $('#save').textContent='提交复核'
 $('#remove').onclick=()=>{
  if(!confirm('删除本机此条记录？此操作无法撤销。'))return
  try{persist(rows.filter(row=>row.id!==r.id));dialog.close()}catch(e){$('#error').textContent=e.message}
 }
}
$('#close').onclick=()=>dialog.close()
$('main').addEventListener('click',e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(id)inspect(rows.find(r=>r.id===id))})
const format='jincheng.field.v1'
function backup(){return JSON.stringify({format,exportedAt:new Date().toISOString(),records:rows,statistics:stats(rows)},null,2)}
function merge(raw){
 try{
  if(raw.length>5000000)throw Error('文件过大')
  const packet=JSON.parse(raw)
  if(packet?.format!==format||!Array.isArray(packet.records))throw Error('需要锦城引路验收备份')
  const map=new Map(rows.map(r=>[r.id,r]))
  let changed=0
  for(const item of packet.records){
   const r=validate(item),old=map.get(r.id)
   if(old){
    if(old.kind!==r.kind||JSON.stringify(old.data)!==JSON.stringify(r.data)||(old.review&&r.review&&JSON.stringify(old.review)!==JSON.stringify(r.review)))throw Error('同一编号出现不同记录或复核意见，已取消全部合并')
    if(old.review||!r.review)continue
   }
   changed++;map.set(r.id,r)
  }
  if(changed)persist([...map.values()])
  note(changed?'已新增或更新 '+changed+' 条':'没有新记录')
 }catch(e){note('未合并。'+e.message)}
}
$('#export').onclick=()=>{
 const json=backup()
 if(window.Jincheng?.saveJson){window.Jincheng.saveJson(json);return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download='验收-'+today()+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
window.onJincheng=e=>{if(e.type==='saved')note('备份已保存');if(e.type==='error')note(e.message||'保存失败')}
$('#copy').onclick=()=>{$('#paste').value=backup();$('#paste').select()}
$('#merge').onclick=()=>merge($('#paste').value)
$('#load').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{if(f.size>14000000)throw Error('文件过大');merge(await f.text())}catch(err){note(err.message)}
 e.target.value=''
}
$('#places').innerHTML=opts(Campus.places.map(p=>p.name))
$('#kind').innerHTML=opts(['全部',...Object.keys(checks)])
$('#kind').onchange=$('#status').onchange=list
try{snapshot=localStorage.getItem(store);rows=JSON.parse(snapshot||'[]').map(validate)}
catch{locked=true;$('#add').disabled=true;$('#load').disabled=true;$('#export').disabled=true;$('#merge').disabled=true;$('header').insertAdjacentHTML('afterend','<p class="warn">本机记录无法读取，已停止写入。请检查存储权限，保留原始备份。</p>')}
render()
})()
