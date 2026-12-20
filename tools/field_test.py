"""Synthetic fixtures in disposable browser contexts only. No acceptance records shipped."""
import json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/'web/field/index.html').as_uri()
with sync_playwright() as p,tempfile.TemporaryDirectory() as temp:
 b=p.chromium.launch(channel="chrome")
 page=b.new_page(viewport=dict(width=360,height=800),has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url)
 def fill(name,v):page.fill(f'[name="{name}"]',v)
 def select(name,v):page.select_option(f'[name="{name}"]',label=v)
 def merge(d):
  page.set_input_files('#file',dict(name='field.json',mimeType='application/json',buffer=json.dumps(d).encode()))
  page.wait_for_timeout(120)
 def data():
  return page.evaluate("JSON.parse(localStorage.getItem('jincheng-field-v1')||'[]')")
 def export():
  with page.expect_download() as d:page.click('#export')
  path=Path(temp)/'backup.json'
  d.value.save_as(path)
  return json.loads(path.read_text(encoding='utf-8'))
 assert export()['records']==[]
 for i in range(6):
  page.click('#add')
  page.select_option('#type',index=i)
  for sel in page.locator('form select[name]').all():sel.select_option(index=1)
  for inp in page.locator('form input:not([type=date]),form textarea').all():
   key=inp.get_attribute('name')
   inp.fill('5' if inp.get_attribute('type')=='number' else 'TEST-'+key)
  if i==2:select('result','反向指引')
  if i==5:fill('minutes','20')
  page.click('#save')
  assert len(data())==i+1,(i,page.inner_text('#error'))
  if i==0:
   one=export()
   assert one['statistics']['曾核准开放地点 / 目标 30']==0
  page.locator('#list button').first.click()
  fill('reviewer','ｔｅｓｔ-author')
  select('decision','已复核' if i!=4 else '退回')
  fill('reason','fixture')
  page.click('#save')
  assert '不同' in page.inner_text('#error')
  fill('reviewer','second')
  page.click('#save')
  assert not page.locator('dialog').is_visible()
 page.reload()
 packet=export()
 assert len(packet['records'])==6
 assert packet['statistics']['已复核']==5 and packet['statistics']['退回']==1
 assert packet['statistics']['曾核准开放地点 / 目标 30']==1
 assert packet['statistics']['性能测试满 20 分钟']==1
 assert '暂停' in page.inner_text('#summary')
 assert not errors,errors
 page.close()
 page=b.new_page(viewport=dict(width=320,height=650))
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url)
 merge(one)
 assert len(data())==1 and not data()[0]['review']
 packet['statistics']['已复核']=999
 merge(packet)
 assert data()==packet['records']
 merge(one);merge(packet)
 assert export()['statistics']['已复核']==5
 assert data()==packet['records']
 before=data()
 packet['records'][0]['id']='newid000000000'
 packet['records'][1]['review']['reviewer']='TEST-author'
 merge(packet)
 assert data()==before
 assert '不同' in page.inner_text('output')
 packet['records'][1]['review']['reviewer']='other'
 merge(packet)
 assert data()==before
 assert '取消' in page.inner_text('output')
 page.select_option('#status',label='退回')
 assert page.locator('#list button').count()==1
 assert page.evaluate('document.documentElement.scrollWidth')<=320
 page.click('#add')
 assert page.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth')
 page.click('#close')
 page.click('#list button')
 page.on('dialog',lambda d:d.accept())
 page.click('#remove')
 assert len(data())==5
 page.evaluate('window.Jincheng={saveJson:s=>window.payload=JSON.parse(s)}')
 page.click('#export')
 assert page.evaluate('payload.records.length')==5
 assert not errors,errors
 b.close()
 print('Field verification passed')
