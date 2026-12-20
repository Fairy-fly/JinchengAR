"""Extract in-boundary OSM road segments for review, without inferring walkability."""
from fetch import b,e
import collections,json,math,pathlib
nodes={v['id']:(v['lon'],v['lat']) for v in e+b if v['type']=='node'}
poly=[nodes[n] for n in next(v['nodes'] for v in b if v['type']=='way')]
def inside(x,y):
 hits=0
 for (u,v),(s,t) in zip(poly,poly[1:]):
  if (v>y)!=(t>y) and x<(s-u)*(y-v)/(t-v)+u:hits+=1
 return hits%2==1
graph=collections.defaultdict(set)
features=[]
counts=collections.Counter()
length=0
for w in e:
 tags=w.get('tags',{})
 if w['type']!='way' or 'highway' not in tags:continue
 used=False
 for i,j in zip(w['nodes'],w['nodes'][1:]):
  if i not in nodes or j not in nodes:continue
  a,c=nodes[i],nodes[j]
  if not inside(*a) or not inside(*c):continue
  length+=math.hypot((a[0]-c[0])*95700,(a[1]-c[1])*111200)
  graph[i].add(j)
  graph[j].add(i)
  features.append(dict(type='Feature',properties={**tags,'osm_way':w['id'],'from':i,'to':j},geometry={'type':'LineString','coordinates':[a,c]}))
  used=True
 if used:counts[tags['highway']]+=1
remaining=set(graph)
sizes=[]
while remaining:
 q=[remaining.pop()]
 size=0
 while q:
  size+=1
  for n in graph[q.pop()]:
   if n in remaining:
    remaining.remove(n)
    q.append(n)
 sizes.append(size)
print(counts,len(features),round(length),sorted(sizes,reverse=True))
print([a['tags'] for a in e if 'barrier' in a.get('tags',{}) and a['type']=='node' and inside(*nodes[a['id']])])
pathlib.Path('roads.geojson').write_text(json.dumps(dict(type='FeatureCollection',attribution='© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright',features=features),ensure_ascii=False,indent=1),encoding='utf8')
