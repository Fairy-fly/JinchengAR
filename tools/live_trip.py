"""Run real UI with simulated location, compass, camera and native AR bridge."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])

sensors="""window.stats={}
window.Jincheng={
 lowPower(){return false},startLocation(){stats.gps=true},stopLocation(){stats.gps=false},
 selectCharacter(n){stats.who=n},setTravelMode(m){stats.mode=m},
 prepareFlight(json){stats.route=JSON.parse(json)},openAR(b,d,n){stats.ar=[b,d,n]}
}
const wall=Date.now.bind(Date)
let elapsed=0
Date.now=()=>wall()+elapsed
window.emitFix=(pt,heading,flags={},seconds=16)=>{
 elapsed+=seconds*1000
 onJincheng({type:'location',lat:pt[0],lng:pt[1],speed:1.1,accuracy:4,time:Date.now(),...flags})
 onJincheng({type:'heading',heading,cameraFacing:true})
}
window.originPoint=[30.7308921,103.9463018]
window.fix=(flags={},seconds)=>emitFix(originPoint,267,flags,seconds)
"""
camera="""async()=>{
 const img=new Image()
 img.src='art/library.webp';await img.decode()
 const c=document.createElement('canvas')
 c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d')
 const s=c.captureStream(12),t=s.getVideoTracks()[0]
 t.getSettings=()=>({facingMode:'environment'})
 navigator.mediaDevices.getUserMedia=async()=>s
 const paint=()=>ctx.drawImage(img,0,0)
 paint();const timer=setInterval(()=>t.readyState==='ended'?clearInterval(timer):paint(),120)
}"""
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  p.set_default_timeout(6000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.add_init_script(sensors)
  p.goto(url)
  js=p.evaluate
  def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
  def seen(s):assert s in p.locator('body').inner_text(),(s,p.locator('body').inner_text(),errors)
  def shot(name):
   p.screenshot(path=dest/f'live-{engine.name}-{name}.png')
  p.locator('nav button',has_text='图书馆').first.click()
  tap('plan');tap('manualStart');p.locator('[data-travel=walk]:visible').first.click();tap('osm')
  tap('reached');seen('还不能确认');tap('close')
  js('fix({precise:false})');seen('等待室外定位')
  js('fix()');tap('ar')
  assert js("stats.mode==='walk'&&stats.ar[2]==='图书馆'&&stats.route.points.length>=5"),errors
  js('window.outbound=stats.route.points')
  tap('reached');seen('还不能确认');tap('close')
  js("onJincheng({type:'arCharacter',index:3});onJincheng({type:'arLegEnd',turn:1,index:3})")
  seen('右转');seen('继续 AR')
  assert js("currentGuide()===3")
  js('fix()');tap('ar');assert js('stats.who===3')
  js("onJincheng({type:'arClosed'});onJincheng({type:'arCharacter',index:0});fix()")
  shot('map')
  if engine.name=='chromium':
   js(camera)
   tap('cam')
   p.locator('.route-glow').wait_for()
   js('emitFix([30.7308911,103.94628],267,{},1.6)')
   p.wait_for_timeout(800)
   shot('approach')
   js('emitFix([30.730888,103.94622],267,{},4)')
   p.locator('.route-glow.rg-stop').wait_for()
   shot('stop')
   js('emitFix([30.730886,103.946178],309,{speed:0},3)')
   assert p.locator('#sprite.leading').count() and not p.locator('.rg-strip').is_visible()
   assert '转' not in p.locator('.rg-cue').inner_text()
   shot('holding')
   js("onJincheng({type:'headingLost'})")
   assert not p.locator('.route-glow').count()
   js('emitFix([30.730921,103.946115],309,{},2)')
   p.locator('.route-glow:not(.rg-stop)').wait_for()
   shot('turned')
   js('emitFix([30.730927,103.946106],309,{speed:6},1)')
   assert not p.locator('.route-glow').count()
   js("onJincheng({type:'weakLocation',message:'信号中断'})")
   assert not p.locator('.route-glow').count()
   tap('cam')
  js('outbound.slice(1).forEach(pt=>emitFix(pt,224))')
  tap('reached');seen('核对终点')
  js("onJincheng({type:'weakLocation',message:'信号中断'})")
  tap('confirmGPS');seen('还不能确认');tap('close')
  js('emitFix(outbound.at(-1),220)')
  tap('reached');tap('confirmGPS');seen('GPS 返程')
  assert not js('stats.gps')
  tap('return');seen('返回出发路段')
  js('delete stats.ar;emitFix(outbound.at(-2),45)')
  tap('ar')
  assert js("""stats.ar?.[2]==='出发点附近'&&
   stats.route.points.at(-1).every((v,i)=>Math.abs(v-outbound[0][i])<1e-7)&&
   stats.route.points[0].every((v,i)=>Math.abs(v-outbound.at(-2)[i])<1e-7)"""),(js('stats'),errors)
  shot('return')
  js('stats.route.points.forEach(pt=>emitFix(pt,45))')
  tap('reached');tap('confirmGPS');seen('已回到出发点附近')
  assert not js('stats.gps')
  js("visitPlace(0)")
  tap('osm');js("emitFix([31,104],45)")
  assert not js('stats.gps')
  assert not errors,errors
  print(engine.name,'simulated GPS and AR bridge, arrival guards and rerouted return OK',flush=True)
  b.close()
