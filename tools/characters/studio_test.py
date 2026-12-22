from pathlib import Path
import subprocess,tempfile
from playwright.sync_api import sync_playwright
out=Path(__file__).resolve().parents[2]/'output'
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 size={'width':540,'height':810}
 p=b.new_page(viewport=size,record_video_dir=tmp,record_video_size=size)
 p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((out/'FlowerStudio.html').as_uri())
 assert not errors,errors
 def walk():
  p.wait_for_function("()=>{let n=-document.querySelector('canvas').dataset.frame;return n>=54&&n<=69}")
 def click(name):p.locator('[data-c='+name+']').click()
 walk()
 p.wait_for_timeout(2300)
 p.screenshot(path=out/'spring-walk23.png')
 click('check')
 p.wait_for_timeout(2500)
 p.screenshot(path=out/'spring-check23.png')
 click('walk');walk()
 click('fly')
 p.wait_for_function("()=>{let n=-document.querySelector('canvas').dataset.frame;return n>=14&&n<=29}")
 p.wait_for_timeout(1300)
 click('walk');walk()
 for i in range(1,6):
  p.select_option('#who',str(i))
  walk();p.wait_for_timeout(1850)
 p.select_option('#who','0')
 walk()
 p.locator('#face').click()
 p.wait_for_timeout(2600)
 print('Final pose',p.locator('canvas').get_attribute('data-action'),errors,flush=True)
 assert not errors,errors
 p.close()
 p.video.save_as(str(Path(tmp)/'review.webm'))
 b.close()
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(Path(tmp)/'review.webm'),'-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'FlowerStudio.mp4')],check=True)
