"""Generate docs/COVERAGE.md from the shipped web data, using Python 3 only."""
from pathlib import Path
from html import escape
import argparse
import json
import re
from collections import defaultdict

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / 'web'
DEST = ROOT / 'docs/COVERAGE.md'


def extract(source, marker):
    prefix, sep, rest = source.partition(marker)
    if not sep:
        raise ValueError(f'数据结构发生变化，请检查 {marker}')
    return json.JSONDecoder().raw_decode(rest.lstrip())[0]


def load():
    campus = (WEB / 'data/campus.js').read_text('utf-8-sig')
    outdoor = (WEB / 'data/outdoor.js').read_text('utf-8-sig')
    app = (WEB / 'app.js').read_text('utf-8-sig')
    places = extract(campus, 'const places=')
    graph = extract(outdoor, 'const {lines,boundary,goals}=')
    goals = {int(k): tuple(v) for k, v in graph['goals'].items()}
    match = re.search(r'const parents=\{([\d:,\s]+)\}', outdoor)
    if not match or '...Object.keys(goals),...Object.keys(parents)' not in outdoor:
        raise ValueError('GPS 目标导出规则已变化，请复查')
    shared = {int(a): int(b) for a, b in re.findall(r'(\d+)\s*:\s*(\d+)', match[1])}
    ids = {p['id'] for p in places}
    if ids != set(range(len(places))) or len(ids) != len(places):
        raise ValueError('地点编号不连续或重复')
    if not set(shared.values()) <= goals.keys() or not (shared.keys() | goals.keys()) <= ids or shared.keys() & goals.keys():
        raise ValueError('GPS 地点或共用目标编号不匹配')
    if any(p['verified'] is not False for p in places):
        raise ValueError('核验状态已变，请先核对对应证据并更新覆盖说明')
    if '!blocked.size&&targets.includes(place.id)' not in app or 'goals[parents[destId]??destId]' not in outdoor:
        raise ValueError('试用范围判断已变化，请复查')
    return {p['id']: p for p in places}, goals, shared


def cell(text):
    return escape(str(text), quote=False).replace('|', '&#124;').replace('\n', ' ')


def generate():
    places, goals, shared = load()
    targets = goals.keys() | shared.keys()
    others = defaultdict(list)
    for key in sorted(places.keys() - targets):
        others[places[key]['category']].append(key)
    lines = [
        '# 锦城引路 · 地点覆盖清单',
        '',
        f'内置 **{len(places)} 个可查询地点**，其中 **{len(targets)} 个可试用 GPS 引路**。'
        f'其余 {len(places)-len(targets)} 个提供地点提示和沙盘示意。**已实走核验 0 个**，所有内置地点均未实走核验。',
        '',
        '地点页的提示来自整理资料。到达附近后，请以现场门牌、通行标识和实际开放入口为准。'
        '教室号与服务名称用于查楼，导航止于建筑或室外地标，沙盘距离与步行路书均为估算。',
        '',
        '本表只统计随应用发布的数据。个人保存的轨迹、现场验收记录及另行导入的通行资料均不计入。',
        '',
        f'## 可试用 GPS 的 {len(targets)} 个地点',
        '',
        f'应用配置了 {len(goals)} 个基础地标和 {len(shared)} 个共用目标的地点，'
        f'共对应 {len(set(goals.values()))} 个不同的道路目标点。'
        '例如，选财务处时，GPS 带到和平大楼附近，进入哪一扇门仍需现场核对。',
        '',
        '在地点页或路线页选择「从当前位置出发 · GPS 试用」。设置手动封路时，此入口隐藏。'
        '需要授权定位，位置在校园路网范围内，定位误差和距路网距离均不超过 20 米，且道路连通。'
        'GPS 只引导至下表列出的地标附近，无室内逐门导航。',
        '',
    ]

    def table(keys, gps):
        lines.extend(['| ID | 地点 | 类别 | 引路范围 | 应用内提示 | 实测状态 |',
                      '| ---: | --- | --- | --- | --- | --- |'])
        for key in keys:
            p = places[key]
            scope = '沙盘示意'
            if gps:
                goal = places[shared.get(key, key)]['name']
                scope = f'GPS 试用 · {goal}附近' + ('（共用）' if key in shared else '')
            values = [key, p['name'], p['category'], scope, p['location'], '未实走核验']
            lines.append('| ' + ' | '.join(map(cell, values)) + ' |')
        lines.append('')

    table(sorted(targets), True)
    lines.extend([f'## 仅提供查询与沙盘示意的 {len(places)-len(targets)} 个地点', '',
                  '以下地点没有内置 GPS 试用目标。「按地标出发」可翻看示意路书。', ''])
    for category, keys in others.items():
        lines.extend([f'### {cell(category)} · {len(keys)} 个', ''])
        table(keys, False)
    lines.extend(['## 数据与复查', '',
                  '地点编号、类别、原文提示和核验状态取自 [地点目录](../web/data/campus.js)。'
                  'GPS 试用名单及共用关系取自 [户外路网](../web/data/outdoor.js)，'
                  '显示条件见 [应用逻辑](../web/app.js) 和 [定位判断](../web/geo.js)。',
                  '',
                  '户外地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，'
                  '依据 [ODbL 1.0](../web/data/OSM-LICENSE.txt) 使用。',
                  '',
                  '在仓库根目录运行 `python tools/data/coverage.py` 重新生成本表。'
                  '运行 `python tools/data/coverage.py --check` 检查本表是否与内置数据一致。', ''])
    return '\n'.join(lines)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    text = generate()
    if args.check:
        if not DEST.exists() or DEST.read_text('utf-8') != text:
            raise SystemExit('覆盖清单已过期，请重新生成')
    else:
        DEST.parent.mkdir(parents=True, exist_ok=True)
        DEST.write_bytes(text.encode('utf-8'))
    print(f'{DEST.name} OK')
