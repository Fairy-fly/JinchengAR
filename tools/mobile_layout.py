from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in [pw.chromium,pw.webkit]:
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  for w,h in [(320,568),(393,770)]:
   p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
   p.set_default_timeout(4500)
   p.goto(url)
   def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
   tap('search')
   p.locator('#query').fill('X305')
   assert p.evaluate("Array.from(document.querySelectorAll('#categories button')).every(el=>el.clientWidth>=el.scrollWidth&&el.clientWidth>=48)")
   tap('result')
   tap('plan');tap('manualStart')
   p.wait_for_timeout(750)
   p.screenshot(path=dest/f'fit-{engine.name}-{w}.png')
   assert p.locator('.pin.chosen').count(),(engine.name,w)
   for pin in p.locator('.pin').all():
    assert pin.evaluate("el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el}")
   tap('walk')
   p.wait_for_timeout(650)
   assert p.locator('.pin.chosen').count(),(engine.name,w)
   p.close()
   print(engine.name,w,'OK',flush=True)
  b.close()
