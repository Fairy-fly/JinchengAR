"""Produce a double-clickable local demonstration without external requests."""
from pathlib import Path
import re,base64,json
d=Path(__file__).resolve().parents[1]
w=d/'web'
read=lambda n:(w/n).read_text(encoding='utf-8-sig')
data={p.relative_to(w).as_posix():'data:image/'+p.suffix[1:]+';base64,'+base64.b64encode(p.read_bytes()).decode() for p in w.rglob('*') if p.suffix in ('.webp','.png')}
js=['const assets='+json.dumps(data)]
for name,deps,keys in [('data/campus.js','',''),('data/outdoor.js','','outdoor,outdoorToPoint,targets,lines,boundary,shapes'),('data/verified.js','','verifiedNetwork'),('map.js','','focus,zoom'),('icons.js','','icon'),('geo.js','','vector,length,tracker,valid,check'),('gpsmap.js','lines,boundary,shapes','paintGPS'),('characters/index.js','','createSpirit'),('journal.js','',''),('landmark.js','',''),('flight.js','',''),('hunt.js','',''),('atelier.js','',''),('app.js','verifiedNetwork,focus,zoom,icon,valid,check,tracker,length,vector,paintGPS','')]:
 src=re.sub('^import .*$','',read(name),flags=re.M).replace('export ','')
 src=re.sub('^\\{lines,boundary\\}$','',src,flags=re.M)
 src=src.replace("new URL((n<0?'./rear/':'./')+i+'/'+Math.abs(n)+'.webp',import.meta.url).href","assets['characters/'+(n<0?'rear/':'')+i+'/'+Math.abs(n)+'.webp']")
 src=src.replace("import('./characters/index.js')","Promise.resolve(modules)").replace("import('./data/outdoor.js')","Promise.resolve(modules)")
 src=src.replace("if('serviceWorker' in navigator&&!native)","if(false)").replace("navigator.serviceWorker?.addEventListener","null?.addEventListener")
 src=src.replace("src='art/'+art[cfg.theme]+'.webp'","src=assets['art/'+art[cfg.theme]+'.webp']").replace('src="characters/${cfg.who}-face.webp"','src="${assets[\'characters/\'+cfg.who+\'-face.webp\']}"').replace('src="characters/${i}.webp"','src="${assets[\'characters/\'+i+\'.webp\']}"').replace('src="art/${src}.webp"','src="${assets[\'art/\'+src+\'.webp\']}"')
 src=src.replace('function install(){',"function install(){show('单文件版','本文件已包含全部离线资源。');return;")
 js.append('Object.assign(modules,(({'+deps+'})=>{\n'+src+'\nreturn {'+keys+'}\n})(modules))')
html=re.sub('<link [^>]*>','',read('index.html')).split('<script')[0].replace('art/day.webp',data['art/day.webp'])
out=d/'output';out.mkdir(exist_ok=True)
(out/'JinchengAR.html').write_text(html+'<style>'+''.join(read(f+'.css') for f in ('style','routes','journal','hunt','atelier'))+'</style><script>const modules={};\n'+';\n'.join(js).replace('</script','<\\/script')+'</script></body></html>',encoding='utf8')

