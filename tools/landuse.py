"""田・畑・森の場所（data/landuse.json）を国土地理院のベクトルタイルの地図記号から作る。

  python3 tools/landuse.py [タイルを置くフォルダ]

- 地理院タイル「ベクトルタイル（experimental_bvmap）」のズーム14の地図記号（symbol）のうち、植生の記号を、岸から4km以内で集める
  6311 田・6312 畑・6321 広葉樹林・6322 針葉樹林・6323 竹林（種類の番号 0〜4）
- 1点5バイト（種類 uint8、x/10・y/10 は int16。作品の座標の実寸m）を base64 で書き出す
- 田は田の区画を置く場所に、森の記号はいちばん近い記号で木の種類を決めるのに使う（23-paddies.js・26-forests.js）
"""
import base64, concurrent.futures as cf, json, math, struct, sys
from pathlib import Path

from shapely import contains_xy
from shapely.geometry import Polygon

from gsi import KX, KY, LAT0, LON0, features, spot, tile_xy

r = Path(__file__).resolve().parent.parent
Z, BAND = 14, 4000
CODES = {6311: 0, 6312: 1, 6321: 2, 6322: 3, 6323: 4}


def fetch(cache, x, y):
    out, P = [], spot(Z, x, y)
    for f in features(Z, x, y, 'symbol', cache):
        k = CODES.get(f['properties'].get('ftCode'))
        if k is None or f['geometry']['type'] != 'Point':
            continue
        px, py = f['geometry']['coordinates']
        if 0 <= px < 4096 and 0 <= py < 4096:  # 隣のタイルと重なる縁の記号は、そちらで拾う
            out.append((k, *P(px, py)))
    return out


def main():
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else r / 'tools/.bv_cache')
    cache.mkdir(parents=True, exist_ok=True)
    L = json.loads((r / 'data/lake.json').read_text())
    lake = Polygon(L['outer']).buffer(0)  # 座標を整数に丸めた湖岸線は、所々で自分と交わることがあるので直す
    band = lake.buffer(BAND).difference(lake)
    minx, miny, maxx, maxy = band.bounds
    (x0, y0), (x1, y1) = tile_xy(LON0 + minx / KX, LAT0 - miny / KY, Z), tile_xy(LON0 + maxx / KX, LAT0 - maxy / KY, Z)
    jobs = [(x, y) for x in range(int(x0), int(x1) + 1) for y in range(int(y0), int(y1) + 1)]
    with cf.ThreadPoolExecutor(8) as ex:
        pts = [p for t in ex.map(lambda q: fetch(cache, *q), jobs) for p in t]
    pts = [p for p in pts if contains_xy(band, p[1], p[2])]
    b = b''.join(struct.pack('<Bhh', k, round(x / 10), round(y / 10)) for k, x, y in pts)
    (r / 'data/landuse.json').write_text(json.dumps({'n': len(pts), 'd': base64.b64encode(b).decode()}, separators=(',', ':')))
    names = ['田', '畑', '広葉樹林', '針葉樹林', '竹林']
    print('data/landuse.json  ' + '・'.join(f'{names[k]} {sum(1 for p in pts if p[0] == k)}' for k in range(5)) + f'  {(r / "data/landuse.json").stat().st_size // 1024}KB')


if __name__ == '__main__':
    main()
