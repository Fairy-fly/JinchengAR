"""Render Spring 4.7 in three independent batches with Blender 4.5.
Run these from tools/characters. After building Spring-4.7.blend, repeat for
rear (1–78), fly (403–458) and front (1–402), changing the first argument:

    blender -b --factory-startup --python-exit-code 1 -P portrait.py -- render save
    blender -b --factory-startup --python-exit-code 1 -P migrate47.py -- rear

Use walk for the 16-frame gait (54–69) and greet for the 40 reaction frames (79–118).
Use present for the landmark gesture (119–142), bracketed by rear frame 41.
Use tidy for 143–174 (quiet skirt brush), also bracketed by frame 41.
Use scenes for 175–198 (lakeside, anchored at 13) and 199–230 (arrival, at 41).
Use face for 231–242 (arrival 41 to frontal rest 1 without reversing).
Use recognize for 243–274 (a frontal hair tuck with both ends at frame 1).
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
parser.add_argument("phase", choices=("rear", "walk", "fly", "front", "greet", "present", "tidy", "scenes", "face", "recognize"))
parser.add_argument("--source", type=Path, default=render_root / "Spring-4.7.blend")
parser.add_argument("--output", type=Path, default=render_root / "frames47")
parser.add_argument("--replace", action="store_true")
parser.add_argument("--close", action="store_true")
parser.add_argument("--span", nargs=2, type=int,metavar=('FIRST','LAST'))
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
D = args.output.resolve()
src = args.source.resolve()
b.context.preferences.edit.use_global_undo=False
b.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
s=b.context.scene;rig=b.data.objects['SpringRig']
if args.close:
 sys.path.insert(0,str(Path(__file__).resolve().parent))
 from spring_close import refine
 refine(s)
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
def shoe_profile():
 # Round the outsole into the toe and heel without changing the upper rim.
 soles={}
 for o in s.objects:
  if not o.name.startswith('薄底') or o.parent_bone not in ('FootL','FootR'):continue
  o.data=o.data.copy()
  verts=o.data.vertices
  lo=min(v.co.y for v in verts);hi=max(v.co.y for v in verts)
  base=min(v.co.z for v in verts)
  for v in verts:
   u=(v.co.y-lo)/(hi-lo)
   v.co.z+=(.0038*smooth((.29-u)/.29)+.0018*smooth((u-.80)/.20))*smooth((base+.009-v.co.z)/.009)
  o.data.update()
  soles[o.parent_bone[-1]]=o
 assert len(soles)==2
 return soles

def heights():
 b.context.view_layer.update()
 return {side:min((o.matrix_world@v.co).z for v in o.data.vertices) for side,o in soles.items()}

def stride(n):
 # At 54 the left foot supports the body, at 62 the right.
 # Linear travel during stance, rounded toe-off and heel strike at +/-4.
 from math import acos, atan2, hypot, degrees
 p=(n-54)*pi/8
 weight=.0095*cos(p-.14)
 drop=.010*sin(p-.14)**2
 hips=rig.pose.bones['Hips']
 hips.location=hips.bone.matrix_local.to_3x3().transposed()@Vector((weight,0,-drop))
 delta('Chest',-2+.9*cos(2*p-.55),1.8*cos(p),-5*sin(p-.2))
 delta('Head',1.2-.6*cos(2*p-.9),-1.3*cos(p-.26),3.7*sin(p-.38))
 for side,sign in [('L',1),('R',-1)]:
  t=((n-54+(0 if sign>0 else 8)+8)%16)-8
  # Distance and clearance are in rig units. Negative Y is forward.
  travel=[0,.016,.032,.048,.061,.058,.044,.024,0][abs(t)]*(1 if t>0 else -1)
  lift=[.024,.016,.010,.005,.001,0,0,0,0,0,0,.002,.009,.022,.033,.032][t+8]
  roll=[7,0,-5,-6,-3,0,0,0,0,0,0,1,6,14,19,15][t+8]
  # Solve two links in the sagittal plane from the authored rest offsets.
  thigh_bone=rig.data.bones['Thigh'+side]
  shin_bone=rig.data.bones['Shin'+side]
  u=thigh_bone.tail_local-thigh_bone.head_local
  v=shin_bone.tail_local-shin_bone.head_local
  l,h=hypot(u.y,u.z),hypot(v.y,v.z)
  y=u.y+v.y+travel
  z=-u.z-v.z-drop-lift
  bend=acos(max(-1,min(1,(y*y+z*z-l*l-h*h)/(2*l*h))))
  thigh=atan2(y,z)-atan2(h*sin(bend),l+h*cos(bend))
  thigh=degrees(thigh-atan2(u.y,-u.z))
  knee=degrees(bend-atan2(v.y,-v.z)+atan2(u.y,-u.z))
  bank=degrees(atan2(weight,z))
  delta('Thigh'+side,thigh,bank,0)
  delta('Shin'+side,knee,0,0)
  delta('Foot'+side,roll-thigh-knee,-bank,0)
  swing=sign*sin(p-.23)
  delta('UpperArm'+side,-13*swing,-sign*1.7,0)
  delta('Forearm'+side,-4-3*sin(p-.6)*sign,0,0)
  delta('Palm'+side,sign*2.6*sin(p-.67),0,sign*1.8*cos(p-.45))
  delta('Hem'+side,5*sign*sin(p-.52)+1.45*sin(2*p-.7),2*cos(p-.45),-2*sin(p-.38))
  delta('Curl'+side,2.4*sin(p-.77)+1.3*cos(2*p-1.1),3.2*cos(p-.91),sign*1.4*sin(2*p-.83))
 # Use actual sole vertices after bone rotation, including heel and toe roll.
 dz=floor_z-min(heights().values())
 hips.location+=hips.bone.matrix_local.to_3x3().transposed()@Vector((0,0,dz))
 h=heights()
 print('CONTACT',n,*(round((v-floor_z)*1000,3) for v in h.values()),flush=True)
 assert abs(min(h.values())-floor_z)<.0002

def rear(n):
 # Shared standing anchors at 13, 30, 42, 78.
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
 if 54<=n<=69:
  stride(n)
  return
 sweep=sin(pi*u)
 breath=sin(pi*(n-42)/12)**2 if 42<=n<=53 else 0
 hips=rig.pose.bones['Hips']
 hips.location=hips.bone.matrix_local.to_3x3().transposed()@Vector((0,0,.005*breath))
 delta('Chest',-4*a,0,-14*glance+6*sweep)
 delta('Head',-3*glance,2*glance+1.2*breath,-24*glance+7*sweep)
 for side,sign in [('L',-1),('R',1)]:
  bend=46 if sign<0 else 26
  delta('Thigh'+side,-(11 if sign<0 else 19)*a,sign*4*a,sign*3*a)
  delta('Shin'+side,bend*a,sign*4*a,0)
  delta('Foot'+side,12*a,0,sign*3*a)
  delta('UpperArm'+side,-7*a,sign*4*a,0)
  delta('Hem'+side,0,sign*1.6*breath,2*sweep)
  delta('Curl'+side,0,2*breath-3*sweep,sign*4*glance)
 if fly:flight(t,a)

def present(n):
 # 119..142: look toward the landmark, invite with an open hand, return to 41.
 rear(41)
 u=(n-118)/25
 def ease(start,peak,release):
  return smooth((u-start)/(peak-start))*smooth((1-u)/(1-release))
 gaze=ease(0,.32,.55)
 lead=ease(.04,.43,.61)
 settle=sin(2*pi*u)*sin(pi*u)**2
 delta('Head',-4*gaze+2*settle,4*gaze,20*gaze-5*lead)
 delta('Chest',-1.5*lead,2*lead,7*lead)
 for side,sign in [('L',1),('R',-1)]:
  delta('Curl'+side,-3*settle,sign*2*lead,-8*ease(.12,.52,.64)+4*settle)
  delta('Hem'+side,1.6*settle,sign*1.2*lead,-2*ease(.1,.52,.67))
 rotate_arm([lead,ease(.09,.45,.63),ease(.14,.49,.64)],[8,-74,-11])
 for key,base,raised in expressions:
  value=base+(raised-base)*ease(.13,.5,.63)
  if key.name=='含笑':value=base+(1-base)*.65*ease(.1,.42,.71)
  elif key.name=='扬眉':value=base+.34*ease(.02,.24,.45)
  elif key.name=='合':value=base+(1-base)*.78*smooth(1-abs(u-.72)/.085)
  key.value=value
  key.keyframe_insert(data_path='value',frame=n)

def rotate_arm(weights,angles):
 from mathutils import Quaternion
 axis=s.camera.matrix_world.to_quaternion()@Vector((0,0,1))
 def orient(bone):
  q=bone.bone.matrix_local.to_quaternion()
  if bone.parent:q=orient(bone.parent)@bone.parent.bone.matrix_local.to_quaternion().inverted()@q
  return q@bone.matrix_basis.to_quaternion()
 for (bone,q),amount,angle in zip(arm,weights,angles):
  bone.rotation_quaternion=bone.rotation_quaternion.slerp(q,amount)
  local=(rig.matrix_world.to_quaternion()@orient(bone)).inverted()@axis
  bone.rotation_quaternion=bone.rotation_quaternion@Quaternion(local,radians(angle*amount))

def tidy(n):
 # The eyes lead, then fingers open in sequence and the petals lag the hand.
 rear(41)
 u=(n-142)/33
 def arc(a,b,c,d):
  return smooth((u-a)/(b-a))*smooth((d-u)/(d-c))
 gaze=arc(0,.26,.49,.82)
 reach=arc(.045,.375,.59,.95)
 brush=arc(.31,.56,.64,.84)
 smile=arc(.56,.78,.84,1)
 delta('Head',14*gaze-4*smile,-6*gaze+4*smile,8*gaze-4*smile)
 delta('Chest',4*reach,3*reach,5*brush)
 rotate_arm([reach,arc(.08,.39,.61,.96),arc(.125,.43,.64,.99)],[-11,-119+10*brush,-24])
 for side,sign in [('L',1),('R',-1)]:
  lag=0 if sign>0 else .055
  lift=arc(.36+lag,.57+lag,.62+lag,.86+lag)
  swing=sin((u-.38-lag)*pi*5)*arc(.29,.5,.7,1)
  delta('Hem'+side,-4*lift+2*swing,sign*(3.7*lift+1.7*swing),3*lift)
  delta('Curl'+side,5*arc(.07,.36,.56,.93),sign*2.4*reach,-5*brush+2*swing)
 for key,base,_ in expressions:
  value=base
  if key.name.startswith('分节 · '):
   t=[.04,0,.022,.047,.074]['拇食中环小'.index(key.name[-1])]
   value+=.96*arc(.19+t,.37+t,.43+t,.61+t)-.76*arc(.43+t,.57+t,.64+t,.89+t)
  elif key.name=='胸前 · 指节微收':value+=.54*reach
  elif key.name=='含笑':value+=(1-base)*(.32*gaze+.97*smile)
  elif key.name=='扬眉':value+=.28*smile
  elif key.name=='合':value+=(1-base)*(.42*gaze+.55*arc(.49,.56,.57,.69))
  key.value=value
  key.keyframe_insert(data_path='value',frame=n)

def face(n):
 rear(1)
 u=(n-231)/11
 def remain(start,end):return 1-smooth((u-start)/(end-start))
 weight=remain(0,1)
 center=cam@Vector((0,0,-Vector((0,-6,.36)).length))
 s.camera.matrix_world=Matrix.Translation(center)@Matrix.Rotation((2.1-pi)*weight,4,'Z')@Matrix.Translation(-center)@cam
 delta('Chest',0,0,-14*remain(.04,.98))
 look=remain(0,.9)
 delta('Head',-3*look+1.2*sin(pi*u)**2,2*look,-24*look)
 for side,sign in [('L',-1),('R',1)]:
  delta('Curl'+side,0,0,sign*4*remain(.15,1))
  delta('Hem'+side,0,0,2*sin(2*pi*u)*sin(pi*u)**2)

def recognize(n):
 # A quick upward glance, delayed wrist lift, then a softer dip and release.
 rear(1)
 u=(n-243)/31
 def arc(a,b,c,d):
  return smooth((u-a)/(b-a))*smooth((d-u)/(d-c))
 lift=arc(0,.19,.32,.53)
 lean=arc(.11,.46,.6,.91)
 nod=arc(.45,.635,.68,.94)
 brush=arc(.36,.52,.57,.69)
 smile=arc(.13,.42,.79,1)
 delta('Chest',-1.4*lift+2*nod,1.2*lean,-2*lean)
 delta('Head',-7*lift+7*nod,5*lean-3*nod,-4*lift+4*brush)
 rotate_arm([arc(.105,.39,.58,.885),arc(.15,.42,.61,.93),arc(.22,.435,.635,.96)],
            [2,-4+10*brush,8+15*brush])
 # Let the curl spring away from her palm, then settle after the elbow.
 recoil=arc(.42,.61,.67,.92)-.34*arc(.68,.86,.89,1)
 for side,sign in [('L',1),('R',-1)]:
  contact=recoil if sign==1 else 0
  delta('Curl'+side,3*nod+4*contact,2*lean-7*contact,sign*3*lift-5*contact)
  delta('Hem'+side,1.7*nod,sign*1.5*lean,2*sin(2*pi*u)*smile)
 for key,base,raised in expressions:
  value=base+(raised-base)*arc(.13,.415,.62,.92)
  if key.name.startswith('分节 · '):
   t=[.04,0,.018,.038,.067]['拇食中环小'.index(key.name[-1])]
   value+=.9*arc(.2+t,.335+t,.38+t,.49+t)-.93*arc(.39+t,.5+t,.55+t,.72+t)+.58*arc(.59+t,.68+t,.72+t,.92+t)
  elif key.name=='胸前 · 指节微收':value=base+.43*nod
  elif key.name=='扬眉':value=base+.62*lift+.17*lean
  elif key.name=='含笑':value=base+(1-base)*smile
  elif key.name=='合':value=base+(1-base)*(.96*arc(.515,.615,.65,.755))
  key.value=value
  key.keyframe_insert(data_path='value',frame=n)

def scene_pose(n):
 lake=n<199
 u=(n-174)/25 if lake else (n-198)/33
 def arc(a,b,c,d):
  return smooth((u-a)/(b-a))*smooth((d-u)/(d-c))
 # Ease the head ahead of the shoulders. Hold the horizon briefly before
 # following the waterline back down with a small nod.
 gaze=arc(0,.34,.54,.94)
 follow=arc(.06,.42,.61,1)
 dip=arc(.39,.57,.62,.86)
 hand=arc(.09,.46,.64,.95)
 if lake:
  rear(30+7.8*arc(.01,.38,.59,.99))
  delta('Head',-5*gaze+8*dip,4*follow,10*gaze-7*(gaze-follow))
  delta('Chest',-2*follow,1.4*follow,4*follow)
 else:
  rear(41)
  delta('Head',-5*gaze+10*dip,-6*follow,-13*gaze+9*hand)
  delta('Chest',-2*follow+4*dip,-3*follow,-16*follow)
  # Rotate the wrist last; soften the elbow before the fingers close.
  rotate_arm([arc(.04,.35,.62,.91),hand,arc(.17,.49,.68,.995)],
             [12,-63+6*dip,-8+14*arc(.35,.53,.62,.83)])
 for side,sign in [('L',1),('R',-1)]:
  lag=arc(.13,.44,.69,1)
  sweep=sin(2*pi*(u-.12))*lag
  delta('Curl'+side,3*dip+2*sweep,sign*2*lag,6*sweep)
  delta('Hem'+side,1.4*lag,sign*1.7*lag,3.5*sweep)
 for key,base,raised in expressions:
  value=base
  if key.name.startswith('分节 · '):
   t=[.05,0,.022,.047,.08]['拇食中环小'.index(key.name[-1])]
   value+=(.36 if lake else .95)*arc(.22+t,.43+t,.61+t,.91+t)
   if not lake:value-=.55*arc(.08+t,.175+t,.22+t,.36+t)
  elif key.name=='含笑':value+=(1-base)*(.62 if lake else 1)*arc(.12,.41,.71,.98)
  elif key.name=='扬眉':value+=.42*arc(.015,.22,.36,.59)
  elif key.name=='合':value+=(1-base)*(.88 if lake else .96)*arc(.46,.55,.58,.66)
  elif not lake:value+=(raised-base)*hand
  key.value=value
  key.keyframe_insert(data_path='value',frame=n)

def greeting(n):
 # Both sequences begin and end in the exact planted over-shoulder pose.
 rear(41)
 wave=n<=106
 u=(n-78)/29 if wave else (n-106)/13
 def envelope(delay,peak,release):
  return smooth((u-delay)/(peak-delay))*smooth((1-u)/(1-release))
 tilt=envelope(.02,.32,.62)
 nod=sin(pi*u)**2
 delta('Head',-2*tilt if wave else 8*nod-2*sin(2*pi*u),-7*tilt if wave else 2*nod,-6*envelope(0,.22,.68))
 delta('Chest',(-2 if wave else 2)*nod,-1.8*nod,-4*nod)
 for side,sign in [('L',1),('R',-1)]:
  delta('Curl'+side,3*sin(2*pi*u)*nod,sign*3*nod,3*envelope(.12,.49,.71))
  delta('Hem'+side,1.2*nod,sign*1.1*nod,0)
 for bone,q in arm:
  start={'UpperArmL':.07,'ForearmL':.12,'PalmL':.17}[bone.name]
  amount=envelope(start,start+.26,.65) if wave else 0
  bone.rotation_quaternion=bone.rotation_quaternion.slerp(q,amount)
 if wave:
  rock=sin((u-.34)*pi*7)*envelope(.29,.42,.61)
  # Open the silhouette beyond the curl. Rotate about the camera normal
  # expressed in each joint's local frame, with the wrist following the elbow.
  from mathutils import Quaternion
  axis=s.camera.matrix_world.to_quaternion()@Vector((0,0,1))
  def orient(bone):
   restq=bone.bone.matrix_local.to_quaternion()
   parent=bone.parent
   if parent:restq=orient(parent)@parent.bone.matrix_local.to_quaternion().inverted()@restq
   return restq@bone.matrix_basis.to_quaternion()
  for name,angle in [('ForearmL',-31*envelope(.16,.36,.68)+6*rock),
                     ('PalmL',18*envelope(.22,.4,.65)+19*sin((u-.37)*pi*7)*envelope(.29,.42,.65))]:
   bone=rig.pose.bones[name]
   local=(rig.matrix_world.to_quaternion()@orient(bone)).inverted()@axis
   bone.rotation_quaternion=bone.rotation_quaternion@Quaternion(local,radians(angle))
 for key,base,raised in expressions:
  value=base
  if key.name=='含笑':value=base+(1-base)*(.58 if wave else 1)*envelope(.04,.36,.67)
  elif key.name=='扬眉':value=base+(.48 if wave else .25)*envelope(0,.18,.34)
  elif key.name=='合':value=base+(1-base)*(.82 if wave else .48)*smooth(1-abs(u-(.76 if wave else .45))/(.085 if wave else .19))
  elif wave:value=base+(raised-base)*envelope(.1,.39,.67)
  key.value=value
  key.keyframe_insert(data_path='value',frame=n)

s.frame_set(1)
cam=s.camera.matrix_world.copy()
s.render.use_file_extension=True
s.render.threads_mode='FIXED'
s.render.threads=8
b.context.preferences.edit.use_global_undo=False
if args.phase in ('rear','walk','greet','present','tidy','scenes','face','recognize'):
 (D/'rear/0').mkdir(parents=True,exist_ok=True)
 s.render.resolution_x=384;s.render.resolution_y=512
 arm=[];expressions=[]
 if args.phase in ('greet','present','tidy','scenes','recognize'):
  s.frame_set(81)
  arm=[(rig.pose.bones[name],rig.pose.bones[name].rotation_quaternion.copy()) for name in ('UpperArmL','ForearmL','PalmL')]
  raised=[(key,key.value) for o in s.objects if getattr(o.data,'shape_keys',None)
          for key in list(o.data.shape_keys.key_blocks)[1:]]
  s.frame_set(1)
  expressions=[(key,key.value,value) for key,value in raised]
 for o in s.objects:
  if o.animation_data:o.animation_data_clear()
  k=getattr(o.data,'shape_keys',None)
  if k:k.animation_data_clear()
 rest=[(a,a.matrix_basis.copy()) for a in rig.pose.bones]
 if args.phase in ('rear','walk'):
  soles=shoe_profile()
  floor_z=min(heights().values())
 # Clear the original clips before keying the orbit and all rear poses.
 s.frame_start,s.frame_end=(54,69) if args.phase=='walk' else (1,78)
 s.camera.rotation_mode='QUATERNION'
 if args.phase=='greet':s.frame_start,s.frame_end=79,118
 if args.phase=='tidy':s.frame_start,s.frame_end=143,174
 if args.phase=='scenes':s.frame_start,s.frame_end=175,230
 if args.phase=='face':s.frame_start,s.frame_end=231,242
 if args.phase=='recognize':s.frame_start,s.frame_end=243,274
 if args.phase=='present':s.frame_start,s.frame_end=119,142
 for n in range(s.frame_start,s.frame_end+1):
  if args.phase=='greet':greeting(n)
  elif args.phase=='present':present(n)
  elif args.phase=='tidy':tidy(n)
  elif args.phase=='scenes':scene_pose(n)
  elif args.phase=='face':face(n)
  elif args.phase=='recognize':recognize(n)
  else:rear(n)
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
 if args.close:
  s.render.resolution_x=576;s.render.resolution_y=768
  s.render.image_settings.quality=92
 if args.span:
  first,last=args.span
  assert s.frame_start<=first<=last<=s.frame_end
  s.frame_start=first;s.frame_end=last
 b.ops.render.render(animation=True)
