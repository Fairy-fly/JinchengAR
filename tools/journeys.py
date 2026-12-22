"""Browser regression for classroom, meeting and dormitory entry points."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
  p.set_default_timeout(20000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
  def query(task,value):
   p.locator(f'button[data-go=journey][data-id="{task}"]').click()
   p.locator('#query').fill(value)
  p.locator('[data-go=journey]').first.wait_for()
  assert p.locator('.route-door').evaluate("el=>getComputedStyle(el).display==='grid'")
  p.screenshot(path=dest/f'journeys-{engine.name}.png')
  query('dorm','2栋')
  assert p.locator('#list button').count()==2
  p.locator('#query').fill('东园2栋305')
  assert p.locator('#list button').count()==1
  tap('result')
  assert '305' not in p.locator('main section').inner_text()
  assert p.locator('[data-go=indoor]').count()==0
  tap('back')
  query('meeting','101会议室')
  assert '至善北楼' in p.locator('#list').inner_text()
  tap('result');tap('plan');tap('manualStart')
  assert '101' not in p.locator('main').inner_text()
  tap('back');tap('back')
  query('class','X305')
  tap('result');tap('plan');tap('manualStart')
  text=p.locator('main').inner_text()
  assert '四维大楼' in text and all(k not in text for k in ['X305','单号','楼层','楼内','四维大楼 · 西区'])
  tap('walk')
  assert 'X305' not in p.evaluate("sessionStorage.getItem('journey')||''")
  for _ in range(40):
   if p.locator('[data-go=return]').count():break
   tap('next')
  p.wait_for_selector('#sprite canvas[data-expression="welcome"]')
  assert '已确认到达' in p.locator('main').inner_text()
  p.screenshot(path=dest/f'arrived-{engine.name}.png')
  p.wait_for_selector('#sprite canvas[data-action="idle"]')
  assert not errors,errors
  print(engine.name,'3 journeys OK',flush=True)
  b.close()
