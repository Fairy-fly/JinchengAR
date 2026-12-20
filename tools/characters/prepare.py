from pathlib import Path
from PIL import Image
from shutil import copyfile
D=Path(__file__).resolve().parent
out=D.parents[1]/'web/characters'
src=D/'render/webp'
(out/'0').mkdir(exist_ok=True)
if src.is_dir():
 for n in range(1,459):copyfile(src/f'{n:04}.webp',out/f'0/{n}.webp')
for i in range(6):
 p=out/f'{i}/1.webp'
 if p.exists():copyfile(p,out/f'{i}.webp')
 if p.exists():
  im=Image.open(p)
  h=im.height
  x=im.width/2
  im.crop((round(x-.222*h),0,round(x+.222*h),round(.444*h))).resize((224,224),Image.Resampling.LANCZOS).save(out/f'{i}-face.webp',quality=94)
