import json,subprocess,sys,tempfile,unittest
from datetime import date
from pathlib import Path
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import preflight as check


class PreflightTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        subprocess.run(['node',str(check.HERE/'tests/fixture.mjs'),tmp.name],check=True,capture_output=True)
        data=json.loads((self.root/'unit-only.json').read_bytes())
        self.data=data
        self.records=[]
        nodes={n['id']:n for n in data['nodes']}
        for i,n in enumerate(nodes.values()):
            n['lat'],n['lng']=30.729+i*.00008,103.947+i*.00004
        today=date.today().isoformat()
        for i,obj in enumerate([*nodes.values(),*data['edges']]):
            if obj['kind']=='junction':
                continue
            Image.new('RGB',(8,8),(i*10,0,0)).save(self.root/(obj['photo']+'.png'))
            rid='unit-record-%d'%i
            obj['evidence']=[rid]
            d=dict(author='unit-A',app='tests',data=data['version'],date=today,device='hidden-device',
                   light='日间',first='否',note='hidden-note',access='开放',sign='hidden-sign')
            if obj['kind']=='entrance':
                kind='地点 POI'
                d.update(place=obj['name'],result='与资料一致')
            else:
                kind='路线'
                d.update(start=nodes[obj['from']]['name'],place=nodes[obj['to']]['name'],check='正向实走',result='全程实走可通行')
            review=dict(reviewer='unit-B',decision='已复核',reviewDate=today,reason='hidden-reason')
            self.records.append(dict(id=rid,kind=kind,data=d,review=review))

    def report(self):
        return check.inspect_pack(json.dumps(self.data).encode(),[dict(format='jincheng.field.v1',records=self.records)],self.root,'tests')

    def test_matrix(self):
        result=self.report()
        self.assertEqual(result['findings'],[])
        self.assertEqual(len(result['pairs']),2)
        self.assertNotIn('hidden-',json.dumps(result))
        self.assertTrue(all(row['walk'] for row in result['pairs']))
        self.data['withdrawn']=['ab']
        self.assertIsNone(self.report()['pairs'][0]['walk'])

    def test_direction_review_and_missing_photo(self):
        r=self.records[-1]
        r['data']['start']='other'
        self.assertTrue(self.report()['findings'])
        r['review']['decision']='退回'
        self.records[0]['data']['data']='other-version'
        next(self.root.glob('*.png')).unlink()
        self.assertGreaterEqual(len(self.report()['findings']),3)

    def test_unrecognized(self):
        self.data['nodes'][0]['placeId']=99999
        with self.assertRaises(ValueError):
            self.report()
