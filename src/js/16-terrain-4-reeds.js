// ヨシ（指定区域の近くの、浅い岸だけに立てる）
// （中心は湖岸の上。内陸に置いていた7か所は、区域の中に岸がなくヨシが立たなかったので、いちばん近い岸へ寄せた。
//   野洲の内陸に置いていた1か所は、寄せると赤野井のえりの並ぶ水面を覆うので除き、隣の小浜で受け持つ）
const REED_SITES = [
  [136.1986, 35.4591, 2500], // 片山（地名は近くの地理院の注記）
  [136.07, 35.345, 2200], // 新旭
  [136.03, 35.405, 1500], // 今津
  [136.045, 35.3, 1500], // 横江浜
  [136.1968, 35.4319, 1500], // 延勝寺
  [136.1945, 35.2499, 1500], // 三津屋
  [136.0662, 35.1531, 1500], // 津田
  [135.971, 35.1211, 1200], // 小浜
  [135.9174, 35.0229, 1500], // 山田
  [135.93, 35.115, 1000], // 堅田
].map(([lo, la, r]) => [...ll(lo, la), r]);
const reedPts = [];
{
  const o = outer,
    STEP = 25 / (5 * S) ** 2; // 岸に沿った株の間隔（実寸m）。縮尺が変わっても作品の中で同じ密さに見えるよう、1/5 のときの25mから広さの比で縮める
  for (const [cx, cy, r] of REED_SITES) {
    const R = rndFor("reeds:" + Math.round(cx) + "," + Math.round(cy)); // 区域ごとの乱数（区域を足し引きしても、ほかの区域は変わらない）
    for (let i = 0; i < o.length - 1; i++) {
      const a = o[i],
        b = o[i + 1];
      if (Math.hypot(a[0] - cx, a[1] - cy) > r + 2000) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      for (let s = 0; s < L; s += STEP) {
        const px = a[0] + ((b[0] - a[0]) * s) / L,
          py = a[1] + ((b[1] - a[1]) * s) / L;
        if (Math.hypot(px - cx, py - cy) > r + 1500) continue;
        // 群落の沖の縁：岸からの幅が、場所ごとにゆるやかに変わる（入り江と張り出し）。沖へ点々と散らすと、上から見て藁束を撒いたように見える
        const wd = 0.62 * vnoise(px / 520, py / 520) + 0.38 * vnoise(px / 170 + 9, py / 170),
          lim = 50 + 250 * Math.min(1, Math.max(0, (wd - 0.22) / 0.56));
        for (let n = 0; n < 3; n++) {
          const q = 20 + lim * R() ** 1.25, // 岸寄りほど密に、沖へまばらに（一様だと、どこも同じ間隔で株が散らばり、綿の玉を撒いたように見えた）
            sg = inLake(px + nx * 60, py + ny * 60) ? 1 : -1,
            x = px + nx * q * sg + (R() - 0.5) * 20,
            y = py + ny * q * sg + (R() - 0.5) * 20;
          if (inLake(x, y) && depth(x, y) < 4 && !katsuraShore(x, y)) reedPts.push([x, y]);
        }
      }
    }
  }
}
// ヨシは距離で3段に描き分ける
//  ・近く（建物を寄せた岸など）：茎・葉・穂を1本ずつ形にした株（43e-reed-near.js）
//  ・中ほど：細い株を描いた板を、ひとまとまり9枚、向きも背丈も傾きもばらばらに散らす（まとまりの輪郭を直線にしない）
//  ・遠く：そのうち4枚だけを少し広げて使う
// 株の絵：4つの株を横に並べた1枚。根もとから上へ少しずつ開き、葉先・穂先が不ぞいに抜ける
function reedTex(kind) {
  const c = document.createElement("canvas"),
    W = 1024,
    H = 512,
    Q = 256;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d"),
    R = rnd(kind.length * 31 + 7),
    P = {
      summer: { stem: [96, 112, 76], leaf: [107, 126, 83], h: 1 },
      spring: { stem: [134, 160, 92], leaf: [146, 174, 98], h: 0.6, n: 27, lv: 5 }, // 若い茎がまばらに立つ（茎と葉が多いと、丈が低いぶん丸い茂みに見える）
      autumn: { stem: [164, 142, 96], leaf: [152, 140, 86], plume: [156, 130, 108], h: 1 },
      winter: { stem: [182, 160, 119], leaf: [186, 166, 125], few: 1, plume: [198, 180, 146], h: 1 }, // 枯れたヨシは、金色でなく、白っぽいわら色
      cut: { stem: [156, 138, 102], h: 0.2 },
      burnt: { stem: [106, 90, 72], h: 0.14 },
    }[kind],
    NS = P.n || (P.h < 0.3 ? 64 : 42),
    col = (a, k) => `rgb(${a.map((v) => Math.min(255, v * k) | 0)})`;
  g.lineCap = "round";
  for (let f = 0; f < 4; f++)
    for (let i = 0; i < NS; i++) {
      // 奥（暗い）から手前（明るい）の順に。茎の根もとは板の幅の7割ほどに散らす
      const z = i / NS,
        u = (R() + R() + R()) / 1.5 - 1,
        x = Q * (f + 0.5) + u * 84,
        top = H - (P.n ? 130 + 370 * R() : 230 + 260 * Math.sqrt(R())) * P.h * (1 - 0.2 * u * u),
        bend = (u * 26 + (R() - 0.4) * 58) * P.h, // 先ほど、思い思いにしなる
        k = (0.76 + 0.28 * z) * (0.86 + R() * 0.28),
        at = (y) => x + bend * ((H - y) / (H - top)) ** 1.8;
      for (let y = H; y > top; y -= 12) {
        const t = (H - y) / (H - top);
        g.strokeStyle = col(P.stem, k * (0.62 + 0.48 * t));
        g.lineWidth = P.h < 0.3 ? 3.8 - 2.1 * t : 3 - 1.8 * t;
        g.beginPath();
        g.moveTo(at(y), y);
        g.lineTo(at(y - 12), y - 12);
        g.stroke();
      }
      if (P.leaf)
        for (let q = 0; q < (P.lv || (P.few ? 3 : 8)); q++) {
          // 葉：付け根から斜め上へ出て、弧を描いて先が垂れる
          const t = 0.25 + R() * 0.7,
            y = H - (H - top) * t,
            x0 = at(y),
            d = R() < 0.6 ? 1 : -1,
            L = Math.min((16 + R() * 40) * (1.15 - t * 0.45) * (P.h < 1 ? 0.7 : 1), d > 0 ? Q * (f + 1) - 6 - x0 : x0 - Q * f - 6),
            up = (34 + R() * 46) * (P.h < 1 ? 0.6 : 1), // 立ちぎみに出て、先だけ垂れる
            dr = R() * 34;
          if (L < 8) continue;
          g.fillStyle = col(P.leaf, k * (0.68 + 0.4 * t) * (0.88 + R() * 0.26));
          g.beginPath();
          g.moveTo(x0, y - 2);
          g.quadraticCurveTo(x0 + d * L * 0.5, y - up - 2, x0 + d * L, y - up * 0.75 + dr);
          g.quadraticCurveTo(x0 + d * L * 0.42, y - up + 5, x0, y + 5);
          g.fill();
        }
      if (P.plume && R() < 0.7) {
        // 穂：片側へなびく、細い毛の束
        const x0 = at(top),
          dir = 0.5 + R() * 0.7;
        for (let q = 0; q < 34; q++) {
          const t = R(),
            px = x0 + dir * (6 + 24 * t * t),
            py = Math.max(4, top - 30) + 62 * t,
            w = 9 * Math.sin(Math.min(1, t * 1.15 + 0.1) * 3);
          g.strokeStyle = col(P.plume, k * (0.85 + R() * 0.35));
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + (R() - 0.25) * w * 1.7, py + 6 + R() * 10);
          g.stroke();
        }
      }
    }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}
const REED_TEX = {};
for (const k of ["summer", "spring", "autumn", "winter", "cut", "burnt"]) REED_TEX[k] = reedTex(k);
// 冬（11〜2月）は黄金色の枯れヨシが立ったまま。1・2月は刈り取りが少しずつ進み（REED_CUT）、3月にヨシ焼き（38-seasonal-events.js）
const REED_MONTH = [
  "winter",
  "winter",
  "burnt",
  "spring",
  "spring",
  "summer",
  "summer",
  "summer",
  "autumn",
  "autumn",
  "winter",
  "winter",
];
// 板の置き方（まとまりの中心から）：x, z 位置・a 向き・w 半幅・h 高さ・lx, lz 上のほうの傾き。先の4枚は遠くでも使うので、離して置く
const REED_CARDS = (() => {
  const R = rnd(777);
  return Array.from({ length: 9 }, (_, k) => {
    const r = Math.sqrt((((k * 4) % 9) + 0.5) / 9) * 2.9,
      b = k * 2.4;
    return { x: Math.cos(b) * r, z: Math.sin(b) * r, a: R() * 3.14, w: 1.1 + R() * 0.35, h: 3.2 + R() * 1.3, lx: (R() - 0.5) * 0.7, lz: (R() - 0.5) * 0.7, u: Math.floor(R() * 4) / 4, f: R() < 0.5 };
  });
})();
function reedGeom() {
  const pos = [],
    uv = [],
    nrm = [],
    idx = [];
  REED_CARDS.forEach((c, k) => {
    const dx = Math.cos(c.a) * c.w,
      dz = Math.sin(c.a) * c.w,
      o = k * 4,
      A = c.f ? c.u + 0.25 : c.u,
      B = c.f ? c.u : c.u + 0.25;
    pos.push(c.x - dx, 0, c.z - dz, c.x + dx, 0, c.z + dz, c.x + dx + c.lx, c.h, c.z + dz + c.lz, c.x - dx + c.lx, c.h, c.z - dz + c.lz);
    uv.push(A, 0, B, 0, B, 1, A, 1);
    for (let i = 0; i < 4; i++) nrm.push(c.x, k, c.z); // 向きの代わりに、板の中心と番号を持たせる（距離で広げたり畳んだりするため）
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(QUALITY.reedPlanes === 2 ? idx.slice(0, 36) : idx); // 低画質では6枚
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 4.6);
  return g;
}
// 近くの形のヨシと板のヨシの境目：この距離（uReedN）より近い板は畳み、同じ所に形の株を立てる。板ごとに少しずらして、一斉に替わらないように
const REED_SWAP =
  "uniform float uReedN;float reedNear(vec2 c){float d=distance(c,cameraPosition.xz);return step(d,uReedN*(.72+.28*fract(sin(dot(floor(c*3.),vec2(12.9898,78.233)))*43758.5)));}\n";
const REED_CUT = [0.22, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // 刈り取られた所の割合の目安（1・2月）
const reedU = {
  uT: { value: 0 },
  uFish: { value: new THREE.Vector3(0, 0, 0) }, // 根もとをフナが揺らす所 x, z・揺れの強さ（43v-reed-fish.js）
  uW: { value: new THREE.Vector2(1, 0) },
  uCutT: { value: 0 }, // 刈り取りの進み（0：刈っていない）
  uBurnOn: { value: 0 }, // 3月：ヨシ焼き（uBurn の円の内側が焼け跡）
  uBurn: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, // 火を付けた所 x, z・燃え広がった半径・火が燃えているか
  uGold: { value: 0 }, // 穂が光をとらえる強さ（秋・冬）
  tAlt: { value: null },
  uSunD: { value: new THREE.Vector3(0.5, 0.7, 0.3) },
  uNt: { value: 0 }, // 夜の度合いと地平の色（地形と同じ値。49-frame-sky-light.js）
  uHaze: { value: new THREE.Color(0x9fb4c8) },
  uReedN: { value: 0 }, // 形の株で描く距離（43e-reed-near.js が決める。0 なら板だけ）
};
// フナが根もとを抜けるときの、茎の細かい震え（狭い範囲だけ。揺れのない間は計算を飛ばす）
const FISH_SHAKE =
  "uniform vec3 uFish;vec2 fishShake(vec2 p,float t){if(uFish.z<=0.)return vec2(0.);return vec2(sin(t*26.+p.y*4.),cos(t*21.+p.x*4.))*uFish.z*smoothstep(4.,.6,distance(p,uFish.xy));}\n";
function reedMat(near) {
  const m = new THREE.MeshBasicMaterial({
    map: REED_TEX.summer,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    fog: true,
  });
  FIT_MATS.add(m); // 岸のヨシも、描かれる地面の高さに合わせる（頂点の計算が独自なので、下で fitY を足す → 16-terrain-2b-fit.js）
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNear = NEAR_U;
    sh.uniforms.uReedN = near ? reedU.uReedN : { value: 0 }; // 形の株に替わるのは、湖岸のヨシ原だけ
    sh.uniforms.uT = reedU.uT;
    sh.uniforms.uFish = reedU.uFish;
    sh.uniforms.uW = reedU.uW;
    sh.uniforms.uCutT = reedU.uCutT;
    sh.uniforms.uBurnOn = reedU.uBurnOn;
    sh.uniforms.uBurn = reedU.uBurn;
    sh.uniforms.uGold = reedU.uGold;
    sh.uniforms.uSunD = reedU.uSunD;
    Object.assign(sh.uniforms, LITE); // 山や家と同じ光（13b-lite.js）
    sh.uniforms.tAlt = reedU.tAlt;
    sh.uniforms.uNt = reedU.uNt;
    sh.uniforms.uHaze = reedU.uHaze;
    sh.uniforms.uRS = roofSnowU; // 雪の日：枯れ色が抜け、穂先と寝た葉に雪が載る
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + FIT_GLSL + REED_SWAP + "uniform float uT;uniform vec2 uW;varying vec2 vRW;varying float vRH;varying float vRY;varying float vGust;varying float vTp;")
      .replace(
        "#include <project_vertex>",
        // 風に波打つ：風が渡ると、明るい帯が波のように群落の上を風下へ走る（帯の所は大きくなびく）
        "vec2 cc_=(modelMatrix*instanceMatrix*vec4(normal.x,0.,normal.z,1.)).xz;float lf_=smoothstep(120.,210.,distance(cc_,cameraPosition.xz));transformed=mix(transformed,vec3(normal.x,0.,normal.z),reedNear(cc_));transformed.xz=normal.xz+(transformed.xz-normal.xz)*(normal.y<3.5?1.+.6*lf_:1.-lf_);" + // 遠くでは4枚を広げ、残りを畳む
          // 見下ろすときは、株のまとまりが粒に見えないよう、まとまりを少し広げ、穂先を奥と外へ寝かせる。穂が重なり合って、群落の面になる
          "vec2 cv_=cc_-cameraPosition.xz;float cd_=max(length(cv_),1.);vTp=smoothstep(.1,.5,(cameraPosition.y-2.)/cd_);transformed.xz+=normal.xz*.25*vTp;" +
          "vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);wp.xz+=(cv_/cd_*.65+normalize((modelMatrix*instanceMatrix*vec4(normal.x,0.,normal.z,0.)).xz+1e-4)*.3)*transformed.y*vTp;wp.y-=transformed.y*.22*vTp;wp.y+=fitY((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz);float hh=clamp(transformed.y/4.2,0.,1.);vec2 wd_=normalize(uW+1e-4);float gb=smoothstep(.45,1.,sin(dot(wp.xz,wd_)*.045-uT*1.25+sin(wp.x*.013+wp.z*.011)*2.));float sw=(.35+.65*sin(uT*1.6+wp.x*.35+wp.z*.27)+.3*sin(uT*.6+dot(wp.xz,wd_)*.08)+gb*1.4)*hh*hh;wp.xz+=uW*sw;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;vRW=wp.xz;vRH=hh;vRY=wp.y;vGust=gb*min(1.,length(uW)*2.5);",
      );
    // 刈り取り後のヨシ原・焼け跡：刈り残し（焼け残り）の立ったヨシの群れ、株の高さのむら、まばらな所と水の見える すき間
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uT;" + LITE_GLSL + FISH_SHAKE + "uniform float uCutT;uniform float uBurnOn;uniform vec4 uBurn[8];uniform float uGold;uniform vec3 uSunD;uniform sampler2D tAlt;uniform float uNt,uRS;uniform vec3 uHaze;varying vec2 vRW;varying float vRH;varying float vRY;varying float vGust;varying float vTp;float rh_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}float rn_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh_(i),rh_(i+vec2(1,0)),f.x),mix(rh_(i+vec2(0,1)),rh_(i+1.),f.x),f.y);}")
      .replace(
        "#include <map_fragment>",
        `// 板は幅が広く、角の点を動かすと株ごと揺れてしまうので、絵のほうを画素ごとに横へずらす（先ほど大きく）
vec2 fu_=vMapUv;float fs_=0.;if(uFish.z>0.){fs_=fishShake(vRW,uT).x*vRH;fu_.x+=fs_*.04;}
#define vMapUv fu_
#include <map_fragment>
vec2 mu_=dFdx(vMapUv)*vec2(1024.,512.),mv_=dFdy(vMapUv)*vec2(1024.,512.);float ml_=max(0.,.5*log2(max(max(dot(mu_,mu_),dot(mv_,mv_)),1e-4)));
// 絵がならされると、透明な所の黒が縁に混じって、株のまわりが黒くふちどられる。その分を割り戻す。茎がやせて消えないよう、濃さも補う
diffuseColor.rgb/=max(diffuseColor.a,.12);diffuseColor.a*=1.+.22*ml_;
diffuseColor.rgb*=1.+fs_*.45; // 震える茎に光がちらつく
{vec3 lv_=normalize(vec3(cameraPosition.x-vRW.x,0.,cameraPosition.z-vRW.y));diffuseColor.rgb*=lite(normalize(lv_*.6+vec3(0.,.25+.75*vRH,0.)),.45)*(1.18-.2*uGold)+lamp(vec3(vRW.x,vRY,vRW.y))*(.35+.65*vRH);} // 立った茎は横からの光も受け、穂先ほど空の光を受ける
float pn=rn_(vRW*.03)*.65+rn_(vRW*.11)*.35,bm=0.,emb=0.;
if(uBurnOn>0.)for(int i=0;i<8;i++){vec4 b=uBurn[i];if(b.z<=0.)continue;float d=length(vRW-b.xy)+(pn-.5)*7.;bm=max(bm,smoothstep(b.z+1.5,b.z-1.5,d));emb=max(emb,exp(-pow((d-b.z)/2.2,2.))*b.w);}
float keep=uBurnOn>0.?1.-bm:(uCutT>0.?smoothstep(uCutT-.04,uCutT+.04,pn):1.);
bool alt=uBurnOn>0.||uCutT>0.;
if(alt&&keep>.5){vec4 tA=texture2D(tAlt,vMapUv);diffuseColor=vec4(diffuse*tA.rgb,opacity*tA.a);}
float tu_=fract(vMapUv.x*4.); // 株の中の横の位置
if(!alt||keep>.5){float fr_=smoothstep(.006,.03,fwidth(vMapUv.x)),rs_=mix(rh_(vec2(floor(vMapUv.x*220.),floor(dot(vRW,vec2(.7,.9))))),rn_(vRW*2.3+17.),fr_),rt_=rh_(vec2(floor(vMapUv.x*88.),floor(dot(vRW,vec2(.31,-.47)))));diffuseColor.a*=smoothstep(0.,.05+.12*vTp+.1*fr_,vRH-(.04+.1*vTp+.16*fr_)*rs_)*step(vRH,1.-vTp*.55*rt_*rt_); // 水ぎわの縁を、茎ごとに（遠くでは株ごとに）不ぞいに。遠くで板の下端がまっすぐ並ぶと、階段のように切れて見える。見下ろすときは、穂先の高さも不ぞいに
 // 穂が光をとらえる：朝日・夕日を背にしたヨシ原の上の方（穂）が、金色に透けて光る。風の帯の所は少し明るい
 vec3 vd=normalize(vec3(vRW.x,vRY,vRW.y)-cameraPosition);vec3 sd_=normalize(uSunD);
 float bl=pow(max(dot(vd,sd_),0.),4.)*smoothstep(.5,.02,sd_.y)*smoothstep(-.06,.04,sd_.y),top=smoothstep(.5,.95,vRH);
 diffuseColor.rgb+=vec3(1.,.72,.36)*bl*top*uGold*.85+vec3(1.,.9,.7)*top*uGold*.04*smoothstep(0.,.3,sd_.y);
 diffuseColor.rgb*=(1.+vGust*.18*top)*(.7+.56*pn)*mix(vec3(1.09,.98,.84),vec3(.93,1.02,1.03),smoothstep(.3,.7,rn_(vRW*.021+7.)+(rh_(floor(vRW*.6))-.5)*.35))*mix(mix(vec3(.66,.69,.7),vec3(.86,.86,.83),vTp*.8),vec3(1.05,1.03,.98),smoothstep(.02,.75,vRH)); // 群落の中の、株の古さや密さによる淡い濃淡と、黄みがかった所・青みの残る所
 // 茎ごとの明るさの違い：上から見ても、ひと塊の布ではなく、細い茎と穂の集まりに見えるように
 float st_=rh_(vec2(floor(vMapUv.x*150.),floor(dot(vRW,vec2(.53,-.37)))));diffuseColor.rgb*=1.+(st_-.5)*(.22+.5*vTp);diffuseColor.rgb*=mix(vec3(1.),(.5+.36*smoothstep(.1,.85,vRH))*mix(vec3(1.),vec3(.96,.9,.86),uGold),vTp);
 if(uRS>0.){float sg_=dot(diffuseColor.rgb,vec3(.34,.5,.16));diffuseColor.rgb=mix(diffuseColor.rgb,sg_*vec3(1.08,.96,.8),uRS*.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.86,.89)*lite(vec3(0.,1.,0.),.3)*1.1,uRS*clamp(smoothstep(.5,.98,vRH+(st_-.5)*.25)*(.2+.5*vTp),0.,1.)*(.55+.7*rt_));}
}
else{float col=rh_(floor(vRW*2.3)+floor(vMapUv.x*144.));
  diffuseColor.a*=step(vRH,(.08+.16*col)*(.55+.9*pn));
  diffuseColor.a*=smoothstep(.3,.42,pn+col*.1);
  diffuseColor.rgb*=.8+.4*col;
  if(uBurnOn>0.)diffuseColor.rgb*=.32; // 焼け跡は黒く
  // 燃えている縁：焼け跡の株の根もとが赤く熾る
  diffuseColor.rgb+=vec3(1.,.38,.08)*emb*(.6+.4*sin(vRW.x*3.1+vRW.y*2.7))*1.4;}
if(alt)diffuseColor.a*=step(rh_(vec2(floor(vMapUv.x*192.),floor(vRW.x*.2+vRW.y*.2))),smoothstep(0.,.3,min(tu_,1.-tu_))*1.25);`,
      )
      // 夜：岸の山並みと同じく、遠いヨシ原ほど夜空の地平の色に沈める（真っ黒な角ばった塊が湖面に浮かないよう）。
      // 一色の布にならないよう、根もとは暗く穂先は明るく、群落の濃淡と茎ごとの違いを残す
      .replace(
        "#include <fog_fragment>",
        "#include <fog_fragment>\nif(uNt>0.){float dn_=length(cameraPosition.xz-vRW);float ns_=(.28+.72*smoothstep(.12,.95,vRH))*(.62+.76*rn_(vRW*.045))*(.72+.56*rh_(vec2(floor(vMapUv.x*110.),floor(dot(vRW,vec2(.31,.23))))));gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(uHaze*mix(ns_,.62,.45*smoothstep(500.,2500.,dn_)),1.)).rgb,uNt*(.3+.52*smoothstep(30.,700.,dn_)));}",
      );
  };
  return softEdge(m, 1.3, "ml_");
}
const reedGeo = reedGeom();
const reeds = new THREE.InstancedMesh(reedGeo, reedMat(true), reedPts.length * QUALITY.reedPer);
{
  const m = new THREE.Matrix4(),
    R = rnd(9);
  // ヨシ原の縁：まわりの株が少ない所（群落の端・沖側）ほど、まとまりを細く、少しだけ低くして、四角い塊の縁を崩す
  //（低くしすぎると、丸い茂みが水に浮いているように見える）
  const cell = (x, y) => Math.floor(x / 60) + "," + Math.floor(y / 60),
    cnt = new Map();
  for (const [x, y] of reedPts) cnt.set(cell(x, y), (cnt.get(cell(x, y)) || 0) + 1);
  const around = (x, y) => {
    let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += cnt.get(cell(x + a * 60, y + b * 60)) || 0;
    return n;
  };
  const ns = reedPts.map(([x, y]) => around(x, y)),
    med = [...ns].sort((a, b) => a - b)[ns.length >> 1] || 1;
  let i = 0;
  G.reedCells = new Map(); // 近くの形の株（43e-reed-near.js）が使う、まとまりの行列（作品の32単位の升ごと。x, z, 横の行列4つ, 高さの倍率）
  reedPts.forEach(([x, y], j) => {
    const e = Math.min(1, Math.max(0, (ns[j] / med - 0.2) / 0.7));
    for (let k = 0; k < QUALITY.reedPer; k++) {
      const s = (0.88 + R() * 0.3) * (0.85 + 0.3 * vnoise(x / 700, y / 700)) * (0.56 + 0.44 * e); // 背丈をそろえて、群落の帯に
      m.makeRotationY(R() * 3.14).premultiply(new THREE.Matrix4().makeScale(s, (s * (0.92 + R() * 0.16) * (0.74 + 0.26 * e)) / (0.56 + 0.44 * e), s));
      m.setPosition(x * S + (R() - 0.5) * 16, 0, y * S + (R() - 0.5) * 16);
      const q = m.elements,
        ck = Math.floor(q[12] / 32) * 65536 + Math.floor(q[14] / 32);
      if (!G.reedCells.has(ck)) G.reedCells.set(ck, []);
      G.reedCells.get(ck).push([q[12], q[14], q[0], q[8], q[2], q[10], q[5]]);
      reeds.setMatrixAt(i++, m);
    }
  });
  reeds.count = i;
}

// 内湖の水面（陸より少し上の静かな面）とまわりのヨシ
const INNER_Y = 0.63;
const innerMat = new THREE.MeshBasicMaterial({ color: 0x3f6152, side: THREE.DoubleSide });
G.innerMeshes = [];
for (const p of [...innerPolys, ...innerChan]) {
  const m = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * S, -y * S))), 4).rotateX(
      -Math.PI / 2,
    ),
    water.material,
  );
  m.frustumCulled = false;
  m.position.y = INNER_Y;
  scene.add(m);
  G.innerMeshes.push(m);
}
const innerReedPts = [];
{
  innerPolys.forEach((p, pi) => {
    const R = rndFor("innerReeds:" + INNER[pi][0]); // 内湖ごとの乱数
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i],
        b = p[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < L; s += 12) {
        const x = a[0] + ((b[0] - a[0]) * s) / L + (R() - 0.5) * 60,
          y = a[1] + ((b[1] - a[1]) * s) / L + (R() - 0.5) * 60;
        if (!innerChan.some((c) => inPoly(x, y, c))) innerReedPts.push([x, y]);
      }
    }
  });
}
const innerReeds = new THREE.InstancedMesh(reedGeo, reedMat(), innerReedPts.length * 2);
{
  const m = new THREE.Matrix4(),
    R = rnd(5);
  let i = 0;
  for (const [x, y] of innerReedPts)
    for (let k = 0; k < 2; k++) {
      const s = 0.75 + R() * 0.5;
      m.makeRotationY(R() * 3.14).premultiply(new THREE.Matrix4().makeScale(s, s, s));
      m.setPosition(x * S + (R() - 0.5) * 6, INNER_Y, y * S + (R() - 0.5) * 6);
      innerReeds.setMatrixAt(i++, m);
    }
  innerReeds.count = i;
}
scene.add(innerReeds);
// 遠景の線画とヨシ帯の判定にも加える
scene.add(reeds);
// 株の足もと：根もとの茂みと、その下の暗い水。上から見たとき、株と株のすき間に明るい水がのぞいて粒の集まりに見えないよう、
// にじんだ暗がりで群落をひと続きにする。低い目線では薄れる
const REED_BED_COL = { winter: 0x6b5126, autumn: 0x5b4c28, summer: 0x1f3413, spring: 0x33401c, cut: 0x4a3c22, burnt: 0x17130f };
const reedBed = (() => {
  const L = reedPts.filter(([x, y]) => inLake(x, y)),
    m = new THREE.MeshBasicMaterial({ color: REED_BED_COL.summer, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LITE, { uRS: roofSnowU });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vBu;varying float vBa;")
      .replace(
        "#include <project_vertex>",
        `vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);vBu=position.xz;vec3 tb_=cameraPosition-wp.xyz;float bd_=length(tb_);
vBa=smoothstep(.02,.22,tb_.y/max(length(tb_.xz),1.));vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
vec4 bz_=projectionMatrix*viewMatrix*vec4(wp.xyz+tb_/bd_*min(3.,bd_*.3),1.);gl_Position.z=bz_.z/bz_.w*gl_Position.w; // 小さな波に隠れないよう、奥行きだけ少し手前に`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRS;varying vec2 vBu;varying float vBa;" + LITE_GLSL)
      .replace("#include <map_fragment>", "float br_=length(vBu);if(br_>1.)discard;diffuseColor.a=.5*vBa*pow(1.-br_*br_,1.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.45,.5),uRS*.6)*lite(vec3(0.,1.,0.),.3);");
  };
  const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, L.length),
    M = new THREE.Matrix4();
  L.forEach(([x, y], i) => I.setMatrixAt(i, M.makeScale(12, 1, 12).setPosition(x * S, 0.15, y * S)));
  I.userData.chunkSize = 1600;
  I.userData.noRefl = true;
  I.renderOrder = 1;
  scene.add(I);
  return I;
})();
reeds.userData.chunkSize = 1600; // ヨシ原の中で、遠い所だけ板を減らせるよう、細かい区画に分ける
// 区画ごとに、板の数を選ぶ（近いほうの端が210より遠ければ4枚。reedMat の lf_ で、残りの板が畳み終わる距離）。映り込み（refl）ではどこも4枚
let reedN0 = 0;
G.reedLod = (refl) => {
  // 近くの株（43e-reed-near.js）は水に映さないので、映り込みでは、近くも板のヨシを残す（足もとに何も映らないと、水の上に置いたように硬く見える）
  if (refl) (reedN0 = reedU.uReedN.value), (reedU.uReedN.value = 0);
  else reedU.uReedN.value = reedN0;
  for (const p of [reeds, innerReeds, ...(G.reedExtra || [])])
    for (const c of p.children.length ? p.children : [p]) {
      if (!c.boundingSphere) c.computeBoundingSphere();
      const w = chunkCenter(c),
        d = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) - c.boundingSphere.radius;
      // 先の4枚（6頂点×4）だけ。映り込みでは、離れれば2枚（波でにじんで見分けられない）。形そのものは替えない（区画ごとに高さ合わせの値 aGdy を持つ）
      c.geometry.setDrawRange(0, refl ? (d > 100 ? 12 : 24) : d > 210 ? 24 : Infinity);
    }
};
