"""Real-time idle behavior and narrow screen checks on the simulated street."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 p.goto(url+'/#flight')
 p.wait_for_selector('.fskirt:enabled')
 for w in (320,360,381,390,430):
  p.set_viewport_size({'width':w,'height':812})
  p.wait_for_timeout(200)
  gap=p.locator('.fgap').bounding_box()
  info=p.locator('.ftype').bounding_box()
  assert gap['x']+gap['width']<=info['x'],(w,gap,info)
  edge=0
  for name in ['.flake','.farrive','.fskirt','.fbook']:
   button=p.locator(name).bounding_box()
   assert edge<=button['x'] and button['x']+button['width']<=w,(w,button)
   edge=button['x']+button['width']
  print(w,'OK',flush=True)
 p.wait_for_timeout(7200)
 p.locator('.fstop').click()
 p.wait_for_selector('.fpilot canvas[data-expression="wave"]')
 p.wait_for_selector('.fpilot canvas[data-expression="skirt"]',timeout=24000)
 p.screenshot(path=dest/'spring-spontaneous.png')
 p.wait_for_selector('.fpilot canvas[data-tidying="0"]')
 p.wait_for_timeout(1500)
 assert p.locator('.fpilot canvas').get_attribute('data-action')=='wait'
 p.locator('.fstop').click()
 p.wait_for_selector('.fpilot canvas[data-action="walk"]')
 p.emulate_media(reduced_motion='reduce')
 p.locator('.fskirt').wait_for(state='hidden')
 print('Automatic pause, quiet return, resume and reduced motion passed')
 b.close()
