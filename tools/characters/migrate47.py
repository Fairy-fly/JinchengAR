"""Render Spring 4.7 in three independent batches with Blender 4.5.
Run these from tools/characters. After building Spring-4.7.blend, repeat for
rear (1–78), fly (403–458) and front (1–402), changing the first argument:

    blender -b --factory-startup --python-exit-code 1 -P portrait.py -- render save
    blender -b --factory-startup --python-exit-code 1 -P migrate47.py -- rear

Use --source and --output for custom paths. Existing files under
render/frames47/{rear/0,0} are preserved unless --replace is supplied.
Use a new output directory after changing the rig, pose curves or material.
"""
import argparse
import sys
from math import sin, cos, pi, radians
from pathlib import Path

import bpy as b
from mathutils import Vector, Euler, Matrix

render_root = Path(__file__).resolve().parent / "render"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("phase", choices=("rear", "fly", "front"))
parser.add_argument("--source", type=Path, default=render_root / "Spring-4.7.blend")
parser.add_argument("--output", type=Path, default=render_root / "frames47")
parser.add_argument("--replace", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
D = args.output.resolve()
src = args.source.resolve()
b.context.preferences.edit.use_global_undo=False
b.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
s=b.context.scene;rig=b.data.objects['SpringRig']
s.render.resolution_x=480;s.render.resolution_y=640;s.render.resolution_percentage=100
s.render.use_simplify=True;s.render.simplify_subdivision_render=1
s.cycles.samples=6;s.cycles.max_bounces=2;s.cycles.use_denoising=True
s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=88
s.render.use_persistent_data=True
for im in b.data.images:
 if im.size[0]>1536:im.scale(1536,1536)
for obj in list(s.objects):
 if obj.type=='CURVE':obj.data.bevel_resolution=1;obj.data.resolution_u=2
prefs=b.context.preferences.addons['cycles'].preferences
try:
 prefs.compute_device_type='OPTIX'
 prefs.refresh_devices()
 have_optix=any(d.type=='OPTIX' for d in prefs.devices)
except TypeError:
 have_optix=False
if have_optix:
 for d in prefs.devices:d.use=d.type=='OPTIX'
 s.cycles.device='GPU';s.cycles.denoiser='OPTIX'
else:
 s.cycles.device='CPU';s.cycles.denoiser='OPENIMAGEDENOISE';s.cycles.denoising_use_gpu=False
s.render.use_motion_blur=False;s.render.use_overwrite=args.replace
s.cycles.use_bvh_spatial_split=False
s.frame_start=1;s.frame_end=402
(D/'0').mkdir(parents=True,exist_ok=True)
def smooth(t):
 t=min(1,max(0,t))
 return t*t*(3-2*t)
def delta(name,x,y,z):
 bone=rig.pose.bones[name]; basis=bone.bone.matrix_local.to_quaternion()
 q=Euler(tuple(map(radians,(x,y,z)))).to_quaternion()
 bone.rotation_mode='QUATERNION'
 bone.rotation_quaternion=(bone.rotation_quaternion@basis.inverted()@q@basis).normalized()
def flight(t,air):
 # Hair tips and hemlines follow the legs with independent delays in radians.
 for side,sign in [('L',-1),('R',1)]:
  delta('Thigh'+side,sign*4*sin(t)*air,sign*1.8*air,0)
  delta('Shin'+side,(4-sign*5*sin(t-.57))*air,sign*2*air,0)
  delta('Foot'+side,(3+sign*2*sin(t-.93))*air,0,0)
  delta('Curl'+side,air*(6+2.8*sin(t-1)),sign*air*(4+2*sin(t-.76)),0)
  delta('Hem'+side,air*(2+2*sin(t-.64)),sign*air*1.9,0)
def rear(n):
 # Shared standing anchors at 13, 30, 42, 54, 62, 78.
 # 1..13 turn, 14..29 fly, 30..41 glance, 42..53 breathe,
 # 54..69 walk and 70..78 settle from flight into standing.
 for bone,matrix in rest:bone.matrix_basis=matrix
 c=s.camera
 focus=Vector((0,-6,.36)).length
 m=cam.copy()
 # Rotate the view around the character while retaining the rig's local coordinate system.
 center=m@Vector((0,0,-focus))
 u=smooth((n-1)/12); glance=smooth((n-30)/11) if n<=41 else 0
 c.matrix_world=Matrix.Translation(center)@Matrix.Rotation(-pi*u+glance*2.1,4,'Z')@Matrix.Translation(-center)@m
 fly=(14<=n<=29 or 70<=n<=78)
 a=1 if 14<=n<=29 else 1-smooth((n-70)/8) if n>=70 else 0
 t=2*pi*(n-14)/16 if 14<=n<=29 else 0
 walk=54<=n<=69
 p=2*pi*(n-54)/16 if walk else 0
 w=sin(p); sweep=sin(pi*u)
 breath=sin(pi*(n-42)/12)**2 if 42<=n<=53 else 0
 hips=rig.pose.bones['Hips']
 hips.location=hips.bone.matrix_local.to_3x3().transposed()@Vector((.009*w,0,-.011*w*w+.005*breath))
 delta('Chest',-4*a,-1.9*w,5*w-14*glance+6*sweep)
 delta('Head',-3*glance,2*glance+1.2*breath,-4*w-24*glance+7*sweep)
 for side,sign in [('L',-1),('R',1)]:
  pulse=sign*w; knee=34*max(0, -sign*cos(p))*sin(p)**2
  bend=46 if sign<0 else 26
  delta('Thigh'+side,16*pulse-.46*knee-(11 if sign<0 else 19)*a,sign*4*a,sign*3*a)
  delta('Shin'+side,knee+bend*a,sign*4*a,0)
  delta('Foot'+side,-16*pulse-.54*knee+12*a,0,sign*3*a)
  delta('UpperArm'+side,-11*pulse-7*a,sign*4*a,0)
  delta('Forearm'+side,-3*abs(w),0,0)
  delta('Hem'+side,4*pulse+2.5*sign*w*w,sign*1.6*breath,2*sweep)
  delta('Curl'+side,4*w+1.8*sin(2*p),2*breath-3*sweep+3*w*w,sign*4*glance)
 if fly:flight(t,a)

s.frame_set(1)
cam=s.camera.matrix_world.copy()
s.render.use_file_extension=True
s.render.threads_mode='FIXED'
s.render.threads=8
b.context.preferences.edit.use_global_undo=False
if args.phase=='rear':
 (D/'rear/0').mkdir(parents=True,exist_ok=True)
 s.render.resolution_x=384;s.render.resolution_y=512
 for o in s.objects:
  if o.animation_data:o.animation_data_clear()
  k=getattr(o.data,'shape_keys',None)
  if k:k.animation_data_clear()
 rest=[(a,a.matrix_basis.copy()) for a in rig.pose.bones]
 # Clear the original clips before keying the orbit and all rear poses.
 s.frame_start=1;s.frame_end=78
 s.camera.rotation_mode='QUATERNION'
 for n in range(1,79):
  rear(n)
  for bone in rig.pose.bones:
   bone.keyframe_insert(data_path='rotation_quaternion',frame=n)
  rig.pose.bones['Hips'].keyframe_insert(data_path='location',frame=n)
  for name in ['location','rotation_quaternion']:
   s.camera.keyframe_insert(data_path=name,frame=n)
 s.render.filepath=str(D/'rear/0')+'/#'
 b.ops.render.render(animation=True)
else:
 if args.phase=='fly':
  s.frame_start=403;s.frame_end=458
  # Read the entire authored clip before inserting keys to avoid modifying
  # interpolation in frames that have not been sampled yet.
  keys=[]
  for n in range(403,459):
   s.frame_set(n)
   flight(2*pi*(n-419)/20,smooth((n-406)/12)*smooth((455-n)/16))
   keys.extend((n,a,a.rotation_quaternion.copy()) for a in rig.pose.bones if a.name[:-1] in {'Thigh','Shin','Foot','Curl','Hem'})
  for n,a,q in keys:
   a.rotation_quaternion=q
   a.keyframe_insert(data_path='rotation_quaternion',frame=n)
 s.render.filepath=str(D/'0')+'/#'
 b.ops.render.render(animation=True)
