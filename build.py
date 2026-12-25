"""Floating の組み立て：src/ の部品と data/ を1つのHTML（docs/index.html）にまとめる。

  src/shell.html  … HTML・CSS・画面の部品（__SCRIPT__ の位置に描画のコードが入る）
  src/js/NN-*.js  … 描画のコード。ファイル名の番号順につなげる（1つのモジュールとして動く）
  data/lake.json, data/dem.json, data/depth.json, data/isles.json, data/rivers.json, data/towns.json, data/near.json, data/landuse.json, data/rail.json, data/buoys.xlsx … 湖・地形・深さ・線路・ブイのデータ

読み込む量を減らすため（見た目は変えない）：
  ・大きな2進のデータ（base64 の文字列）は、算術符号で詰めて埋め込み（tools/acpack.py。小さなものは並べ方を変えてから deflate：pack）、
    作品の中で元の文字列に戻す（src/js/00a-data.js）。詰めた結果は tools/.ac_cache/ に取っておく（同じデータなら詰め直さない）
  ・three.js（使う部分だけ）と作品のコードを1つにまとめて縮める（esbuild：npm install --no-save esbuild@0.24.2 three@0.160.0）
"""
import base64, hashlib, math, os, pathlib, json, re, sys, zlib
from openpyxl import load_workbook

r = pathlib.Path(__file__).parent


LAT_RANGE, LON_RANGE = (34.85, 35.6), (135.8, 136.35)   # 琵琶湖とその周り
YT = re.compile(r'^https?://(?:www\.|m\.)?(?:youtube\.com/(?:watch\?v=|shorts/|live/)|youtu\.be/)([\w-]{11})')


def buoys():
    """ブイ一覧を読み、入力を確かめる。作品に出せない行は飛ばし、気になる点は知らせる。"""
    ws = load_workbook(r / 'data/buoys.xlsx', data_only=True)['ブイ一覧']
    out, notes = [], []
    seen_pos, seen_vid = {}, {}
    for row in ws.iter_rows(min_row=5, values_only=True):
        no, name, form, lat, lon, url, show = row[:7]
        if lat is None and lon is None and not url:
            continue
        tag = f'No.{no}' + (f'（{name}）' if name else '')
        if show == '×':
            continue
        if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
            notes.append(f'{tag}：北緯・東経が数値でないため飛ばしました'); continue
        if LON_RANGE[0] <= lat <= LON_RANGE[1] and LAT_RANGE[0] <= lon <= LAT_RANGE[1]:
            notes.append(f'{tag}：北緯と東経が逆のようです（入れ替えて使いました）'); lat, lon = lon, lat
        if not (LAT_RANGE[0] <= lat <= LAT_RANGE[1] and LON_RANGE[0] <= lon <= LON_RANGE[1]):
            notes.append(f'{tag}：琵琶湖の範囲外の座標（{lat}, {lon}）のため飛ばしました'); continue
        if not url:
            notes.append(f'{tag}：リンクがないため飛ばしました'); continue
        url = str(url).strip()
        m = YT.match(url)
        if not m:
            notes.append(f'{tag}：YouTubeのリンクではないようです（そのまま使いました）：{url}')
        else:
            vid = m.group(1)
            if vid in seen_vid:
                notes.append(f'{tag}：{seen_vid[vid]} と同じ動画です')
            seen_vid[vid] = tag
        key = (round(lat, 4), round(lon, 4))   # 約10mの精度で同じ場所
        if key in seen_pos:
            notes.append(f'{tag}：{seen_pos[key]} とほぼ同じ場所です（約10m以内）')
        seen_pos[key] = tag
        if not name:
            notes.append(f'{tag}：集落名が空です')
        out.append({'no': no, 'name': name or '', 'form': form or '', 'lat': lat, 'lon': lon, 'url': url})
    for n in notes:
        print('ブイ一覧：', n)
    return out


# ---- データを詰める（src/js/00a-data.js で元に戻す）----
def _delta(b):
    o, p = bytearray(len(b)), 0
    for i, v in enumerate(b):
        o[i] = (v - p) & 255
        p = v
    return bytes(o)


def _planes(b, k, d=False):
    n = len(b) // k
    return b''.join(_delta(b[j::k][:n]) if d else bytes(b[j::k][:n]) for j in range(k)) + b[n * k:]


def _pred2d(b, w):
    o = bytearray(len(b))
    for i in range(len(b)):
        a = b[i - 1] if i % w else 0
        c = b[i - w] if i >= w else 0
        d = b[i - w - 1] if i >= w and i % w else 0
        o[i] = (b[i] - (a + c - d)) & 255
    return bytes(o)


def _med(b, w):
    """左・上・左上から、角を見分けて予測する（MED）。滑らかな面は 2d と同じ、段差では段差に沿って予測する"""
    o = bytearray(len(b))
    for i in range(len(b)):
        a = b[i - 1] if i % w else 0
        c = b[i - w] if i >= w else 0
        d = b[i - w - 1] if i >= w and i % w else 0
        p = min(a, c) if d >= max(a, c) else max(a, c) if d <= min(a, c) else a + c - d
        o[i] = (b[i] - p) & 255
    return bytes(o)


def pack(s, t, w=0):
    """base64 の文字列 s を、並べ方 t で並べ替えて圧縮した形にする（どの並べ方が効くかは、データごとに試して決めた）"""
    b = base64.b64decode(s)
    x = b if t == 'raw' else _delta(b) if t == 'delta' else _pred2d(b, w) if t == '2d' else _med(b, w) if t == 'med' else _planes(b, int(t[2:] if t[1] == 'd' else t[1:]), t[1] == 'd')
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    out = {'$p': base64.b64encode(c.compress(x) + c.flush()).decode(), 't': t, 'c32': zlib.crc32(b) & 0xFFFFFFFF}
    if t in ('2d', 'med'):
        out['w'] = w
    return out


def ac(m, s, **kw):
    """base64 の文字列 s を算術符号で詰める（tools/acpack.py。m は詰め方）。結果は取っておき、同じ入力なら使い回す"""
    sys.path.insert(0, str(r / 'tools'))
    import acpack
    b = base64.b64decode(s)
    key = hashlib.sha1((m + json.dumps(kw, sort_keys=True)).encode() + b + (r / 'tools/acpack.py').read_bytes()).hexdigest()
    fn = r / 'tools/.ac_cache' / f'{key}.json'
    if fn.exists():
        return json.loads(fn.read_text())
    out = {'m': m, 'n': len(b), 'c32': acpack.crc(b), **kw}
    if m == 'g':
        z = acpack.enc_g(b, kw['w'])
    elif m == 'n4':
        z = acpack.enc_n4(b, kw['bs'])
    elif m == 'bm':
        z = acpack.enc_bm(b, kw['w'])
    elif m == 'st':
        z, out['c'] = acpack.enc_st(b)
    elif m == 'tw':
        z = acpack.enc_tw(b)
    elif m == 'tw2':
        z = acpack.enc_tw2(b)
    elif m == 'lu':
        z = acpack.enc_lu(b)
    out['$a'] = base64.b64encode(z).decode()
    fn.parent.mkdir(exist_ok=True)
    fn.write_text(json.dumps(out))
    return out


DEM_FAR = 7000  # 湖岸からこれより遠い山は、標高の目を200m→400mにする（間の値は、まわりの値から直線で埋める）


def dem_far(dem, lake):
    """湖から遠い山の奥だけ、標高の格子を一つおきにし、間を補間した値に置き換える（base64 で返す）。
    補間した値は予測とほぼ一致するので、算術符号でほとんど場所を取らない。遠くの稜線はなめらかにつながり、近くの山肌と湖岸はそのまま。
    （numpy や shapely を使わずに書く：組み立ては Python だけで動くように）"""
    raw = base64.b64decode(dem['d'])
    w, st = dem['w'], dem['step']
    h = len(raw) // w
    g = [list(raw[j * w:(j + 1) * w]) for j in range(h)]
    # 湖の格子：行ごとに湖岸線と交わる所を求めて、内側を塗る
    P = lake['outer']
    inl = [[False] * w for _ in range(h)]
    for j in range(h):
        y = dem['y0'] + j * st
        xs = []
        for k in range(len(P)):
            (x1, y1), (x2, y2) = P[k], P[(k + 1) % len(P)]
            if (y1 > y) != (y2 > y):
                xs.append(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
        xs.sort()
        for a_, b_ in zip(xs[0::2], xs[1::2]):
            for i in range(max(0, math.ceil((a_ - dem['x0']) / st)), min(w, math.floor((b_ - dem['x0']) / st) + 1)):
                inl[j][i] = True
    # 湖からの隔たり（格子の上の、斜めも数える近似の距離。2回のなめで求める）
    INF = 1e9
    dd = [[0.0 if inl[j][i] else INF for i in range(w)] for j in range(h)]
    r2 = st * math.sqrt(2)
    for j in range(h):
        for i in range(w):
            v = dd[j][i]
            if i: v = min(v, dd[j][i - 1] + st)
            if j:
                v = min(v, dd[j - 1][i] + st)
                if i: v = min(v, dd[j - 1][i - 1] + r2)
                if i + 1 < w: v = min(v, dd[j - 1][i + 1] + r2)
            dd[j][i] = v
    for j in range(h - 1, -1, -1):
        for i in range(w - 1, -1, -1):
            v = dd[j][i]
            if i + 1 < w: v = min(v, dd[j][i + 1] + st)
            if j + 1 < h:
                v = min(v, dd[j + 1][i] + st)
                if i + 1 < w: v = min(v, dd[j + 1][i + 1] + r2)
                if i: v = min(v, dd[j + 1][i - 1] + r2)
            dd[j][i] = v
    o = [row[:] for row in g]
    G = lambda j, i: g[min(max(j, 0), h - 1)][min(max(i, 0), w - 1)]
    for j in range(h):
        for i in range(w):
            if dd[j][i] <= DEM_FAR or (i % 2 == 0 and j % 2 == 0):
                continue
            if i % 2 and j % 2 == 0:
                o[j][i] = (G(j, i - 1) + G(j, i + 1) + 1) // 2
            elif j % 2 and i % 2 == 0:
                o[j][i] = (G(j - 1, i) + G(j + 1, i) + 1) // 2
            else:
                o[j][i] = (G(j - 1, i - 1) + G(j - 1, i + 1) + G(j + 1, i - 1) + G(j + 1, i + 1) + 2) // 4
    flat = [v for row in o for v in row]
    return base64.b64encode(bytes(dem_near_lossless(flat, [v for row in dd for v in row], w))).decode()


DEM_Q_AT, DEM_Q = 3000, 1  # 湖岸からこれより遠い山は、標高の値に ±DEM_Q 段（約6〜9m）までの誤差を許す


def dem_near_lossless(b, dd, w):
    """湖から遠い山（DEM_Q_AT より遠い所）だけ、算術符号（tools/acpack.py の enc_g）の予測との差を (2×DEM_Q+1) の倍数に丸める。
    丸めたあとの値で次の予測をするので、誤差は ±DEM_Q 段を超えない。読む側（00a-data.js）は今までどおり（差を足すだけ）。
    遠くの稜線は、作品の中でさらにならしてから描くので、見分けはつかない。近くの山・湖岸の値はそのまま"""
    n, q = len(b), 2 * DEM_Q + 1
    o = list(b)
    for i in range(n):
        if dd[i] <= DEM_Q_AT:
            continue
        x, y = i % w, i // w
        a = o[i - 1] if x else (o[i - w] if y else 0)
        c = o[i - w] if y else a
        d = o[i - w - 1] if y and x else c
        f = o[i - w + 1] if y and x + 1 < w else c
        a2 = o[i - 2] if x > 1 else a
        c2 = o[i - 2 * w] if y > 1 else c
        f2 = o[i - w + 2] if y and x + 2 < w else f
        p = min(255, max(0, (792 * a + 625 * c - 245 * d + 169 * f - 148 * a2 - 210 * c2 + 41 * f2 + 512) >> 10))
        r = b[i] - p
        v = p + q * round(r / q)
        if v < 0 or v > 255 or abs(v - b[i]) > DEM_Q:
            v = b[i]
        o[i] = v
    return o


def data():
    """作品のコードが DATA として読むデータ（00a-data.js）"""
    sys.path.insert(0, str(r / 'tools'))
    import acpack, struct
    L = lambda n: json.loads((r / f'data/{n}.json').read_text())
    dem, depth, near, towns, lu, isles = L('dem'), L('depth'), L('near'), L('towns'), L('landuse'), L('isles')
    dem['d'] = ac('g', dem_far(dem, L('lake')), w=dem['w'])
    depth['d'] = ac('g', depth['d'], w=depth['w'])
    near['d'], near['idx'] = ac('n4', near['d'], bs=near['bs']), pack(near['idx'], 'raw')
    # 家：画質ごとの数の上限（12-renderer.js の towns：低3000・中4500・高は全部）までの順は岸に近い順のまま、
    # その段の中では地図の上の並び（256mの帯ごとに西から東・東から西と折り返す）に並べ替え、前の家との差で詰める。
    # 置かれる家の顔ぶれは変わらない（家ごとの屋根の色や高さの割り振りは入れ替わる）
    hb = base64.b64decode(towns['b'])
    recs = [hb[i * 8:(i + 1) * 8] for i in range(towns['n'])]
    def key(i):
        x, y = struct.unpack_from('<hh', recs[i])
        tier = 0 if i < 3000 else 1 if i < 4500 else 2
        row = y // 128
        return (tier, row, x if row % 2 == 0 else -x)
    towns['b'] = ac('tw2', base64.b64encode(b''.join(recs[i] for i in sorted(range(len(recs)), key=key))).decode())
    # 道：座標を5m単位から10m単位に（この縮尺では見分けられない。読む側は20-villages-layout.js で ×10）
    rb, o, out = base64.b64decode(towns['r']), 0, bytearray()
    while o < len(rb):
        w_, k = rb[o], rb[o + 1]
        out += rb[o:o + 2]
        o += 2
        pts = struct.unpack_from('<%dh' % (k * 2), rb, o)
        o += 4 * k
        out += struct.pack('<%dh' % (k * 2), *[(v + (1 if v >= 0 else -1)) // 2 if v >= 0 else -((-v + 1) // 2) for v in pts])
    towns['r'] = ac('st', base64.b64encode(bytes(out)).decode())
    inland = L('inland')  # 内陸の家のある升（tools/inland.py）
    inland['d'] = ac('bm', inland['d'], w=inland['w'])
    # 寺と神社（tools/sacred.py）と、大津・草津の街の大きな建物（tools/city.py）：家と同じ8バイト。地図の上の並びに並べ替えて、前との差で詰める
    def skey(q):
        x, y = struct.unpack('<hh', q[:4])
        return (y // 256, x if y // 256 % 2 == 0 else -x)

    sacred, city = L('sacred'), L('city')
    for D in (sacred, city):
        b = base64.b64decode(D['b'])
        D['b'] = ac('tw2', base64.b64encode(b''.join(sorted((b[i:i + 8] for i in range(0, len(b), 8)), key=skey))).decode())
    # 地図記号は、種類ごと・帯ごとに並べ替えてから詰める（近い点どうしが並んで差が小さくなる。読む側は並び順に頼らない）
    b = base64.b64decode(lu['d'])
    pts = acpack.lu_order(struct.unpack_from('<Bhh', b, i * 5) for i in range(lu['n']))
    lu['d'] = ac('lu', base64.b64encode(b''.join(struct.pack('<Bhh', *q) for q in pts)).decode())
    for q in isles:
        q['d'] = pack(q['d'], 'delta')
    # 湖岸線・島・川の形（多角形の列）。湖岸線の残り（港・橋・河口）は __LAKE__ のまま
    L2 = L('lake')
    pl = lambda polys: {'$j': base64.b64encode(acpack.enc_pl(polys)).decode(), 'c32': zlib.crc32(json.dumps(polys, separators=(',', ':')).encode()) & 0xFFFFFFFF}
    shape = {'outer': pl([[L2['outer']]]), 'islands': pl([L2['islands']]), 'rivers': pl(L('rivers'))}
    return {'dem': dem, 'depth': depth, 'near': near, 'towns': towns, 'inland': inland, 'sacred': sacred, 'city': city, 'landuse': lu, 'isles': isles, 'shape': shape}


GLSL_HINT = re.compile(r'gl_|vec[234]|uniform |varying |#include|void main')


def glsl_comments(src):
    """シェーダー（GLSL）の文字の中のコメント（// …）を除く。作品のシェーダーには説明の日本語が多く、そのまま埋め込むと重い。
    テンプレート文字列（`…`）のうち GLSL らしいものだけを対象にし、${…} を含む行や URL（://）には触れない"""
    def fix(m):
        t = m.group(0)
        if not GLSL_HINT.search(t):
            return t
        out = []
        for line in t.split('\n'):
            k = line.find('//')
            # 「*//*」（隣り合う2つの /* */ コメントの継ぎ目）は行コメントではない（読み違えると、その行の残りが消える）
            if k >= 0 and line[k - 1:k] not in (':', '*') and '${' not in line[k:] and '`' not in line[k:]:
                line = line[:k].rstrip()
                if not line.strip():
                    continue
            out.append(line)
        return '\n'.join(out)
    return re.sub(r'`[^`]*`', fix, src)


def bundle(script):
    """three.js（使う部分だけ）と作品のコードを1つにまとめて縮める（esbuild。名前を短くし、コメントと空白を除く）。
    手元の src のコードはそのまま。道具がない環境では止める（公開ファイルが環境で変わらないように）"""
    import subprocess
    exe = r / 'node_modules/.bin/esbuild'
    if not exe.exists() or not (r / 'node_modules/three/package.json').exists():
        raise SystemExit('組み立てに esbuild と three.js が要ります：npm install --no-save esbuild@0.24.2 three@0.160.0')
    src = r / 'tools/.bundle-in.mjs'
    src.write_text(script)
    try:
        mini = ['--minify-syntax', '--minify-whitespace'] if os.environ.get('PROFILE') else ['--minify']  # 計測用は関数の名前を残す
        res = subprocess.run([str(exe), str(src), '--bundle', '--format=esm', *mini, '--target=es2022', '--charset=utf8',
                              '--legal-comments=inline', '--log-level=error'], capture_output=True, text=True)
    finally:
        src.unlink()
    if res.returncode:
        print(res.stderr[-1500:])
        raise SystemExit('コードをまとめる手順（esbuild）で誤りがありました')
    # まとめたコードの中で改行があるのはテンプレート文字列（主にシェーダー）の中だけ。行頭の字下げは要らないので除く
    #（GLSL の # で始まる指示は行頭にあればよく、three.js のシェーダーの部品の結合・置き換えも字下げに頼らない）
    out = re.sub(r'\n[ \t]+', '\n', res.stdout)
    # シェーダーをさらに縮め、three.js の使わない材質のシェーダーを外す（tools/glslmin.py。描画は変わらない）
    sys.path.insert(0, str(r / 'tools'))
    import glslmin
    if not os.environ.get('PROFILE'):
        out = glslmin.strip_unused(out)
        out = glslmin.minify_js(out)[0]
    return out


def build():
    import sys
    sys.path.insert(0, str(r / 'tools'))
    import deps
    errs = deps.write()
    if errs:
        for e in errs:
            print('エラー：', e)
        raise SystemExit('部品の名前が重なっています（src/DEPENDENCIES.md 参照）')
    parts = sorted((r / 'src/js').glob('*.js'))
    # 読み込みの進み具合：重い部品のあと（およそ8か所）で一息つき、読み込み中の線を伸ばす（src/shell.html の __ld）
    step = max(1, len(parts) // 8)
    js = []
    for i, p in enumerate(parts):
        if os.environ.get('PROFILE'):  # 計測用：この部品で作った物に印を付ける（tools/profile.py が部品ごとの重さを数える）
            js.append(f'globalThis.__mod = {p.stem!r};')
            if i == 1:
                js.append('{const a=THREE.Object3D.prototype.add;THREE.Object3D.prototype.add=function(...o){for(const c of o)if(c&&c.userData&&!c.userData.__mod)c.userData.__mod=globalThis.__mod;return a.apply(this,o)}}')
        if i:  # 乱数の種は部品ごと（00-head.js の seedPart）。1つの部品を直しても、ほかの部品の配置は変わらない
            js.append(f'seedPart({p.stem!r});')
        js.append(glsl_comments(p.read_text()))
        if os.environ.get('PROFILE'):  # 計測用（PROFILE=1 python3 build.py）：部品ごとの終わりに印。tools/.profile.html へ書き、公開ファイルは変えない
            js.append(f'performance.mark({p.name!r});')
        if i % step == step - 1 and i < len(parts) - 1:
            js.append(f'if (window.__ld) await window.__ld({(i + 1) / len(parts):.2f});')
    script = bundle('\n'.join(js))
    B = buoys()
    D = data()
    # 詰めたデータを、作品と同じ読み戻しで元に戻せるか確かめる（node があれば。CRC32 で照らし合わせる）
    import shutil as _sh, subprocess as _sp
    if _sh.which('node'):
        tmp = r / 'tools/.data-check.json'
        tmp.write_text(json.dumps(D))
        res = _sp.run(['node', str(r / 'tools/datacheck.mjs'), str(tmp)], capture_output=True, text=True)
        tmp.unlink()
        print(res.stdout.strip())
        if res.returncode:
            print(res.stderr[-800:])
            raise SystemExit('詰めたデータが元に戻らないため、組み立てを中止しました')
    # 湖岸線などのうち、作品で使わないもの（OpenStreetMap の川の線・灯台）は埋め込まない
    lake = json.loads((r / 'data/lake.json').read_text())
    for k in ('rivers', 'lights', 'outer', 'islands'):  # 湖岸線と島の形は DATA.shape へ（算術符号で詰める）
        lake.pop(k, None)
    code = (script.replace('__LAKE__', json.dumps(lake, ensure_ascii=False, separators=(',', ':')))
                  .replace('__RAIL__', (r / 'data/rail.json').read_text())
                  .replace('__BUOYS__', json.dumps(B, ensure_ascii=False)))
    data_json = json.dumps(D, separators=(',', ':'))
    # 文法の確認：node があれば、組み立てたコードを読み込めるか確かめる（壊れたまま公開しないため）
    import subprocess, shutil, tempfile
    if shutil.which('node'):
        with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False) as f:
            f.write(code.replace('__DATA__', '{}'))
        res = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
        os.unlink(f.name)
        if res.returncode:
            print(res.stderr.split('SyntaxError')[0][-400:] + 'SyntaxError' + res.stderr.split('SyntaxError')[-1][:200])
            raise SystemExit('コードに文法の誤りがあるため、組み立てを中止しました')
    shell = (r / 'src/shell.html').read_text()
    # 山ひだの絵 r-*.webp（tools/relief.py）：コードの中の __RELIEF__ をファイルの名前に置き換える
    rel = (r / 'data/relief.webp').read_bytes()
    relf = f'r-{hashlib.sha1(rel).hexdigest()[:10]}.webp'
    code = code.replace('__RELIEF__', ('../docs/' if os.environ.get('PROFILE') else '') + relf)
    if os.environ.get('PROFILE'):  # 計測用は1つのファイルのまま（tools/profile.py）
        (r / 'tools/.profile.html').write_text(shell.replace('__SCRIPT__', code.replace('__DATA__', data_json)))
        print('built tools/.profile.html（計測用）')
        return
    # 公開の形：ページ（docs/index.html）は小さな読み込み役だけ。コードとデータは別のファイル（名前に中身の印）
    #  ・データ d-*.json：作品を直してもデータが同じなら名前も同じなので、2回目からはブラウザに残っているものを使う
    #  ・コード c-*.lz：LZMA で詰めたコード（送るときの圧縮より小さい）。開くときに戻して動かす（src/lzma.js）
    #    戻せない・動かせない環境では、詰めていない c-*.js を読む
    code = 'window.__started=1;' + code.replace('__DATA__', 'await window.__data')
    hc = hashlib.sha1(code.encode()).hexdigest()[:10]
    hd = hashlib.sha1(data_json.encode()).hexdigest()[:10]
    out = {f'c-{hc}.js': code.encode(), f'd-{hd}.json': data_json.encode(), relf: rel}
    lzf = r / f'docs/c-{hc}.lz'
    if lzf.exists():  # 同じコードの詰めたものがあれば使い回す（LZMA の版で中身が変わり、記録と食い違わないように）
        z = lzf.read_bytes()
    else:
        import lzma, struct as _st
        z = bytearray(lzma.compress(code.encode(), format=lzma.FORMAT_ALONE,
                                    filters=[{'id': lzma.FILTER_LZMA1, 'preset': 9 | lzma.PRESET_EXTREME, 'lc': 2, 'lp': 0, 'pb': 0}]))
        z[5:13] = _st.pack('<Q', len(code.encode()))  # 元の大きさを頭に書く（読む側はこの長さまで戻す）
        z = bytes(z)
    out[f'c-{hc}.lz'] = z
    if shutil.which('node'):  # 詰めたコードが、作品と同じ展開で元に戻るか確かめる
        with tempfile.TemporaryDirectory() as td:
            (pathlib.Path(td) / 'a.lz').write_bytes(z)
            (pathlib.Path(td) / 'a.js').write_bytes(code.encode())
            chk = ("import fs from 'fs';const d=new Function(fs.readFileSync(process.argv[2],'utf8')+';return lzmaDecode;')();"
                   "const o=d(new Uint8Array(fs.readFileSync(process.argv[3])));process.exit(Buffer.compare(Buffer.from(o),fs.readFileSync(process.argv[4]))?1:0)")
            (pathlib.Path(td) / 'c.mjs').write_text(chk)
            res = subprocess.run(['node', str(pathlib.Path(td) / 'c.mjs'), str(r / 'src/lzma.js'), str(pathlib.Path(td) / 'a.lz'), str(pathlib.Path(td) / 'a.js')])
            if res.returncode:
                raise SystemExit('詰めたコードが元に戻らないため、組み立てを中止しました')
    boot = (r / 'src/lzma.js').read_text() + f"""
const U = (n) => new URL(n, document.baseURI);
window.__data = fetch(U("d-{hd}.json")).then((r) => {{
  if (!r.ok) throw new Error("data " + r.status);
  return r.json();
}});
let ok = false;
try {{
  const r = await fetch(U("c-{hc}.lz"));
  if (!r.ok) throw new Error("code " + r.status);
  const src = new TextDecoder().decode(lzmaDecode(new Uint8Array(await r.arrayBuffer())));
  await import(URL.createObjectURL(new Blob([src], {{ type: "text/javascript" }})));
  ok = true;
}} catch (e) {{
  if (window.__started) throw e; // 動き出してからの誤りは、そのまま知らせる
}}
if (!ok) await import(U("c-{hc}.js").href);
"""
    html = shell.replace('__SCRIPT__', boot)
    for f in list((r / 'docs').glob('c-*.js')) + list((r / 'docs').glob('c-*.lz')) + list((r / 'docs').glob('d-*.json')) + list((r / 'docs').glob('r-*.webp')):
        if f.name not in out:
            f.unlink()
    for k, v in out.items():
        if not (r / 'docs' / k).exists() or (r / 'docs' / k).read_bytes() != v:
            (r / 'docs' / k).write_bytes(v)
    (r / 'docs/index.html').write_text(html)
    # どの src から組み立てたかの印。撮影の道具が、組み立ての失敗や忘れに気づけるように（tools/check.py の serve）
    sys.path.insert(0, str(r / 'tools'))
    from stamp import stamp
    (r / 'check/now').mkdir(parents=True, exist_ok=True)
    (r / 'check/now/build.stamp').write_text(stamp(r))
    print(f'built docs/index.html（{len(html.encode()) // 1024}KB）＋ c-{hc}.lz（{len(z) // 1024}KB）・d-{hd}.json（{len(data_json) // 1024}KB）・{relf}（{len(rel) // 1024}KB）  部品 {len(parts)} 個 / ブイ {len(B)} 個')


if __name__ == '__main__':
    build()
