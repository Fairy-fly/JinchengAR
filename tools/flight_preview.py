"""Exercise real controls, record the simulated street, then test synthetic camera cleanup."""
from pathlib import Path
import sys
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  chrome=engine.name=='chromium'
  b=engine.launch(**({'channel':'chrome','args':['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']} if chrome else {}))
  opts=dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  if chrome:opts.update(record_video_dir=dest,record_video_size=opts['viewport'])
  p=b.new_page(**opts)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(10000)
  p.goto((root/'output/JinchengAR.html').as_uri() if 'file' in sys.argv else url,timeout=90000)
  def click(s):p.locator(s).first.click()
  def shot(name,delay=1200):
   p.wait_for_timeout(delay if chrome else 350)
   if chrome:p.screenshot(path=dest/f'guide-{name}.png')
  if 'direct' in sys.argv:
   p.goto(url+'/#flight');p.reload()
  else:
   click('[data-go=demo]');click('[data-h=studio]')
  p.wait_for_selector('.fpilot canvas')
  def wait_cycle(start,end):
   p.wait_for_function('([a,b])=>{const n=-Number(document.querySelector(".fpilot canvas")?.dataset.frame);return a<=n&&n<=b}',arg=[start,end])
  wait_cycle(14,29)
  shot('lead',1450)
  click('.fl');shot('turn',880)
  click('#hunt [data-travel=walk]')
  wait_cycle(54,69)
  shot('walk',2200)
  if chrome:
   p.wait_for_function("document.querySelector('.fpilot canvas').dataset.glancing==='1'",timeout=18000)
   shot('autolook',1050)
   p.wait_for_function("document.querySelector('.fpilot canvas').dataset.glancing==='0'")
   wait_cycle(54,69)
   shot('step',1300)
  click('.fstop');shot('wait',1900)
  click('.fstop');shot('go')
  wait_cycle(54,69)
  click('.fr');shot('right',1300)
  click('#hunt [data-travel=fly]')
  wait_cycle(14,29)
  shot('air',1600)
  p.locator('.fpilot canvas').dispatch_event('click')
  shot('wave',1800)
  if chrome:print('end_spring',p.evaluate('performance.now()'),flush=True)
  click('.fwho');shot('summer',1700)
  for i in range(5):
   click('.fwho');p.wait_for_timeout(900 if chrome else 100)
  shot('end',1300)
  if chrome:
   p.video_path=p.video.path()
   print('before_camera',p.evaluate('performance.now()'),flush=True)
   click('.fcam');p.wait_for_selector('.fstage video:visible')
   click('.fcam');assert p.evaluate("!document.querySelector('.fstage video').srcObject")
  click('[data-h=flight]');click('[data-h=exit]')
  click('[data-go=cast]');click('dialog[open] [data-travel=walk]')
  p.reload(timeout=90000)
  p.wait_for_function("window.travelMode?.()==='walk'")
  if p.locator('.fpilot').count():
   wait_cycle(54,69)
   click('[data-h=flight]');click('[data-h=exit]')
  click('[data-go=cast]');click('[data-go=portrait]');shot('portrait')
  assert p.locator('dialog[open] img').first.evaluate('el=>el.naturalWidth>0')
  assert not errors,errors
  p.close()
  if chrome:p.video.save_as(dest/'flight.webm')
  b.close()
  print(engine.name,'flight passed',flush=True)
