"""寺と神社の位置（data/sacred.json）を国土地理院のベクトルタイルの地図記号と建物から作る。

  python3 tools/sacred.py [タイルを置くフォルダ]

- ズーム15の地図記号（symbol）の 神社（3231）・寺院（3232）を、岸から10kmまで集める（湖から見えない京都の盆地は除く）
- 寺は、記号のまわり40mでいちばん大きな建物を本堂とみなし、位置・大きさ・向きをそこから取る。神社は、いちばん近い建物の向きを使う
- 作品では位置を1/4に縮めて建物を実物大で描くので、近すぎるものは GAP m 以上離れるよう、大きなものから選ぶ
- 1つ8バイト（data/towns.json の家と同じ並び）：x/2, y/2（int16）、幅・奥行き m（uint8）、向き×40（int8）、種類（0 寺・1 神社）
- 読むのは src/js/03d-sacred-sites.js、描くのは 21e-temples.js・21f-shrines.js
"""
import base64, json, math, struct, sys
from multiprocessing import Pool

from shapely.geometry import Point, Polygon

import gsi

Z, FAR, GAP = 15, 10000, 120


def read(fn):
    sy = [(p['ftCode'], c) for p, t, c in gsi.layer(fn, 'symbol') if t == 'Point' and p.get('ftCode') in (3231, 3232)]
    if not sy:
        return []
    bl = [b for b in (gsi.rect(q) for _, q in gsi.polys(fn)) if b[2] * b[3] >= 9]
    out = []
    for ft, (x, y) in sy:
        near = [(math.hypot(b[0] - x, b[1] - y), b) for b in bl]
        if ft == 3232:
            c = [b for d, b in near if d < 40 and b[2] * b[3] < 900 and b[2] < 40]
            b = max(c, key=lambda b: b[2] * b[3], default=None)
        else:
            c = [(d, b) for d, b in near if d < 40 and b[2] * b[3] < 400]
            b = min(c, default=(0, None))[1]
        out.append((ft - 3231 ^ 1, *(b if b and ft == 3232 else (x, y, *(b[2:] if b else (0, 0, 0))))))
    return out


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else None
    lake = Polygon(json.loads((gsi.ROOT / 'data/lake.json').read_text())['outer']).buffer(0)
    jobs = gsi.tiles(Z, lake.buffer(FAR), lake.buffer(-1500))
    fns = gsi.fetch_all(Z, jobs, cache=cache)
    with Pool() as p:
        a = [s for q in p.imap(read, fns, 20) for s in q]
    keep = []
    for s in sorted(a, key=lambda s: (-s[3] * s[4], s)):
        k, x, y, w, d, rot = s
        lon, lat = gsi.LON0 + x / gsi.KX, gsi.LAT0 - y / gsi.KY
        if (lon < 135.835 and lat < 35.1) or lake.exterior.distance(Point(x, y)) > FAR:
            continue
        if any(abs(q[1] - x) < GAP and math.hypot(q[1] - x, q[2] - y) < GAP for q in keep):
            continue
        keep.append(s)
    keep.sort(key=lambda s: (s[0], lake.exterior.distance(Point(s[1], s[2]))))
    b = b''.join(struct.pack('<hhBBbB', round(x / 2), round(y / 2), min(255, round(w)), min(255, round(d)), round(rot * 40), k) for k, x, y, w, d, rot in keep)
    (gsi.ROOT / 'data/sacred.json').write_text(json.dumps({'n': len(keep), 'b': base64.b64encode(b).decode()}, separators=(',', ':')))
    print(f'data/sacred.json  記号 {len(a)} から、寺 {sum(s[0] == 0 for s in keep)}・神社 {sum(s[0] == 1 for s in keep)}（{len(b)}バイト）')


if __name__ == '__main__':
    main()
