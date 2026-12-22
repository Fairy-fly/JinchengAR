"""Browser regression for classroom, meeting and dormitory entry points."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in (pw.chromium,pw.webkit):
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
  p.set_default_timeout(6000)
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
  tap('indoor')
  assert '公共入口' in p.locator('dialog[open]').inner_text()
  tap('close');tap('back')
  query('meeting','101会议室')
  assert '至善北楼' in p.locator('#list').inner_text()
  tap('result');tap('plan');tap('indoor')
  assert '楼层待核' in p.locator('dialog[open]').inner_text()
  tap('close');tap('back');tap('back')
  query('class','X305')
  tap('result');tap('plan')
  assert '四维大楼' in p.locator('main section').inner_text()
  tap('indoor')
  assert '单号' in p.locator('dialog[open]').inner_text()
  tap('close');tap('walk')
  assert not errors,errors
  print(engine.name,'3 journeys OK',flush=True)
  b.close()
