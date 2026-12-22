"""Exercise the real Python signing tool in disposable Chrome/WebKit profiles."""
from pathlib import Path
import json,secrets,subprocess,tempfile
from unittest.mock import patch
from verified import sign
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 d=Path(tmp)
 subprocess.run(['node','tools/verified/tests/fixture.mjs',tmp],cwd=root,check=True)
 raw=d/'unit-only.json'
 with patch.object(sign,'secret',return_value=secrets.token_hex(32).encode()):
  key=d/'disposable.pem'
  fp=sign.init(key)
  sign.sign(key,raw,d/'a.json')
  source=json.loads(raw.read_bytes())
  source.update(version='unit-only-2',withdrawn=['ab'])
  (d/'changed.json').write_text(json.dumps(source),'utf8')
  sign.sign(key,d/'changed.json',d/'b.json')
  other=d/'other.pem'
  sign.init(other)
  sign.sign(other,raw,d/'wrong.json')
 packet=json.loads((d/'a.json').read_bytes())
 packet['payload']=json.loads((d/'b.json').read_bytes())['payload']
 (d/'corrupt.json').write_text(json.dumps(packet),'utf8')
 for engine in [pw.chromium,pw.webkit]:
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  p.set_default_timeout(7500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  def tap(k):p.locator(f'[data-go="{k}"]:visible').last.click()
  def open_bank():
   p.locator('nav button',has_text='图书馆').last.click()
   tap('plan');tap('manualStart');tap('verified');tap('packages')
  def upload(name):p.locator('#importPack').set_input_files(d/name)
  def apply():
   p.locator('#trusted').check()
   p.locator('#applyPack').click()
   p.locator('#importPack').wait_for()
  def bank():return p.evaluate("JSON.parse(localStorage.getItem('jincheng-road-pack-1'))")
  open_bank()
  upload('a.json')
  p.locator('#trusted').check()
  p.locator('#fingerprint').fill('0'*64)
  assert p.locator('#applyPack').is_disabled()
  p.locator('#fingerprint').fill(fp)
  apply()
  assert bank()['pin']==fp
  for f in ['corrupt.json','wrong.json','unit-only.json']:
   upload(f)
   p.locator('output',has_text='无法导入').wait_for()
   assert 'unit-only-1' in p.locator('dialog').inner_text()
   assert not p.locator('#applyPack').count()
   p.evaluate("document.querySelector('output').textContent=''")
  p.evaluate('sessionStorage.clear()');p.reload();open_bank()
  tap('verified')
  assert p.locator('dialog [data-go=approved]').count()==1
  tap('packages')
  upload('b.json');apply()
  assert bank()['withdrawn']==['ab']
  tap('rollback');apply()
  assert 'unit-only-1' in p.locator('dialog').inner_text()
  assert bank()['withdrawn']==['ab']
  tap('verified')
  assert not p.locator('dialog [data-go=approved]').count()
  p.evaluate("""()=>{const k='jincheng-road-pack-1',s=JSON.parse(localStorage[k]);s.current.signature='AAAA';localStorage[k]=JSON.stringify(s)}""")
  p.evaluate('sessionStorage.clear()');p.reload();open_bank()
  assert '已停用' in p.locator('dialog').inner_text()
  tap('rollback');apply()
  assert 'unit-only-2' in p.locator('dialog').inner_text()
  assert not errors,errors
  print(engine.name,'signature, fingerprint, downgrade, reload, recovery and withdrawal checks passed')
  b.close()

