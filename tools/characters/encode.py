from pathlib import Path
import subprocess
D=Path(__file__).resolve().parent/'render'
(D/'webp').mkdir(exist_ok=True)
assert all((D/f'final/{n:04}.png').exists() for n in range(1,459))
subprocess.run(['ffmpeg','-loglevel','error','-y','-threads','3','-filter_threads','2','-framerate','24','-start_number','1','-i','final/%04d.png','-frames:v','458','-c:v','libwebp','-quality','93','-pix_fmt','bgra','-start_number','1','webp/%04d.webp'],cwd=D,check=True)
assert len(list((D/'webp').glob('*.webp')))==458
for i,j in [(1,k) for k in (61,121,193,228,272,273,329,330,402,403,458)]+[(92,194),(148,210),(153,211),(82,227),(419,439)]:
 a,b=[D/f'webp/{k:04}.webp' for k in (i,j)]
 print(i,j,a.read_bytes()==b.read_bytes())
 if a.read_bytes()!=b.read_bytes():b.write_bytes(a.read_bytes())
