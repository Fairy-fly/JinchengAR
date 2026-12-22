"""Blender 4.5 + OptiX. Run blender -b --python-exit-code 1 -P rear.py -- 0 1 2 3 4 5 replace

Output: web/characters/rear/{character}/{frame}.webp. Existing frames are
kept unless "replace" is supplied. "sample" limits output to seven poses.
 1..13  neutral, facing screen right at 7, then back to viewer
14..29  rear step loop (stylised, no world-space foot locking)
30..41  look over the shoulder, hold 41, reverse to return to facing away
42..53  waiting loop, shared anchor 13 == 14 == 42
54..69  use -- 1 2 3 4 5 walk for the grounded loop, with alternating support
The deformation runs in three dimensions on the evaluated Blender mesh.
"""
import bpy as b,sys,math,numpy as np
from mathutils import Vector
from pathlib import Path
D=Path(__file__).resolve().parent
names=['春知意_4.6','夏日花涧','秋叶漫舞','冬雪灵','时见','星眠']
args=sys.argv[sys.argv.index('--')+1:]
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
def render(i):
 dst=D.parents[1]/'web/characters/rear'/str(i);dst.mkdir(parents=True,exist_ok=True)
 b.ops.wm.open_mainfile(filepath=str(D/'models'/(names[i]+'.blend')))
 s=b.context.scene;s.frame_set(1)
 b.context.preferences.edit.use_global_undo=False
 s.render.resolution_x=384;s.render.resolution_y=512;s.render.resolution_percentage=100
 s.render.use_simplify=True;s.render.simplify_subdivision=1;s.render.simplify_subdivision_render=1
 s.cycles.samples=6;s.cycles.max_bounces=2;s.cycles.use_denoising=True
 s.render.use_persistent_data=True;s.render.use_motion_blur=False
 s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=92
 for im in b.data.images:
  if im.size[0]>1536:im.scale(1536,1536)
 prefs=b.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 for d in prefs.devices:d.use=d.type=='OPTIX'
 s.cycles.device='GPU';s.cycles.denoiser='OPTIX'
 if 0<i<4:s.view_settings.exposure+=0.12
 c=s.camera;center=c.location+c.rotation_euler.to_matrix()@Vector((0,0,-6.01079))
 if i:c.data.ortho_scale*=1.105
 else:c.data.ortho_scale*=1.013
 scale=c.data.ortho_scale
 # Bake the original rigs' resting state, preserving the complete meshes, UVs and materials.
 keep=[o for o in s.objects if o.type in ('MESH','CURVE') and not o.hide_render]
 for o in keep:
  o.hide_viewport=False
  if o.type=='CURVE':o.data.bevel_resolution=1;o.data.resolution_u=2
  for m in o.modifiers:
   m.show_viewport=m.show_render
   if m.type=='SUBSURF':m.levels=min(1,m.render_levels)
 dg=b.context.evaluated_depsgraph_get()
 objects=[]
 for o in keep:
  q=o.evaluated_get(dg)
  me=b.data.meshes.new_from_object(q,preserve_all_data_layers=True,depsgraph=dg)
  me.transform(q.matrix_world)
  objects.append(me)
 for o in list(s.objects):
  if o.type in ('MESH','CURVE','ARMATURE','EMPTY'):b.data.objects.remove(o,do_unlink=True)
 b.ops.object.select_all(action='DESELECT')
 for m in objects:
  obj=b.data.objects.new('pose',m);s.collection.objects.link(obj)
  obj.select_set(True);b.context.view_layer.objects.active=obj
 b.ops.object.join()
 me=b.context.object.data
 v=np.empty((len(me.vertices),3),np.float32);me.vertices.foreach_get('co',v.ravel())
 x,y,z=((v-np.array(center))/scale).T
 print('POSE',i,len(v),v.min(axis=0),v.max(axis=0),flush=True)
 # The original spring cuff folds in on its underside. Ease the fold forward.
 if i==0:
  arm=smooth(-.067,-.109,x)*smooth(-.19,-.13,z)*smooth(-.005,-.04,z)*smooth(.095,.025,y)
  y-=arm*.012
 head=smooth(.055,.17,z);torso=smooth(-.31,.01,z)
 leg=smooth(-.16,-.39,z);side=np.tanh(x*95)
 hair=smooth(.09,.22,y)*smooth(.3,-.15,z)
 skirt=smooth(.01,-.14,z)*smooth(-.42,-.24,z)
 if 'walk' in args:
  s.cycles.samples=4
  # The five companions are single evaluated meshes. Limit the ankle
  # envelope to the legs and avoid pulling long curls or the lantern.
  foot=smooth(-.285,-.375,z)*smooth(.145,.082,abs(x))
  limb=smooth(-.18,-.356,z)*smooth(.137,.078,abs(x))
  knee=smooth(-.18,-.286,z)*smooth(-.39,-.31,z)*smooth(.137,.078,abs(x))
  sleeve=smooth(.069,.145,abs(x))*smooth(.036,-.099,z)*smooth(-.30,-.18,z)*smooth(.12,.045,y)
  if i>=4:sleeve*=.35
  half=np.tanh(195*x)
 def walking(n):
  # Stance travels at nearly constant speed. Swing has an early knee
  # release and a late heel strike. Blend across the joined garment.
  p=(n-54)*math.pi/8
  shift=.009*math.cos(p-.10)
  X=x+shift*(1-limb)+.004*math.sin(p-.65)*skirt-.003*math.sin(p-.92)*hair
  Y=y-.028*math.sin(p-.17)*side*sleeve+.005*math.sin(p-.5)*side*skirt
  Z=z-.006*math.sin(p-.18)**2*(1-limb)
  for sign in (1,-1):
   frame=(n-54+(8 if sign<0 else 0)+8)%16-8
   travel=(0,.013,.026,.039,.049,.046,.033,.017,0)[abs(frame)]*(1 if frame>0 else -1)
   lift=(.019,.012,.007,.004,.002,0,0,0,0,0,0,.001,.006,.014,.022,.024)[frame+8]
   pitch=(.10,.01,-.05,-.06,-.04,0,0,0,0,0,0,.02,.10,.23,.28,.21)[frame+8]
   w=.5*(1+sign*half)
   Y+=w*(travel*limb-.78*lift*knee)
   Z+=w*foot*(lift+np.clip(y,-.044,.044)*pitch)
  theta=math.pi+.041*math.sin(p-.24)*(torso-.78*head)
  co=np.stack([X*np.cos(theta)-Y*np.sin(theta),Y*np.cos(theta)+X*np.sin(theta),Z],axis=1)
  me.vertices.foreach_set('co',(co*scale+np.array(center)).astype(np.float32).ravel());me.update()
 def pose(n):
  turn=min((n-1)/12,1)
  look=smooth(29,41,n) if n<=41 else 0
  stride=2*math.pi*(n-14)/16 if 14<=n<=29 else 0
  step=math.sin(stride)
  breath=(1-math.cos(2*math.pi*(n-42)/12))*.5 if n>=42 else 0
  # Turn about the centre of mass. The hips, shoulders and neck follow distinct arcs.
  theta=math.pi*turn+math.sin(turn*math.pi)*(.21*head+.13*torso)
  theta=theta-look*(1.93+.41*torso+.55*head)+.051*step*(torso-.3)+breath*.055*head
  Z=z+.007*breath*torso+.011*step*step*torso+.004*math.sin(turn*math.pi)*torso
  Z+=.025*np.maximum(0,side*step)*leg+.008*look*head
  X=x+.012*torso*step+.008*breath*head+.014*step*skirt-.009*hair*step
  Y=y+.043*side*leg*step-.008*step*side*skirt
  X+=look*(.014*head+.022*torso)
  co=np.stack([X*np.cos(theta)-Y*np.sin(theta),Y*np.cos(theta)+X*np.sin(theta),Z],axis=1)
  me.vertices.foreach_set('co',(co*scale+np.array(center)).astype(np.float32).ravel());me.update()
 batch=dict.fromkeys([13,7,41,18,26,1,48]+([] if 'sample' in args else list(range(1,54))))
 if 'walk' in args:
  if not i:raise ValueError('Use migrate47.py for Spring')
  batch=range(54,70)
 for n in batch:
  if 'glance' in args and not 30<=n<=41:continue
  f=dst/f'{n}.webp'
  if f.exists() and 'replace' not in args:continue
  (walking if 'walk' in args else pose)(n)
  s.render.filepath=str(f);b.ops.render.render(write_still=True)
for n in args:
 if n.isnumeric():render(int(n))
