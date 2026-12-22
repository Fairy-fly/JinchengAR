"""Test proximity, interruption and the four light presets through the public controls."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in [pw.chromium,pw.webkit]:
  chrome=engine.name=='chromium'
  b=engine.launch(**({'channel':'chrome'} if chrome else {}))
  size={'width':390,'height':844}
  p=b.new_page(viewport=size,is_mobile=True,has_touch=True,**(dict(record_video_dir=dest,record_video_size=size) if chrome else {}))
  errors=[]
  p.on('pageerror',lambda err: errors.append(str(err)))
  p.set_default_timeout(25000)
  p.goto(url+'/#flight')
  stage=p.locator('.fstage')
  def click(s): p.locator(s).first.click()
  def frame(start,end):
   p.wait_for_function('([a,b])=>{const f=Number(document.querySelector(".fpilot canvas")?.dataset.frame);return a<=f&&f<=b}',arg=[start,end])
  def light(code):
   for _ in range(4):
    if stage.get_attribute('data-light')==code:return
    click('.ftype')
   raise AssertionError(code)
  def shot(name):
   if chrome:p.screenshot(path=dest/f'reunion-{name}.png')
  frame(-29,-14)
  light('dawn')
  p.wait_for_timeout(1200)
  shot('dawn')
  click('.fgap')
  frame(470,476)
  shot('touch')
  frame(484,490)
  frame(-29,-14)
  light('day')
  click('#hunt [data-travel=walk]')
  frame(-69,-54)
  p.wait_for_timeout(950)
  light('dusk')
  click('.flake')
  frame(-190,-184)
  shot('dusk')
  p.wait_for_selector('.fpilot canvas[data-lakeside="0"]')
  light('night');p.wait_for_timeout(1000)
  shot('lake')
  click('.fstop')
  frame(-69,-54)
  p.wait_for_timeout(1600)
  shot('night')
  click('.fgap');frame(470,476);shot('night-hello')
  click('.fr');p.wait_for_function("document.querySelector('.fstatus').innerText.includes('向右')")
  frame(-69,-54)
  p.wait_for_timeout(750)
  click('.farrive');frame(-218,-212)
  shot('arrival')
  p.wait_for_selector('.fpilot canvas[data-action="idle"]')
  p.wait_for_timeout(1000)
  assert not errors,errors
  print(engine.name,'reunion OK',p.evaluate('performance.now()'),flush=True)
  p.close()
  if chrome:p.video.save_as(dest/'reunion.webm')
  b.close()
