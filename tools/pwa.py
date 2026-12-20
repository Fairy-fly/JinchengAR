from pathlib import Path
from PIL import Image,ImageDraw
import json, hashlib,math
root=Path(__file__).resolve().parents[1]/'web'
im=Image.new('RGB',(1024,1024),'#12594e')
draw=ImageDraw.Draw(im)
for i in range(6):
 a=i*math.pi/3
 x,y=512+218*math.sin(a),492-218*math.cos(a)
 draw.ellipse((x-129,y-129,x+129,y+129),fill=['#fff6db','#ffd9b0','#ffbd9e','#f59e95','#ffbb96','#ffdab4'][i])
draw.ellipse((293,273,731,711),fill='#12594e')
draw.polygon([(590,306),(625,633),(504,558),(370,565)],fill='#fff8df')
for n,file in [(512,'icon'),(192,'small')]:
 im.resize((n,n),Image.Resampling.LANCZOS).save(root/f'art/{file}.png')
files=sorted(f.relative_to(root).as_posix() for f in root.rglob('*') if f.is_file() and f.name!='sw.js')
template=Path(__file__).with_name('worker.js').read_text('utf-8-sig')
h=hashlib.sha256(template.encode())
for f in files:h.update(f.encode());h.update((root/f).read_bytes())
(root/'sw.js').write_text(template.replace('CACHE_TAG',h.hexdigest()[:12]).replace('/*paths*/',json.dumps(files,separators=(',',':'))),encoding='utf8')

