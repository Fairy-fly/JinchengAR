"""Synthetic data stays in a disposable directory and never goes to a real user profile."""
from pathlib import Path
import subprocess,tempfile,json,datetime
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 subprocess.run(['node','tools/verified/tests/fixture.mjs',tmp],cwd=root,check=True)
 sample=Path(tmp)/'unit-only.json'
 data=json.loads(sample.read_bytes())
 # Keep the approved and alternate entrances available, then expire only cd.
 data['edges'][2]['expiresAt']=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=1)).isoformat(timespec='seconds').replace('+00:00','Z')
 sample.write_text(json.dumps(data),encoding='utf-8')
 for browser in [pw.chromium,pw.webkit]:
  b=browser.launch(**({'channel':'chrome'} if browser.name=='chromium' else {}))
  p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  p.set_default_timeout(5000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script("const actualClock=Date.now;window.testOffset=0;Date.now=()=>actualClock()+window.testOffset")
  p.goto(url)
  def tap(k):p.locator(f'[data-go="{k}"]:visible').last.click()
  p.locator('nav button',has_text='图书馆').last.click()
  tap('plan');tap('manualStart');tap('verified')
  assert p.locator('dialog [data-go=approved]').count()==0
  tap('packages')
  def invalid(candidate,expected):
   p.locator('#importPack').set_input_files(dict(name='test.json',mimeType='application/json',buffer=json.dumps(candidate).encode()))
   p.locator('output',has_text=expected).wait_for()
   assert not p.locator('#applyPack').count()
   p.evaluate("document.querySelector('output').textContent=''")
  invalid(dict(data,nodes=[dict(n,lat=n['lat']-0.7) for n in data['nodes']]),'校区范围')
  invalid(dict(data,nodes=[dict(data['nodes'][0],placeId=9901),*data['nodes'][1:]]),'地点编号')
  p.locator('#importPack').set_input_files(sample)
  assert p.locator('#applyPack').is_disabled()
  p.locator('#trusted').check()
  p.locator('#applyPack').click()
  tap('verified')
  def has_gate(gate):
   assert ('虚构点 '+gate) in p.locator('dialog').inner_text()
  has_gate('D')
  tap('approved')
  for _ in range(3):tap('reviewNext')
  tap('reviewAvoid');has_gate('F')
  tap('resetEdges');has_gate('D')
  for action in ['approved','closeEdge']:
   # The preview is for D, but its approach expires before acting.
   p.evaluate('window.testOffset=3700000')
   tap(action)
   assert p.locator('dialog').is_visible()
   has_gate('F')
   assert not p.locator('[data-go=resetEdges]').count()
   p.evaluate('window.testOffset=0')
   tap('close');tap('verified');has_gate('D')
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
  # No test package may be loaded in a normal distribution environment.
  ordinary=b.new_page()
  ordinary.set_default_timeout(5000)
  ordinary.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})")
  ordinary.goto(url)
  ordinary.locator('[data-go=more]').first.click()
  ordinary.locator('[data-go=packages]').first.click()
  ordinary.locator('#importPack').set_input_files(sample)
  ordinary.locator('output',has_text='虚构测试包').wait_for()
  assert not ordinary.locator('#applyPack').count()
  ordinary.close()
  assert not errors,errors
  print(browser.name,'import, constraints, avoidance and rollback checks passed')
  b.close()

