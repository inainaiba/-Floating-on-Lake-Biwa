"""国土地理院のタイルを取り寄せて読む、共通の道具（データを作る tools/*.py が使う）。

- 座標：作品の実寸の x, y（m）。原点は 北緯35.25・東経136.08、x が東、y が南（src/js/01-settings.js の ll と同じ）
- 取り寄せたタイルは CACHE（tools/.bv_cache・tools/.dem_cache）に残し、2回目からはそれを使う。空のファイルは「何も無いタイル」
"""
import concurrent.futures as cf, math, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LAT0, LON0 = 35.25, 136.08
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110540
BVMAP, DEM, PHOTO = 'experimental_bvmap', 'dem_png', 'seamlessphoto'
CACHE = {BVMAP: ROOT / 'tools/.bv_cache', DEM: ROOT / 'tools/.dem_cache', PHOTO: ROOT / 'tools/.photo_cache'}
EXT = {BVMAP: 'pbf', DEM: 'png', PHOTO: 'jpg'}


def ll_xy(lon, lat):
    """経度・緯度 → 実寸の x, y"""
    return (lon - LON0) * KX, (LAT0 - lat) * KY


def tile_xy(lon, lat, z):
    """経度・緯度 → タイルの番号（小数つき）"""
    s = math.radians(lat)
    return (lon + 180) / 360 * 2**z, (1 - math.log(math.tan(s) + 1 / math.cos(s)) / math.pi) / 2 * 2**z


def to_ll(tx, ty, z):
    """タイルの番号（小数つき） → 経度・緯度"""
    return tx / 2**z * 360 - 180, math.degrees(math.atan(math.sinh(math.pi - 2 * math.pi * ty / 2**z)))


def to_xy(tx, ty, z):
    """タイルの番号（小数つき） → 実寸の x, y"""
    return ll_xy(*to_ll(tx, ty, z))


def tiles(z, area, skip=None):
    """形 area（実寸m の shapely の形）にかかるタイルの一覧。skip の中にすっぽり入るものは除く"""
    from shapely.geometry import box

    x0, y0, x1, y1 = area.bounds
    (ax, ay), (bx, by) = tile_xy(LON0 + x0 / KX, LAT0 - y0 / KY, z), tile_xy(LON0 + x1 / KX, LAT0 - y1 / KY, z)
    out = []
    for x in range(int(min(ax, bx)), int(max(ax, bx)) + 1):
        for y in range(int(min(ay, by)), int(max(ay, by)) + 1):
            (px, py), (qx, qy) = to_xy(x, y, z), to_xy(x + 1, y + 1, z)
            b = box(min(px, qx), min(py, qy), max(px, qx), max(py, qy))
            if area.intersects(b) and not (skip and skip.contains(b)):
                out.append((x, y))
    return out


def fetch(z, x, y, kind=BVMAP, cache=None):
    """タイル1枚のファイル（無ければ取り寄せる。サーバーに無いタイルは空のファイル）"""
    d = Path(cache or CACHE[kind])
    fn = d / f'{z}_{x}_{y}.{EXT[kind]}'
    if fn.exists():
        return fn
    d.mkdir(parents=True, exist_ok=True)
    for k in range(3):
        try:
            fn.write_bytes(urllib.request.urlopen(f'https://cyberjapandata.gsi.go.jp/xyz/{kind}/{z}/{x}/{y}.{EXT[kind]}', timeout=30).read())
            return fn
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            fn.write_bytes(b'')
            return fn
        except OSError:
            time.sleep(1 + k)
    raise SystemExit(f'取り寄せられませんでした：{kind}/{z}/{x}/{y}')


def fetch_all(z, jobs, kind=BVMAP, cache=None):
    with cf.ThreadPoolExecutor(8) as ex:
        return list(ex.map(lambda q: fetch(z, *q, kind, cache), jobs))


def features(z, x, y, name, cache=None):
    """ベクトルタイル1枚の、1つの層の図形（座標はタイルの中の 0〜4096 のまま。実寸には spot で直す）"""
    import mapbox_vector_tile as mvt

    b = fetch(z, x, y, BVMAP, cache).read_bytes()
    return mvt.decode(b, default_options={'y_coord_down': True}).get(name, {}).get('features', []) if b else []


def spot(z, x, y):
    """タイルの中の座標（0〜4096） → 実寸の x, y（1点ずつ正確に）"""
    return lambda px, py: to_xy(x + px / 4096, y + py / 4096, z)


def parts(g, kind):
    """図形 g（Polygon・LineString と、その Multi〜）を、1つずつの並びにする"""
    return g['coordinates'] if g['type'] == 'Multi' + kind else [g['coordinates']] if g['type'] == kind else []


def layer(fn, name):
    """ベクトルタイル1枚の、1つの層の図形：[(属性, 形の種類, 実寸の座標), …]。座標は点なら [x, y]、線や面はその並び"""
    import mapbox_vector_tile as mvt

    b = Path(fn).read_bytes()
    if not b:
        return []
    z, tx, ty = map(int, Path(fn).stem.split('_'))

    # 1枚の中では、位置はまっすぐ比例するとみなす（ズーム15でずれは数cm）
    (ox, oy), (ex, ey) = to_xy(tx, ty, z), to_xy(tx + 1, ty + 1, z)
    kx, ky = (ex - ox) / 4096, (ey - oy) / 4096

    def conv(c):
        return (ox + c[0] * kx, oy + c[1] * ky) if not hasattr(c[0], '__len__') else [conv(q) for q in c]

    return [(f['properties'], f['geometry']['type'], conv(f['geometry']['coordinates'])) for f in mvt.decode(b, default_options={'y_coord_down': True}).get(name, {}).get('features', [])]


def polys(fn, name='building'):
    """面の図形を1つずつ：[(属性, 外まわりの座標), …]"""
    return [(p, q[0]) for p, t, c in layer(fn, name) if t in ('Polygon', 'MultiPolygon') for q in (c if t == 'MultiPolygon' else [c]) if len(q[0]) >= 4]


def rect(ring):
    """外接長方形（いちばん小さいもの）：中心 x, y、長い辺、短い辺、長い辺の向き（ラジアン。-π/2〜π/2）"""
    from shapely.geometry import Polygon

    p = Polygon(ring)
    c, rr = p.centroid, p.minimum_rotated_rectangle
    if rr.geom_type != 'Polygon':
        return c.x, c.y, 0, 0, 0
    q = list(rr.exterior.coords)
    e1, e2 = math.dist(q[0], q[1]), math.dist(q[1], q[2])
    rot = math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0])
    if e2 > e1:
        e1, e2, rot = e2, e1, rot + math.pi / 2
    return c.x, c.y, e1, e2, (rot + math.pi / 2) % math.pi - math.pi / 2
