"""Synthetic data stays in a disposable directory and never goes to a real user profile."""
from pathlib import Path
import subprocess,tempfile
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 subprocess.run(['node','tools/verified/tests/fixture.mjs',tmp],cwd=root,check=True)
 for browser in [pw.chromium,pw.webkit]:
  b=browser.launch(**({'channel':'chrome'} if browser.name=='chromium' else {}))
  p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  p.set_default_timeout(5000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  def tap(k):p.locator(f'[data-go="{k}"]:visible').last.click()
  p.locator('nav button',has_text='图书馆').last.click()
  tap('plan');tap('verified')
  assert p.locator('dialog [data-go=approved]').count()==0
  tap('packages')
  p.locator('#importPack').set_input_files(Path(tmp)/'unit-only.json')
  assert p.locator('#applyPack').is_disabled()
  p.locator('#trusted').check()
  p.locator('#applyPack').click()
  tap('verified')
  p.locator('#stepfree').check()
  tap('approved')
  assert p.locator('#gpsmap').is_visible()
  p.on('dialog',lambda d:d.accept())
  tap('reviewPhoto')
  p.locator('#photoFile:enabled').set_input_files(root/'web/art/icon.png')
  p.locator('#refimg:visible').wait_for()
  tap('close');tap('reviewPhoto')
  p.locator('#refimg:visible').wait_for()
  p.locator('#forgetPhoto').click()
  p.locator('#refimg').wait_for(state='hidden')
  tap('close')
  tap('reviewNext');tap('reviewPrev');tap('reviewAvoid')
  assert p.locator('[data-go=resetEdges]').count()==1
  tap('resetEdges');tap('packages');tap('disablePack');tap('rollback');p.locator('#trusted').check();p.locator('#applyPack').click();tap('disablePack');tap('verified')
  assert p.locator('dialog [data-go=approved]').count()==0
  assert not errors,errors
  print(browser.name,'import, constraints, avoidance and rollback checks passed')
  b.close()

