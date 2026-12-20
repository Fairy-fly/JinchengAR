"""Run the actual installation, cache and offline journey against a local origin."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 for engine in [pw.chromium,pw.webkit]:
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
  p.set_default_timeout(8000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
  tap('more');tap('install');tap('download')
  p.wait_for_function("document.querySelector('[data-go=download]').textContent.includes('已就绪')",timeout=120000)
  p.context.set_offline(True)
  p.reload()
  tap('search');p.locator('#query').fill('饭卡丢了');tap('result')
  assert '财务处' in p.locator('header').inner_text()
  tap('plan');tap('walk');tap('next');tap('lost');tap('origin')
  p.locator('#query').fill('老校门');tap('result');tap('walk')
  tap('cast');p.locator('[data-go=who]').last.click()
  p.wait_for_timeout(1000)
  assert p.locator('#sprite canvas').count()==1
  assert not errors,errors
  print(engine.name,'offline OK')
  b.close()

