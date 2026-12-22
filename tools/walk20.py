"""Check all six on the real walk / flight selector and record Chromium."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  chrome=engine.name=='chromium'
  b=engine.launch(**({'channel':'chrome'} if chrome else {}))
  size={'width':390,'height':844}
  p=b.new_page(viewport=size,is_mobile=True,has_touch=True,**(dict(record_video_dir=dest,record_video_size=size) if chrome else {}))
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
  p.set_default_timeout(16000)
  p.goto(url+'/#flight')
  def cycle(lo):
   p.wait_for_function("a=>{const n=-document.querySelector('.fpilot canvas')?.dataset.frame;return n>=a&&n<a+16}",arg=lo)
  cycle(14)
  p.locator('#hunt [data-travel=walk]').click()
  names=set()
  for i in range(6):
   if i:p.locator('.fwho').click()
   cycle(54)
   names.add(p.locator('.fwho').inner_text())
   p.wait_for_timeout(2850 if chrome else 950)
   cycle(54)
   print(engine.name,i,len(names),flush=True)
  assert len(names)==6
  p.locator('#hunt [data-travel=fly]').click()
  cycle(14)
  p.wait_for_timeout(950)
  p.close()
  if chrome:p.video.save_as(dest/'walk20.webm')
  p=b.new_page(viewport=size)
  p.goto(url+'/?v=0200#demo')
  p.locator('#hunt [data-h=map]').click()
  p.locator('[data-h=answer17]').last.click()
  p.locator('[data-h=simulate]').click()
  p.locator('[data-h=collect]').click()
  p.locator('[data-h=detail]').wait_for()
  assert p.evaluate('Journal.total()')==40
  p.locator('[data-h=exit]').click()
  assert p.evaluate('Journal.total()')==0
  assert not errors,errors
  b.close()
  print(engine.name,'walk and demo passed',flush=True)
