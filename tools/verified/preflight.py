"""Read-only cross-check of proposed roads against local field records and photos."""
import argparse
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "field"))
import field


def unique(pairs):
    data = dict(pairs)
    if len(data) != len(pairs):
        raise ValueError("duplicate JSON key")
    return data


def inspect_photo(root, ref):
    # Match file names, never interpret a record as a path.
    matches = [f for f in root.get(ref, []) if not f.is_symlink()]
    if len(matches) != 1:
        return False
    path = matches[0]
    try:
        if path.stat().st_size > 12*1024*1024:
            return False
        with Image.open(path) as im:
            if im.format not in ('JPEG', 'PNG', 'WEBP') or im.width*im.height > 50000000:
                return False
            im.verify()
        with Image.open(path) as im:
            im.load()
            return not im.getexif().get_ifd(34853)
    except (ValueError, OSError, SyntaxError, Image.DecompressionBombError):
        return False


def inspect_pack(raw, packets, photos, app):
    if len(raw)>1500000:
        raise ValueError('oversized')
    body = raw.decode('utf-8-sig')
    pack = json.loads(body, object_pairs_hook=unique)
    proc = subprocess.run(['node', str(HERE/'routes.mjs')], input=body.encode(), capture_output=True, timeout=120)
    if proc.returncode:
        msg=proc.stderr.decode('utf8',errors='ignore').strip()
        if msg.startswith('核验路网 · ') or msg=='入口地点编号不在应用内':
            print(msg,file=sys.stderr)
        raise ValueError('invalid network')
    summary = json.loads(proc.stdout)
    rows = field.merge(packets)
    selected = rows.get((app, pack['version']), ([], []))[0]
    records = {r['id']:r for r in selected}
    findings = []
    def flag(what, ref=''):
        findings.append({'issue':what,'ref':ref})
    for ref in summary['outside']:
        flag('超出公开地图外框，人工核对坐标', ref)
    for group, (items, _) in rows.items():
        if any(field.hazard(r) or (r['kind']=='地点 POI' and r['data']['result']!='与资料一致') for r in items):
            flag('现场存在风险记录，须核查' if group==(app,pack['version']) else '其他版本存在风险记录，须核查')
    nodes = {n['id']: n for n in pack['nodes']}
    retired = set(pack['withdrawn'])
    photos_by_id = {}
    for f in photos.iterdir():
        if f.suffix.lower() in ('.jpg','.jpeg','.png','.webp') and f.is_file():
            photos_by_id.setdefault(f.stem,[]).append(f)
    seen = {}
    used = set()
    def matches(row, obj):
        review = row.get('review') or {}
        d = row['data']
        if review.get('decision')!='已复核' or d.get('access')!='开放':
            return False
        date = datetime.fromisoformat(obj['reviewedAt'].replace('Z','+00:00')).astimezone(timezone(timedelta(hours=8))).date()
        if review['reviewDate']>date.isoformat():
            return False
        if not {field.norm(d['author']),field.norm(review['reviewer'])} <= set(map(field.norm,obj['reviewers'])):
            return False
        if obj['kind']=='entrance':
            return (row['kind']=='地点 POI' and d['result']=='与资料一致'
                    and field.norm(d['place']) in {field.norm(obj['name']),field.norm(summary['places'][str(obj['placeId'])])})
        if row['kind']!='路线' or d['result']!='全程实走可通行' or d['check'] not in ('正向实走','反向实走'):
            return False
        return all(field.norm(d[key])==field.norm(nodes[obj[k]]['name']) for key,k in [('start','from'),('place','to')])
    for obj in [*pack['nodes'],*pack['edges']]:
        ref = obj['id']
        if ref in retired or obj['kind']=='junction':
            continue
        linked = {i for i in obj['evidence'] if i in records and matches(records[i],obj)}
        if linked and not linked-used:
            flag('同一份现场记录重复用于多个点或路段',ref)
        used.update(linked)
        if not linked:
            flag('缺少同版本、同来向且复核代号一致的开放记录',ref)
        if not inspect_photo(photos_by_id,obj['photo']):
            flag('照片缺失、重复、不可读、过大或含 GPS',ref)
        if obj['photo'] in seen:
            flag('来向照片编号复用，请人工对照',ref)
        seen[obj['photo']]=ref
    for pid in summary['places']:
        if not any(str(p['to'])==pid and p['walk'] is not None for p in summary['pairs']):
            flag('当前没有可达入站路线',pid)
    return dict(notice='仅作交叉检查，不能证明现场可达或代替授权复核。距离单位为米，null 表示当前无路。',
                checkedAt=datetime.now(timezone.utc).isoformat(),sha256=hashlib.sha256(raw).hexdigest(),
                version=pack['version'],records=len(records),findings=findings,**summary)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('network',type=Path)
    p.add_argument('field',nargs='+',type=Path)
    p.add_argument('--photos',type=Path,required=True)
    p.add_argument('--app',required=True)
    args=p.parse_args()
    try:
        out=inspect_pack(args.network.read_bytes(),[json.loads(f.read_text('utf-8-sig'),object_pairs_hook=unique)
                         for f in args.field],args.photos,args.app)
    except (ValueError, AttributeError, OSError, TypeError, KeyError, OverflowError, RecursionError, subprocess.SubprocessError):
        print('预检失败。请检查 Node.js、路网结构和有效期、地点编号、现场记录冲突及照片目录。',file=sys.stderr)
        return 2
    sys.stdout.buffer.write((json.dumps(out,ensure_ascii=False,indent=2)+'\n').encode('utf8'))
    return int(bool(out['findings']))


if __name__=='__main__':
    sys.exit(main())
