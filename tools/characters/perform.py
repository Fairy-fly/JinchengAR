"""Blender 4.5 background: blender -b -P perform.py -- 1 2 3 4 5"""
import bpy as b, numpy as np, sys, math
from pathlib import Path
D=Path(__file__).resolve().parent
sys.path.insert(0,str(D))
close='close' in sys.argv
out=D.parents[1]/'web/characters'
if close:out=D/'render'/'close'
out.mkdir(parents=True,exist_ok=True)
names=['春知意','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠']
b.context.preferences.filepaths.save_version=0
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
def build(i):
 b.ops.wm.open_mainfile(filepath=str(D/'models'/(names[i]+'.blend')),load_ui=False,use_scripts=False)
 s=b.context.scene
 if close:
  from companion_close import refine
  refine(s,i)
 c=s.camera
 k=c.data.ortho_scale/1050
 b.ops.object.select_all(action='DESELECT')
 for o in s.objects:
  if o.type=='CURVE':
   o.data.bevel_resolution=1;o.select_set(True);b.context.view_layer.objects.active=o
 b.ops.object.convert(target='MESH')
 c.data.ortho_scale*=1.105
 if i<4:s.view_settings.exposure+=0.12
 for o in s.objects:
  if o.type!='MESH':continue
  A=np.array(c.matrix_world.inverted()@o.matrix_world)
  V=np.empty((len(o.data.vertices),3),np.float32)
  o.data.vertices.foreach_get('co',V.ravel())
  P=(V@A[:3,:3].T+A[:3,3])/k
  x=P[:,0]+378;y=525-P[:,1];z=P[:,2]+np.linalg.norm(np.array(c.location))/k
  if not o.data.shape_keys:o.shape_key_add(name='Basis')
  def key(name,dx,dy,dz,keys):
   p=P+np.stack(np.broadcast_arrays(dx+x*0,-dy+x*0,dz+x*0),axis=1)
   local=(p*k-A[:3,3])@np.linalg.inv(A[:3,:3]).T
   a=o.shape_key_add(name=name,from_mix=False)
   a.data.foreach_set('co',local.astype(np.float32).ravel())
   a.slider_min=-1;a.slider_max=1.5
   for n,v in keys:a.value=v;a.keyframe_insert('value',frame=n)
  head=smooth(470,355,y)
  body=smooth(994,490,y)
  drape=smooth(505,930,y)
  flip=[0,1,-1,.7,.65,-.9][i]
  key('回眸',head*(y-420)*.078,head*(378-x)*.078,head*(378-x)*.09,[(1,0),(8,flip),(16,0),(26,-.55),(32,0),(39,flip*.8),(45,0),(51,-flip*.5),(56,0)])
  key('重心',body*14,body*-8,0,[(1,0),(8,-.6),(16,0),(24,1),(32,0),(39,-.65),(45,0),(48,-1),(51,1),(56,0)])
  key('风动',drape*17,np.sin((x-378)*.02)*drape*8,drape*9,[(1,0),(10,.45),(16,0),(27,-.6),(32,0),(40,.45),(45,0),(49,.45),(53,-1),(56,0)])
  if close:
   # The ends follow the head a few frames late. Suppress the mask over
   # the face, the active hand and the lamp. Vary the two sides slightly.
   sign=np.tanh((x-378)/42)
   locks=smooth(98,169,abs(x-378))*smooth(205,414,y)*smooth(643,444,y)
   if i>=4:locks=np.maximum(locks,smooth(100,178,abs(x-378))*smooth(383,694,y))
   flex=locks*(1+.13*sign)
   key('发梢随动',flex*6*flip,flex*sign*2.5,flex*3,[(1,0),(5,-.18),(10,.8),(14,.17),(16,0),(20,.24),(27,-.66),(30,.08),(32,0),(35,-.26),(41,.75),(45,0),(49,-.26),(53,.63),(56,0)])
   # Bend under the toe, with a fixed sole. Avoid the long draped panels.
   calf=smooth(708,817,y)*smooth(960,862,y)*smooth(133,54,abs(x-378))
   key('膝踝缓冲',calf*4,calf*sign*1.4,calf*(5+2*sign),[(1,0),(9,-.45),(16,0),(23,.9),(28,.55),(32,0),(38,-.65),(45,0),(49,-.6),(52,1),(56,0)])
  if i<4:
   arm=smooth(447,534,x)*smooth(420,531,y)
   if i==3:arm*=smooth(710,643,y)
   if i<=2:
    # Grow from the hand over connected faces. Keep the skirt outside the arm even in projection.
    if len(x)>20000:
     import heapq
     G=[[] for _ in x]
     for e in o.data.edges:
      a,bv=e.vertices
      length=math.dist(P[a],P[bv])
      G[a].append((bv,length));G[bv].append((a,length))
     target=(587,596,166) if i==1 else (571,625,94)
     d=np.sqrt((x-target[0])**2+(y-target[1])**2+(z-target[2])**2)
     costs=np.full(len(x),1e6)
     Q=[(0.,int(d.argmin()))]
     while Q:
      dist,a=heapq.heappop(Q)
      if dist>=costs[a] or dist>360:continue
      costs[a]=dist
      for bv,w in G[a]:
       if dist+w<costs[bv]:heapq.heappush(Q,(dist+w,bv))
     arm=smooth(260,122,costs)*smooth(390,528,y)
    elif i==1:arm*=smooth(633,599,y)*smooth(95,123,z)
    else:arm*=smooth(633,599,y)*smooth(57,73,z)*smooth(139,117,z)
   a=[0,.67,.62,.51][i]
   def rot(a):return arm*((x-464)*(math.cos(a)-1)+(y-472)*math.sin(a)),arm*((y-472)*(math.cos(a)-1)-(x-464)*math.sin(a))
   dx,dy=rot(a)
   key('引路',dx,dy,arm*30,[(1,0),(8,.1),(16,0),(19,-.12),(24,1),(27,.96),(32,0),(37,.68),(39,.48),(41,.72),(45,0),(51,.27),(56,0)])
   if close:
    tip=arm*smooth(530,594,x)
    key('指端舒展',tip*3,-tip*8,tip*5,[(1,0),(10,.12),(16,0),(21,-.35),(26,1),(29,.35),(32,0),(36,-.18),(38,.84),(40,-.26),(42,.54),(45,0),(53,.35),(56,0)])
   if i==1:
    lamp=smooth(287,203,x)*smooth(411,515,y)
    key('垂灯',lamp*(y-490)*.084,lamp*-8,lamp*12,[(1,0),(8,-.44),(16,0),(25,.26),(32,0),(40,-.8),(45,0),(52,1),(56,0)])
  else:
   hands=smooth(446,508,y)*smooth(662,575,y)*smooth(158,78,abs(x-393))
   key('托举',hands*(16 if i==4 else 23),hands*(-32 if i==4 else -24),hands*34,[(1,0),(8,.25),(16,0),(19,-.2),(24,1),(27,.98),(32,0),(39,.64),(45,0),(51,.51),(56,0)])
   if close:
    key('合掌',-hands*sign*3,hands*sign*2,-hands*sign*3,[(1,0),(9,.35),(16,0),(20,.35),(26,-.84),(32,0),(40,.67),(45,0),(53,-.62),(56,0)])
   key('礼',head*7,head*(30 if i==4 else 19),head*(420-y)*.19,[(1,0),(16,0),(24,-.4),(32,0),(38,1),(45,0),(51,-.43),(56,0)])
 s.frame_start=1;s.frame_end=56
 for n,t in [(1,'待机'),(17,'引路'),(33,'回应'),(46,'腾空')]:s.timeline_markers.new(t,frame=n)
 if 'save' in sys.argv:b.ops.wm.save_as_mainfile(filepath=str(D/(names[i]+'.blend')),compress=True)
 if 'skip_render' in sys.argv:return
 s.render.resolution_x=384;s.render.resolution_y=512
 if close:s.render.resolution_x=576;s.render.resolution_y=768;s.render.resolution_percentage=100
 s.render.use_simplify=True;s.render.simplify_subdivision_render=1
 s.cycles.samples=7;s.cycles.max_bounces=2;s.cycles.use_denoising=True
 s.render.use_persistent_data=True
 for im in b.data.images:
  size=2048 if close else 1536
  if im.size[0]>size:im.scale(size,size)
 prefs=b.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 for d in prefs.devices:d.use=d.type=='OPTIX'
 s.cycles.device='GPU';s.cycles.denoiser='OPTIX'
 s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=91
 target=out/str(i);target.mkdir(exist_ok=True)
 for n in ([1,24] if 'proof' in sys.argv else range(1,57)):
  f=target/f'{n}.webp'
  if close and f.exists() and 'replace' not in sys.argv:continue
  s.frame_set(n);temp=f.with_suffix('.new.webp');s.render.filepath=str(temp);b.ops.render.render(write_still=True);temp.replace(f)
for a in sys.argv[sys.argv.index('--')+1:]:
 if a.isnumeric():build(int(a))
