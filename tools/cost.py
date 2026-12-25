"""1コマの重さの内訳：場面ごとに、映り込み・水面・山や木・仕上げにかかる時間と、描く量を測る。

使い方（リポジトリの直下で。先に python3 build.py）
  python3 tools/cost.py                       中画質・代表の4場面
  python3 tools/cost.py --q low --scene 1,20  画質（high・mid・low）と、場面の番号（tools/check.py の SCENES）
  python3 tools/cost.py --parts --scene 1     物を1つずつ描いて、重い順に並べる（ほかの物に隠れる分も数える）
  python3 tools/cost.py --cpu --scene 0,5     描く前の計算（毎コマの更新。onFrame の部品ごと）を、重い順に
  python3 tools/cost.py --root 別の写し       前の版のフォルダと比べるとき（続けて走らせて、同じ所どうしを比べる）

GPU の代わりに CPU で描く（SwiftShader）ので、時間そのものは実機と違う。前と今の割合と、どこが重いかを見るために使う。
"""
import argparse, json, os, pathlib, sys

ap = argparse.ArgumentParser()
ap.add_argument('--q', default='mid')
ap.add_argument('--scene', default='1,20,13,5')
ap.add_argument('--root', default=str(pathlib.Path(__file__).resolve().parent.parent))
ap.add_argument('--size', default='960x540')
ap.add_argument('--parts', action='store_true')
ap.add_argument('--cpu', action='store_true')
A = ap.parse_args()
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import check
from playwright.sync_api import sync_playwright

os.chdir(A.root)
check.R = pathlib.Path(A.root).resolve()

JS = """()=>{
const G=__floating,D=G.dbg,R=D.renderer,g=R.getContext(),px=new Uint8Array(4),V={},
 wait=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px),
 // いちばん速かった回の時間（ミリ秒）
 best=(f,n=4)=>{let m=1e9;for(let k=0;k<n;k++){const t=performance.now();f();R.setRenderTarget(null);wait();m=Math.min(m,performance.now()-t)}return +m.toFixed(0)};
__pause(true);
D.draw();wait();
V['全体']=best(D.draw,5);
// 仕上げ：1枚ずつ
let p=0;for(const [rt,s] of [[G.brRT,G.brS],[G.blRT,G.blS],[G.bl2RT,G.bl2S],[null,G.gs]])if(s)p+=best(()=>{R.setRenderTarget(rt);R.render(s,G.gc)});
V['仕上げ']=p;
// 本描画：全部・水面を除いたもの・処理だけ（1画素の画面に描く）
const cam=G.camera,main=()=>{R.setRenderTarget(G.rt);R.info.reset();R.render(D.scene,cam)};
R.info.autoReset=false;
V['本描画']=best(main);V['呼び出し']=R.info.render.calls;V['三角(万)']=+(R.info.render.triangles/1e4).toFixed(0);
D.water.visible=false;V['水面']=V['本描画']-best(main);D.water.visible=true;
R.info.autoReset=true;
__pause(false);return V}"""

# 物を1つずつ描いて、何も無い絵との差を測る
PARTS = """()=>{
const G=__floating,D=G.dbg,R=D.renderer,g=R.getContext(),px=new Uint8Array(4),cam=G.camera,L=[],vis=[],
 name=o=>{const m=[].concat(o.material||[])[0],q=o.geometry;return [o.name,(o.userData.part||(o.parent&&o.parent.userData.part)),o.type.replace('Mesh','')+(o.isInstancedMesh?'x'+o.count:''),m&&(m.name||m.type.replace('Material','')),q&&((q.index?q.index.count:q.attributes.position.count)/3|0)+'面',
  '位置 '+[o.position.x,o.position.y,o.position.z].map(Math.round)].filter(Boolean).join(' ')},
 t1=n=>{let m=1e9;for(let k=0;k<n;k++){const t=performance.now();R.setRenderTarget(G.rt);R.render(D.scene,cam);R.setRenderTarget(null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);m=Math.min(m,performance.now()-t)}return m};
__pause(true);D.draw();
(function walk(o){if(!o.visible)return;if((o.isMesh||o.isPoints||o.isSprite||o.isLine)&&o.layers.test(cam.layers))L.push(o);o.children.forEach(walk)})(D.scene);
// 層で隠す（子を持つ物も、自分だけを消せるように）
const lay=L.map(o=>o.layers.mask);L.forEach(o=>o.layers.mask=0);
const z=t1(6),out=[];
L.forEach((o,i)=>{o.layers.mask=lay[i];let v=t1(1)-z;if(v>1.5)v=Math.min(v,t1(2)-z);o.layers.mask=0;out.push([v,name(o),o,lay[i]])});
L.forEach((o,i)=>o.layers.mask=lay[i]);
out.sort((a,b)=>b[0]-a[0]);
// 重い物だけ、ほかの物と一緒に描くときの重さ（それを隠すと、どれだけ軽くなるか）も測る
const A=t1(4);for(const e of out.slice(0,16)){e[2].layers.mask=0;const v=A-t1(3),m=[].concat(e[2].material)[0];e[2].layers.mask=e[3];e[1]='隠すと −'+v.toFixed(0)+'  '+e[1]+' 順'+e[2].renderOrder+' 材質'+m.id+(m.transparent?' 透':'')}
__pause(false);const all=out.reduce((a,b)=>a+Math.max(0,b[0]),0);
return ['何も無い絵 '+z.toFixed(0)+'　物の合計 '+all.toFixed(0)+'　物の数 '+L.length].concat(out.slice(0,22).map(([v,n])=>v.toFixed(1).padStart(6)+'  '+n))}"""

# 毎コマの更新の時間（ミリ秒）：描かずに処理だけを 240 コマ進め、部品（onFrame の順番の数）ごとに平均と最大を出す
CPU = """()=>{
const G=__floating,H=G.hooks,T=new Map(),keep=H.map(h=>h[1]);
G.noRender=true;__frames(20);
H.forEach((h,i)=>{const f=keep[i];h[1]=a=>{const t=performance.now();f(a);const d=performance.now()-t,q=T.get(h)||[0,0,0];q[0]+=d;q[1]++;q[2]=Math.max(q[2],d);T.set(h,q)}});
const t=performance.now();__frames(240);const all=(performance.now()-t)/240;
H.forEach((h,i)=>h[1]=keep[i]);G.noRender=false;
const L=[...T].map(([h,q])=>[q[0]/q[1],q[2],h[0]]).sort((a,b)=>b[0]-a[0]);
return ['1コマの処理 '+all.toFixed(2)+'　うち景物の部品 '+L.reduce((a,b)=>a+b[0],0).toFixed(2)].concat(L.slice(0,14).map(([m,x,o])=>m.toFixed(3).padStart(7)+'  最大 '+x.toFixed(1).padStart(5)+'  onFrame('+o+')'))}"""

srv = check.serve()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader'])
    w, h = map(int, A.size.split('x'))
    pg = b.new_page(viewport={'width': w, 'height': h})
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/docs/index.html?debug&b=0&q={A.q}')
    check.ready(pg)
    pg.wait_for_timeout(300)
    pg.evaluate("()=>document.getElementById('title').click()")
    pg.wait_for_timeout(300)
    pg.evaluate("()=>document.getElementById('go').click()")
    for i in map(int, A.scene.split(',')):
        s = check.SCENES[i]
        d = dict(x.split('=') for x in s[1].split('&'))
        pg.evaluate('a=>{__scene(a)}', {'month': int(d['month']), 'phase': float(d['phase']), 'wx': int(d['wx']), 'b': s[3], 't': 1000000})
        pg.evaluate('a=>__set(...a)', list(s[2]))
        pg.evaluate('()=>__frames(4)')
        if A.cpu:
            print(f'{A.q} #{i} {s[0]}', *pg.evaluate(CPU), sep='\n', flush=True)
            continue
        if A.parts:
            print(f'{A.q} #{i} {s[0]}', *pg.evaluate(PARTS), sep='\n', flush=True)
            continue
        print(f"{A.q} #{i} {s[0]}：", '  '.join(f'{k} {v}' for k, v in pg.evaluate(JS).items()), flush=True)
    b.close()
srv.shutdown()
