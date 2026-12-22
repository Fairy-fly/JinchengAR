"""Build a small WGS84 graph. Requires Shapely 2.x for geometry checks."""
from extract import features,nodes,poly,e
from shapely.geometry import LineString,Polygon
from shapely.ops import nearest_points
from pathlib import Path
import json
def xy(pair):
 return ((pair[0]-103.943)*95700,(pair[1]-30.723)*111200)
def gps(p):
 return [round(30.723+p[1]/111200,7),round(103.943+p[0]/95700,7)]
campus=Polygon(list(map(xy,poly)))
areas={w['id']:Polygon([xy(nodes[n]) for n in w['nodes']]) for w in e if w['type']=='way' and ('building' in w.get('tags',{}) or w.get('tags',{}).get('natural')=='water' or w['id'] in (770814724,770814070)) and all(n in nodes for n in w['nodes'])}
ways={w['id']:w for w in e if w['type']=='way'}
def accessible(tags):
 return (tags.get('foot',tags.get('access','yes')) in ('yes','permissive','designated')
         and not any(k in tags for k in ('foot:conditional','access:conditional','opening_hours','construction'))
         and tags.get('oneway:foot','no')=='no' and tags.get('barrier','no')=='no')
blocked={n['id'] for n in e if n['type']=='node' and not accessible(n.get('tags',{}))}
barriers=[LineString([xy(nodes[n]) for n in w['nodes']]) for w in ways.values()
          if 'barrier' in w.get('tags',{}) and all(n in nodes for n in w['nodes'])]
lines=[]
for f in features:
 t=f['properties']
 if t['highway'] not in ('residential','unclassified','service','footway','pedestrian') or t.get('area')=='yes':continue
 if not accessible(t) or blocked.intersection((t['from'],t['to'])):continue
 l=LineString(list(map(xy,f['geometry']['coordinates'])))
 if not campus.covers(l):continue
 if l.length<.02 or any(l.crosses(wall) for wall in barriers):continue
 if any(l.intersection(a).length>0 and not (t.get('bridge')=='yes' and ways[k]['tags'].get('natural')=='water') for k,a in areas.items()):continue
 lines.append(l)
# Named buildings and unique library, sports centre and hospital in boundary.
ids={3:770814724,4:770814728,5:770814729,6:849768658,10:770814067,17:770814066,18:770814070,23:770814723,27:770814068,49:770814722,50:770814721,51:849768169,89:1490150448,90:1490150447}
# Only select goals on the largest connected component.
remaining=set(q for l in lines for q in l.coords)
components=[]
while remaining:
 comp={remaining.pop()}
 while True:
  extra={q for l in lines if comp.intersection(l.coords) for q in l.coords}-comp
  if not extra:break
  comp.update(extra)
  remaining-=extra
 components.append(comp)
main=max(components,key=len)
goals={}
# These roads share nodes with BOTH carriageways of Xiyuan Ave. Stop on
# campus at the last connected node before the first carriageway.
for i,way,stop in [(0,965288627,5797584693),(1,612460516,5797584716)]:
 route=ways[way]['nodes']
 near,far=[next(n for n in route if n in ways[r]['nodes']) for r in (587634801,217855281)]
 if route.index(stop)>route.index(near):route=route[::-1]
 assert route.index(stop)+1==route.index(near)<route.index(far)
 for road,crossing in [(587634801,near),(217855281,far)]:
  assert ways[road]['tags']['name']=='西源大道'
  assert xy(nodes[crossing]) not in main
 assert xy(nodes[stop]) in main
 goals[i]=gps(xy(nodes[stop]))
landmarks=dict(areas)
for i,k,sport in [(29,770814099,'running'),(30,770814090,'basketball'),(31,612460517,'basketball')]:
 assert ways[k]['tags']['sport']==sport
 pts=[xy(nodes[n]) for n in ways[k]['nodes']]
 landmarks[k]=LineString(pts) if sport=='running' else Polygon(pts)
 ids[i]=k
for i,k in [(96,770814071),(97,770814073)]:
 assert ways[k]['tags']['amenity']=='restaurant'
 ids[i]=k
# Both campus reference maps show the dormitory row beside Guangyan Avenue.
# The canteen interrupts the row after building 1. 16 faces 15 at its end.
# These are inferred building identities, not OSM names or surveyed entrances.
west={73:770814077,78:770814082,79:770814083,82:770814084,83:770814087,87:770814088,88:770814089}
row=[areas[k].centroid for k in [west[73],ids[97],west[78],west[79],west[82],west[83],west[87]]]
assert all(a.y>b.y+25 for a,b in zip(row,row[1:]))
assert max(p.x for p in row)-min(p.x for p in row)<15
last=areas[west[88]].centroid
assert abs(last.y-row[-1].y)<5 and 70<row[-1].x-last.x<90
for i,k in west.items():
 assert ways[k]['tags']['building']=='dormitory'
 assert ways[k]['tags'].get('name',f'西园{i-72}栋') in (f'西园{i-72}栋',f'西{i-72}栋')
 ids[i]=k
for i,k in ids.items():
 a=landmarks[k]
 l=min((l for l in lines if l.length>0 and l.coords[0] in main),key=lambda l:l.distance(a)+.2*l.distance(a.centroid))
 pt=nearest_points(l,a.centroid)[0]
 if pt.distance(a)>45:pt=nearest_points(l,a)[0]
 assert pt.distance(a)<45
 if i in west:
  assert pt.distance(a)<25
  if i!=88:
   assert pt.x>a.bounds[2] and abs(pt.y-a.centroid.y)<2
  else:
   assert pt.y<a.bounds[1]
 sightline=LineString(nearest_points(pt,a))
 assert not any(sightline.crosses(wall) for wall in barriers),i
 assert campus.covers(sightline) and not any(sightline.intersection(b).length>.01 for m,b in areas.items() if m!=k),i
 print(i,round(pt.distance(a)),gps(pt.coords[0]))
 goals[i]=gps(pt.coords[0])
data=dict(lines=[[gps(q) for q in l.coords] for l in lines],boundary=[gps(xy(q)) for q in poly],goals=goals)
out=Path('../../web/data/outdoor.js')
out.write_text('// Geographic data © OpenStreetMap contributors, ODbL 1.0. See OSM-LICENSE.txt.\nconst {lines,boundary,goals}='+json.dumps(data,separators=(',',':'))+'\n'+Path('route.mjs').read_text('utf-8-sig'),encoding='utf8')
# Additional reference footprints used only for the visual map.
labels={770814724:'忠孝大楼',770814728:'仁爱大楼',770814729:'信义大楼',849768658:'四维大楼',770814067:'和平大楼',770814066:'图书馆',770814070:'锦城农场',770814723:'校医院',770814068:'体育馆',770814722:'爱心湖',770814721:'苹果湖',849768169:'桃李湖',1490150448:'西园17栋',1490150447:'西园18栋'}
shapes=[]
labels.update({k:f'西园{i-72}栋（推测）' for i,k in west.items()})
for k,a in areas.items():
 if not campus.covers(a.centroid):continue
 kind='water' if k in (770814721,770814722,849768169) else 'field' if k==770814070 else 'building'
 shapes.append([kind,labels.get(k,''),[gps(q) for q in list(a.simplify(1.4).exterior.coords)[:-1]]])
with out.open('a',encoding='utf8') as fp:
 fp.write('\nexport {lines,boundary}\nexport const shapes='+json.dumps(shapes,ensure_ascii=False,separators=(',',':'))+'\n')
