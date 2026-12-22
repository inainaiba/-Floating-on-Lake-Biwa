"""山ひだの絵（data/relief.webp）を国土地理院の標高タイルから作る。

  python3 tools/relief.py [タイルを置くフォルダ]

- 周囲の地形（data/dem.json）は200m間隔で、尾根や沢の形が残らない。ここでは約30mの標高タイル（tools/dem.py と同じ）から
  65m間隔の高さを拾い、「200mの地形をなめらかにした高さ」との差だけを、灰色の1枚の絵にする（128 が差 0。差は tanh で詰める）
- 作品の中では、開いた後に読み込み、200mの地形と足して、斜面の向きと谷の暗さの絵に直す（src/js/16-terrain-1b-relief.js）
- 絵の範囲と並びは data/dem.json と同じ（左上が北西の角）
"""
import base64, json, sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import concurrent.futures as cf
import dem as D

r = Path(__file__).resolve().parent.parent
STEP, AMP, QUAL = 65, 110, 62  # 間隔（m）・差を詰める幅（m）・絵の画質。STEP と AMP は 16-terrain-1b-relief.js と同じ値に


def smooth(L, n, m):
    """200mの高さを、なめらかな曲線（3次Bスプライン）でつないで拾う。1b-relief.js の計算と同じ"""
    def ax(cnt, size):
        u = np.arange(cnt) * STEP / 200
        i = np.floor(u).astype(int)
        f = u - i
        w = [(1 - f)**3 / 6, (3 * f**3 - 6 * f * f + 4) / 6, (-3 * f**3 + 3 * f * f + 3 * f + 1) / 6, f**3 / 6]
        return [np.clip(i + k - 1, 0, size - 1) for k in range(4)], w
    (ix, wx), (iy, wy) = ax(n, L.shape[1]), ax(m, L.shape[0])
    T = sum(L[:, ix[k]] * wx[k] for k in range(4))
    return sum(T[iy[k]] * wy[k][:, None] for k in range(4))


def main():
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else r / 'tools/.dem_cache')
    cache.mkdir(parents=True, exist_ok=True)
    dm = json.loads((r / 'data/dem.json').read_text())
    L = dm['top'] * (np.frombuffer(base64.b64decode(dm['d']), np.uint8).reshape(dm['h'], dm['w']) / 255)**2
    n, m = int((dm['w'] - 1) * 200 / STEP) + 1, int((dm['h'] - 1) * 200 / STEP) + 1
    lon = D.LON0 + (dm['x0'] + np.arange(n) * STEP) / D.KX
    lat = D.LAT0 - (dm['y0'] + np.arange(m) * STEP) / D.KY
    (ta, tb), (tc, td) = D.tile_xy(lon[0], lat[0]), D.tile_xy(lon[-1], lat[-1])
    X0, X1, Y0, Y1 = int(ta) - 1, int(tc) + 1, int(tb) - 1, int(td) + 1
    mos = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256))
    jobs = [(x, y) for x in range(X0, X1 + 1) for y in range(Y0, Y1 + 1)]
    with cf.ThreadPoolExecutor(8) as ex:
        for (x, y), t in zip(jobs, ex.map(lambda p: D.fetch(cache, *p), jobs)):
            if t is not None:
                mos[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = t
    # 3×3の画素（約90m）でならしてから、65mごとに拾う
    p = np.pad(mos, 1, mode='edge')
    box = sum(p[a:a + mos.shape[0], b:b + mos.shape[1]] for a in range(3) for b in range(3)) / 9
    u = (np.array([D.tile_xy(a, lat[0])[0] for a in lon]) - X0) * 256 - 0.5
    v = (np.array([D.tile_xy(lon[0], b)[1] for b in lat]) - Y0) * 256 - 0.5
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    f, g, I, J = (u - i)[None], (v - j)[:, None], i[None], j[:, None]
    H = box[J, I] * (1 - f) * (1 - g) + box[J, I + 1] * f * (1 - g) + box[J + 1, I] * (1 - f) * g + box[J + 1, I + 1] * f * g
    H = np.maximum(H - D.LAKE, 0)
    R = H - smooth(L, n, m)
    R[H < 0.5] = 0  # 湖の上は差なし
    im = Image.fromarray(np.clip(128 + 127 * np.tanh(R / AMP), 0, 255).round().astype(np.uint8))
    im.save(r / 'data/relief.webp', quality=QUAL, method=6)
    print(f'data/relief.webp {n}×{m} {(r / "data/relief.webp").stat().st_size // 1024}KB')


if __name__ == '__main__':
    main()
