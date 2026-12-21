"""Offline, aggregate-only field report. Input and logs stay on the local machine."""
import argparse
from collections import Counter, defaultdict
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from sampler import FORMAT, sample, summarize

COMMON = "date author app data device light first place note result"
FIELDS = {
    "地点 POI": "sign access",
    "路线": "start sign access check",
    "AR 路口": "start expected seconds",
    "独立试走": "start sign access person familiar mode category turns stop calibration doubt",
    "兼容与降级": "level check",
    "性能": "start mode minutes fps p95 ram heat power",
}
RESULTS = {
    "地点 POI": "与资料一致 位置有误 名称有误 入口有误 已搬迁 未确认",
    "路线": "全程实走可通行 正确避让 未核验道路被推荐 误导 阻断 崩溃",
    "AR 路口": "正确指向 明确退回路书 反向指引 危险引导 错误指向 无提示",
    "独立试走": "到对入口 到错入口 未到达 危险引导 阻断 崩溃",
    "兼容与降级": "保留进度可继续 进度丢失 无法继续 崩溃",
    "性能": "可用 不可用 未降档 崩溃",
}
NUMERIC = set("turns stop calibration seconds minutes fps p95 ram heat power".split())
DANGER = set("反向指引 危险引导 错误指向 阻断 崩溃 未核验道路被推荐 误导 入口有误 到错入口 已搬迁".split())
MODES = ["地图", "地图加 AR"]


def require(ok):
    if not ok:
        raise ValueError("Invalid record")


def norm(s):
    return "".join(unicodedata.normalize("NFKC", s).casefold().split())


def fields(d, keys):
    require(isinstance(d, dict) and set(d) == set(keys.split()))
    for k, v in d.items():
        require(isinstance(v, str) and v.strip() == v and 0 < len(v) <= 500)
        if k in NUMERIC:
            require(re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", v) and float(v) <= 1e7)
            if k == "turns":
                require(float(v).is_integer())
            if k == "power":
                require(float(v) <= 100)


def validate(r):
    require(re.fullmatch("[a-z0-9-]{12,60}", r["id"]))
    d, k = r["data"], r["kind"]
    fields(d, COMMON + " " + FIELDS[k])
    require(date.fromisoformat(d["date"]) <= date.today())
    require(d["first"] in ["是", "否", "不涉及"] and d.get("mode", "地图") in MODES)
    require(d.get("familiar", "否") in ("是", "否"))
    require(d["result"] in RESULTS[k].split())
    require(d.get("access", "开放") in "开放 限时或有门禁 关闭 阻断 无法确认".split())
    if "start" in d:
        require(norm(d["start"]) != norm(d["place"]))
    if d["result"] == "全程实走可通行":
        require(d["access"] in ("开放", "限时或有门禁"))
    review = r.get("review")
    if review is not None:
        fields(review, "reviewer reviewDate decision reason")
        require(norm(review["reviewer"]) != norm(d["author"]))
        require(date.fromisoformat(d["date"]) <= date.fromisoformat(review["reviewDate"]) <= date.today())
        require(review["decision"] in ("已复核", "退回"))


def merge(packets):
    records, runs = {}, {}
    for packet in packets:
        if packet["format"] == FORMAT:
            run = packet["id"]
            require(re.fullmatch("[0-9a-f]{32}", run) and isinstance(packet["app"], str)
                    and isinstance(packet["data"], str) and packet["app"] and packet["data"])
            require(run not in runs or runs[run] == packet)
            runs[run] = packet
            continue
        require(packet["format"] == "jincheng.field.v1" and isinstance(packet["records"], list))
        for r in packet["records"]:
            validate(r)
            old = records.get(r["id"])
            if old:
                require(old["data"] == r["data"] and old["kind"] == r["kind"])
                if old.get("review"):
                    require(not r.get("review") or r["review"] == old["review"])
                    continue
            records[r["id"]] = r
    groups = defaultdict(lambda: ([], []))
    for r in records.values():
        d = r["data"]
        groups[d["app"], d["data"]][0].append(r)
    for run in runs.values():
        groups[run["app"], run["data"]][1].append(run)
    return groups


def token(s):
    # Avoid echoing arbitrary text or markdown from version fields.
    return hashlib.sha256(s.encode()).hexdigest()[:12]


def hazard(r):
    d = r["data"]
    return d["result"] in DANGER or d.get("access") in ("关闭", "阻断")


def observations(rows):
    counts = Counter()
    verified = defaultdict(list)
    for row in rows:
        status = (row.get("review") or {}).get("decision", "待复核")
        counts[status] += 1
        if status == "已复核":
            verified[row["kind"]].append(row["data"])
    yield f"观察 {len(rows)} 条，已复核 {counts['已复核']}，待复核 {counts['待复核']}，退回 {counts['退回']}。"
    yield f"含待复核与退回的风险记录 {sum(map(hazard, rows))} 条。"
    # Require all observations for each POI to agree, including unresolved history.
    places = defaultdict(list)
    for r in rows:
        if r["kind"] == "地点 POI":
            d = r["data"]
            places[norm(d["place"])].append((r.get("review") or {}).get("decision") == "已复核"
                                          and d["access"] == "开放" and d["result"] == "与资料一致")
    yield f"同名记录均复核且开放一致的地点 {sum(all(v) for v in places.values())} 个，目标 30。别名仍可能重复。"
    routes = verified["路线"]
    walked = {(norm(d["start"]), norm(d["place"])) for d in routes
              if d["result"] == "全程实走可通行" and d["access"] == "开放" and d["check"] in ("正向实走", "反向实走")}
    reverse = sum((b, a) in walked and a < b for a, b in walked)
    yield f"实走通行方向 {len(walked)} 个，双向成对 {reverse} 组。"
    walks = verified["独立试走"]
    people = defaultdict(list)
    for row in rows:
        if row["kind"] == "独立试走":
            d = row["data"]
            people[norm(d["person"])].append(d)
    first = []
    for items in people.values():
        items.sort(key=lambda d: d["date"])
        if len(items) > 1 and items[0]["date"] == items[1]["date"]:
            continue
        if items[0] in walks and items[0]["familiar"] == "否" and items[0]["first"] == "是":
            first.append(items[0])
    def success(d):
        return d["result"] == "到对入口" and d["access"] == "开放"
    good = [d for d in first if success(d)]
    yield f"独立试走共 {len(walks)} 次。按代号取最早一日唯一记录，首次到访且不熟悉路线者到对开放入口 {len(good)} / {len(first)}。试点目标 4 / 5，发布目标 18 / 20。"
    covered = {d["category"] for d in good}
    gates = {norm(d["place"]) for d in good if d["category"] == "校门"}
    yield f"到对入口覆盖教学、生活、办事 {len(covered & {'教学','生活','办事'})} / 3 类，校门 {len(gates)} / 2 处。"
    for mode in MODES:
        subset = [d for d in walks if d["mode"] == mode and d["familiar"] == "否"]
        totals = [sum(float(d[key]) for d in subset) for key in ("turns", "stop", "calibration")]
        yield f"{mode}陌生路线 {len(subset)} 趟，误转合计 {totals[0]:g} 次，停留 {totals[1]:g} 秒，校准 {totals[2]:g} 秒。"
    ar = verified["AR 路口"]
    approaches = defaultdict(set)
    for d in ar:
        approaches[norm(d["place"])].add(norm(d["start"]))
    correct = sum(d["result"] == "正确指向" and float(d["seconds"]) <= 10 for d in ar)
    fallback = sum(d["result"] == "明确退回路书" for d in ar)
    yield f"至少两个来向的 AR 路口 {sum(len(a) >= 2 for a in approaches.values())} / 2 处。10 秒内正确 {correct} / {len(ar)}，目标 16 / 20。明确退回路书 {fallback} 次，其余 {len(ar)-correct-fallback} 次。"
    devices = ["支持 AR", "仅相机", "仅地图"]
    scenes = "断网 低电量 权限拒绝 大致定位 服务缺失 前后台切换 来电 追踪丢失 关相机".split()
    checks = defaultdict(list)
    for d in verified["兼容与降级"]:
        if d["level"] in devices and d["check"] in scenes:
            checks[d["level"], d["check"]].append(d["result"] == "保留进度可继续")
    yield f"兼容与降级覆盖 {len(checks)} / 27 项，复核记录全部保留进度的组合 {sum(map(all, checks.values()))} 项。"
    perf = [d for d in verified["性能"] if float(d["minutes"]) >= 20]
    def keys(mode):
        return {(norm(d["device"]),norm(d["start"]),norm(d["place"])) for d in perf if d["mode"] == mode}
    hits = sum(d["mode"] == MODES[1] and float(d["fps"]) >= 30 and 0 < float(d["p95"]) <= 40
               and float(d["ram"]) > 0 and d["result"] == "可用" for d in perf)
    yield f"人工性能记录满 20 分钟 {len(perf)} 条，同机型同起终点双模式 {len(keys(MODES[0]) & keys(MODES[1]))} 组。AR 同时记录至少 30 FPS、P95 至多 40 ms、降档后可读 {hits} 条。机型、连续性和同路线仍需人工核对。"


def report(packets):
    groups = merge(packets)
    out = ["# 锦城引路 · 试走汇总", "仅汇总输入声明，不自动验收或发布。未验证数据来源、身份、当前通行、样本独立性和问题是否清零。版本以摘要表示。"]
    risks = sum(hazard(r) for rows, _ in groups.values() for r in rows)
    if risks:
        out.append(f"**跨版本共 {risks} 条风险观察，暂停相关点位并核对原记录。**")
    if not groups:
        out.append("无记录，无法评价。")
    for (app, data), (rows, runs) in sorted(groups.items()):
        out.append(f"## 应用 {token(app)} · 数据 {token(data)}")
        out.extend(observations(rows) if rows else ["无现场复核记录。"])
        for i, run in enumerate(runs, 1):
            s = summarize(run)
            def metric(key):
                return s[key] if s[key] is not None else "缺测"
            mode = MODES[run["mode"] == "ar"]
            model = "小米 13 标签" if run.get("device") == "xiaomi13-label" else "机型待核"
            out.append(f"### ADB 抽样 {i} · {mode} · {model}（未复核）")
            out.append(f"目标页未在前台或无法确认 {s['missed']} 次，旧记录缺少前台状态 {s['unknown']} 次。")
            if not s['frames'] or s['missed'] or s['unknown']:
                out.append("采样不完整，不能作为连续前台性能验收依据。")
            out.append(f"跨度 {s['duration']} 秒，共 {s['polls']} 次采样，间隔异常 {s['gaps']} 次，无新增帧 {s['empty']} 次。抽到 {s['frames']} 帧，P95 {metric('p95')} ms。")
            out.append(f"采样峰值 PSS {metric('pss')} MiB，电池最高温相对起点上升 {metric('heat')} ℃，电量下降 {metric('power')} 个百分点。")
    out.append("抽样不证明连续行走或稳态 FPS。电池温度不代表机身温度。充电、供电状态未知或电量回升时不估算耗电。")
    return "\n\n".join(out) + "\n"


def main():
    p = argparse.ArgumentParser()
    subs = p.add_subparsers(required=True, dest="action")
    collect = subs.add_parser("sample")
    for flag in ("app", "data"):
        collect.add_argument("--"+flag, required=True)
    collect.add_argument("--mode", choices=("ar","map"), required=True)
    collect.add_argument("--interval", type=int, default=5)
    collect.add_argument("--seconds", type=int, default=1200)
    render = subs.add_parser("report")
    render.add_argument("files", nargs="+", type=Path)
    for cmd in [collect, render]:
        cmd.add_argument("-o", required=True, type=Path)
    args = p.parse_args()
    try:
        require(not args.o.exists())
        if args.action == "sample":
            require(2 <= args.interval <= 60 and 1 <= args.seconds <= 86400)
            try:
                result = json.dumps(sample(args), ensure_ascii=False, indent=2)
            except ValueError as exc:
                p.error(str(exc))
        else:
            result = report(json.loads(f.read_text(encoding="utf-8-sig")) for f in args.files)
        with args.o.open("x", encoding="utf8") as out:
            out.write(result)
    except (KeyError, TypeError, ValueError, OSError, AttributeError, OverflowError, RecursionError):
        p.error("无法处理。请检查参数、输入格式、记录冲突、ADB 连接或输出文件是否已存在。")


if __name__ == "__main__":
    main()
