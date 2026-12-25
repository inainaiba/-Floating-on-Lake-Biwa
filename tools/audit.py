"""全体の点検：建物のはみ出しと、動作の重さを数で調べる。

使い方（リポジトリの直下で）
  python3 tools/audit.py

調べること
  ・季節の持ち越し：同じ月でも、どの月の次に来たかで、色や材質の値が変わらないか
  ・集落の家・南湖の街並み・沖島の家：建物の四隅が湖（または島の外の水）や陸の川に出ていないか
  ・湖西線の高架：桁が地面にめり込んでいないか、本湖の上を渡っていないか
  ・置き場所の記録（placeLog）：木（森・集落・岸・島・竹林）・松並木・ススキ・桜・ヨシの束・港や湖の上の景物が、決まった側（湖の上・陸・岸の近く）にあるか
  ・地面との高さ合わせ（中画質と低画質）：家の足もとが、遠くで描かれる粗い網目の地面から浮いていないか。
    高さ合わせ（src/js/16-terrain-2b-fit.js）を付けた物に、数の抜けがないか。近くの細かい地形の縁に立つ木が、描かれている地面に乗っているか
  ・代表の場面ごとの処理時間の内訳（移動・空と光・景物・描画）と、描画の回数・三角形の数（中画質。上限 BUDGET を超えたら失敗）
この環境はソフトウェア描画なので、時間の絶対値は実機よりずっと遅い。場面どうし・部分どうしの比較に使う。
"""
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import check
from check import ready
from playwright.sync_api import sync_playwright

SCENES = [
    ('湖上・夏の昼', {'month': 6, 'phase': 0.45, 'wx': 0, 'b': 0, 't': 1000000}, [136.03, 35.22, 0, 0, 0.7, 0.1, 80]),
    ('海津・集落の前', {'month': 6, 'phase': 0.45, 'wx': 0, 'b': 0, 't': 1000000}, [136.072254, 35.46257, 600, 600, 0.6, 0.1, 90]),
    ('南湖の街', {'month': 6, 'phase': 0.45, 'wx': 0, 'b': 0, 't': 1000000}, [135.9, 35.05, 0, 0, 3.4, 0.02, 90]),
    ('ヨシ原（秋）', {'month': 9, 'phase': 0.6, 'wx': 0, 'b': 0, 't': 1000000}, [135.9295, 35.124, 320, 0, 1.57, 0.1, 60]),
    ('夜・灯り', {'month': 5, 'phase': 0.9, 'wx': 0, 'b': 8, 't': 1000000}, [136.03, 35.22, 0, 0, 0.7, 0.12, 60]),
    ('雨', {'month': 5, 'phase': 0.4, 'wx': 4, 'b': 0, 't': 1000000}, [136.03, 35.22, 0, 0, 0.7, 0.3, 60]),
]

# 重さの上限（中画質で、代表の場面1つあたり）。知らないうちに重くなる変更を止めるため。
# 2026年10月の軽量化（区画分け）のあとで、三角形 約110万〜140万・描画回数 約130〜300。そこから約3割の余裕
# （2026年11月：水面の網目を外ほど粗くし、地形を区画に分けて、三角形は約50万〜90万に。描画回数は約230〜340）
# （2026年12月：家の小さな箱・街の建物・寺をまとめ、いちばん多い南湖の街で297回に。上限を360から330へ下げた）
BUDGET = {'triangles': 1_800_000, 'calls': 330}

# 夜や行事の時刻に色を変える材質が、束ねられて変わらなくなっていないか：季節と時刻を回してから、束ねる前の材質の値を見る
BAKED = r"""async()=>{
 const G=__floating,bad=new Set(),look=()=>{for(const [m,c,e] of G.baked)if(m.color.getHex()!==c||m.emissive.clone().multiplyScalar(m.emissiveIntensity).getHex()!==e||m.map||m.transparent||Object.hasOwn(m,'onBeforeCompile'))bad.add(c.toString(16).padStart(6,'0'))};
 look();
 for(const month of [1,4,6,7,8,10])for(const phase of [.03,.72,.8]){__scene({month,phase,wx:0,b:0,t:1000000});await __frames(1);look()}
 return [...bad]}"""


OVERLAP = r"""()=>{
 const G=__floating,D=G.dbg,S=G.S,out={};
 const corners=(cx,cz,w,d,r)=>{const c=Math.cos(r),s=Math.sin(r),p=[];for(const [a,b] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){p.push([(cx+(a*w)*c-(b*d)*s)/S,(cz+(a*w)*s+(b*d)*c)/S]);}return p;};
 // 集落の家：中心は実寸、幅・奥行きは作品内の単位、向きは rot
 let n=0,bad=[];for(const h of D.houses){n++;const p=corners(h.x*S,h.y*S,h.w,h.d,h.rot);if(p.some(([x,y])=>D.inLake(x,y)||(D.inRiver&&D.inRiver(x,y))))bad.push([+(h.x).toFixed(0),+(h.y).toFixed(0)]);}
 out.houses=[n,bad.length,bad.slice(0,8)];
 // 南湖の街並み
 n=0;bad=[];for(const [x,y,w,d,h,r] of (G.city&&G.city.userData.bl)||[]){n++;const p=corners(x*S,y*S,w,d,r);if(p.some(([a,b])=>D.inLake(a,b)))bad.push([+x.toFixed(0),+y.toFixed(0)]);}
 out.city=[n,bad.length,bad.slice(0,8)];
 // 沖島の家：四隅が島の上にあるか
 n=0;bad=[];for(const [wx,wz,w,d,r] of (G.okishima&&G.okishima.foot)||[]){n++;const p=corners(wx,wz,w,d,-r);if(p.some(([x,y])=>D.isleH(x,y)===null))bad.push([+(wx/S).toFixed(0),+(wz/S).toFixed(0)]);}
 out.okishima=[n,bad.length,bad.slice(0,8)];
 // 湖西線の高架：桁どうしのすき間（約60以上の飛び）と、桁の下に地面が出ていないか（トンネルとその入口の桁は山に入るので数えない）
 const K=G.kosei;if(K){let gaps=0,under=0;for(let i=0;i<K.pts.length-1;i++){const a=K.pts[i],b=K.pts[i+1];if(Math.hypot(b[0]-a[0],b[1]-a[1])*S<0.01||K.tun[i]||K.tun[i+1])continue;
  for(const u of [.25,.5,.75]){const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,h=K.ht[i]+(K.ht[i+1]-K.ht[i])*u;if(D.landY(x,y)>h-1.2)under++;}}
  out.kosei=[K.pts.length,under,['桁が地面にめり込む所 '+under]];
  // 桁が本湖の上を渡っていないか（内湖や川をまたぐ短い橋は許す）
  let wet=0,ex=[];for(let i=0;i<K.pts.length-1;i++){const a=K.pts[i],b=K.pts[i+1];for(const u of [.25,.5,.75]){const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;if(D.inMain(x,y)){wet++;ex.push([Math.round(x),Math.round(y)]);break;}}}
  out['湖西線の桁（本湖の上に出ない）']=[K.pts.length-1,wet,ex.slice(0,5)];}
 // 湖岸の景物：記録した位置が、それぞれの決まり（湖の上・陸・岸の近く）を守っているか
 const ok={water:(x,y)=>D.inLake(x,y),land:(x,y)=>(!D.inLake(x,y)||D.isleH(x,y)!==null)&&!(D.inRiver&&D.inRiver(x,y)),shore:(x,y)=>D.distShore(x,y)<250,shallow:(x,y)=>!D.inLake(x,y)||D.depth(x,y)<1.5};
 const agg={};for(const L of D.PLACE_LOG){const a=agg[L.name]||(agg[L.name]={n:0,bad:[],rule:L.rule});for(const p of L.pts){a.n++;if(!ok[L.rule](p[0],p[1]))a.bad.push([+p[0].toFixed(0),+p[1].toFixed(0)]);}}
 // 陸の物の立つ地面が、描かれている高さでも水面より上か（岸の線のずれで、松並木や花が波をかぶっていた。15c-shoreline.js）。岸の細かい出入りの分、1% までは許す
 let ln=0,low=[];for(const L of D.PLACE_LOG)if(L.rule==='land')for(const p of L.pts){if(D.isleH(p[0],p[1])!==null)continue;ln++;if(D.landY(p[0],p[1])<.72)low.push([L.name,Math.round(p[0]),Math.round(p[1])])}
 out['陸の物の地面（水面より上。'+low.length+' か所は水ぎわ）']=[ln,low.length>ln*.01?low.length:0,low.slice(0,5)];
 for(const [k,a] of Object.entries(agg))out[k+'（'+({water:'湖の上',land:'陸',shore:'岸の近く',shallow:'浅い水か陸'})[a.rule]+'）']=[a.n,a.bad.length,a.bad.slice(0,5)];
 return out;}"""


# 高さ合わせ：実際に描かれる粗い網目の三角形から地面の高さを引いて、家の足もとと比べる（計算の式どうしを比べても、両方が同じ間違いをしていると気づけない）
GROUND = r"""()=>{
 const G=__floating,D=G.dbg,S=G.S,C=60,H=new Map(),T=[];G.scene.updateMatrixWorld(true);
 D.terr.traverse(o=>{if(o===D.terr||!o.geometry||!o.geometry.index)return;const p=o.geometry.attributes.position.array,ix=o.geometry.index.array,e=o.matrixWorld.elements;
  for(let i=0;i<ix.length;i+=3){const t=[];for(let k=0;k<3;k++){const a=ix[i+k]*3;t.push(p[a]+e[12],p[a+1]+e[13],p[a+2]+e[14])}const n=T.push(t)-1,f=Math.floor;
   for(let u=f(Math.min(t[0],t[3],t[6])/C);u<=f(Math.max(t[0],t[3],t[6])/C);u++)for(let v=f(Math.min(t[2],t[5],t[8])/C);v<=f(Math.max(t[2],t[5],t[8])/C);v++){const q=u*65536+v;let l=H.get(q);if(!l)H.set(q,l=[]);l.push(n)}}});
 const at=(x,z)=>{let r=null;for(const k of H.get(Math.floor(x/C)*65536+Math.floor(z/C))||[]){const t=T[k],d=(t[5]-t[8])*(t[0]-t[6])+(t[6]-t[3])*(t[2]-t[8]);if(Math.abs(d)<1e-9)continue;
  const a=((t[5]-t[8])*(x-t[6])+(t[6]-t[3])*(z-t[8]))/d,b=((t[8]-t[2])*(x-t[6])+(t[0]-t[6])*(z-t[8]))/d,c=1-a-b;if(a<-1e-4||b<-1e-4||c<-1e-4)continue;const y=a*t[1]+b*t[4]+c*t[7];if(r===null||y>r)r=y}return r};
 // 家：足もとと地面の差。水ぎわの低い所（地面が水面より下）は水面から測る
 let n=0;const bad=[];for(const h of D.houses){const m=at(h.x*S,h.y*S);if(m===null||D.isleH(h.x,h.y)!==null)continue;n++;const d=.6+h.ground*S*2.2+D.gdy(h.x,h.y)-Math.max(0,m);if(Math.abs(d)>.9)bad.push([+h.x.toFixed(0),+h.y.toFixed(0),+d.toFixed(2)])}
 // 高さ合わせを付けた物：1つごとの数（aGdy）がない・数でない
 let f=0;const miss=[];G.scene.traverse(o=>{if(!o.geometry||!D.FIT_MATS.has(o.material))return;f++;const a=o.geometry.attributes.aGdy;if(!a||a.array.some(v=>!isFinite(v)))miss.push(o.type+' '+(o.count||''))});
 return {'家の足もと（浮き・埋まり）':[n,bad.length,bad.slice(0,8)],'高さ合わせの数の抜け':[f,miss.length,miss.slice(0,5)]}}"""


# 近くの細かい地形の縁：地面が粗い地形へなだらかにつながる帯に立つ木の根元を、描かれている網目の三角形と比べる
# （地面はなだらかに、物の高さは境目で急に切り替わっていて、尾根の木が宙に浮いていた。2026年12月）
RIM_AT = [[136.08, 35.25, 6683, -24815, 1.2, 0.06, 60], [136.08, 35.25, 9371, -26695, -0.86, 0.35, 30], [136.08, 35.25, -6140, -2498, 0.07, 0.35, 90]]
RIM = r"""()=>{
 const G=__floating,P=G.nearPatch,u=P.at,m=P.mesh,p=m.geometry.attributes.position.array,ix=m.geometry.index.array,N=Math.round(Math.sqrt(p.length/3))-1,st=p[3]-p[0],h=N/2*st;
 const at=(x,z)=>{const a=(x-m.position.x+h)/st,b=(z-m.position.z+h)/st,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=N||j>=N)return null;const s=a-i,t=b-j,y=(i,j)=>p[(j*(N+1)+i)*3+1];
  return s+t<=1?y(i,j)+(y(i+1,j)-y(i,j))*s+(y(i,j+1)-y(i,j))*t:y(i+1,j+1)+(y(i,j+1)-y(i+1,j+1))*(1-s)+(y(i+1,j)-y(i+1,j+1))*(1-t)};
 let n=0;const bad=[];for(const I of G.forest){if(!I.userData.grove)continue;const M=I.instanceMatrix.array,g=I.geometry.attributes.aGdy.array;for(let i=0;i<I.count;i++){const x=M[i*16+12],z=M[i*16+14],q=u.z-Math.max(Math.abs(x-u.x),Math.abs(z-u.y));if(q<=0||q>P.blend)continue;
  const t=q/P.blend,k=t*t*(3-2*t),y=at(x,z);if(y===null)continue;n++;const d=M[i*16+13]+g[i]*(1-k)-y;if(d>3||d<-6)bad.push([Math.round(x/G.S),Math.round(z/G.S),+d.toFixed(1)])}}
 return [n,bad.length,bad.slice(0,6)]}"""


def ground_check(pg, q):
    n = 0
    for k, v in pg.evaluate(GROUND).items():
        print(f'  {q}・{k}：{v[0]} 棟中 {v[1]} 棟', v[2] if v[1] else '')
        n += v[1]
    return n


# シェーダーの文字を書き換える所（材質の onBeforeCompile など）で、書き換え先が見つからなかったものを記録する。
# replace は見つからなくても誤りにならないので、組み立てで空白が詰められたり three.js の版が変わったりすると、黙って効かなくなる
MISS = r"""{const r0=String.prototype.replace;window.__miss=new Map();
String.prototype.replace=function(a,b){
  if(typeof a==='string'&&this.length>40&&!this.includes(a)){const s=String(this);if(/gl_Position|gl_FragColor|#include|varying |uniform /.test(s)){const k=a.slice(0,90);window.__miss.set(k,(window.__miss.get(k)||0)+1)}}
  return r0.call(this,a,b)}}"""

# 季節の持ち越し：同じ月でも、来た順番（どの月の次か）で色や材質の値が変わるものを探す。
# （1つごとの色は、全部の平均で比べる：木は近い順に並べ替わる（50c-near-first.js）ので、抜き出して比べると並びの違いを拾ってしまう）
# （同じ月のまま3コマ待っても変わる値は、時間とともに薄れる波紋や映り込みの光なので除く）
# 月が変わるときだけ書く値を、書かない月があると、前の季節の値が残る（冬の倍率が春まで残り、山が宝石のような緑に染まっていた。2026年12月）
KEEP = r"""async()=>{
 const G=__floating,num=v=>typeof v==='number'?[v]:v&&v.isColor?[v.r,v.g,v.b]:v&&typeof v.x==='number'?[v.x,v.y,v.z,v.w].filter(q=>q!==undefined):null;
 const snap=()=>{const r=new Map();G.scene.traverseVisible(o=>{const m=o.material;if(!m||Array.isArray(m)||o.count===0)return;const id=m.uuid+(o.isInstancedMesh?'|'+o.id:'');if(r.has(id))return;const v={};
   if(m.color)v['色']=num(m.color);const walk=(u,p,d)=>{for(const k in u||{}){const q=u[k];if(q&&typeof q==='object'&&'value' in q){const n=num(q.value);if(n)v[p+k]=n}else if(d&&q&&q.constructor===Object)walk(q,p+k+'.',0)}};walk(m.userData,'',1);
   if(o.instanceColor){const a=o.instanceColor.array;let t=0;for(let i=0;i<o.count*3;i++)t+=a[i];v['1つごとの色']=[t/o.count/3]}
   r.set(id,[(o.name||o.userData.kind||m.type)+(o.isInstancedMesh?' x'+o.count:''),v])});return r};
 const go=async m=>{__scene({month:m,phase:.5,wx:0,t:100});await __frames(2);return snap()};
 const A=[],bad=new Map();for(let m=0;m<12;m++)A[m]=await go(m);
 for(let i=1;i<=12;i++){const m=(i*5)%12,b=await go(m);await __frames(3);const b2=snap();for(const [id,[n,v]] of b){const a=A[m].get(id);if(!a)continue;const w=(b2.get(id)||[0,{}])[1];for(const k in v){const p=a[1][k],q=v[k],z=w[k];if(!z||q.some((x,j)=>Math.abs(x-z[j])>1e-5))continue;if(p&&q.some((x,j)=>Math.abs(x-p[j])>.02+.03*Math.abs(p[j])))bad.set(n+' の '+k,(bad.get(n+' の '+k)||[]).concat(m))}}}
 return [...bad].slice(0,12).map(([k,m])=>k+'（'+[...new Set(m)].map(x=>x+1).join('・')+'月）')}"""


def main():
    import subprocess
    if '--nobuild' not in sys.argv:
        subprocess.run([sys.executable, str(check.R / 'build.py')], cwd=check.R, check=True, capture_output=True)
    srv = check.serve()
    port = srv.server_address[1]
    errs = []
    bad_total = 0
    heavy = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=swiftshader'])
        pg = b.new_page(viewport={'width': 640, 'height': 400})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: check.gl_error(m, errs))
        pg.add_init_script(MISS)
        pg.goto(f'http://127.0.0.1:{port}/docs/index.html?debug&q=mid')  # 重さの上限は中画質で測る（スマートフォンの既定）
        ready(pg)
        pg.evaluate("()=>{try{localStorage.setItem('floating.hint2','1')}catch(e){}}")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>document.getElementById('title').click()")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>document.getElementById('go').click()")
        pg.wait_for_timeout(1500)
        print('■ 建物のはみ出し（全数／はみ出し／例）')
        for k, v in pg.evaluate(OVERLAP).items():
            print(f'  {k}：{v[0]} 棟中 {v[1]} 棟', v[2] if v[1] else '')
            bad_total += v[1]
        print('■ 地面との高さ合わせ（全数／ずれ／例）')
        bad_total += ground_check(pg, '中画質')
        print('■ 場面ごとの処理時間（ミリ秒、ソフトウェア描画）と描画の量')
        for name, sc, v in SCENES:
            pg.evaluate('a=>{__scene(a[0]);__set(...a[1])}', [sc, v])
            pg.evaluate('()=>{__floating.prof={}}')
            pg.evaluate('()=>__frames(6)')
            pr = pg.evaluate('()=>__floating.prof')
            over = pr['triangles'] > BUDGET['triangles'] or pr['calls'] > BUDGET['calls']
            print(f"  {name}：移動 {pr['move']:.1f}／空と光 {pr['skyLight']:.1f}／景物 {pr['elements']:.1f}／描画 {pr['render']:.0f}"
                  f"　描画回数 {pr['calls']}　三角形 {pr['triangles']/1e6:.2f}M" + ('　★上限を超えています' if over else ''))
            if over:
                heavy.append(name)
        miss = pg.evaluate('()=>[...window.__miss]')
        bad_total += len(miss)
        print('■ 書き換え先が見つからないシェーダー：' + (f'{len(miss)} 種類' if miss else 'なし'))
        for k, n in miss: print(f'  {n} 回　{k!r}')
        live = pg.evaluate(BAKED)
        bad_total += len(live)
        print('■ 1つに束ねた後で色や光を変えようとした材質（userData.live を付ける → 00-head.js の mergeStatic）：' + (f"{len(live)} 種類 {live}" if live else 'なし'))
        print('■ 近くの細かい地形の縁に立つ木立（全数／浮き・埋まり／例）')
        for v in RIM_AT:
            pg.evaluate('a=>{__scene(a[0]);__set(...a[1])}', [SCENES[0][1], v])
            pg.evaluate('()=>__frames(2)')
            r = pg.evaluate(RIM)
            print(f'  {v[2]}, {v[3]}：{r[0]} か所中 {r[1]} か所', r[2] if r[1] else '')
            bad_total += r[1]
        pg.close()
        pg = b.new_page(viewport={'width': 200, 'height': 200})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/docs/index.html?debug&q=low')
        ready(pg)
        print('■ 地面との高さ合わせ（低画質）')
        bad_total += ground_check(pg, '低画質')
        pg.evaluate("()=>document.getElementById('title').click()")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>document.getElementById('go').click()")
        pg.wait_for_timeout(600)
        keep = pg.evaluate(KEEP)
        bad_total += len(keep)
        print('■ 季節の持ち越し（同じ月でも、来た順番で変わる色や値）：' + ('、'.join(keep) if keep else 'なし'))
        b.close()
    srv.shutdown()
    if heavy:
        print(f"■ 重さの上限（中画質・1場面あたり 三角形 {BUDGET['triangles']/1e6:.1f}M・描画回数 {BUDGET['calls']}）を超えた場面：{'、'.join(heavy)}")
    if errs:
        print('■ ページのエラー')
        for e in sorted(set(errs)):
            print('  ', e)
    # 最後に結果を1行で（出力の末尾だけを見ても失敗に気づけるように）
    print('■ 結果：' + ('問題なし' if not (bad_total or errs or heavy) else
          f'失敗（はみ出し・高さのずれ {bad_total}・重さの超過 {len(heavy)}・ページのエラー {len(set(errs))}）'))
    # はみ出しや置き場所の誤り、ページの誤りがあれば失敗にする（自動確認で止めるため）
    if bad_total or errs or heavy:
        sys.exit(1)


if __name__ == '__main__':
    main()
