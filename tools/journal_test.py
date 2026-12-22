"""Exercise album settlement, safe migration and native-independent demo mode."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass
server = http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root/'web'))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    ctx = browser.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(origin+'/album-test',lambda route:route.fulfill(content_type='text/html',body="""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="style.css"><link rel="stylesheet" href="journal.css">
    <body><script src="journal.js"></script><script>window.makeGuide=async el=>(await import('./characters/index.js')).createSpirit(el,0)</script>"""))
    js=page.evaluate
    page.goto(origin+'/album-test')
    assert js("Journal.ready")
    assert js("Promise.all([1,1,2,2,1].map(i=>Journal.earn(17,i))).then(v=>v.map(r=>r.delta))")==[10,0,30,0,0]
    assert js("Journal.earn(27,2).then(r=>r.delta)")==40
    js('Journal.demo(true)')
    assert js('Journal.total()')==0
    js('Journal.earn(6,1)')
    js('Journal.demo(false)')
    assert js('Journal.total()')==80
    page.reload()
    js("Journal.open()")
    assert js("Journal.level(17)") == 2
    assert js("document.querySelector('#jcJournal').scrollWidth")<=360
    click=lambda act:page.locator(f'[data-j="{act}"]').first.click(timeout=5000)
    click('guide')
    click('wave')
    click('petal')
    click('all')
    click('storage')
    with page.expect_download() as dl:
        click('backup')
    exported=json.loads(Path(dl.value.path()).read_text(encoding='utf8'))
    assert exported==dict(format='JinchengAR.album',version=1,cards={'17':2,'27':2},points=80,unlocked=['wave','petal'])
    js("Journal.earn(3,1)")
    def upload(data):
        page.locator('input[type=file]').set_input_files(dict(name='backup.json',mimeType='application/json',buffer=json.dumps(data).encode()))
    upload({**exported,'points':200})
    page.get_by_text('文件无效',exact=False).wait_for(timeout=5000)
    upload(exported)
    click('storage')
    assert js("Journal.total()")==90
    upload(exported)
    click('replace')
    page.get_by_text('已替换本机收藏').wait_for(timeout=5000)
    assert js('Journal.total()')==80
    assert js('Journal.earn(17,2).then(r=>r.delta)')==0
    js("window.addEventListener('hunt',e=>window.selected=e.detail);Journal.open(18)")
    click('hunt')
    assert js('window.selected')==18
    assert not errors,errors
    browser.close()
server.shutdown()
print('Journal checks passed')

