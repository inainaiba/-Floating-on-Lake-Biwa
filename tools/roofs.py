"""湖岸の家の屋根の色（data/towns.json の種類のバイトの上のビット）を、国土地理院の航空写真から読み取る。

  python3 tools/roofs.py [タイルを置くフォルダ]      （tools/towns.py のあとに走らせる。何度走らせても同じ結果になる）

- 地理院タイル「全国最新写真（seamlessphoto）」のズーム17を、家のある所だけ取り寄せる（約2,200枚・35MB）
- 1軒ごとに、建物の長方形の内側の明るい側の色を取り、まわりの家120軒のふつうの屋根の色で割る（写真ごとの色かぶりと明るさの差を消す）
- 種類：0 不明（まわりの地面と区別がつかない・木に隠れる）、1 灰の瓦、2 明るい灰（スレート・金属板）、3 白、4 黒、5 茶、6 赤、7 青〜青緑
- 書き込む形：種類のバイト＝ 堅ろうな建物か（1ビット）＋ 屋根の種類 × 2。読むのは src/js/20-villages-layout.js（色は roofReal）
"""
import base64, collections, io, json, math, struct, sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

import gsi

r = Path(__file__).resolve().parent.parent
Z = 17


def main():
    cache = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    fn = r / 'data/towns.json'
    d = json.loads(fn.read_text())
    b = bytearray(base64.b64decode(d['b']))
    H = [struct.unpack_from('<hhBBbB', b, i * 8) for i in range(d['n'])]

    def spot(x, y):
        return gsi.tile_xy(gsi.LON0 + x / gsi.KX, gsi.LAT0 - y / gsi.KY, Z)

    need = {tuple(int(v) for v in spot(h[0] * 2 + u, h[1] * 2 + v)) for h in H for u in (-14, 14) for v in (-14, 14)}
    tiles = {}
    for q, f in zip(sorted(need), gsi.fetch_all(Z, sorted(need), gsi.PHOTO, cache)):
        t = f.read_bytes()
        if t:
            tiles[q] = np.asarray(Image.open(io.BytesIO(t)).convert('RGB'))

    def px(x, y):
        tx, ty = spot(x, y)
        t = tiles.get((int(tx), int(ty)))
        return None if t is None else t[int(ty % 1 * 256), int(tx % 1 * 256)]

    def area(h, us, vs, q):
        """建物の向きの升目 us × vs（建物の幅・奥行きに対する割合）の色。暗い側（日陰の屋根）を q だけ除いた中央の値"""
        x, y, w, dd, rt = h[0] * 2, h[1] * 2, h[2], h[3], h[4] / 40
        c, s = math.cos(rt), math.sin(rt)
        P = [p for u in us for v in vs if (p := px(x + u * w * c - v * dd * s, y + u * w * s + v * dd * c)) is not None]
        if len(P) < 12:
            return [np.nan] * 3
        P = np.array(P, float)
        L = P.sum(1)
        return np.median(P[L >= np.quantile(L, q)], 0)

    roof = np.array([area(h, np.linspace(-0.36, 0.36, 9), np.linspace(-0.34, 0.34, 7), 0.45) for h in H])
    ring = np.array([area(h, (-1.05, -0.8, 0.8, 1.05), np.linspace(-1, 1, 7), 0.2) for h in H])
    xy = np.array([[h[0], h[1]] for h in H], float) * 2
    ref = np.nanmedian(roof[cKDTree(xy).query(xy, k=120)[1]], 1)
    N, G = roof / ref, ring / ref
    L = N.mean(1)
    C = N / L[:, None]
    rb, g = C[:, 0] - C[:, 2], C[:, 1]
    apart = np.abs(N - G).max(1)  # まわりの地面との色の差

    def kind(i):
        if not L[i] > 0 or g[i] > 1.055 and rb[i] > -0.12:
            return 0  # 木や草に隠れている
        if rb[i] > 0.22:
            return 6 if apart[i] > 0.12 else 0
        if rb[i] > 0.11:
            return 5 if apart[i] > 0.12 else 0
        if rb[i] < -0.2 and L[i] > 0.72:
            return 7 if apart[i] > 0.12 else 0
        return 3 if L[i] > 1.32 else 2 if L[i] > 1.12 else 4 if L[i] < 0.74 else 1

    cnt = collections.Counter()
    for i, h in enumerate(H):
        k = kind(i)
        cnt[k] += 1
        b[i * 8 + 7] = (h[5] & 1) | k << 1
    d['b'] = base64.b64encode(bytes(b)).decode()
    fn.write_text(json.dumps(d, separators=(',', ':')))
    print('屋根：' + '・'.join(f'{n} {cnt[i]}' for i, n in enumerate(['不明', '灰の瓦', '明るい灰', '白', '黒', '茶', '赤', '青'])))


if __name__ == '__main__':
    main()
