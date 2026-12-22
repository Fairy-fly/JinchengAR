"""Synthetic camera translation, texture loss, reacquisition and stream cleanup."""
from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text(encoding='utf-8-sig').split('with sync_playwright()')[0])
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 size=dict(width=390,height=844)
 p=b.new_page(viewport=size,is_mobile=True,has_touch=True,record_video_dir=dest,record_video_size=size)
 p.add_init_script("""navigator.mediaDevices.getUserMedia=async()=>{
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=732;c.height=1072
  const path=document.createElement('canvas')
  path.width=1100;path.height=1280
  const ctx=path.getContext('2d')
  let seed=31
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  ctx.fillStyle='#93c0cd';ctx.fillRect(0,0,1100,1280)
  ctx.fillStyle='#d2c8af';ctx.fillRect(0,410,1100,870)
  for(let i=0;i<85;i++){
    ctx.fillStyle=i%2?'#5e927b':'#90b684'
    ctx.beginPath();ctx.arc(random()*1100,400,25+random()*90,0,7);ctx.fill()
  }
  for(let i=0;i<14000;i++){
    ctx.fillStyle=i%2?'#69574280':'#fffc'
    ctx.fillRect(random()*1100,510+random()*780,2+random()*9,2+random()*5)
  }
  for(let i=0;i<6;i++){
   ctx.fillStyle='#978a6f';ctx.fillRect(0,523+115*i,1100,3)
  }
  ctx.fillStyle='#8c7361';ctx.beginPath();ctx.ellipse(550,884,24,11,-.4,0,7);ctx.fill()
  window.cameraShift=0
  window.drawCamera=()=>{
   g.drawImage(path,window.cameraShift-184,-80)
   if(window.blank){g.fillStyle='#dfd4bd';g.fillRect(0,0,732,1072)}
   g.fillStyle='#143d3a';g.font='bold 25px sans-serif';g.fillText('合成测试画面',22,46)
  }
  window.drawCamera()
  window.timerId=setInterval(window.drawCamera,33)
  return window.camStream=c.captureStream(30)
 }""")
 p.goto(url+'/#flight')
 p.locator('.fcam').click()
 stage=p.locator('.fstage')
 p.wait_for_selector('.fstage video:visible')
 p.wait_for_timeout(1100)
 def place():
  p.locator('.fpin').click()
  stage.tap(position=dict(x=183,y=402))
  p.wait_for_function("document.querySelector('.fstage').dataset.surface==='locked'")
  p.wait_for_timeout(1300)
 def center():
  box=p.locator('.fshadow').bounding_box()
  return box['x']+box['width']/2
 place()
 x=center()
 p.evaluate("()=>{let k=0;const handle=setInterval(()=>{window.cameraShift=100*(1-Math.cos(++k*Math.PI/70))/2;if(k===70)clearInterval(handle)},33)}")
 p.wait_for_function('window.cameraShift>=99')
 p.wait_for_timeout(500)
 print('tracked px',center()-x,flush=True)
 assert abs(center()-x-50)<4 and stage.get_attribute('data-surface')=='locked'
 p.screenshot(path=dest/'pin.png')
 p.evaluate('window.blank=true')
 p.wait_for_function("document.querySelector('.fstage').dataset.surface==='lost'")
 p.wait_for_timeout(950)
 p.evaluate('window.blank=false;window.cameraShift=0')
 p.wait_for_timeout(400)
 place()
 p.locator('.fstop').click()
 assert stage.get_attribute('data-surface')=='off'
 p.wait_for_timeout(1400)
 p.locator('.fcam').click()
 assert p.evaluate("clearInterval(timerId);camStream.getTracks().every(t=>t.readyState==='ended')")
 p.close();p.video.save_as(dest/'pin.webm')
 b.close()
 print('Surface test passed')
