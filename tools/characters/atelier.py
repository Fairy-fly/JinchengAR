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
faces=['data:image/webp;base64,'+b64encode((art/f'{i}-face.webp').read_bytes()).decode() for i in range(6)]
page="""<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>锦城引路 · 花灵近影</title><style>body{margin:0;background:#dce7df}
"""+(art.parent/'atelier.css').read_text('utf8')+"""</style>
<body><main class="atelier"></main><script>const frames="""+json.dumps(frames)+""",src=(i,n)=>frames[i+'/'+n];
"""+runtime+'\n;'+(art.parent/'atelier.js').read_text('utf8')+"""
window.mountAtelier(document.querySelector('.atelier'),createSpirit,0,"""+json.dumps(faces)+""",null)
</script></body></html>"""
(out/'FlowerClose.html').write_text(page,encoding='utf8')
