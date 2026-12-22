"""End-to-end simulated tour and isolated progress, plus a synthetic GPS/camera test."""
from pathlib import Path
import sys
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  chrome=engine.name=='chromium'
  b=engine.launch(**({'channel':'chrome','args':['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']} if chrome else {}))
  opts=dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  if chrome and 'video' in sys.argv:opts.update(record_video_dir=dest, record_video_size=opts['viewport'])
  p=b.new_page(**opts)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(12000);p.set_default_navigation_timeout(90000)
  p.goto((root/'output/JinchengAR.html').as_uri() if 'file' in sys.argv else url)
  def tap(k):p.locator('[data-h="'+k+'"]').last.click()
  def home(k):p.locator('[data-go="'+k+'"]:visible').first.click()
  def shot(k):
   p.wait_for_timeout(550)
   if chrome:p.screenshot(path=dest/f'hunt-{k}.png')
  shot('home');home('demo');shot('tour')
  if chrome and 'video' in sys.argv:p.wait_for_timeout(4200)
  tap('pause');p.wait_for_timeout(650);tap('pause')
  if chrome and 'video' in sys.argv:p.wait_for_timeout(10500)
  tap('map');shot('map');tap('answer41');tap('answer17');shot('basic')
  tap('simulate');shot('camera');p.wait_for_timeout(1200);tap('collect');shot('win')
  assert p.evaluate('Journal.total()')==40
  tap('detail');p.locator('#jcJournal[open]').wait_for();shot('detail')
  p.evaluate('Journal.close()');tap('exit')
  assert p.evaluate('Journal.total()')==0
  home('explore');shot('list');tap('select17');tap('map');tap('answer17');tap('list');tap('exit')
  assert p.evaluate('Journal.total()')==10
  if chrome and 'file' not in sys.argv:
   p.evaluate('''navigator.geolocation.watchPosition=fn=>{window.fix=(lat,t)=>fn({coords:{latitude:lat,longitude:103.9450657,accuracy:9},timestamp:t});return 1}''')
   home('explore');tap('select17');tap('gps')
   p.evaluate('fix(30.729,Date.now())')
   assert p.locator('[data-h=camera]').is_disabled()
   p.evaluate('fix(30.730488,Date.now()-4000);fix(30.730488,Date.now())')
   tap('camera');tap('collect');tap('list');tap('exit')
   assert p.evaluate('Journal.total()')==40
   assert p.evaluate('document.querySelector("#hunt video")===null')
  assert not errors,errors
  print(engine.name,'passed',flush=True)
  p.close()
  if p.video:p.video.save_as(dest/'tour.webm')
  b.close()

