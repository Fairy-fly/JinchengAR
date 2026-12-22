from pathlib import Path
import tempfile
from PIL import Image
D=Path(__file__).resolve().parents[2]/'web/characters/rear'
im=Image.new('RGB',(6*198,5*264),'#f5f0e6')
for i in range(6):
 rows=[]
 for p in (D/str(i)).glob('*.webp'):
  n=int(p.stem)
  try:
   a=Image.open(p);a.load()
  except OSError:raise
  assert a.size==(384,512) and a.mode=='RGBA',p
  x,y,x1,y1=a.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
  rows.append((x,y,384-x1,512-y1))
  if n in [1,7,13,41,18]:
   j=[1,7,13,41,18].index(n);a.thumbnail((198,264));im.paste(a,(i*198,j*264),a)
 assert len(rows)==(69 if i else 274) and all(min(q)>15 for q in zip(*rows)),i
 assert all((D/str(i)/f'{n}.webp').is_file() for n in range(54,70))
 assert any((D/str(i)/f'{n}.webp').read_bytes()!=(D/str(i)/f'{n-40}.webp').read_bytes() for n in range(54,70))
 print(i,len(rows),[min(q) for q in zip(*rows)])
im.save(Path(tempfile.gettempdir())/'jc-rear.jpg',quality=94)
from PIL import Image,ImageChops,ImageStat
for i in range(6):
 root=D/str(i)
 a=Image.open(root/'13.webp')
 for j in ([14,42] if i else [42,78]):
  diff=ImageChops.difference(a,Image.open(root/f'{j}.webp'))
  # Device-dependent denoising may introduce a few rounding differences.
  assert max(ImageStat.Stat(diff).mean)<1,(i,j)

# Spring walks through mid-stance at 54 and 62, with the other foot in swing.
soles=[]
for n in range(54,70):
 with Image.open(D/'0'/f'{n}.webp') as a:
  mask=a.getchannel('A').point(lambda v:255 if v>64 else 0)
  soles.append([389+mask.crop((x,389,x+22,512)).getbbox()[3] for x in (151,196)])
print('spring left/right sole y', soles)
assert soles[0][0]>soles[0][1]+3 and soles[8][1]>soles[8][0]+3
assert max(max(pair) for pair in soles)-min(max(pair) for pair in soles)<12
