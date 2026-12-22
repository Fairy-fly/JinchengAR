"""Pack an offline movement review using the same runtime and WebP files as the app."""
from pathlib import Path
from base64 import b64encode
import json
root=Path(__file__).resolve().parents[2]
art=root/'web/characters'
out=root/'output'
out.mkdir(exist_ok=True)
frames={}
for i in range(6):
 for n in range(-274 if i==0 else -69,459 if i==0 else 57):
  if n:
   p=(art/'rear' if n<0 else art)/str(i)/f'{abs(n)}.webp'
   frames[f'{i}/{n}']='data:image/webp;base64,'+b64encode(p.read_bytes()).decode()
runtime='\n'.join(line for line in (art/'index.js').read_text('utf8').splitlines() if not line.startswith('const src=')).replace('export function createSpirit','function createSpirit')
page="""<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>锦城引路 · 花灵动作室</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#e4eee8;color:#204940;font:15px system-ui}
main{height:100vh;height:100dvh;display:flex;flex-direction:column;max-width:790px;margin:auto;padding:clamp(10px,3vh,28px) 16px}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:6px}
small{letter-spacing:.2em;color:#55766e}h1{font:600 25px serif;margin:5px 0}select,button{border:0;background:#fffdf7;color:inherit;font:inherit;cursor:pointer;padding:11px;border-radius:13px}
#stage{flex:1;position:relative;min-height:0;margin:12px 0;border-radius:22px;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#fffef4 2%,#f8f3df 48%,#dae6d9)}
#stage:before{position:absolute;content:'';inset:80% -20% -40%;background:repeating-linear-gradient(0deg,transparent 0 22px,#69947d20 23px 24px);transform:perspective(140px) rotateX(49deg)}
#actor{position:absolute;inset:0}#stage:after{content:'锦城  /  动作预览';position:absolute;left:17px;top:16px;font-size:12px;color:#638078}
nav button{flex:1;padding:12px 0}button.active{background:#145849;color:white}footer{margin-top:14px}input{flex:1;min-width:40px;accent-color:#145849}output{min-width:52px}
@media(max-height:480px){main{display:grid;grid-template-columns:55% 45%;grid-template-rows:1fr auto 1fr;gap:8px}#stage{grid-area:1/1/4/2;margin:0}header{flex-wrap:wrap}nav{display:grid;grid-template-columns:repeat(3,1fr)}}
</style>
<main><header><div><small>锦城引路</small><h1>花灵动作室</h1></div><select aria-label="切换花灵" id="who"></select></header>
<div id="stage"><div id="actor"></div></div>
<nav><button data-c="walk">步行</button><button data-c="fly">飞行</button><button data-c="check">停步回望</button><button data-c="left">左转</button><button data-c="right">右转</button></nav>
<footer><label for="pace">步速</label><input type="range" id="pace" min="55" max="145" value="100"><output>1.00×</output><button id="face">正面待机</button></footer></main>
<script>const frames=FRAMES,src=(i,n)=>frames[i+'/'+n];
RUNTIME
const select=document.querySelector('select'),slider=document.querySelector('input')
;['春知意','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠'].forEach((s,i)=>select.add(new Option(s,i)))
const guide=createSpirit(document.querySelector('#actor'),0)
let mode='walk'
function run(cmd){
 if(['walk','fly'].includes(cmd))mode=cmd
 guide.setTravelMode(mode)
 guide.setPace(cmd==='check'?0:Number(slider.value)/100)
 if(cmd==='left'||cmd==='right')guide.signal(cmd,'lead')
 else guide.play(cmd==='walk'||cmd==='fly'?'lead':cmd)
 document.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.c===cmd||cmd==='idle'&&b.id==='face'))
}
select.onchange=()=>{guide.setCharacter(Number(select.value));run(mode)}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>run(b.dataset.c||'idle'))
slider.oninput=()=>{document.querySelector('output').textContent=(slider.value/100).toFixed(2)+'×';run(mode)}
run(mode)
</script></html>"""
(out/'FlowerStudio.html').write_text(page.replace('RUNTIME',runtime).replace('FRAMES',json.dumps(frames,separators=(',',':'))),encoding='utf8')
