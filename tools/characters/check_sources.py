from pathlib import Path
import bpy as b
for f in (Path(__file__).parent/'models').glob('*.blend'):
 b.ops.wm.open_mainfile(filepath=str(f))
 missing=[im.name for im in b.data.images if im.type=='IMAGE' and not im.packed_file and im.source=='FILE']
 print('ASSET',f.name,len(b.data.images),missing)
 assert not missing and not b.data.libraries
