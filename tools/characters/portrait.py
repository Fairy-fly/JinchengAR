"""Spring 4.7. Blender 4.5 -b -P portrait.py -- D:/jcFlowerPortrait [save].
Build a reversible portrait variant. The source pose, meshes and clips remain intact.
"""
import sys,math
from pathlib import Path
import bpy as b
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
dest=Path(args[0]);dest.mkdir(exist_ok=True,parents=True)
b.ops.wm.open_mainfile(filepath=str(Path(__file__).parent/'models/春知意_4.6.blend'))
s=b.context.scene
s.frame_set(1)
s.render.film_transparent=True
s.render.resolution_percentage=100
s.render.resolution_x=840
s.render.resolution_y=1120
s.render.use_motion_blur=False
s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.quality=95
s.cycles.samples=21
s.cycles.max_bounces=4
s.cycles.use_denoising=True
pref=b.context.preferences.addons['cycles'].preferences
try:
 pref.compute_device_type='OPTIX'
 pref.refresh_devices()
 for d in pref.devices:d.use=d.type=='OPTIX'
 if any(d.use for d in pref.devices):
  s.cycles.device='GPU'
  s.cycles.denoiser='OPTIX'
except TypeError:pass
def render(file):
 s.render.filepath=str(dest/file)
 b.ops.render.render(write_still=True)
rig=b.data.objects['SpringRig']
body=b.data.objects['spring_zhiyi']
dg=b.context.evaluated_depsgraph_get()
def surface(x,z):
 hit,pos,*_=s.ray_cast(dg,Vector((x,-2,z)),Vector((0,1,0)))
 if not hit:raise ValueError((x,z))
 return Vector((x,pos.y-.002,z))
# Cache surface samples before adding the settings so they cannot hit each other.
anchor=surface(-.003,.610)
brow=surface(-.013,.920)
for name,pt in [('brooch',anchor),('forehead',brow)]:print(name,pt,flush=True)
def material(name,color,metal,rough,coat):
 m=b.data.materials.new(name);m.use_nodes=True
 node=m.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),('Coat Weight',coat)]:
  node.inputs[k].default_value=v
 return m
jade=material('新芽 · 祖母绿',(.014,.265,.245),.24,.21,.45)
gold=material('晨光 · 拉丝金',(.91,.53,.158),.79,.29,.14)
pearl=material('露水 · 珠母白',(.99,.80,.71),.12,.16,.43)
rose=material('海棠 · 花钿',(.69,.095,.146),.15,.26,.36)
def attach(o,bone):
 w=o.matrix_world.copy()
 o.parent=rig;o.parent_type='BONE';o.parent_bone=bone
 o.matrix_world=w
def jewel(bone,where,radii,mat,angle=0):
 b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=where)
 o=b.context.object;o.name='春意 · '+mat.name;o.scale=radii;o.rotation_euler.y=angle
 for p in o.data.polygons:p.use_smooth=True
 o.data.materials.append(mat);b.context.view_layer.update();attach(o,bone)
def blossom(bone,c,r,mat,n):
 for j in range(n):
  angle=j*math.tau/n
  p=c+Vector((math.sin(angle)*r*.62,0,math.cos(angle)*r*.62))
  jewel(bone,p,(r*.34,r*.20,r*.61),gold,angle)
  jewel(bone,p+Vector((0,-r*.13,0)),(r*.26,r*.17,r*.49),mat,angle)
 jewel(bone,c+Vector((0,-r*.23,0)),(r*.34,)*3,pearl)
blossom('Head',brow,.009,rose,5)
blossom('Chest',anchor,.014,jade,5)
for sign in [-1,1]:
 for i in range(1,6):
  f=i/5
  jewel('Chest',anchor+Vector((sign*(.012+.027*f),-.001,.014*f*f)),(.0031,)*3,pearl if i%2 else gold)
for i in range(3):
 jewel('Chest',anchor+Vector((0,-.003,-.019-.005*i)),(.003,)*3,gold)
for mat,y,r in [(gold,0,1),(jade,-.003,.79)]:
 jewel('Chest',anchor+Vector((0,y-.005,-.042)),(.009*r,.004*r,.014*r),mat)
for mat in b.data.materials:
 if not mat.use_nodes:continue
 p=mat.node_tree.nodes.get('Principled BSDF')
 if not p:continue
 if mat.name.startswith(('樱缎','月白绫','素缎','蔷薇绸','绢光')):
  p.inputs['Sheen Weight'].default_value=.32
  p.inputs['Sheen Roughness'].default_value=.45
 if mat.name.startswith('琥珀'):
  p.inputs['Coat Weight'].default_value=.48
  p.inputs['Coat Roughness'].default_value=.16
# Shape-key f-curves retain existing timing and easing. Lift expression at rest.
keys=body.data.shape_keys
for fc in keys.animation_data.action.fcurves:
 for name,gain in [('含笑',.27),('扬眉',.10)]:
  if name in fc.data_path:
   for k in fc.keyframe_points:
    delta=(1-k.co.y)*gain
    k.co.y+=delta;k.handle_left.y+=delta;k.handle_right.y+=delta
   fc.update()
for o in s.objects:
 if o.type=='LIGHT' and o.name=='天光':o.data.energy*=1.24
 if o.type=='LIGHT' and o.name=='侧光':o.data.color=(.51,.85,.98)
s.frame_set(1)
if 'save' in args:b.ops.wm.save_as_mainfile(filepath=str(dest/'Spring-4.7.blend'),copy=True)
if 'skip_render' not in args:render('portrait.webp')
if 'compare' in args:
 b.ops.wm.open_mainfile(filepath=str(Path(__file__).parent/'models/春知意_4.6.blend'))
 s=b.context.scene;s.frame_set(1)
 s.render.resolution_x=840;s.render.resolution_y=1120;s.render.resolution_percentage=100
 s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA'
 s.render.image_settings.quality=95;s.cycles.samples=21;s.cycles.max_bounces=4
 s.cycles.use_denoising=True
 if any(d.use for d in pref.devices):s.cycles.device='GPU';s.cycles.denoiser='OPTIX'
 render('original.webp')
