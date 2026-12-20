import bpy as b,sys,math,time
from pathlib import Path
D=Path(__file__).resolve().parent/'render'
(D/'final').mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(D))
b.ops.wm.open_mainfile(filepath=str(D.parent/'models/春知意_4.6.blend'))
s=b.context.scene;rig=b.data.objects['SpringRig'];actor=b.data.objects['spring_zhiyi']
s.render.resolution_x=480;s.render.resolution_y=640
s.render.use_simplify=True;s.render.simplify_subdivision_render=1
s.cycles.samples=12;s.cycles.max_bounces=2;s.cycles.use_denoising=True
s.render.image_settings.compression=8
s.render.use_persistent_data=True
for im in b.data.images:
 if im.size[0]>1536:im.scale(1536,1536)
for obj in list(s.objects):
 if obj.type=='CURVE':obj.data.bevel_resolution=1;obj.data.resolution_u=2
prefs=b.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='OPTIX';prefs.refresh_devices()
for d in prefs.devices:d.use=d.type=='OPTIX'
print([(d.name,d.type,d.use) for d in prefs.devices],flush=True)
s.cycles.device='GPU';s.cycles.denoiser='OPTIX'

s.render.use_motion_blur=False
s.render.use_overwrite=True
s.cycles.use_bvh_spatial_split=False
s.frame_start=1;s.frame_end=458
for n in ([1] if 'sample' in sys.argv else [1,82,148,360,419,242,298,202,219,451]):
 file=D/f'final/{n:04d}.png'
 if file.exists() and n!=419:continue
 s.frame_set(n);s.render.filepath=str(file);b.ops.render.render(write_still=True)
s.render.use_overwrite=False
s.render.filepath=str(D/'final')+'/'
if 'sample' not in sys.argv:b.ops.render.render(animation=True)

