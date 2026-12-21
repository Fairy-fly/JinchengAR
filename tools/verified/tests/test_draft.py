"""Only synthetic tracks are used. No campus evidence is generated."""
import io
from contextlib import redirect_stdout, redirect_stderr
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import draft


def fixture(count=8):
    return dict(key="0-17", device="private-information", timestamp="private-information",
                pts=[dict(lat=1+i*.00008, lng=2, accuracy=3, time="private-information",
                          serial="private-information") for i in range(count)])


class TestDraft(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.source=Path(folder.name)/"private-information.json"
        self.dest=Path(folder.name)/"draft.json"

    def run_tool(self, packet, command="build", *extra):
        self.source.write_text(json.dumps(packet), encoding="utf-8-sig")
        args=[command,str(self.source),*extra]
        if command=="build":
            args.extend(["-o",str(self.dest)])
        capture=io.StringIO()
        with redirect_stdout(capture), redirect_stderr(capture):
            status=draft.main(args)
        self.assertNotIn("private-information",capture.getvalue())
        return status,capture.getvalue()

    def test_forward_split_and_exact_reconstruction(self):
        packet=fixture()
        self.assertEqual(self.run_tool(packet,"build","--cuts","2,5")[0],0)
        raw=self.dest.read_text(encoding="utf8")
        self.assertNotIn("private-information",raw)
        self.assertNotIn("timestamp",raw)
        data=json.loads(raw)
        self.assertEqual(data["schema"],0)
        self.assertIsNone(data["withdrawn"])
        nodes=data["nodes"]
        self.assertEqual([n["sampleIndex"] for n in nodes],[0,2,5,7])
        self.assertEqual([nodes[i]["candidatePlaceId"] for i in [0,-1]],[0,17])
        self.assertEqual(len(data["edges"]),3)
        track=[]
        for obj in [data,*nodes,*data["edges"]]:
            self.assertIs(obj["authorized"],False)
            self.assertEqual(obj["evidence"],[])
            self.assertEqual(obj["reviewers"],[])
            self.assertIsNone(obj["reviewedAt"])
        for obj in [*nodes,*data["edges"]]:
            self.assertEqual(obj["status"],"closed")
            self.assertIsNone(obj["photo"])
            self.assertIsNone(obj["kind"])
        for a,b,edge in zip(nodes,nodes[1:],data["edges"]):
            self.assertEqual((edge["from"],edge["to"]),(a["id"],b["id"]))
            track.extend([a,*edge["via"]])
        track.append(nodes[-1])
        for key in ("lat","lng","accuracy"):
            self.assertEqual([p[key] for p in track],[p[key] for p in packet["pts"]])

    def test_inspection_and_no_overwrite(self):
        packet=fixture()
        status,text=self.run_tool(packet,"inspect")
        self.assertEqual(status,0)
        self.assertNotIn("1.00008",text)
        self.assertFalse(self.dest.exists())
        self.assertEqual(self.run_tool(packet)[0],0)
        raw=self.dest.read_bytes()
        self.assertEqual(self.run_tool(packet,"build","--cuts","3")[0],1)
        self.assertEqual(raw,self.dest.read_bytes())

    def test_invalid_keys_and_numeric_fields(self):
        for key in ("0-0","12-999","0-17-0","0-17\n","xx",False):
            self.assertEqual(self.run_tool(dict(fixture(),key=key))[0],1)
        for prop,v in (("lat",True),("lat",100),("lng",-189),("lng",float("nan")),
                       ("accuracy",0),("accuracy",21),("accuracy","3")):
            p=fixture()
            p["pts"][0][prop]=v
            self.assertEqual(self.run_tool(p)[0],1)
        for count in [0,1,2,2501,801]:
            self.assertEqual(self.run_tool(fixture(count))[0],1)
        self.assertFalse(self.dest.exists())

    def test_cut_order_and_count(self):
        for spec in ("2,2","4,2","2,7","0","7","8","-1","",",","3.5","2,,5"):
            self.assertEqual(self.run_tool(fixture(),"build","--cuts",spec)[0],1)
        self.assertEqual(self.run_tool(fixture(203))[0],1)
        self.assertEqual(self.run_tool(fixture(203),"build","--cuts","201")[0],0)
        self.assertEqual(len(json.loads(self.dest.read_bytes())["edges"][0]["via"]),200)

    def test_discontinuities(self):
        for change,reason in ((0,"重复"),(.0005,"疑似"),(.0011,"90 米"),(.00016,"折返")):
            p=fixture()
            p["pts"][1]["lat"]=1+change
            if reason=="折返":
                p["pts"][2]["lat"]=1
            for command in ("inspect","build"):
                status,text=self.run_tool(p,command)
                self.assertEqual(status,1)
                self.assertIn(reason,text)
        self.assertFalse(self.dest.exists())

    def test_duplicate_keys_and_json_errors(self):
        for raw in ('{"key":"0-17","key":"0-1"}', '{broken'):
            self.source.write_text(raw,encoding="utf8")
            with self.assertRaises(ValueError):
                draft.read_track(self.source)
