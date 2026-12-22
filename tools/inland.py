"""内陸の家並み（data/inland.json）を国土地理院のベクトルタイルの建物から作る。

  python3 tools/inland.py [タイルを置くフォルダ]

- 岸の帯（900m まで）の家は data/towns.json に1軒ずつ（位置・大きさ・向き・種類）ある。その奥は軒数が多い（岸から10kmまでに建物 約100万棟）ので、
  1軒ずつ持たずに、60m の升目に「建物がある／ない」の1ビットだけを持つ。家の大きさ・向き・色は、表示する側が升の位置から決める
  （src/js/20-villages-layout.js の INLAND、描くのは 21d-inland.js）
- 60m は作品の中で約15m（位置を1/4に縮め、家は実物大で描くため）。家並みとして隙間なく見える間隔
- 升の中の建物の面積の合計が AREA m² に満たない升（離れた物置など）は数えない。湖から見えない京都の盆地は除く
- 南湖の街並み（47-city.js が描く）の範囲では、CITY m より奥だけ
- 使うには Python の mapbox-vector-tile・shapely・numpy が要る
"""
import base64, concurrent.futures as cf, json, math, sys, time, urllib.error, urllib.request
from multiprocessing import Pool
from pathlib import Path

import mapbox_vector_tile as mvt
import numpy as np
import shapely
from shapely.geometry import Polygon, box

r = Path(__file__).resolve().parent.parent
LAT0, LON0 = 35.25, 136.08
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110540
Z, NEAR, FAR, CITY, CELL, AREA = 15, 900, 10000, 1100, 60, 40


def tile_xy(lon, lat):
    s = math.radians(lat)
    return (lon + 180) / 360 * 2**Z, (1 - math.log(math.tan(s) + 1 / math.cos(s)) / math.pi) / 2 * 2**Z


def to_xy(tx, ty):
    lon = tx / 2**Z * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi - 2 * math.pi * ty / 2**Z)))
    return (lon - LON0) * KX, (LAT0 - lat) * KY


def fetch(q):
    fn, x, y = q
    if fn.exists():
        return
    for k in range(3):
        try:
            fn.write_bytes(urllib.request.urlopen(f'https://cyberjapandata.gsi.go.jp/xyz/experimental_bvmap/{Z}/{x}/{y}.pbf', timeout=30).read())
            return
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            fn.write_bytes(b'')  # 何も無いタイル
            return
        except OSError:
            time.sleep(1 + k)
    raise SystemExit(f'取り寄せられませんでした：{x}/{y}')


def decode(q):
    """1枚のタイルの建物の 中心 x, y（実寸m）と面積"""
    fn, x, y = q
    b = fn.read_bytes()
    out = []
    if not b:
        return out
    (ox, oy), (ex, ey) = to_xy(x, y), to_xy(x + 1, y + 1)
    s = np.array([(ex - ox) / 4096, (ey - oy) / 4096])
    for f in mvt.decode(b, default_options={'y_coord_down': True}).get('building', {}).get('features', []):
        g = f['geometry']
        for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']] if g['type'] == 'Polygon' else []:
            p = np.array(poly[0], float) * s
            if len(p) < 4:
                continue
            a = p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1]
            A = a.sum() / 2
            if abs(A) >= 4:
                c = ((p[:-1] + p[1:]) * a[:, None]).sum(0) / 6 / A
                out.append((ox + c[0], oy + c[1], abs(A)))
    return out


def main():
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else r / 'tools/.bv_cache')
    cache.mkdir(parents=True, exist_ok=True)
    lake = Polygon(json.loads((r / 'data/lake.json').read_text())['outer'])
    band, inner = lake.buffer(FAR), lake.buffer(-1500)
    minx, miny, maxx, maxy = band.bounds
    (x0, y0), (x1, y1) = tile_xy(LON0 + minx / KX, LAT0 - miny / KY), tile_xy(LON0 + maxx / KX, LAT0 - maxy / KY)
    jobs = []
    for x in range(int(min(x0, x1)), int(max(x0, x1)) + 1):
        for y in range(int(min(y0, y1)), int(max(y0, y1)) + 1):
            (ax, ay), (bx, by) = to_xy(x, y), to_xy(x + 1, y + 1)
            b = box(min(ax, bx), min(ay, by), max(ax, bx), max(ay, by))
            if band.intersects(b) and not inner.contains(b):
                jobs.append((cache / f'{Z}_{x}_{y}.pbf', x, y))
    with cf.ThreadPoolExecutor(8) as ex:
        list(ex.map(fetch, jobs))
    with Pool() as p:
        a = np.array([b for q in p.imap_unordered(decode, jobs, 20) for b in q])
    x, y, A = a.T
    shapely.prepare(lake)
    d = shapely.distance(lake.exterior, shapely.points(x, y))
    lon, lat = LON0 + x / KX, LAT0 - y / KY
    city = (lon > 135.85) & (lon < 135.99) & (lat > 34.95) & (lat < 35.035)
    ok = (d >= np.where(city, CITY, NEAR)) & (d < FAR) & ~shapely.contains_xy(lake, x, y) & ~((lon < 135.835) & (lat < 35.1))
    x, y, A = x[ok], y[ok], A[ok]
    i, j = np.floor(x / CELL).astype(int), np.floor(y / CELL).astype(int)
    i0, j0 = i.min(), j.min()
    G = np.zeros((j.max() - j0 + 1, (i.max() - i0) // 8 * 8 + 8))
    np.add.at(G, (j - j0, i - i0), A)
    G = G >= AREA
    data = {'x0': int(i0 * CELL), 'y0': int(j0 * CELL), 'c': CELL, 'w': G.shape[1], 'h': G.shape[0], 'n': int(G.sum()), 'd': base64.b64encode(np.packbits(G).tobytes()).decode()}
    (r / 'data/inland.json').write_text(json.dumps(data, separators=(',', ':')))
    print(f'data/inland.json  建物 {len(a)} から家のある升 {data["n"]}（{data["w"]}×{data["h"]}）')


if __name__ == '__main__':
    main()
