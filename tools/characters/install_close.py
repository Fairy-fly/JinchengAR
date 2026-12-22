"""Validate every near-view pose before replacing the front sprites."""
from pathlib import Path
from PIL import Image
import shutil
base=Path(__file__).resolve().parent
art=base.parents[1]/'web/characters'
pairs=[]
for i in range(6):
 folder=base/'render/close'/str(i)
 margins=[]
 unique=set()
 for n in range(1,61 if i==0 else 57):
  path=folder/f'{n}.webp'
  with Image.open(path) as im:
   assert im.mode=='RGBA' and im.size==(576,768),path
   x,y,r,b=im.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
   margins.append(min(x,y,im.width-r,im.height-b))
   assert b-y>480,path
  unique.add(path.read_bytes())
  pairs.append((path,art/str(i)/path.name))
 assert len(unique)>32 and min(margins)>0,(i,len(unique),min(margins))
 print(i,len(unique),'distinct frames, margin',min(margins))
 pairs.append((folder/'1.webp',art/f'{i}.webp'))
for source,target in pairs:
 shutil.copyfile(source,target)
