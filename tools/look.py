"""見る：1つの場面を大きく撮る・前の版と並べる・その所を描いている物を探す・式を差し替えて比べる。

使い方（リポジトリの直下で。先に python3 build.py）
  python3 tools/look.py shot '#0' '#41'                  場面を大きく撮る（tools/check.py の番号）
  python3 tools/look.py shot '#0' --old HEAD             左に前の版（コミットの名前）、右に今
  python3 tools/look.py who '#32' .55,.93                画面の横・縦の割合の所を描いている物
  python3 tools/look.py try '#0' '' 'sB=sqrt(|||sB=.5*sqrt('   材質の式の一部を差し替えて並べる（'' は、そのまま。いくつでも）
  python3 tools/look.py try '#22' '' 'js:each(o=>{if(o.geometry&&o.geometry.attributes.aRd)o.material.color.set(1,0,0)})'   ページの中で式を動かして並べる（each は、すべての物に）
場面は番号のほか、「月,時,天気,建物@dx,dy,向き,見上げ,距離」でも書ける（tools/tour.py が画面に出す値）
  例：'5,12.0,0,3@12469,-2706,-2.9,.35,45'
--q 画質（mid）　--size 幅x高さ（1200x675）　--box x0,y0,x1,y1（切り出す所を割合で）

出力：check/now/look.png
"""
import argparse, io, pathlib, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
ap = argparse.ArgumentParser()
ap.add_argument('what', choices=['shot', 'who', 'try'])
ap.add_argument('args', nargs='+')
ap.add_argument('--q', default='mid')
ap.add_argument('--size', default='1200x675')
ap.add_argument('--box', default='0,0,1,1')
ap.add_argument('--old', default='')
A = ap.parse_args()
W, H = (640, 360) if A.what == 'who' else map(int, A.size.split('x'))  # who は何度も撮るので小さく
BOX = list(map(float, A.box.split(',')))

import check
from PIL import Image
from playwright.sync_api import sync_playwright


def scene(s):
    """場面の書き方を、__scene と __set の引数にする"""
    if s[0] == '#':
        q = check.SCENES[int(s[1:])]
        d = dict(x.split('=') for x in q[1].split('&'))
        o = q[4] if len(q) > 4 else {}
        return dict(month=int(d['month']), phase=float(d['phase']), wx=int(d['wx']), b=q[3], t=o.get('t') or 1000000), list(q[2])
    a, v = s.split('@')
    m, h, wx, b = a.split(',')
    return dict(month=int(m) - 1, phase=float(h) / 24, wx=int(wx), b=int(b), t=1000000), [136.08, 35.25] + [float(x) for x in v.split(',')]


def page(p, root, errs):
    srv = check.serve(root)
    b = p.chromium.launch(args=['--use-gl=swiftshader'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: check.gl_error(m, errs))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/docs/index.html?debug&b=0&q={A.q}')
    check.ready(pg)
    pg.evaluate("()=>{try{localStorage.setItem('floating.hint2','1')}catch(e){}}")
    for k in ('title', 'go'):
        pg.wait_for_timeout(300)
        pg.evaluate("k=>document.getElementById(k).click()", k)
    pg.add_style_tag(content='#bar,#joy,#hint{display:none!important}')
    return pg, lambda: (b.close(), srv.shutdown())


def view(pg, s, n=3, js=''):
    """場面を初めから作り直して撮る（いつも同じ瞬間になるように）"""
    c, v = scene(s)
    pg.evaluate("a=>{__scene(a)}", c)
    pg.evaluate("a=>__set(...a)", v)
    if js:
        pg.evaluate("s=>{const G=__floating;new Function('G','each',s)(G,f=>G.scene.traverse(f))}", js)
    pg.evaluate("n=>__frames(n)", n)
    return Image.open(io.BytesIO(pg.screenshot())).convert('RGB')


def crop(im):
    return im.crop((int(BOX[0] * W), int(BOX[1] * H), int(BOX[2] * W), int(BOX[3] * H)))


def sheet(rows):
    """行ごとの絵を並べて check/now/look.png に"""
    w, h = rows[0][0].size
    S = Image.new('RGB', (max(len(r) for r in rows) * (w + 6) - 6, len(rows) * (h + 6) - 6), 'white')
    for y, r in enumerate(rows):
        for x, im in enumerate(r):
            S.paste(im, (x * (w + 6), y * (h + 6)))
    f = ROOT / 'check/now/look.png'
    f.parent.mkdir(parents=True, exist_ok=True)
    S.save(f)
    print('絵', f)


LIST = """()=>{const L=[];__floating.scene.traverse(o=>{if((o.isMesh||o.isPoints)&&o.visible&&o.material)L.push(o)});window.__L=L;return L.length}"""
NAME = """k=>{const o=__L[k],m=o.material,c=[],e=o.matrixWorld.elements;for(let p=o;p.parent;p=p.parent)c.push((p.name||p.type)+'['+p.parent.children.indexOf(p)+']');
return ['部品 '+(o.userData.part||(o.parent&&o.parent.userData.part)||'?'),c.join(' < '),m.type,m.color?'色 '+m.color.getHexString():'',m.emissive?'光 '+m.emissive.getHexString()+'×'+m.emissiveIntensity:'','点の数 '+o.geometry.attributes.position.count,o.count?'個数 '+o.count:'','位置 '+[12,13,14].map(i=>e[i].toFixed(0)).join(',')].filter(Boolean).join(' ｜ ')}"""


def who(pg, s, x, y):
    """物を半分ずつ隠し、その所の色が変わるかどうかで絞りこむ"""
    def at():
        im = view(pg, s, 2).crop((int(W * x) - 2, int(H * y) - 2, int(W * x) + 3, int(H * y) + 3)).resize((1, 1), Image.BOX)
        return im.getpixel((0, 0))
    view(pg, s)
    base, n = at(), pg.evaluate(LIST)
    print('その所の色', base, '見えている物', n)
    hide = lambda a, z: pg.evaluate("([a,z])=>__L.forEach((o,i)=>i>=a&&i<z?o.layers.disableAll():o.layers.enable(0))", [a, z])
    far = lambda c: sum(abs(a - b) for a, b in zip(c, base)) > 9
    a, z = 0, n
    while z - a > 1:
        m = (a + z) // 2
        hide(a, m)
        if far(at()):
            z = m
        else:
            a = m
    hide(a, a + 1)
    c = at()
    print('隠すと', c, '' if far(c) else '（変わらない：背景か、いくつも重なった透ける物）')
    print(pg.evaluate(NAME, a))


SWAP = """e=>{const R=window.__R||(window.__R=(()=>{const L=new Set();__floating.scene.traverse(o=>{if(o.material&&o.material.fragmentShader)L.add(o.material)});return [...L].map(m=>[m,m.fragmentShader])})());let n=0;
for(const [m,s] of R){let t=s;for(let i=0;i<e.length;i+=2){n+=t.split(e[i]).length-1;t=t.split(e[i]).join(e[i+1])}if(t!==m.fragmentShader){m.fragmentShader=t;m.needsUpdate=true}}return n}"""

errs = []
with sync_playwright() as p:
    if A.what == 'shot':
        rows = [[] for _ in A.args]
        roots = [ROOT]
        if A.old:
            old = tempfile.mkdtemp(prefix='look-')
            tar = subprocess.run(['git', '-C', str(ROOT), 'archive', A.old, 'docs'], check=True, capture_output=True).stdout
            subprocess.run(['tar', 'x', '-C', old], input=tar, check=True)
            roots.insert(0, pathlib.Path(old))
        for r in roots:
            pg, end = page(p, r, errs)
            for k, s in enumerate(A.args):
                rows[k].append(crop(view(pg, s)))
            end()
        if A.old:
            shutil.rmtree(old)
        sheet(rows)
    elif A.what == 'who':
        pg, end = page(p, ROOT, errs)
        who(pg, A.args[0], *map(float, A.args[1].split(',')))
        end()
    else:
        pg, end = page(p, ROOT, errs)
        ims = []
        for v in A.args[1:]:
            js = v[3:] if v.startswith('js:') else ''  # 材質の式ではなく、ページの中で動かす式（G は __floating、each(名前の付いた関数) は全部の物に）
            e = v.split('|||') if v and not js else []
            if e and not pg.evaluate(SWAP, e):
                print('見つからない：', v[:80], '（組み立てで空白が詰められた形で書く）')
            if not e:
                pg.evaluate(SWAP, [])
            ims.append(crop(view(pg, A.args[0], js=js)))
        end()
        sheet([ims[i:i + 2] for i in range(0, len(ims), 2)])
print('誤り', errs[:3] or 'なし')
