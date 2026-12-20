from pathlib import Path
import urllib.request as r,json
def fetch(endpoint,name):
 f=Path(name+'.json')
 if not f.exists():
  u='https://api.openstreetmap.org/api/0.6/'+endpoint
  with r.urlopen(r.Request(u,headers={'User-Agent':'JinchengAR-test/0.1'}),timeout=40) as response:data=response.read()
  parsed=json.loads(data)
  for row in parsed['elements']:
   for key in ('user','uid','changeset'):
    row.pop(key,None)
  f.write_text(json.dumps(parsed,ensure_ascii=False),encoding='utf8')
 return json.loads(f.read_bytes())['elements']
b=fetch('way/612460513/full.json','boundary')
x,y=zip(*[(v['lon'],v['lat']) for v in b if v['type']=='node'])
bbox=','.join(map(str,(min(x),min(y),max(x),max(y))))
print(bbox,flush=True)
e=fetch('map.json?bbox='+bbox,'campus')
print(len(e))
