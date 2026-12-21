"""Synthetic unit tests only. No actual observations or device measurements."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from argparse import Namespace
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import field
import sampler


def packet():
    records = []
    for i, k in enumerate(field.FIELDS):
        data = {key:"secret-note" for key in (field.COMMON+" "+field.FIELDS[k]).split()}
        for key in field.NUMERIC.intersection(data):
            data[key] = "10"
        data.update(date="2020-01-01", first="是", light="日间", author="private-author",
                    result=field.RESULTS[k].split()[0], app="secret-build", place="private-end")
        for key,value in dict(access="开放",mode="地图加 AR",familiar="否",minutes="20",
                              category="教学",level="支持 AR",check="断网").items():
            if key in data:
                data[key] = value
        if k=="路线":
            data["check"]="正向实走"
        review=dict(reviewer="private-reviewer",reviewDate="2020-01-02",decision="已复核",reason="private")
        records.append(dict(kind=k,id="unit-record-%d"%i,data=data,review=review))
    return dict(format="jincheng.field.v1",records=records,statistics={"已复核":999999})


BATTERY = """AC powered: false
USB powered: false
Wireless powered: false
level: 77
scale: 100
temperature: 315"""
FRAMES = "Flags,IntendedVsync,FrameCompleted,\n0,1,30000001,\n1,2,80000002,\n0,1,40000001,\n"


class Tests(unittest.TestCase):
    def test_redaction_and_review_upgrade(self):
        backup=packet()
        old=packet()
        old["records"][0]["review"]=None
        result=field.report([old,backup,old,backup])
        self.assertIn("已复核 6",result)
        self.assertIn("10 秒内正确 1 / 1",result)
        self.assertIn("首次到访且不熟悉路线者到对开放入口 1 / 1",result)
        for word in ["secret","private","2020-","unit-record","999999"]:
            self.assertNotIn(word,result)

    def test_versions_and_pending_risk(self):
        second=packet()
        for row in second["records"]:
            row["data"]["app"]="next"
            row["id"]+="b"
        second["records"][2]["review"]=None
        second["records"][2]["data"]["result"]="危险引导"
        summary=field.report([packet(),second])
        self.assertEqual(summary.count("## 应用 "),2)
        self.assertIn("暂停",summary)
        self.assertIn("待复核 1",summary)
        self.assertIn("10 秒内正确 0 / 0",summary)

    def test_reject_conflicts_and_self_review(self):
        changed=packet()
        changed["records"][0]["data"]["access"]="阻断"
        with self.assertRaises(ValueError):
            field.report([packet(),changed])
        changed["records"][0]["review"]["reviewer"]="ＰＲＩＶＡＴＥ-author"
        with self.assertRaises(ValueError):
            field.report([changed])

    def test_same_day_repeat_and_earlier_pending(self):
        backup=packet()
        extra=copy.deepcopy(backup["records"][3])
        extra["id"]+="b"
        backup["records"].append(extra)
        self.assertIn("到对开放入口 0 / 0",field.report([backup]))
        extra["data"]["date"]="2019-01-01"
        extra["review"]=None
        self.assertIn("到对开放入口 0 / 0",field.report([backup]))

    def test_metric_parsing(self):
        self.assertEqual(sampler.frames(FRAMES),{1:40000})
        self.assertEqual(sampler.battery(BATTERY),dict(percent=77,plugged=False,batteryC=31.5))
        self.assertIsNone(sampler.battery("")["plugged"])
        self.assertEqual(sampler.memory(" TOTAL PSS:  2048 TOTAL RSS: 9000"),2)
        self.assertEqual(sampler.memory(" TOTAL 4096 99 1"),4)
        self.assertIsNone(sampler.memory("no process"))

    def test_power_loss_gaps_and_frame_percentile(self):
        row=dict(elapsed=0,pssMiB=80,frameUs=[],**sampler.battery(BATTERY))
        end=dict(row,elapsed=30,percent=73,batteryC=36,frameUs=[38000]*19+[59000])
        run=dict(samples=[row,end],mode="ar",interval=5)
        s=sampler.summarize(run)
        self.assertEqual((s["power"],s["heat"],s["p95"],s["gaps"]),(4,4.5,38,1))
        end["plugged"]=True
        self.assertIsNone(sampler.summarize(run)["power"])
        end["frameUs"]=[]
        self.assertIsNone(sampler.summarize(run)["p95"])

    def test_mock_adb_without_phone(self):
        calls=[]
        def fake(cmd,**kwargs):
            calls.append(cmd)
            self.assertNotIn("reset",cmd)
            if "mCurrentFocus" in cmd[-1]:
                return subprocess.CompletedProcess(cmd,0,b"mCurrentFocus=Window{cn.jincheng.guide/.GuideActivity}")
            out={"pidof":"1234","getprop":"Xiaomi 13","gfxinfo":FRAMES,"meminfo":"TOTAL PSS: 1024","battery":BATTERY}
            return subprocess.CompletedProcess(cmd,0,next(v for k,v in out.items() if k in cmd).encode())
        args=Namespace(seconds=5,interval=5,app="secret",data="hidden",mode="ar")
        with patch.object(sampler.subprocess,"run",fake),patch.object(sampler.time,"sleep"),patch.object(
            sampler.time,"monotonic",side_effect=[0,0,0,0,5,5]):
            run=sampler.sample(args)
        self.assertEqual(sampler.summarize(run)["frames"],0)
        self.assertEqual(len(calls),12)
        self.assertIn("帧",field.report([run,run]))
        self.assertEqual(field.report([run,run]).count("ADB 抽样"),1)

    def test_market_label_and_missing_process(self):
        args=Namespace(seconds=1, interval=2, app="test", data="test", mode="map")
        for market, expected in [("Xiaomi 13","xiaomi13-label"),("Xiaomi 13 Pro","unconfirmed"),("","unconfirmed")]:
            def fake(cmd, **kwargs):
                if "mCurrentFocus" in cmd[-1]:
                    return subprocess.CompletedProcess(cmd,0,b"mCurrentFocus=Window{cn.jincheng.guide/cn.jincheng.guide.MainActivity}")
                values={"ro.product.model":"2211133C","ro.product.marketname":market,"pidof":"1234"}
                out=next((v for k,v in values.items() if k in cmd),"")
                return subprocess.CompletedProcess(cmd,0,out.encode())
            with patch.object(sampler.subprocess,"run",fake),patch.object(sampler.time,"sleep"),patch.object(
                sampler.time,"monotonic",side_effect=[0,0,1]):
                run=sampler.sample(args)
            self.assertEqual(run["device"],expected)
            self.assertNotIn("2211133C",json.dumps(run))
        with patch.object(sampler.subprocess,"run",side_effect=[
            subprocess.CompletedProcess([],0,b"Xiaomi 13"),subprocess.CompletedProcess([],1,b"")]):
            with self.assertRaisesRegex(ValueError,"进程"):
                sampler.sample(args)

        with patch.object(sampler.subprocess,"run",side_effect=[
            subprocess.CompletedProcess([],0,b"Xiaomi 13"),subprocess.CompletedProcess([],0,b"1234"),
            subprocess.CompletedProcess([],1,b"")]):
            with self.assertRaisesRegex(ValueError,"前台"):
                sampler.sample(args)

    def test_focus_interruption(self):
        focus=iter([True,True,False,True,True])
        next_frame=iter(range(1,6))
        def fake(cmd,**kwargs):
            if "mCurrentFocus" in cmd[-1]:
                out="cn.jincheng.guide/.MainActivity" if next(focus) else ""
            elif "gfxinfo" in cmd:
                frame=next(next_frame)*1000000000
                out=f"Flags,IntendedVsync,FrameCompleted\n0,{frame},{frame+12000000}"
            else:
                out="Xiaomi 13" if "getprop" in cmd else "1234"
            return subprocess.CompletedProcess(cmd,0,out.encode())
        args=Namespace(seconds=6,interval=2,app="0.9.6",data="test",mode="map")
        with patch.object(sampler.subprocess,"run",fake),patch.object(sampler.time,"sleep"),patch.object(
            sampler.time,"monotonic",side_effect=[0,0,0,0,2,2,2,4,4,4,6,6]):
            run=sampler.sample(args)
        self.assertEqual([r["frameUs"] for r in run["samples"]],[[12000],[],[],[12000]])
        self.assertEqual(sampler.summarize(run)["missed"],1)
        self.assertIn("采样不完整",field.report([run]))
        for r in run["samples"]:
            r.pop("focused")
        self.assertEqual(sampler.summarize(run)["unknown"],4)

    def test_cli(self):
        with tempfile.TemporaryDirectory() as temp:
            data=Path(temp)/"test.json"
            out=Path(temp)/"report.md"
            data.write_text(json.dumps(packet()),encoding="utf8")
            cmd=[sys.executable,str(ROOT/"field.py"),"report",str(data),"-o",str(out)]
            subprocess.run(cmd,check=True)
            self.assertIn("已复核 6",out.read_text(encoding="utf8"))
            self.assertNotEqual(subprocess.run(cmd,capture_output=True).returncode,0)
