"""Read-only adb sampling. Never collect locations, logs, screenshots or serials."""
import math
import re
import subprocess
import time
import uuid

FORMAT = "jincheng.adb.v1"
PACKAGE = "cn.jincheng.guide"


def battery(raw):
    def value(name):
        match = re.search(r"^\s*" + name + r":\s*(\S+)", raw, re.M)
        return match[1].lower() if match else None

    def integer(name):
        s = value(name)
        return int(s) if s and re.fullmatch(r"-?\d{1,8}", s) else None

    temp, level, scale = map(integer, ("temperature", "level", "scale"))
    powered = [value(k + " powered") for k in ("AC", "USB", "Wireless")]
    dock = value("Dock powered")
    if dock is not None:
        powered.append(dock)
    plugged = True if "true" in powered else False if all(s == "false" for s in powered) else None
    return {
        "batteryC": temp / 10 if temp is not None and -400 <= temp <= 900 else None,
        "percent": round(100 * level / scale, 2) if scale and level is not None and 0 <= level <= scale else None,
        "plugged": plugged,
    }


def memory(raw):
    m = re.search(r"^\s*TOTAL PSS:\s*([0-9]+)\b", raw, re.M)
    if not m:
        m = re.search(r"^\s*TOTAL\s+([0-9]+)\s+\d+", raw, re.M)
    return round(int(m[1]) / 1024, 2) if m else None


def frames(raw):
    """Return one maximum valid duration per intended vsync across visible windows."""
    keys = {}
    found = {}
    for line in raw.splitlines():
        row = line.strip().rstrip(",").split(",")
        if row[0] == "Flags":
            keys = {key: i for i, key in enumerate(row)}
            continue
        try:
            flags, start, end = (int(row[keys[k]]) for k in ("Flags", "IntendedVsync", "FrameCompleted"))
        except (ValueError, KeyError, IndexError):
            continue
        if flags == 0 and 0 < start < end < 2**63 - 1:
            found[start] = max(found.get(start, 0), math.ceil((end - start) / 1000))
    return found


def sample(args):
    def read(*cmd):
        try:
            p = subprocess.run(["adb", "shell", *cmd], capture_output=True, timeout=12)
            return p.stdout.decode("utf8", "replace") if p.returncode == 0 else ""
        except subprocess.TimeoutExpired:
            return ""

    def gfx():
        return frames(read("dumpsys", "gfxinfo", PACKAGE, "framestats"))

    model = read("getprop", "ro.product.model").strip().lower()
    if not model:
        raise ValueError("ADB unavailable")
    # Use the system's marketing label when the model is only a product code.
    labels = {"xiaomi 13", "小米13", "小米 13"}
    if model not in labels:
        model = read("getprop", "ro.product.marketname").strip().lower()
    device = "xiaomi13-label" if model in labels else "unconfirmed"
    if not read("pidof", PACKAGE).strip().isdigit():
        raise ValueError("未检测到锦城引路进程，请先打开应用并保持在目标页面")
    activity = "GuideActivity" if args.mode == "ar" else "MainActivity"

    def in_focus():
        # Filter on device. No external window title crosses the USB link.
        match = read("dumpsys window | grep -F 'mCurrentFocus=' | grep -F 'cn.jincheng.guide/'")
        return bool(re.search(r'cn\.jincheng\.guide/(?:cn\.jincheng\.guide)?\.' + activity + r'\b', match))

    previous_focus = in_focus()
    if not previous_focus:
        raise ValueError("请解锁并将对应的锦城引路页面保持在前台")
    baseline = gfx()
    watermark = max(baseline, default=None)
    start = time.monotonic()
    rows = []
    deadline = start
    try:
        while True:
            time.sleep(max(0, deadline - time.monotonic()))
            elapsed = time.monotonic() - start
            focused = in_focus()
            stats = gfx()
            durations = [v for k, v in stats.items() if watermark is not None and k > watermark]
            if not (previous_focus and focused):
                durations = []
            previous_focus = focused
            if stats:
                watermark = max(watermark or 0, max(stats))
            row = dict(elapsed=round(elapsed, 3), frameUs=durations, focused=focused,
                       pssMiB=memory(read("dumpsys", "meminfo", PACKAGE)),
                       **battery(read("dumpsys", "battery")))
            rows.append(row)
            if elapsed >= args.seconds:
                break
            deadline = min(start + args.seconds, max(deadline + args.interval, time.monotonic()))
    except KeyboardInterrupt:
        pass
    if not rows:
        raise ValueError("No data")
    return dict(format=FORMAT, id=uuid.uuid4().hex, app=args.app, data=args.data,
                device=device, mode=args.mode, interval=args.interval, samples=rows)


def summarize(packet):
    rows = packet["samples"]
    if not isinstance(rows, list) or not rows or packet["mode"] not in ("map", "ar"):
        raise ValueError("Invalid sample set")
    interval = packet["interval"]
    if type(interval) is not int or not 2 <= interval <= 60:
        raise ValueError("Invalid interval")
    previous = -1
    gaps = 0
    values = []
    for row in rows:
        if "focused" in row and type(row["focused"]) is not bool:
            raise ValueError("Invalid focus")
        for key, lo, hi in (("elapsed", 0, 100000), ("pssMiB", 0, 100000),
                            ("batteryC", -40, 90), ("percent", 0, 100)):
            v = row[key]
            if v is None and key != "elapsed":
                continue
            if type(v) not in (int, float) or not math.isfinite(v) or not lo <= v <= hi:
                raise ValueError("Invalid metric")
        if row["elapsed"] <= previous or not isinstance(row["frameUs"], list):
            raise ValueError("Invalid sample order")
        gaps += row["elapsed"] - previous > interval * 1.5
        previous = row["elapsed"]
        if any(type(n) is not int or n < 1 for n in row["frameUs"]):
            raise ValueError("Invalid frame")
        if row.get("focused", True):
            values.extend(row["frameUs"])
    values.sort()
    memory_values = [r["pssMiB"] for r in rows if r["pssMiB"] is not None]
    temperatures = [r["batteryC"] for r in rows if r["batteryC"] is not None]
    power = [r["percent"] for r in rows]
    drop = None
    if all(r["plugged"] is False for r in rows) and None not in power and all(a >= b for a, b in zip(power, power[1:])):
        drop = round(power[0] - power[-1], 2)
    return dict(duration=round(previous - rows[0]["elapsed"], 3), gaps=gaps, polls=len(rows),
                empty=sum(not r["frameUs"] for r in rows), frames=len(values),
                missed=sum(r.get("focused") is False for r in rows),
                unknown=sum("focused" not in r for r in rows),
                p95=values[math.ceil(.95 * len(values)) - 1] / 1000 if values else None,
                pss=max(memory_values, default=None),
                heat=round(max(temperatures) - temperatures[0], 1) if len(temperatures) == len(rows) >= 2 else None,
                power=drop if len(rows) >= 2 else None)
