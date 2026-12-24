"""巡回：湖のあちこちを、季節・時刻・天気を変えながら無作為に撮って、1枚に並べる。

決まった42場面（tools/check.py）では通らない岸や天気の、描画の崩れ（宙に浮く木・合わない色・硬い縁など）を見つけるため。

使い方（リポジトリの直下で。先に python3 build.py）
  python3 tools/tour.py                    20か所（中画質）。約1分半
  python3 tools/tour.py --seed 7 --n 32    種（回る所が変わる）と、数
  python3 tools/tour.py --q low --wx 0     画質と、天気を決めて
  python3 tools/tour.py --near             岸のすぐそばを昼に（木・ヨシ・波打ち際・石の近くの姿を見るとき）
  python3 tools/tour.py --only 5,12        その番号だけを、大きく撮り直す（同じ --seed・--n で）

出力：check/now/tour.png（番号つきの一覧）と check/now/tour_NN.png（1枚ずつ）。撮った所の値は画面に出す（__scene と __set の引数）
"""
import argparse, json, math, multiprocessing, os, pathlib, random, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument('--n', type=int, default=20)
ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--q', default='mid')
ap.add_argument('--wx', type=int, default=-1)
ap.add_argument('--month', type=int, default=0, help='1〜12')
ap.add_argument('--near', action='store_true', help='岸のすぐそば（30〜110m）を、昼の間だけ')
ap.add_argument('--only', default='')
ap.add_argument('--lanes', type=int, default=3)
A = ap.parse_args()
OUT = ROOT / 'check/now'

# 岸から 120〜900m の水の上を選び、いちばん近い岸のほうを（少しずらして）見る。乱数は種から
PLACE = """([seed,n,d0,d1])=>{let a=seed*7919+13;const R=()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const {inLake,distShore,isleH,dryAt}=__floating.dbg,L=[];
for(let k=0;L.length<n&&k<4e5;k++){const x=(R()-.5)*42000,y=(R()-.5)*64000;if(!inLake(x,y)||isleH(x,y)!==null||dryAt(x,y)>.05)continue;const d=distShore(x,y,1000);if(d<d0||d>d1)continue;
let b=1e9,A=0;for(let i=0;i<48;i++){const g=i/48*6.2832;for(let r=60;r<1000;r+=30)if(!inLake(x+Math.sin(g)*r,y-Math.cos(g)*r)){if(r<b){b=r;A=g}break}}
L.push([Math.round(x),Math.round(y),A,Math.round(b)])}return L}"""


def plan():
    """場面の並び：月・時刻・天気・建物・見る向き（場所は、ページの中で決める）"""
    r = random.Random(A.seed)
    out = []
    for _ in range(A.n):
        # 昼が多め。朝夕と夜も混ぜる
        ph = r.choice([r.uniform(.3, .62), r.uniform(.3, .62), r.uniform(.22, .3), r.uniform(.66, .8), r.uniform(.84, .98)])
        out.append(dict(month=A.month - 1 if A.month else r.randrange(12), phase=round(ph, 3), wx=A.wx if A.wx >= 0 else r.choice([0, 0, 0, 0, 1, 1, 2, 3, 5, 6]),
                        b=r.randrange(10), turn=r.uniform(-.7, .7), pitch=round(r.choice([.03, .06, .1, .16, .35]), 2), dist=r.choice([30, 45, 60, 90, 160])))
        s = out[-1]
        if A.near:
            s.update(phase=round(.3 + (s['phase'] * 7.3) % .36, 3), dist=30 if s['dist'] > 60 else s['dist'], pitch=min(.16, s['pitch']))
        if s['wx'] == 6 and s['month'] not in (11, 0, 1, 2):
            s['wx'] = 1
    return out


def lane(ids):
    sys.path.insert(0, str(ROOT / 'tools'))
    os.chdir(ROOT)
    import check
    from playwright.sync_api import sync_playwright
    P, srv, errs, log = plan(), check.serve(), [], []
    big = bool(A.only)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader'])
        pg = b.new_page(viewport={'width': 1200 if big else 800, 'height': 675 if big else 450})
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.on('console', lambda m: check.gl_error(m, errs))
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/docs/index.html?debug&b=0&q={A.q}')
        check.ready(pg)
        pg.evaluate("()=>{try{localStorage.setItem('floating.hint2','1')}catch(e){}}")
        pg.wait_for_timeout(300)
        pg.evaluate("()=>document.getElementById('title').click()")
        pg.wait_for_timeout(300)
        pg.evaluate("()=>document.getElementById('go').click()")
        pg.add_style_tag(content='#bar,#joy,#hint{display:none!important}')
        at = pg.evaluate(PLACE, [A.seed, A.n, *((30, 110) if A.near else (120, 900))])
        for i in ids:
            s, (x, y, g, d) = P[i], at[i]
            yaw = round(-(g + s['turn']), 2)  # 北から右回りの角 → 視点の向き（-1.57 が東）
            yaw = round((yaw + math.pi) % (2 * math.pi) - math.pi, 2)
            view = [136.08, 35.25, x, y, yaw, s['pitch'], s['dist']]
            pg.evaluate('a=>{__scene(a[0]);__set(...a[1])}', [dict(month=s['month'], phase=s['phase'], wx=s['wx'], b=s['b'], t=1000000), view])
            check.snap(pg, OUT / f'tour_{i:02d}.png')
            log.append((i, f"{i:2d}  {s['month'] + 1:2d}月 {s['phase'] * 24:4.1f}時 天気{s['wx']} 建物{s['b']}  __set({', '.join(map(str, view))})  岸まで{d}m"))
        b.close()
    srv.shutdown()
    return log, errs


if __name__ == '__main__':
    from PIL import Image, ImageDraw
    OUT.mkdir(parents=True, exist_ok=True)
    ids = [int(v) for v in A.only.split(',')] if A.only else list(range(A.n))
    k = min(A.lanes, len(ids))
    with multiprocessing.Pool(k) as pool:
        res = pool.map(lane, [ids[j::k] for j in range(k)])
    for _, t in sorted(x for r in res for x in r[0]):
        print(t)
    errs = sorted({e for r in res for e in r[1]})
    print('誤り', errs or 'なし')
    if not A.only:
        w, h, c = 400, 225, 4
        S = Image.new('RGB', (c * (w + 3), math.ceil(len(ids) / c) * (h + 3)))
        for j, i in enumerate(ids):
            im = Image.open(OUT / f'tour_{i:02d}.png').convert('RGB').resize((w, h), Image.LANCZOS)
            ImageDraw.Draw(im).text((5, 3), str(i), fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0))
            S.paste(im, ((j % c) * (w + 3), (j // c) * (h + 3)))
        S.save(OUT / 'tour.png')
        print('一覧', OUT / 'tour.png')
    sys.exit(1 if errs else 0)
