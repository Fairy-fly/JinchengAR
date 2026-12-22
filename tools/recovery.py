"""Offline and AR fallback regression on a phone viewport; no real GPS needed."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in [pw.chromium,pw.webkit]:
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True,service_workers='allow')
  p.set_default_timeout(6500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
  p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
  p.locator('nav button',has_text='图书馆').first.click()
  tap('plan');tap('manualStart');tap('walk');tap('lost');tap('avoid');tap('preview')
  p.wait_for_timeout(650)
  assert p.locator('#trace [stroke-dasharray]').count()
  p.screenshot(path=dest/(engine.name+'-closure.png'))
  tap('block');assert '已避开' in p.locator('section').inner_text()
  assert p.locator('[data-go=osm]').count()==0
  tap('walk');tap('next')
  hint=p.locator('section h2').inner_text()
  p.context.set_offline(True)
  p.reload()
  assert p.locator('section h2').inner_text()==hint
  tap('more');tap('field')
  p.locator('#add').wait_for()
  p.reload()
  p.locator('header a').click()
  assert p.locator('section h2').inner_text()==hint
  tap('back');tap('avoid');tap('unblock')
  assert p.locator('[data-go=osm]').count()==1
  p.context.set_offline(False)
  p.add_init_script("""window.stats={}; window.Jincheng={
   lowPower(){return false},startLocation(){stats.gps=true},stopLocation(){stats.gps=false},
   selectCharacter(n){stats.who=n},openAR(bearing,distance,name){stats.ar=[bearing,distance,name]}
  }""")
  p.reload();tap('osm')
  p.evaluate("""()=>{
   onJincheng({type:'location',lat:30.7308921,lng:103.9463018,accuracy:4,time:Date.now()})
   onJincheng({type:'heading',heading:180,cameraFacing:true})
  }""")
  tap('ar')
  stats=p.evaluate('window.stats')
  print(engine.name,stats)
  assert stats['gps'] and stats['ar'][1]>=10 and stats['ar'][2]=='图书馆'
  p.evaluate("onJincheng({type:'headingLost'}); delete stats.ar")
  tap('ar')
  assert not p.evaluate('window.stats.ar')
  p.evaluate("onJincheng({type:'error',source:'location',message:'拒绝定位'})")
  assert not p.evaluate('window.stats.gps')
  tap('plan');tap('manualStart');tap('walk')
  assert not errors,errors
  b.close()
