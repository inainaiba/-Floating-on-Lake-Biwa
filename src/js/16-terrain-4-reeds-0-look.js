// ヨシの見た目：株の絵・板の形・材質（風・刈り取り・ヨシ焼き・雪）。生える場所と置き方は 16-terrain-4-reeds-1-beds.js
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
      early: { stem: [122, 128, 78], leaf: [124, 134, 78], plume: [134, 106, 100], h: 1 }, // 初秋：葉はまだ緑、出たばかりの穂は紫がかった茶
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
// 季節の絵は、使う月になってから描く（開くときに全部は描かない）。ほかの月の絵は、開いた後の手のすいたときに用意しておく（LATE）
const REED_TEX = {};
for (const k of ["summer", "spring", "early", "autumn", "winter", "cut", "burnt"]) {
  let tx = null;
  Object.defineProperty(REED_TEX, k, { get: () => tx || (tx = reedTex(k)) });
  LATE.push(() => void REED_TEX[k]);
}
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
  "early",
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
// 曇りや雨の日のヨシの色（板と近くの株で同じ）：空ぜんたいの光が茎の間へ回って奥まで明るくなり、日の色が抜けて、藁の黄色は灰みを帯びる（uBack は晴れで1、曇りで0）
// 群落のむら（刈り取り・焼け跡の形にも使う）。足もとの暗がり（reedBed）と共通
const REED_RN = "float rh_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}float rn_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh_(i),rh_(i+vec2(1,0)),f.x),mix(rh_(i+vec2(0,1)),rh_(i+1.),f.x),f.y);}";
const REED_SKY = "uniform float uBack;vec3 reedSky(vec3 c){float g_=clamp((c.g/max(c.r,1e-3)-1.)*4.,0.,1.);return mix(dot(c,vec3(.3,.59,.11))*vec3(1.07,1.,.86),c,mix(.68+.2*g_,1.,uBack))*mix(1.48+.1*g_-.55*g_*smoothstep(.2,.42,dot(c,vec3(.3,.59,.11))),1.,uBack);}\n";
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
  uBack: { value: 1 }, // 朝日・夕日が透ける強さ（曇りや雨の日は0）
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
    map: REED_TEX[REED_MONTH[clock().month]],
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
    sh.uniforms.uBack = reedU.uBack;
    sh.uniforms.uSunD = reedU.uSunD;
    Object.assign(sh.uniforms, LITE); // 山や家と同じ光（13b-lite.js）
    sh.uniforms.tAlt = reedU.tAlt;
    sh.uniforms.uNt = reedU.uNt;
    sh.uniforms.uHaze = reedU.uHaze;
    sh.uniforms.uRS = roofSnowU; // 雪の日：枯れ色が抜け、穂先と寝た葉に雪が載る
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + FIT_GLSL + REED_SWAP + LITE_GLSL + REED_RN + "uniform vec3 uSunD;uniform float uT;uniform vec2 uW;varying vec2 vRW;varying float vRH;varying float vRY;varying float vGust;varying float vTp;varying vec3 vLi,vLm,vNz;")
      .replace(
        "#include <project_vertex>",
        // 風に波打つ：風が渡ると、明るい帯が波のように群落の上を風下へ走る（帯の所は大きくなびく）
        "vec2 cc_=(modelMatrix*instanceMatrix*vec4(normal.x,0.,normal.z,1.)).xz;float lf_=smoothstep(120.,210.,distance(cc_,cameraPosition.xz));transformed=mix(transformed,vec3(normal.x,0.,normal.z),reedNear(cc_));transformed.xz=normal.xz+(transformed.xz-normal.xz)*(normal.y<3.5?1.+.6*lf_:1.-lf_);" + // 遠くでは4枚を広げ、残りを畳む
          // 見下ろすときは、株のまとまりが粒に見えないよう、まとまりを少し広げ、穂先を奥と外へ寝かせる。穂が重なり合って、群落の面になる
          "vec2 cv_=cc_-cameraPosition.xz;float cd_=max(length(cv_),1.);vTp=smoothstep(.1,.5,(cameraPosition.y-2.)/cd_);transformed.xz+=normal.xz*.25*vTp;" +
          "vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);wp.xz+=(cv_/cd_*.65+normalize((modelMatrix*instanceMatrix*vec4(normal.x,0.,normal.z,0.)).xz+1e-4)*.3)*transformed.y*vTp;wp.y-=transformed.y*.22*vTp;wp.y+=fitY((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz);float hh=clamp(transformed.y/4.2,0.,1.);vec2 wd_=normalize(uW+1e-4);float gb=smoothstep(.45,1.,sin(dot(wp.xz,wd_)*.045-uT*1.25+sin(wp.x*.013+wp.z*.011)*2.));float sw=(.35+.65*sin(uT*1.6+wp.x*.35+wp.z*.27)+.3*sin(uT*.6+dot(wp.xz,wd_)*.08)+gb*1.4)*hh*hh;wp.xz+=uW*sw;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;vRW=wp.xz;vRH=hh;vRY=wp.y;vGust=gb*min(1.,length(uW)*2.5);" +
          // 光・灯り・群落の大きなむらは、板の中ではなめらかに変わるので、頂点で計算しておく（重なり合う板の画素ごとに計算すると重い）
          "vec3 lv_=normalize(vec3(cameraPosition.x-wp.x,0.,cameraPosition.z-wp.z));vLi=lite(normalize(lv_*.6+vec3(0.,.25+.75*hh,0.)),.45);vLm=lamp(wp.xyz)*(.35+.65*hh);" +
          "vec3 sd_=normalize(uSunD);vNz=vec3(rn_(wp.xz*.03)*.65+rn_(wp.xz*.11)*.35,rn_(wp.xz*.021+7.),pow(max(dot(normalize(wp.xyz-cameraPosition),sd_),0.),4.)*smoothstep(.5,.02,sd_.y)*smoothstep(-.06,.04,sd_.y));",
      );
    // 刈り取り後のヨシ原・焼け跡：刈り残し（焼け残り）の立ったヨシの群れ、株の高さのむら、まばらな所と水の見える すき間
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uT;" + LITE_GLSL + FISH_SHAKE + "uniform float uCutT;uniform float uBurnOn;uniform vec4 uBurn[8];uniform float uGold;" + REED_SKY + "uniform vec3 uSunD;uniform sampler2D tAlt;uniform float uNt,uRS;uniform vec3 uHaze;varying vec2 vRW;varying float vRH;varying float vRY;varying float vGust;varying float vTp;varying vec3 vLi,vLm,vNz;" + REED_RN)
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
float fr_=smoothstep(.006,.03,fwidth(vMapUv.x)),pn=vNz.x,bm=0.,emb=0.;
if(uBurnOn>0.)for(int i=0;i<8;i++){vec4 b=uBurn[i];if(b.z<=0.)continue;float d=length(vRW-b.xy)+(pn-.5)*7.;bm=max(bm,smoothstep(b.z+1.5,b.z-1.5,d));emb=max(emb,exp(-pow((d-b.z)/2.2,2.))*b.w);}
float keep=uBurnOn>0.?1.-bm:(uCutT>0.?smoothstep(uCutT-.04,uCutT+.04,pn):1.);
bool alt=uBurnOn>0.||uCutT>0.,al_=alt&&keep>.5;
if(al_){vec4 tA=texture2D(tAlt,vMapUv);diffuseColor=vec4(diffuse*tA.rgb,opacity*tA.a);}
if(diffuseColor.a>.05){ // 絵の抜けている画素（板の半分あまり）は、ここから先の計算をしない（濃さは、この先では増えない）
if(!al_)diffuseColor.rgb=reedSky(diffuseColor.rgb)*vLi*(1.18-.2*uGold)+diffuseColor.rgb*vLm; // 立った茎は横からの光も受け、穂先ほど空の光を受ける
float tu_=fract(vMapUv.x*4.); // 株の中の横の位置
if(!alt||keep>.5){float rs_=mix(rh_(vec2(floor(vMapUv.x*220.),floor(dot(vRW,vec2(.7,.9))))),rn_(vRW*2.3+17.),fr_),rt_=rh_(vec2(floor(vMapUv.x*88.),floor(dot(vRW,vec2(.31,-.47)))));diffuseColor.a*=smoothstep(0.,.05+.12*vTp+.1*fr_,vRH-(.04+.1*vTp+.16*fr_)*rs_)*step(vRH,1.-vTp*.55*rt_*rt_);
 diffuseColor.a*=mix(mix(smoothstep(.38,.5,rh_(vec2(floor(vMapUv.x*260.),floor(dot(vRW,vec2(.7,.9)))))),.3,fr_),1.,smoothstep(0.,.24+.14*rs_,vRH)); // 根もとは茎だけになり、すき間から水や奥の暗がりがのぞく
 // 水ぎわの縁を、茎ごとに（遠くでは株ごとに）不ぞいに。遠くで板の下端がまっすぐ並ぶと、階段のように切れて見える。見下ろすときは、穂先の高さも不ぞいに
 // 穂が光をとらえる：朝日・夕日を背にしたヨシ原の上の方（穂）が、金色に透けて光る。風の帯の所は少し明るい
 float sy_=normalize(uSunD).y,bl=vNz.z,top=smoothstep(.5,.95,vRH);
 diffuseColor.rgb+=vec3(1.,.72,.36)*bl*top*uGold*uBack*.85+vec3(1.,.9,.7)*top*uGold*uBack*.04*smoothstep(0.,.3,sy_);
 diffuseColor.rgb*=(1.+vGust*.18*top)*(.7+.56*pn)*mix(vec3(1.06,.99,.88),vec3(.93,1.01,1.04),smoothstep(.3,.7,vNz.y+(rh_(floor(vRW*.6))-.5)*.35))*mix(mix(vec3(.86,.9,.92),vec3(.62,.62,.6),vTp*.8),vec3(1.05,1.03,.98),smoothstep(.02,.75,vRH)); // 群落の中の、株の古さや密さによる淡い濃淡と、黄みがかった所・青みの残る所
 // 茎ごとの明るさの違い：上から見ても、ひと塊の布ではなく、細い茎と穂の集まりに見えるように
 float st_=rh_(vec2(floor(vMapUv.x*150.),floor(dot(vRW,vec2(.53,-.37)))));diffuseColor.rgb*=1.+(st_-.5)*(.22+.5*vTp);diffuseColor.rgb*=mix(vec3(1.),(.5+.36*smoothstep(.1,.85,vRH))*mix(vec3(1.),vec3(.95,.94,.95),uGold),vTp);
 if(uRS>0.){float sg_=dot(diffuseColor.rgb,vec3(.34,.5,.16));diffuseColor.rgb=mix(diffuseColor.rgb,sg_*vec3(1.08,.96,.8),uRS*.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.86,.89)*lite(vec3(0.,1.,0.),.3)*1.1,uRS*clamp(smoothstep(.5,.98,vRH+(st_-.5)*.25)*(.2+.5*vTp),0.,1.)*(.55+.7*rt_));}
}
else{float col=rh_(floor(vRW*2.3)+floor(vMapUv.x*144.));
  diffuseColor.a*=step(vRH,(.08+.16*col)*(.55+.9*pn));
  diffuseColor.a*=smoothstep(.3,.42,pn+col*.1);
  // 刈り株：板の下のほうは絵が詰まっていて暗い板に見えるので、茎ごとにすき間を空け、切り口の淡いわら色に
  diffuseColor.a*=mix(smoothstep(.45,.6,rh_(vec2(floor(vMapUv.x*300.),floor(dot(vRW,vec2(.7,.9)))))),.24,smoothstep(.2,1.,fr_));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.325,.2)*lite(vec3(0.,1.,0.),.35),.75)*(.6+.55*col)*(.55+smoothstep(0.,.14,vRH)*.6);
  if(uBurnOn>0.)diffuseColor.rgb*=.32; // 焼け跡は黒く
  // 燃えている縁：焼け跡の株の根もとが赤く熾る
  diffuseColor.rgb+=vec3(1.,.38,.08)*emb*(.6+.4*sin(vRW.x*3.1+vRW.y*2.7))*1.4;}
if(alt)diffuseColor.a*=step(rh_(vec2(floor(vMapUv.x*192.),floor(vRW.x*.2+vRW.y*.2))),smoothstep(0.,.3,min(tu_,1.-tu_))*1.25);
}`,
      )
      // 夜：岸の山並みと同じく、遠いヨシ原ほど夜空の地平の色に沈める（真っ黒な角ばった塊が湖面に浮かないよう）。
      // 一色の布にならないよう、根もとは暗く穂先は明るく、群落の濃淡と茎ごとの違いを残す
      .replace(
        "#include <fog_fragment>",
        "#include <fog_fragment>\nif(uNt>0.){float dn_=length(cameraPosition.xz-vRW);float ns_=(.28+.72*smoothstep(.12,.95,vRH))*(.62+.76*rn_(vRW*.045))*(.72+.56*rh_(vec2(floor(vMapUv.x*110.),floor(dot(vRW,vec2(.31,.23))))));gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(uHaze*mix(ns_,.62,.45*smoothstep(500.,2500.,dn_)),1.)).rgb,uNt*(.17+.4*smoothstep(30.,1100.,dn_)));}",
      );
  };
  return softEdge(m, 1.3, "ml_");
}
