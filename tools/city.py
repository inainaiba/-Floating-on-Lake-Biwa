"""湖岸の大きな建物（data/city.json）を国土地理院のベクトルタイルの建物から作る：大津・草津の街のビルと、ほかの岸の学校・ホテル・病院など。

  python3 tools/city.py [タイルを置くフォルダ]

- 南湖の街並みの範囲（東経135.85〜135.99・北緯34.95〜35.035）で、岸から陸へ 1.1km までの
  堅ろう建物（3102。90m² 以上）と、大きな普通の建物（3101。400m² 以上：工場・店）を集める。
  ほかの岸では、大きな堅ろう建物（600m² 以上）だけ（それより小さいものは data/towns.json の家並みにある）
- 作品では位置を1/4に縮めて建物を実物大で描くので、実際の建物をすべて置くと重なる。湖から見て街の形を作るもの
  （細長い集合住宅・ホテル → 中くらいのビル → 大きな店や工場）から順に、重ならないものだけを選ぶ
- 岸に近すぎて実物大では湖にはみ出すものは、岸から離れる向きへ少しずらす（作品の中で30まで）
- 1つ8バイト（data/towns.json の家と同じ並び）：x/2, y/2（int16）、長い辺・短い辺 m（uint8）、向き×40（int8）、種類（0 普通・1 堅ろう・3 街の外の堅ろう）
- 高さは地図に無いので、読む側（src/js/03e-city-sites.js）が形と大きさから見当をつける
"""
import base64, json, math, struct, sys
from multiprocessing import Pool

from shapely import prepare
from shapely.geometry import Point, Polygon, box
from shapely.ops import nearest_points

import gsi

Z, BAND, S = 15, 1100, 0.25
GAP, SHORE, PUSH, RURAL = 3.5, 13, 42, 600  # 建物どうしのすき間・岸からのすき間・岸から離すときの最大（作品の中の長さ）・街の外で使う広さ m²


def read(fn):
    return [(p.get('ftCode'), Polygon(q).area, *gsi.rect(q)) for p, q in gsi.polys(fn) if p.get('ftCode') in (3101, 3102)]


def rank(ft, A, w, d):
    """選ぶ順：小さいほど先"""
    if ft == 3102 and w >= 26 and d <= 22: return 0
    if ft == 3102 and A >= 250: return 1
    if A >= 1500: return 2
    return 3 if ft == 3102 else 4


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else None
    lake = Polygon(json.loads((gsi.ROOT / 'data/lake.json').read_text())['outer']).buffer(0)
    (x0, y0), (x1, y1) = gsi.ll_xy(135.85, 35.035), gsi.ll_xy(135.99, 34.95)
    town, area = box(x0, y0, x1, y1), lake.buffer(BAND).difference(lake.buffer(8))
    near = lake
    fns = gsi.fetch_all(Z, gsi.tiles(Z, area), cache=cache)
    with Pool() as p:
        a = [b for q in p.imap(read, fns) for b in q]
    prepare(area)
    prepare(near)
    prepare(town)
    inner = lambda b: town.contains(Point(b[2], b[3]))
    cand = sorted((b for b in a if area.contains(Point(b[2], b[3])) and (b[1] >= (90 if b[0] == 3102 else 400) if inner(b) else b[0] == 3102 and b[1] >= RURAL)), key=lambda b: (rank(b[0], b[1], b[4], b[5]), -min(b[1], 900), b[2]))
    keep, grid = [], {}

    def fit(x, y, w, d, rot):
        """作品の中の大きさ（位置だけ1/4）での四角。湖やほかの建物にかかるなら None"""
        c, s, X, Y = math.cos(rot), math.sin(rot), x * S, y * S
        q = Polygon([(X + u * w / 2 * c - v * d / 2 * s, Y + u * w / 2 * s + v * d / 2 * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        if near.distance(Polygon([(px / S, py / S) for px, py in q.exterior.coords])) < SHORE / S:
            return 'shore'
        i, j = int(X // 100), int(Y // 100)
        if any(o.distance(q) < GAP for u in (-1, 0, 1) for v in (-1, 0, 1) for o in grid.get((i + u, j + v), [])):
            return None
        return q

    for ft, A, x, y, w, d, rot in cand:
        out = not town.contains(Point(x, y))
        w, d = min(w, 60 if out else 72), min(d, 32 if out else 46)
        q = fit(x, y, w, d, rot)
        if q == 'shore':
            p = nearest_points(near, Point(x, y))[0]
            r = math.hypot(x - p.x, y - p.y) or 1
            ux, uy = (x - p.x) / r, (y - p.y) / r
            for k in range(1, PUSH // 3 + 1):
                X, Y = x + ux * k * 12, y + uy * k * 12
                q = fit(X, Y, w, d, rot)
                if q != 'shore': break
            x, y = X, Y
        if q is None or q == 'shore': continue
        grid.setdefault((int(x * S // 100), int(y * S // 100)), []).append(q)
        keep.append((round(y / 512), x, y, w, d, rot, 3 if out else 1 if ft == 3102 else 0))
    keep.sort()
    b = b''.join(struct.pack('<hhBBbB', round(x / 2), round(y / 2), round(w), round(d), round(rot * 40), k) for _, x, y, w, d, rot, k in keep)
    (gsi.ROOT / 'data/city.json').write_text(json.dumps({'n': len(keep), 'b': base64.b64encode(b).decode()}, separators=(',', ':')))
    print(f'data/city.json  建物 {len(a)}・候補 {len(cand)} から {len(keep)}（街の外 {sum(k[6] == 3 for k in keep)}）')


if __name__ == '__main__':
    main()
