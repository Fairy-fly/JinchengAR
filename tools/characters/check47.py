"""Check all Spring 4.7 poses and optionally install a complete verified sequence."""
from pathlib import Path
from PIL import Image, ImageStat, ImageChops
import argparse, shutil

parser=argparse.ArgumentParser(description=__doc__)
web=Path(__file__).resolve().parents[2]/'web/characters'
parser.add_argument('source',type=Path,nargs='?',default=web)
parser.add_argument('--install',action='store_true')
args=parser.parse_args()
pairs=[]
def pose(n):
 return args.source/('0' if n>0 else 'rear/0')/f'{abs(n)}.webp'
for count,sign,size in [(274,-1,(384,512)),(458,1,(480,640))]:
 margins=[]
 for i in range(1,count+1):
  p=pose(i*sign)
  with Image.open(p) as im:
   assert im.mode=='RGBA' and (im.size==size or sign==1 and im.size==(576,768)),p
   x,y,r,b=im.getchannel('A').point(lambda a:255 if a>32 else 0).getbbox()
   margins.append(min(x,y,im.width-r,im.height-b))
   pairs.append((p,web/p.relative_to(args.source)))
 print(count,'frames, minimum margin',min(margins),'at',margins.index(min(margins))+1)
 assert min(margins)>0
# A rig still bound to its original action can silently yield identical frames.
for a,b in [(-13,-18),(-58,-66),(-70,-78),(-30,-41),(-41,-159),(61,80),(61,150),(61,247),(61,299),(61,355),(61,425)]:
 diff=ImageChops.difference(Image.open(pose(a)),Image.open(pose(b)))
 change=ImageStat.Stat(diff).mean[3]
 print(a,b,round(change,2))
 assert change>.4,(a,b,'check rig and camera')
for start,end in [(41,143),(41,174),(13,175),(13,198),(41,199),(41,230),(41,231),(1,242),(1,243),(1,274)]:
 diff=ImageChops.difference(Image.open(pose(-start)),Image.open(pose(-end)))
 change=ImageStat.Stat(diff).mean[3]
 print('join',start,end,round(change,2))
 assert change<4,(end,'discontinuous silhouette')
if args.install and args.source.resolve()!=web.resolve():
 for src,dst in pairs:
  shutil.copyfile(src,dst)
 shutil.copyfile(pose(1),web/'0.webp')
