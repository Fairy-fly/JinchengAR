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
lines=[]
for f in features:
 t=f['properties']
 if t['highway'] not in ('residential','unclassified','service','footway','pedestrian') or t.get('area')=='yes':continue
 if t.get('foot',t.get('access','yes')) not in ('yes','permissive','designated'):continue
 l=LineString(list(map(xy,f['geometry']['coordinates'])))
 if not campus.covers(l):continue
 if any(l.intersection(a).length>0 for a in areas.values()) and t.get('bridge')!='yes':continue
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
for i,k in ids.items():
 a=areas[k]
 l=min((l for l in lines if l.length>0 and l.coords[0] in main),key=lambda l:l.distance(a)+.2*l.distance(a.centroid))
 pt=nearest_points(l,a.centroid)[0]
 if pt.distance(a)>45:pt=nearest_points(l,a)[0]
 assert pt.distance(a)<45
 print(i,round(pt.distance(a)),gps(pt.coords[0]))
 goals[i]=gps(pt.coords[0])
data=dict(lines=[[gps(q) for q in l.coords] for l in lines],boundary=[gps(xy(q)) for q in poly],goals=goals)
out=Path('../../web/data/outdoor.js')
out.write_text('// Geographic data © OpenStreetMap contributors, ODbL 1.0. See OSM-LICENSE.txt.\nconst {lines,boundary,goals}='+json.dumps(data,separators=(',',':'))+'\n'+Path('route.mjs').read_text('utf-8-sig'),encoding='utf8')
# Additional reference footprints used only for the visual map.
labels={770814724:'忠孝大楼',770814728:'仁爱大楼',770814729:'信义大楼',849768658:'四维大楼',770814067:'和平大楼',770814066:'图书馆',770814070:'锦城农场',770814723:'校医院',770814068:'体育馆',770814722:'爱心湖',770814721:'苹果湖',849768169:'桃李湖',1490150448:'西园17栋',1490150447:'西园18栋'}
shapes=[]
for k,a in areas.items():
 if not campus.covers(a.centroid):continue
 kind='water' if k in (770814721,770814722,849768169) else 'field' if k==770814070 else 'building'
 shapes.append([kind,labels.get(k,''),[gps(q) for q in list(a.simplify(1.4).exterior.coords)[:-1]]])
with out.open('a',encoding='utf8') as fp:
 fp.write('\nexport {lines,boundary}\nexport const shapes='+json.dumps(shapes,ensure_ascii=False,separators=(',',':'))+'\n')
