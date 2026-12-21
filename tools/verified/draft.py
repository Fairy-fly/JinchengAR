"""Inspect a Jincheng personal track or prepare an unapproved forward-only draft."""
import argparse
import json
import math
import os
from pathlib import Path
import re
import sys

CATALOG = Path(__file__).resolve().parents[1] / "data" / "places.json"


class Problem(ValueError):
    """Only fixed messages and sample indices may be shown to the operator."""


def require(ok, text):
    if not ok:
        raise Problem(text)


def object_fields(pairs):
    data = dict(pairs)
    require(len(data) == len(pairs), "JSON 中有重复字段")
    return data


def read_track(path):
    with Path(path).open("rb") as stream:
        raw = stream.read(5_000_001)
    require(len(raw) <= 5_000_000, "轨迹文件过大")
    data = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=object_fields)
    require(isinstance(data, dict) and isinstance(data.get("key"), str)
            and re.fullmatch(r"(?:0|[1-9][0-9]{0,2})-(?:0|[1-9][0-9]{0,2})", data["key"]),
            "需要应用导出的单条 key、pts 轨迹")
    place_ids = tuple(map(int, data["key"].split("-")))
    known = {p["id"] for p in json.loads(CATALOG.read_text(encoding="utf-8-sig"))}
    require(place_ids[0] != place_ids[1] and set(place_ids) <= known, "起终点相同或目录中不存在")
    rows = data.get("pts")
    require(isinstance(rows, list) and 2 <= len(rows) <= 2500, "采样点数须在 2 至 2500 之间")
    points = []
    for index, item in enumerate(rows):
        require(isinstance(item, dict), f"点 {index} 格式错误")
        clean = {k: item.get(k) for k in ("lat", "lng", "accuracy")}
        require(all(type(v) in (float, int) and math.isfinite(v) for v in clean.values())
                and abs(clean["lat"]) <= 90 and abs(clean["lng"]) <= 180
                and 0 < clean["accuracy"] <= 20, f"点 {index} 经纬度或精度无效")
        points.append(clean)
    return place_ids, points


def distance(a, b):
    angle = math.radians((a["lat"] + b["lat"]) / 2)
    return 111195 * math.hypot(a["lat"] - b["lat"], (a["lng"] - b["lng"]) * math.cos(angle))


def analyze(points):
    cumulative = [0.0]
    issues = []
    for i in range(1, len(points)):
        d = distance(points[i-1], points[i])
        cumulative.append(cumulative[-1] + d)
        prefix = f"点 {i-1} 至 {i}"
        if d < 0.01:
            issues.append(prefix + " 重复或不可分辨")
        elif d > 90:
            issues.append(prefix + " 超过应用允许的 90 米")
        elif d > 30:
            issues.append(prefix + " 大于 30 米，疑似缺失采样")
        if i >= 2 and d >= 12 and distance(points[i-2], points[i-1]) >= 12 and distance(points[i-2], points[i]) < 6:
            issues.append(f"点 {i-2} 至 {i} 突然折返，需排查定位跳动")
    if not 12 <= cumulative[-1] < 7000:
        issues.append("总长度须至少 12 米且不足 7000 米")
    return cumulative, issues


def split_indices(spec, count):
    if spec is None:
        chosen = []
    else:
        require(re.fullmatch(r"[0-9]{1,4}(,[0-9]{1,4})*", spec), "分段点须为逗号分隔的整数索引")
        chosen = list(map(int, spec.split(",")))
    bounds = [0, *chosen, count - 1]
    require(all(a < b for a, b in zip(bounds, bounds[1:])), "分段点须为严格递增的内部点，首尾自动保留")
    for a, b in zip(bounds, bounds[1:]):
        require(b-a <= 201, f"点 {a} 至 {b} 超过 200 个内部点，请增选分段点")
    return bounds


def audit():
    return dict(authorized=False, revoked=None, reviewedAt=None, expiresAt=None, reviewers=[], evidence=[])


def pending():
    return dict(**audit(), status="closed", access=None, indoor=None, level=None,
                night=None, stepFree=None, hours=None, photo=None, kind=None)


def build(place_ids, points, cuts):
    _, issues = analyze(points)
    require(not issues, "；".join(issues[:10]))
    boundaries = split_indices(cuts, len(points))
    nodes, edges = [], []
    # No inferred entry, junction, travel mode, reverse permission or place match.
    for i in boundaries:
        n = dict(**pending(), id=f"draft-n{i}", name=None, sampleIndex=i, **points[i])
        if i in (0, len(points)-1):
            n.update(placeId=None, candidatePlaceId=place_ids[0 if i == 0 else 1])
        nodes.append(n)
    for a, b in zip(boundaries, boundaries[1:]):
        edges.append({**pending(), "id":f"draft-e{a}-{b}", "from":f"draft-n{a}", "to":f"draft-n{b}",
                      "text":None, "via":points[a+1:b]})
    return dict(format="jincheng-road-draft-v1", schema=0, version=None, source=None, **audit(),
                withdrawn=None, nodes=nodes, edges=edges)


def main(argv=None):
    parser = argparse.ArgumentParser(description="将个人轨迹整理成关闭的待复核草稿")
    commands = parser.add_subparsers(dest="action", required=True)
    for name in ("inspect", "build"):
        cmd = commands.add_parser(name)
        cmd.add_argument("track", type=Path)
        if name == "build":
            cmd.add_argument("--cuts", help="从 0 计数的内部采样点，如 3,7,10")
            cmd.add_argument("-o", "--output", type=Path, required=True)
    args = parser.parse_args(argv)
    try:
        places, points = read_track(args.track)
        if args.action == "inspect":
            distances, issues = analyze(points)
            print("索引\t前段米\t累计米\t精度米")
            for i, (point, total) in enumerate(zip(points, distances)):
                gap = total - distances[i-1] if i else 0
                print(f"{i}\t{gap:.2f}\t{total:.2f}\t{point['accuracy']:.2f}")
            require(not issues, "；".join(issues[:10]))
            print("未触发空间异常规则。不能确认时间连续、实际入口或通行条件。")
        else:
            result = build(places, points, args.cuts)
            encoded = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False).encode("utf8")
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_BINARY", 0)
            with os.fdopen(os.open(args.output, flags, 0o600), "wb") as output:
                output.write(encoded)
            print(f"已生成 {len(result['edges'])} 条正向草稿边。含精确坐标，禁止直接发布。")
        return 0
    except Problem as e:
        print(str(e), file=sys.stderr)
    except FileExistsError:
        print("文件已存在，拒绝覆盖", file=sys.stderr)
    except (ValueError, OSError, OverflowError, RecursionError):
        print("请检查输入 JSON、地点目录及本地文件权限", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
