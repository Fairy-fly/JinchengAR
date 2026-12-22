from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  for w,h in [(320,568),(393,873)]:
   p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
   p.set_default_timeout(4000)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.add_init_script("window.lines=[];Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(u){lines.push(u.text)}}});window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}")
   p.goto(url)
   def tap(k):p.locator(f'[data-go="{k}"]:visible').last.click()
   tap('more')
   for key in ['lefty','large','contrast']:p.locator(f'[data-setting="{key}"]').check()
   tap('close')
   p.reload()
   p.locator('nav button',has_text='图书馆').last.click()
   tap('plan');tap('manualStart')
   tap('walk')
   tap('replay')
   assert p.evaluate("lines.length===1&&lines[0]===document.querySelector('.cue h2').textContent")
   assert p.evaluate("document.querySelector('section').scrollWidth<=document.querySelector('section').clientWidth && document.body.matches('.lefty.large.contrast')")
   assert p.locator('[data-go=next]').bounding_box()['x']<w/2
   p.screenshot(path=dest/f'read-{engine.name}-{w}.png')
   tap('next')
   assert p.evaluate("lines.length===1") and not errors,errors
   p.close()
   print(engine.name,w,'OK',flush=True)
  b.close()
