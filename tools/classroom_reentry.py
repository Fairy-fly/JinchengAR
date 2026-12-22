"""Replay a queued camera permission across resets and offline navigation."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  p.wait_for_selector('[data-go="demo"]')
  js=p.evaluate
  js("""async ()=>{
   await Journal.ready
   await Journal.earn(27,2)
   window.pending=[]
   window.tracks=[]
   window.sensorRequests=0
   Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:{
    requestPermission:()=>{sensorRequests++;return Promise.reject(new Error('denied'))}
   }})
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
     getUserMedia:()=>new Promise(ok=>pending.push(()=>{
      const track={stop(){this.stopped=true}}
      tracks.push(track)
      ok({getTracks:()=>[track],getVideoTracks:()=>[track]})
     }))
   }})
   Object.defineProperty(HTMLMediaElement.prototype,'srcObject',{configurable:true,writable:true,value:null})
   HTMLMediaElement.prototype.play=()=>Promise.resolve()
  }""")
  def tap(key):p.locator(f'#hunt [data-h="{key}"]').last.click()
  def home(key):p.locator(f'[data-go="{key}"]:visible').first.click()
  def tour():
   tap('map');tap('answer17')
   p.wait_for_selector('#hunt [data-h=camera]')
   assert js('Journal.total()')==10
  for action in ['simulate','reset','exit']:
   before=js('sensorRequests')
   home('demo');tour();tap('camera')
   assert js('sensorRequests')==before+1
   tap(action)
   assert js('sensorRequests')==before+1
   js('pending.shift()()')
   p.wait_for_function('tracks.every(t=>t.stopped)')
   assert not p.locator('#hunt video').count()
   if action=='simulate':
    tap('collect');tap('detail')
    p.get_by_text('返回课堂演示',exact=True).click()
    assert js('Journal.total()')==40 and js('Journal.level(27)')==0
   if action=='reset':
    assert js('Journal.total()')==0
    tour();tap('camera');js('pending.shift()()')
    p.wait_for_selector('#hunt video')
    js('tracks.at(-1).onended()')
    assert not p.locator('#hunt video').count()
    assert js('tracks.every(t=>t.stopped)')
    tap('collect');tap('reset')
   if action!='exit':tap('exit')
   assert js('Journal.total()')==40 and js('Journal.level(27)')==2 and js('Journal.level(17)')==0
  print(engine.name,'camera reentry, isolation and resets passed',flush=True)
  p.context.set_offline(True)
  home('explore');tap('select17');tap('visit')
  home('plan');home('walk')
  assert js('onJinchengBack()')
  for _ in range(5):
   if p.locator('[data-go=demo]:visible').count():break
   js('onJinchengBack()')
   p.wait_for_timeout(120)
  before=js('sensorRequests')
  home('demo');tour();tap('simulate');tap('collect');tap('exit')
  assert js('sensorRequests')==before
  assert js('Journal.total()')==40 and js('Journal.level(17)')==0
  p.context.set_offline(False);p.reload()
  js('Journal.ready')
  assert js('Journal.level(27)')==2 and js('Journal.level(17)')==0
  assert not errors,errors
  print(engine.name,'offline navigation return and persisted official score passed',flush=True)
  b.close()
