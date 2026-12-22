// 水深テクスチャ（浅い所の色に使う）
const dtex = new Uint8Array(GW * GH * 4);
for (let i = 0; i < GW * GH; i++) {
  const v = Math.min(255, depthG[i] * 6);
  dtex[i * 4] = v;
  dtex[i * 4 + 3] = 255;
}
const depthTex = new THREE.DataTexture(dtex, GW, GH);
depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter;
depthTex.needsUpdate = true;

// ゲルストナー波（JSとシェーダで同じ式）
const NW = 8,
  waves = Array.from({ length: NW }, () => ({ dx: 1, dz: 0, k: 0.1, w: 1, A: 0.2, Qs: 0.5 }));
function setWaves(W) {
  const base = Math.atan2(W.y, W.x),
    amp = (RM ? 0.4 : 1) * Math.min(1.4, (0.06 + W.s * W.s * 0.012) * (W.wave || 1));
  const spec = [
    [0, 34, 1],
    [0.42, 23, 0.7],
    [-0.37, 17, 0.55],
    [0.9, 12, 0.38],
    [-0.8, 9, 0.3],
    [0.2, 6.5, 0.22],
    [-1.3, 4.6, 0.16],
    [1.5, 3.2, 0.11],
  ];
  spec.forEach(([da, L, f], i) => {
    const a = base + da,
      k = (2 * Math.PI) / L;
    Object.assign(waves[i], {
      dx: Math.cos(a),
      dz: Math.sin(a),
      k,
      w: Math.sqrt(9.8 * k),
      A: ((amp * f * L) / 34) * 0.8,
      Qs: 0.38,
    });
  });
}
function waveH(x, z, t) {
  // 描かれる水面（下の頂点の計算）とそろえる：向きのゆらぎ・高さのむら・カメラから遠いほど平らになる分も同じに
  //（そろえないと、遠くの舟が平らに描かれた水面から浮いて、跳ねて見えた）
  const dc = Math.hypot(camera.position.x - x, camera.position.z - z),
    att = 1 - Math.min(1, Math.max(0, (dc - 120) / 380)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (dc - 120) / 380)));
  if (att <= 0) return 0;
  let h = 0;
  for (let i = 0; i < 3; i++) {
    const v = waves[i],
      ra = 0.28 * Math.sin(x * 0.0017 + i * 1.7) * Math.sin(z * 0.0013 + i * 2.3),
      dx = Math.cos(ra) * v.dx + Math.sin(ra) * v.dz, // シェーダの mat2 と同じ回し方
      dz = -Math.sin(ra) * v.dx + Math.cos(ra) * v.dz,
      A = v.A * (0.62 + 0.38 * Math.sin((x * 0.0021 + z * 0.0016) * (1 + i * 0.7) + i * 2) * Math.sin((-x * 0.0014 + z * 0.0023) * (1 + i * 0.4) + i));
    h += A * Math.sin(v.k * (dx * x + dz * z) - v.w * t + Math.sin((x * 0.013 + z * 0.017) * (1 + i)) * 2);
  }
  return h * att;
} // 水面のシェーダと同じ式（長い3波）
function waveTop(x, z, t, r) {
  let m = -1e9;
  for (const [a, b] of [
    [0, 0],
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ])
    m = Math.max(m, waveH(x + a, z + b, t));
  return m;
}

const waterU = {
  uT: { value: 0 },
  uW: { value: Array.from({ length: NW }, () => new THREE.Vector4()) },
  uA: { value: Array.from({ length: NW }, () => new THREE.Vector2()) },
  uSky: { value: new THREE.Color() },
  uDeep: { value: new THREE.Color(PALETTE.waterDeep) },
  uShal: { value: new THREE.Color(PALETTE.waterShallow) },
  uSun: { value: new THREE.Vector3() },
  uSunC: { value: new THREE.Color() },
  uDepth: { value: depthTex },
  ...NZ_U,
  uReedC: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, // ヨシ原の近さ（43e-reed-near.js が作る。水が澄んで見える）
  uBox: {
    value: new THREE.Vector4(minX * S, minY * S, (maxX - minX) * S + CELL * S, (maxY - minY) * S + CELL * S),
  },
  uFogC: { value: new THREE.Color() },
  uFog: { value: new THREE.Vector2(800, 5000) },
  uFoam: { value: 0 },
  uT2: { value: 0 },
  uHouse: { value: new THREE.Vector3(0, 0, 8) },
  uHV: { value: new THREE.Vector3(1, 0, 0) }, // 建物の進む向き x, z と速さ（0〜1）。八の字の航跡に使う
  uHW: { value: new THREE.Vector4(0, 0, 8, 0) }, // 漂う水上建築（カメラに近い1つ）：位置 x, z・大きさ・航跡の強さ（44c-halls-*.js）
  uHD: { value: new THREE.Vector2(1, 0) }, // その進む向き
  uWd: { value: new THREE.Vector2(1, 0) },
  uRefl: { value: null },
  uRfS: { value: new THREE.Vector4(1, 1, 1, 1) }, // 映り込みの画像のうち、使っている範囲（52-frame-render.js の fitRT）
  uTM: { value: new THREE.Matrix4() },
  uWy: { value: 0 },
  uRfT: { value: new THREE.Vector2() }, // 前のコマの映り込みを使い回すコマで、岸や山までの見立ての距離（描きたてのコマは 0）と、描いてから視点の動いた距離
  uCalm: { value: 1 },
  uSD: { value: 0 },
  uMist: { value: 0 },
  uGap: { value: 0 },
  uLowSun: { value: 0 },
  uMp2: { value: 0.5 },
  uCSh: { value: 1 },
  uCl: { value: 0 },
  uMoonD: { value: new THREE.Vector3(0, 1, 0) },
  uMnt: { value: 0 }, // 夜の暗さ（日が沈んでから 0→1）：月の照り返し・灯りの映り込み・星や茜の照り返しなど、夜の水面の判定に使う（uSun は影のために高さを 0.05 より下げないので、夜の判定には使えない）
  uLead: { value: 0 },
  uBr: { value: new THREE.Vector4(0, 0, 0, 0) }, // びわ湖の深呼吸：始まる所 x, z・始まってからの秒・強さ（43w-lake-breath.js）
  uTr: { value: Array.from({ length: 40 }, () => new THREE.Vector4(0, 0, 99, 0)) },
  uTrB: { value: new THREE.Vector3() }, // 残っている航跡の輪をすべて囲む円（中心 x, z・半径。0 は輪なし）。この外の画素は、輪の計算をしない
  uRA: { value: new Float32Array(60) }, // 短い波15本の決まった値（waterRipples が毎コマ入れる）
  uHL: { value: new THREE.Vector4() },
  uHLc: { value: new THREE.Vector3() },
  uHR: { value: new THREE.Vector3(30, 0, 10) }, // 建物の細い骨の数・向き・大きさ（骨の影が、水の上の灯りに淡い筋を引く）
  uFW: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
  uFWc: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  uMouth: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
  uRainR: { value: 0 },
  uMurk: { value: 0 },
};
// 短い波15本の、画素ごとに変わらない値を先に計算する（水面のプログラムでは、画面の1点ごとに同じ計算を15回くり返していた）。
// 波長ごとに水の波の速さ（重力と表面張力）で進み、風が強いほど高く、向きのばらつきは風の向きを中心に狭い。はじめの3本は、ごく近くだけの細かいさざ波
function waterRipples() {
  const A = waterU.uRA.value,
    wa = Math.atan2(waterU.uWd.value.y, waterU.uWd.value.x),
    ws = 0.35 + 0.65 * (1 - waterU.uCalm.value),
    fr = (v) => v - Math.floor(v);
  for (let j = 0; j < 15; j++) {
    const f = j - 3,
      L = 0.35 * Math.pow(1.28, f),
      k = 6.2832 / L,
      off = (fr(Math.sin(f * 12.9898) * 43758.5) - 0.5) * 2.2 * (0.5 + 0.5 * fr(Math.sin(f * 7.13) * 91.3));
    A[j * 4] = Math.cos(wa + off) * k;
    A[j * 4 + 1] = Math.sin(wa + off) * k;
    A[j * 4 + 2] = Math.sqrt(9.8 * k + (0.074 / 1000) * k * k * k * 30) * 0.6;
    A[j * 4 + 3] = 0.0045 * L * ws * Math.pow(Math.cos(off) * 0.5 + 0.5, 2);
  }
}
// 残っている航跡の輪（uTr）をすべて囲む円
function trailBound() {
  let x = 0,
    y = 0,
    n = 0,
    r = 0;
  for (const v of waterU.uTr.value) if (v.z <= 14 && v.w > 0) (x += v.x), (y += v.y), n++;
  if (n) for (const v of waterU.uTr.value) if (v.z <= 14 && v.w > 0) r = Math.max(r, Math.hypot(v.x - x / n, v.y - y / n) + v.z * 1.6 + 0.5 + 3 * (1.2 + v.z * 0.35));
  waterU.uTrB.value.set(n ? x / n : 0, n ? y / n : 0, r);
}
/* 水面の描画（フラグメント）：処理の順に区切った部品。上から順に一つの main の中でつながる。
   どの部品も前の部品で作った値（V, dc, N, body, skyR, foam, c など）を使うので、順番は入れ替えない。 */
const BREATH_SPEED = 900; // 深呼吸の光が広がる速さ（作品の単位／秒）
const W_FS_HEAD = `uniform vec3 uSky,uDeep,uShal,uSun,uSunC,uFogC;
uniform sampler2D uDepth;
uniform sampler2D uReedC;
uniform vec4 uBox;
uniform vec2 uFog;
uniform float uMurk;
uniform float uFoam;
uniform vec4 uMouth[16];
uniform vec4 uFW[8];
uniform vec3 uFWc[8];
uniform vec4 uHL;
uniform vec3 uHLc,uHR;
uniform float uRainR;
uniform float uT2;
uniform vec3 uHouse;
uniform vec3 uHV;
uniform vec4 uHW;uniform vec2 uHD;
float WKE; // 八の字の航跡の波頭の明るさ（下の合成で使う）
uniform vec2 uWd;
uniform sampler2D uRefl;
uniform vec4 uRfS;
uniform float uCalm;
uniform float uSD;
uniform float uMist;uniform float uGap;uniform float uLowSun;
uniform float uMp2;
uniform vec4 uBr;
uniform float uCSh;uniform float uCl,uLead;uniform vec3 uMoonD;uniform float uMnt;
${GLSL_NOISE}
vec4 rfT(vec2 u){return texture2D(uRefl,min(u*uRfS.xy,uRfS.zw));}
// 浅瀬の光の網目（波が湖底に集める光）：雑音の等しい高さの線を2枚重ね、ゆっくりゆがめる。細く、所々で途切れる（0〜1）
float netL(vec2 p){
vec2 q=p+(vec2(nzN(p*.7+uT2*.16),nzN(p*.7+vec2(7.3,2.1)-uT2*.13))-.5)*1.5;
float a=max(1.-abs(nzN(q+uT2*.12)-.5)*2.8,0.),b=max(1.-abs(nzN(q*1.7+vec2(3.7,9.2)-uT2*.15)-.5)*2.8,0.);
return (a*a*a*a*.62+b*b*b*b*.38)*(.3+.95*nzN(p*.13+3.));}
// きらめきの粒：水面の升ごとに1粒。粒の場所・またたく時刻は乱数（tNz）で決め、画面で1〜2点の丸いにじみとして描く（升の形は見えない）。
// 升の大きさは、画面でいつも8〜16点ほどになるように選び、2段を混ぜて切り替える（近くで大きな四角に、遠くでちらつきにならないよう）。dn：光る粒の割合 0〜1
float spk(vec2 p,float dn){
vec2 jx=dFdx(p),jy=dFdy(p);float dt=jx.x*jy.y-jx.y*jy.x;dt=abs(dt)<1e-7?1e-7:dt;
float L=log2(max(sqrt(abs(dt))*7.,.05)),l=floor(L),s=0.;
for(int i=0;i<2;i++){float cs=exp2(l+float(i));vec2 q=p/cs,id=floor(q);vec4 h=textureLod(tNz,(id+.5+float(i)*37.)*.00390625,0.);
vec2 d=(q-id-.25-.5*h.xy)*cs,o=vec2(d.x*jy.y-d.y*jy.x,d.y*jx.x-d.x*jx.y)/dt;
s+=(i==0?1.-L+l:L-l)*exp(-dot(o,o)*1.5)*smoothstep(1.-dn,1.2-dn,fract(h.z*5.3+h.w*9.7))*pow(.5+.5*sin(uT2*(1.4+2.6*h.w)+h.z*43.),4.);}
return s;}
uniform mat4 uTM;
uniform float uWy;
uniform vec2 uRfT;
uniform vec4 uTr[40];
uniform vec3 uTrB;
uniform vec4 uRA[15];
uniform float uT;
uniform vec4 uW[${NW}];
uniform vec2 uA[${NW}];
varying vec3 vP;
varying vec3 vP0;
// 八の字の航跡：中心 c、進む向き dv、幅 W0、強さ st。約20°で開く斜めの波（縁）と内側の横波。形は置かず、水面の計算だけで描く
void wake(vec2 c,vec2 dv,float W0,float st,inout vec2 g){if(st<.01)return;vec2 pv=vec2(-dv.y,dv.x),rel=vP.xz-c;float s_=-dot(rel,dv),l_=dot(rel,pv);
 if(s_<=0.)return;float al=abs(l_),edge=s_*.354+W0*.45,k_=6.2832/(W0*.8),
  fade=exp(-s_/(W0*14.))*smoothstep(0.,W0*.8,s_)*st;
  if(fade<.002)return;
  float ed=exp(-pow((al-edge)/(W0*.4+s_*.05),2.)),ins=smoothstep(edge,edge*.55,al)*smoothstep(0.,W0*.3,al+W0*.3);
  float phd=k_*(s_*.94+al*.34)-uT2*3.,pht=k_*1.15*s_-uT2*2.4;
  g+=normalize(-dv*.94+pv*sign(l_)*.34)*sin(phd)*.45*fade*ed+(-dv)*sin(pht)*.15*fade*ins;
  WKE+=fade*(ed*smoothstep(.3,1.,sin(phd))+ins*.35*smoothstep(.5,1.,sin(pht)));} // 波頭がうっすら光る`;
// 波の法線：うねり・小波・航跡のさざなみ
const W_FS_NORMAL = `vec3 V=normalize(cameraPosition-vP);
float dc=length(cameraPosition-vP);
vec3 n=vec3(0.,1.,0.);
for(int i=0;
i<${NW};
i++){vec2 d=uW[i].xy;
float k=uW[i].z,w=uW[i].w,A=uA[i].x;
float L=6.2832/k;
float fd=clamp(1.-dc/(L*18.),0.,1.)*1.4;
float f=k*dot(d,vP0.xz)-w*uT+sin(dot(vP0.xz,vec2(.013,.017))*(1.+float(i)))*2.;
n.x-=d.x*k*A*cos(f)*fd;
n.z-=d.y*k*A*cos(f)*fd;
}
vec2 rp=vP0.xz;
// 画面の1点にあたる水面の広さ（遠くほど広い）。それより細かい波は、ちらつくので消す
float fwR=length(fwidth(rp));
float t2=uT2;
vec2 g=vec2(0.);
float fa=1.;
vec2 pp=rp*1.1;
for(int o=0;
o<5;
o++){float fo=smoothstep(160.+float(o)*-20.,4.,dc*(1.+float(o)*.4))*(1.-smoothstep(.15,.45,fwR*1.1*pow(2.,float(o))));
if(fo<=0.)break; // ここより細かい波は、遠くてどれも見えない
vec2 q=pp-uWd*t2*(.35+float(o)*.12)+vec2(sin(pp.y*.7+t2*.21),cos(pp.x*.6-t2*.17))*.35;
vec2 i=floor(q),f=fract(q);
vec2 u=f*f*(3.-2.*f);
 float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c2=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d2=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);
 vec2 du=6.*f*(1.-f);
g+=fa*vec2((b-a)*(1.-u.y)+(d2-c2)*u.y,(c2-a)*(1.-u.x)+(d2-b)*u.x)*du*.09*fo;
pp=mat2(1.6,1.2,-1.2,1.6)*pp+vec2(1.7,9.2);
fa*=.55;
}
// 風の向きのまわりに広がる短い波。向き・速さ・高さ（uRA）は画素ごとに変わらないので、先に計算してある（waterRipples）
{float L=.35/pow(1.28,3.);
for(int j=0;j<15;j++){if(dc<L*60.&&fwR<L*.45){vec4 w_=uRA[j]; // 遠くて見えない細かい波はとばす
 g+=w_.xy*w_.w*cos(dot(w_.xy,rp)-w_.z*t2+(float(j)-3.)*1.7)*smoothstep(L*60.,L*6.,dc)*(1.-smoothstep(.15,.45,fwR/L));}
 L*=1.28;}}
g+=vec2(cos(dot(rp,vec2(.05,.03))+t2*.6+sin(rp.y*.021)*3.),cos(dot(rp,vec2(-.02,.06))+t2*.5+sin(rp.x*.017)*3.))*.01;
vec2 mg=vec2(sin(rp.x*3.1+t2*1.9+sin(rp.y*2.3)),sin(rp.y*2.9+t2*1.7+sin(rp.x*2.1)))*.018*smoothstep(25.,2.,dc)*(1.-smoothstep(.15,.45,fwR*.5));
g+=mg;
float wf=0.;
if(uTrB.z>0.&&length(vP0.xz-uTrB.xy)<uTrB.z)for(int i=0;
i<40;
i++){vec4 tr=uTr[i];
if(tr.z>14.)continue;
vec2 d=vP0.xz-tr.xy;
float dd=length(d),r=tr.z*1.6+.5;
float env=exp(-pow((dd-r)/(1.2+tr.z*.35),2.))*exp(-tr.z*.22)*tr.w;
  float ph=(dd-r)*2.4;
g+=d/(dd+1e-3)*cos(ph)*env*.55;
wf+=exp(-dd*dd/(.5+tr.z*.9))*exp(-tr.z*.28)*tr.w*.55;
}
// 八の字の航跡：建物が進むと、後ろに約20°の角度で開く斜めの波（縁）と、その内側の横波が残る。形は置かず、水面の計算だけで描く
WKE=0.;wake(uHouse.xy,uHV.xy,max(uHouse.z,2.),uHV.z*(1.-smoothstep(.2,.5,fwR/(max(uHouse.z,2.)*.8))),g);
if(uHW.w>.01)wake(uHW.xy,uHD,uHW.z,uHW.w*(1.-smoothstep(.2,.5,fwR/(uHW.z*.8))),g); // 漂う水上建築の航跡（うっすら）
 float bk=.55+.9*nzN(vP0.xz*.004)*.5+.45*sin(vP0.x*.0031+sin(vP0.z*.0023)*2.)*.5;
g*=bk;
vec3 N=normalize(n*vec3(1.-uCalm*.5,1.,1.-uCalm*.5)+vec3(-g.x,0.,-g.y)*(1.+uFoam)*(1.-uCalm*.45)*(1.-.6*uMnt));
N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(150.,900.,dc)*.85));
// 風紋の境目：微風の日、鏡のような凪の面と波立つ面がくっきり分かれる
{vec2 wd=normalize(uWd+1e-4);vec2 q=vP0.xz*.0011-wd*uT2*.01;float fld=sin(q.x*2.3+sin(q.y*1.7)*1.8)*sin(q.y*2.1+sin(q.x*1.3)*1.5)+.25*sin(q.x*7.1+q.y*5.3);
float lt=smoothstep(.15,.45,uCalm)*smoothstep(1.,.75,uCalm);float gz=smoothstep(.02,.06,fld)*lt;N=normalize(mix(N,vec3(0.,1.,0.),gz*.8));}
// 映り込みの強さ（フレネル）：真下を見ると水の中の色、低い角度ほど空と山を強く映す。細かい波で明滅しないよう、なだらかにした面の向きで求める
float fr=.02+.98*pow(1.-max(dot(normalize(mix(N,vec3(0.,1.,0.),.45)),V),0.),5.);
vec2 uv=(vP.xz-uBox.xy)/uBox.zw;
float dep=texture2D(uDepth,uv).r*255./6.;
float sh=exp(-dep/3.);`;
// 水の色の重なり
const W_FS_COLOR = `// ── 水の色の重なり（上から順に塗り重ねる）──
// ① 沖と浅い水の基本色（PALETTE.waterDeep / waterShallow）　② 風の筋で暗く
// ③ 浅瀬：湖底が透ける（lakeBedSand/Light）　④ 浅瀬と沖の間の青緑（shoalTeal）　⑤ 浅瀬の光の網目
// ⑥ 深い所の青（waterOffshore）　⑦ 河口の濁り（riverSilt）
vec3 body=mix(uDeep,uShal,sh*.8);
// 湖面の色のまだら：場所ごとに青寄り・緑寄りに分かれる
{float pt=nzF4(vP0.xz*.0007+vec2(uT2*.002,0.));body*=mix(vec3(.93,1.05,.98),vec3(1.03,.98,1.05),smoothstep(.3,.7,pt));}
// 冬の曇りの日は、灰色がかった重い青
body=mix(body,body*vec3(.7,.76,.82)+vec3(.04,.045,.05),uLead*.9);
// 風の通り道：さざ波の立った暗い帯が風下へ流れる（静かな日ほど目立つ）
float cpw;{vec2 wd=normalize(uWd+1e-4);vec2 q=vP0.xz*.0016-wd*uT2*.014;cpw=smoothstep(.45,.85,(sin(q.x*3.1+sin(q.y*2.3)*1.4)*sin(q.y*2.7+sin(q.x*1.9)*1.3))*.5+.5)*(.35+.65*uCalm);body*=1.-cpw*.16;}
{vec2 wd=normalize(uWd+1e-4),wp=vec2(dot(vP0.xz,wd),dot(vP0.xz,vec2(-wd.y,wd.x)));
float ws=(1.-uCalm)*smoothstep(.45,.75,nzF4(vec2(wp.x*.006-uT2*.05,wp.y*.03)))*smoothstep(.2,.8,sin(wp.y*.045+sin(wp.x*.004)*3.)*.5+.5);
body*=1.-ws*.22;
}float net_=0.;{float sb=smoothstep(4.,.4,dep);
vec3 bed=mix(${v3(PALETTE.lakeBedSand)},${v3(PALETTE.lakeBedLight)},nzN(vP0.xz*.08)*.6);
body=mix(body,bed,sb*.5);
{float nl=smoothstep(130.,10.,dc)*clamp(uSun.y*3.,0.,1.);
if(nl>.01)net_=netL(vP0.xz*1.5)*nl;
body+=vec3(.09,.1,.07)*net_*sb;
}body=mix(body,${v3(PALETTE.shoalTeal)},smoothstep(12.,3.,dep)*(1.-sb)*.42);
}body=mix(body,${v3(PALETTE.waterOffshore)},smoothstep(10.,60.,dep)*.68);
if(uMurk>0.){float tb=0.;
for(int i=0;
i<16;
i++){vec2 d=vP.xz-uMouth[i].xy;
tb+=uMouth[i].w*exp(-dot(d,d)/(uMouth[i].z*uMouth[i].z));
}body=mix(body,${v3(PALETTE.riverSilt)},clamp(tb,0.,.85));}
// ヨシ原のそばの水：ヨシが水をきれいにするので、わずかに澄んで、明るい青緑に（言葉ではなく見た目で）
{float rc=texture2D(uReedC,uv).r;body=mix(body,body*vec3(.94,1.04,1.06)+vec3(.0,.02,.025),rc*.55);}`;
// 反射：空・太陽・月
const W_FS_REFLECT = `// ── 反射：空の色・太陽のきらめき・月の照り返し ──
vec3 R=reflect(-V,N);
float rs=max(dot(R,uSun),0.);
float mr=max(dot(R,uMoonD),0.)*step(.0,uMoonD.y);/* 月の映り込み（月が地平より上のときだけ） */
/* 日が低いとき、きらめきは太陽の真下へのびる細い道に集まる（手前ほど少し広がる） */
float az_=dot(normalize(-V.xz+vec2(1e-5)),normalize(uSun.xz+vec2(1e-5)));
float path_=mix(1.,smoothstep(mix(.988,.955,smoothstep(.03,.35,V.y)),.999,az_)*1.25,smoothstep(.35,.03,uSun.y));
float hi_=mix(1.,.25,smoothstep(30.,150.,cameraPosition.y)); // 高い所から見下ろすと、湖一面の白い粒になるので減らす
float mb_=.25+.75*(1.-abs(uMp2-.5)*2.); // 月の明るさ（満ち欠け）
float gk_=spk(vP0.xz,mix(clamp((pow(rs,9.)*.4+pow(rs,40.)*.5)*path_,0.,.9),pow(mr,40.)*.5,uMnt));
float msp=mb_*(pow(mr,300.)*1.4+gk_*.5)*uMnt;
float sp=gk_*3.4*hi_*smoothstep(3200.,300.,dc)+pow(rs,900.)*2.*smoothstep(500.,30.,dc)*(.6+.8*nzN(vP0.xz*2.+uT2*1.3))+pow(rs,60.)*.6*smoothstep(.35,0.,uSun.y)+pow(rs,60.)*.22+pow(rs,8.)*.05;
/* 太陽のきらめきは、日が沈んだら消す（uSun は影のために高さを 0.05 より下げないので、夜も地平の下の太陽の方角へ光っていた）。月の照り返しは残す */
sp=sp*(1.-uMnt)+msp;
vec3 skyR=mix(uSky*1.12,uSky*.78,pow(clamp(R.y,0.,1.),.5))+vec3(1.,.6,.35)*exp(-max(R.y,0.)*12.)*uMnt*.3+vec3(.8,.85,1.)*step(.996,fract(sin(dot(floor(R.xz/(R.y+.25)*300.),vec2(12.9,78.2)))*43758.5))*uMnt*smoothstep(.05,.25,R.y)*.6+vec3(.02,.03,.05)*uMnt;
float lowR=smoothstep(.09,.0,R.y);
skyR+=vec3(.25,.16,.06)*lowR*uMnt*.25*(.5+.5*sin(vP.x*.9+sin(vP.z*.3)*3.));
skyR*=1.+.1*(nzF4((vP.xz+R.xz*200.)*.01)-.5)*(1.-lowR);`;
// 建物のまわり
const W_FS_HOUSE = `// ── 建物のまわり：喫水の陰、波の斜面の陰影、建物の影、水際の泡 ──
float ub=length(vP.xz-uHouse.xy);
vec2 hso=uHouse.xy-normalize(uSun.xz+1e-4)*uHouse.z*.9/max(uSun.y,.25)*.6;
// 建物の影：日が低いほど長く伸びる（家から影の先までの線分への距離）
vec2 hsE=uHouse.xy-normalize(uSun.xz+1e-4)*uHouse.z*.55/max(uSun.y,${glf(LOOK.longShadowMinSun)});
float hs;{vec2 ab=hsE-uHouse.xy;float tt=clamp(dot(vP.xz-uHouse.xy,ab)/max(dot(ab,ab),1e-3),0.,1.);hs=smoothstep(uHouse.z*.8,uHouse.z*.3,length(vP.xz-uHouse.xy-ab*tt))*(1.-tt*.5);}
// 喫水の陰 × 波の斜面の陰影 × 建物の影 を一度に掛ける
// 建物のすぐ下の暗がり：床下に光が届かず、水が暗く、空も映らない
{float cont=smoothstep(uHouse.z*1.05,uHouse.z*.55,ub);body*=1.-.3*cont;skyR*=1.-.35*cont;}
body*=(1.-.38*smoothstep(uHouse.z*1.15,uHouse.z*.3,ub))*(.9+.22*clamp(dot(N,normalize(vec3(uSun.x,1.2,uSun.z))),0.,1.))*(1.-hs*.28*clamp(uSun.y*3.,0.,1.));
// 浅瀬では建物の影が湖底に落ち、水深の分だけ日の向こうへずれる
{float shal=smoothstep(5.,.3,dep);vec2 bo=hso-normalize(uSun.xz+1e-4)*dep*1.8/max(uSun.y,.3);float bsh=smoothstep(uHouse.z*1.1,uHouse.z*.35,length(vP.xz-bo));body*=1.-bsh*.38*shal*clamp(uSun.y*3.,0.,1.);}
if(uLowSun>0.){float msh=0.;vec2 sdir=normalize(uSun.xz+1e-4);float stp=55.*(1.+6.*(1.-clamp(uSun.y*4.,0.,1.)));for(int k=1;k<=10;k++){vec2 q=(vP.xz+sdir*float(k)*stp-uBox.xy)/uBox.zw;float d2=texture2D(uDepth,q).r;msh=max(msh,step(d2,.002)*(1.-float(k)/11.));}body*=1.-msh*.5*uLowSun;skyR*=1.-msh*.35*uLowSun;}
{float gp=smoothstep(.6,.72,.5+.5*sin((vP.x-uT2*5.)*.0024+sin(vP.z*.0019)*2.3)*sin((vP.z+uT2*2.5)*.0021+sin(vP.x*.0017)*1.9));body*=1.+gp*.85*uGap;skyR*=1.+gp*.55*uGap;}
float wlf=exp(-pow((ub-uHouse.z*.92)/(.6+uHouse.z*.05),2.))*smoothstep(.34,.7,nzN(vP0.xz*.42+vec2(uT2*.05,uT2*.031)))*(.1+1.*smoothstep(.36,.78,nzF4(vP0.xz*5.2+vec2(uT2*.34,-uT2*.27))))*min(1.,.05+1.1*smoothstep(.62,.1,uCalm)+.35*uHV.z);/* 建物の足もとの泡：ゆっくり形の変わる泡のまとまり。並びは不ぞろいに。なぎではほとんど消え、風が立つか、進むと現れる */
skyR=mix(skyR,vec3(.18,.26,.2),lowR*.65);
skyR*=1.-cpw*.3;
// 水面に映る雲：凪の日ほどはっきり
{vec2 cp=R.xz/(max(R.y,0.)+.08)*1.4+vec2(uT2*.004,uT2*.002);cp+=vec2(nzF4(cp*.35+1.3),nzF4(cp*.35+7.1))*1.1-.55;float clr=smoothstep(.5-uCl*.3,1.,nzF4(cp))*smoothstep(0.,.12,R.y);vec3 cc_=mix(mix(vec3(1.),uSky*1.3,.3),uSunC*1.15+vec3(.08,.05,.1),smoothstep(.35,.02,uSun.y))*(.35+.65*clamp(uSun.y*3.+.25,0.,1.));skyR=mix(skyR,cc_,clr*mix(${glf(LOOK.cloudReflect[0])},${glf(LOOK.cloudReflect[1])},uCalm));}`;
// 泡と波紋
const W_FS_FOAM = `// ── 泡：白波・岸の波打ち際・雨の波紋・遠くの白波 ──
float wfoam=smoothstep(.12,.8,wf)*(.3+1.1*smoothstep(.3,.75,nzF4(vP0.xz*3.4+vec2(uT2*.2,uT2*.13))));
// 強い風の白波：波頭の白い塊は切れ切れにし（fb_）、風下へ細く伸びる泡の筋（fs_）を足す。ぼけた大きな白い塊が水面に貼った雲のように見えないよう
float fs_=0.,fb_=1.;{vec2 wd=normalize(uWd+1e-4);vec2 wq=vec2(dot(vP0.xz,wd),dot(vP0.xz,vec2(-wd.y,wd.x)));float wy=wq.y+1.7*sin(wq.x*.043+wq.y*.02)+.8*sin(wq.x*.117+1.3+wq.y*.05);/* 列は、波の式でなめらかに曲げる（模様の格子で曲げると、筋が角ばって折れる） */
float bn_=nzN(vec2(wq.x*.034-uT2*.06,wy*.14)+5.),fd_=smoothstep(110.,20.,dc);bn_=smoothstep(.42,1.,bn_);bn_*=bn_*1.5;/* 縁のやわらかい、短い筋（幅のそろった長い帯だと、わだちに見える）。fd_：泡の粒が見える近さ */
fs_=bn_*mix(.2,smoothstep(.5,.95,nzN(vec2(wq.x*.42-uT2*.4,wy*2.3))*.5+nzN(vec2(wq.x*1.3-uT2*.9,wy*6.1)+3.)*.5)*1.15,fd_)*smoothstep(700.,60.,dc);/* 近くでは風下へ伸びた細い泡の粒、遠くでは淡い筋 */
fb_=.35+.65*smoothstep(.45,.8,nzN(vec2(wq.x*.05,wq.y*.5)+2.));}
float foam=wfoam*.55+uFoam*(smoothstep(.12,.3,1.-N.y)*.8+smoothstep(.06,.12,1.-N.y)*.25)*fb_*.6+uFoam*fs_*.22;
float swn=sin(dot(vP0.xz,vec2(.6,.8))*.9-uT*1.4+sin(vP0.x*.21)*2.)*.5+.5;
float fn=.5+.5*sin(vP0.x*.9+sin(vP0.z*.7)*2.+uT*.7);
float shoreF=(.35+1.6*smoothstep(.0,.25,texture2D(uDepth,uv-normalize(uWd+1e-4)*25./uBox.zw).r*255./6.-dep)*(1.-uCalm))*smoothstep(.15,0.,dep)*smoothstep(.75,1.,swn)*(.4+.6*fn)*.7*(.35+uFoam*.6)*smoothstep(700.,30.,dc);
foam+=shoreF+smoothstep(.22,.04,dep)*smoothstep(.0,.04,dep)*.12*(.6+.4*sin(uT2*1.2+vP0.x*.4));
foam+=(1.-uCalm)*smoothstep(.3,1.,1.-uCalm)*step(.985,fract(sin(dot(floor(vec2(dot(vP0.xz,uWd)*.05-uT2*.08,dot(vP0.xz,vec2(-uWd.y,uWd.x))*.012)/*区画OK：区画の中を柔らかい楕円にする*/),vec2(4.3,9.1)))*733.))*smoothstep(.5,.15,length(fract(vec2(dot(vP0.xz,uWd)*.05-uT2*.08,dot(vP0.xz,vec2(-uWd.y,uWd.x))*.012))-.5))*smoothstep(250.,1200.,dc)*smoothstep(6000.,2500.,dc)*.7;
// 水際の浅い所：境目が直線にならないよう、ゆらぎを足してなだらかに
float depS=max(0.,dep+(nzF4(vP0.xz*.025+1.7)-.5)*.4);
body=mix(body,vec3(.48,.56,.42),smoothstep(.8,0.,depS)*.3);
{vec2 sq=vP0.xz*1.6,si=floor(sq);
float sn=fract(sin(dot(si,vec2(7.1,3.9)))*91.),sd2=length(fract(sq)-.5);
float sandy=smoothstep(.4,.6,nzF4(vP0.xz*.0012+3.7));
vec3 stone=mix(mix(vec3(.55,.48,.36),vec3(.38,.36,.4),sn)*(1.-smoothstep(.3,.5,sd2)*.4),mix(vec3(.78,.72,.6),vec3(.84,.79,.68),sn),sandy);
body=mix(body,stone,smoothstep(.75,0.,depS)*.45);
}body*=1.-.12*smoothstep(.9,.1,depS);
body+=vec3(.05,.06,.04)*smoothstep(.4,0.,dep)*net_;
float rr=0.;
// 雨の波紋：小さく、まばらに、場所も間合いも不揃いに。広がりながら細く薄れて消える（遠くでは見分けられないので消す）
if(uRainR>0.){for(int k=0;
k<3;
k++){vec2 q=vP.xz*(2.6+float(k)*1.37)+float(k)*7.3,ci=floor(q),cf=fract(q)-.5;
float h=fract(sin(dot(ci,vec2(12.9,78.2)))*43758.5),ph=fract(uT2*(.55+h*.9)+h*7.);
vec2 o=vec2(fract(h*13.)-.5,fract(h*29.)-.5)*.5;
float r=length(cf-o),rad=ph*(.22+fract(h*5.3)*.16),w=.018+ph*.02;
rr+=smoothstep(w,.0,abs(r-rad))*pow(1.-ph,2.)*step(.72,h);
}rr*=uRainR*.38*smoothstep(90.,5.,length(cameraPosition-vP))*(1.-smoothstep(.15,.45,length(fwidth(vP.xz))*3.));
}foam+=wlf*.32;
foam+=rr;`;
// 明るさ
const W_FS_LIGHT = `// ── 明るさ：時刻、空の映り込み、浅瀬の濡れた石、遠くで空と溶ける ──
body*=.55+.6*clamp(uSun.y*2.+.1,0.,1.);
body+=uSky*.14;
float sss=pow(max(dot(V,-uSun+N*.5),0.),3.)*max(vP.y,0.)*.25;
body+=vec3(.1,.18,.12)*sss;
float graz=pow(1.-max(V.y,0.),3.);
N=normalize(mix(N,vec3(0.,1.,0.),graz*.3*smoothstep(60.,400.,dc)));
body=mix(body,body*vec3(.75,.85,.95),graz*.5);
// 深い所を真下に見下ろすと、水の奥へ光が抜けて わずかに暗く青緑に（舟べりから覗く湖の深さ）
body*=mix(vec3(1.),vec3(.8,.88,.88),smoothstep(.2,.8,V.y)*smoothstep(2.,8.,dep));
// 湖の水は鮮やかな水色ではなく、緑がかった灰色の青：全体をわずかに鎮め、浅い所ほど落ち着かせる（プールのように見えないよう）
{float shq=exp(-dep/4.);body=mix(body,vec3(dot(body,vec3(.3,.59,.11)))*vec3(.92,1.04,.98),.15+.3*shq);body*=.92-.24*shq;}
// びわ湖の深呼吸：いちばん深い所から、水の奥の淡い光がゆっくり広がって満ち、また引いていく
float brL=0.;if(uBr.w>0.){float q=uBr.z-distance(vP.xz,uBr.xy)/${glf(BREATH_SPEED)};brL=smoothstep(0.,15.,q)*(1.-smoothstep(19.,44.,q))*uBr.w*(.55+.45*smoothstep(2.,30.,dep))*(.75+.5*nzF4(vP.xz*.004+vec2(uT2*.02,0.)));body+=vec3(.035,.105,.12)*brL;}`;
// 山や建物の映り込み
const W_FS_MIRROR = `// ── 山や建物の映り込み（静かな日ほど鮮明に）──
vec3 rP=vec3(vP.x,uWy,vP.z);
// 前のコマの絵を使い回すコマで、視点が回り込んで動いたとき：水面で跳ね返った先にある物の場所を見立てて（自分の建物なら建物まで、
// ほかは岸や山まで）、前の絵の中のその場所を読む。水面の点のまま読むと、遠くの山の映り込みが1コマおきに小さく揺れる
if(uRfT.x>0.){vec3 rv=normalize(vec3(rP.x-cameraPosition.x,cameraPosition.y-uWy,rP.z-cameraPosition.z));float rh=max(length(rv.xz),1e-4);
 vec2 rd=rv.xz/rh,ho=uHouse.xy-rP.xz;float ha=dot(ho,rd);
 // 建物から背景へは、なめらかにつなぐ（段で切り替えると、建物の映り込みの縁が欠けたり、切れ端が横に出たりする）
 float hk=ha>0.?max(smoothstep(uHouse.z*1.3,uHouse.z*1.3+uRfT.y*2.,length(ho-rd*ha)),smoothstep(uHouse.z*3.,uHouse.z*4.,ha*rv.y/rh)):1.;
 rP+=rv/mix(rh/max(ha,.1),1./uRfT.x,hk);}
vec4 tp=uTM*vec4(rP,1.);
vec2 ruv=tp.xy/tp.w+N.xz*vec2(.04,.08)*(1.3-uCalm*.95)*(.35+.65*smoothstep(1400.,40.,dc)); // 凪ではくっきり、波があるとゆがむ
// 画素ごとに取る位置を少しずらして、映り込みの切り抜きの縁（ヨシ・木・町並み）の階段をにじませる（黒い四角の塊に見えたため）
ruv+=(vec2(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5),fract(sin(dot(gl_FragCoord.xy,vec2(39.35,11.13)))*24634.6))-.5)*vec2(.007,.005)*mix(.4,1.,smoothstep(30.,300.,dc));
vec4 rf=vec4(0.);
for(int k=-3;
k<=3;
k++)for(int j=-1;
j<=1;
j++)rf+=rfT(ruv+vec2(float(j)*.003,float(k)*.0018*(1.+(1.-uCalm)*.9))*max(1.-uCalm*.85,.5*uMnt)*mix(.35,1.,smoothstep(15.,140.,dc))); // 凪では鏡（夜は少し縦ににじむ）、波があると縦に伸びてにじむ
rf/=21.;
// 夜の灯りの映り込み：明るい灯りほど水面に縦長の筋になって揺れる
{float nt=uMnt;if(nt>.01){vec3 sk=vec3(0.),sa=vec3(0.);for(int k=-12;k<=12;k++){float fk=float(k);vec4 s=rfT(ruv+vec2(sin(fk*1.7+uT2*1.6)*.0026*(1.-uCalm*.55),fk*.0075));vec3 v=(s.rgb/max(s.a,.001))*s.a*(1.-abs(fk)/13.);sk=max(sk,v);sa+=v;}
// 灯りの筋：長く、やわらかく（いちばん明るい所と、ならした明るさを混ぜる）
sk=mix(sk,sa/9.,.35);rf.rgb+=max(sk-.33,0.)*1.3*nt*rf.a;}}
float fogR=1.-smoothstep(uFog.x*.5,uFog.y*.55,dc);
float lr=dot(rf.rgb/max(rf.a,.001),vec3(.3,.59,.11)),lfg=dot(uFogC,vec3(.3,.59,.11));
float keep=max(smoothstep(lfg-.03,lfg-.18,lr),smoothstep(lfg+.04,lfg+.25,lr));
// 夜は、空より暗い映り込み（木並み・町並みの影）を少し淡く。明るい空の映り込みに、切り抜きの形が黒くくっきり浮かないよう
keep*=1.-.4*uMnt*smoothstep(.0,-.08,lr-dot(skyR,vec3(.3,.59,.11)));
skyR=mix(skyR,mix(rf.rgb/max(rf.a,.001),uFogC,1.-fogR),smoothstep(.0,.6,rf.a)*.9*fogR*keep*(.55+.45*smoothstep(25.,350.,dc)));
for(int i=0;
i<8;
i++){if(uFW[i].w<.01)continue;
vec3 Lf=normalize(uFW[i].xyz-vP);
float dd=max(dot(R,Lf),0.);
skyR+=uFWc[i]*uFW[i].w*(pow(dd,180.)*1.6+pow(dd,30.)*.25);
}`;
// 合成と仕上げ
const W_FS_FINISH = `// ── 合成：水の色と反射を混ぜ、灯り・花火・霧・遠景の霞を重ねる ──
 vec3 c=mix(body,skyR*mix(vec3(.9,.95,1.),vec3(1.05),graz),min(1.,fr*(1.05-uRainR*.3)+.03))+uSunC*sp+foam+uSunC*.04*pow(max(dot(-V,uSun),0.),2.)*(1.-uMnt);
c+=vec3(.012,.04,.047)*brL;
float ws_=smoothstep(.6,1.,sin(dot(vP0.xz,vec2(.011,.017))+sin(vP0.x*.004)*3.)*.5+.5)*.04*(1.-smoothstep(300.,1500.,dc));
c+=ws_;
// 夜の湖面：月のない夜も、空の明るさをうっすら映す
c+=vec3(.02,.03,.055)*uMnt*(.4+.6*pow(1.-max(V.y,0.),2.));
// 写真のような落ち着いた湖の色：鮮やかすぎる青緑を少し鎮める
c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,.97,1.06),${glf(LOOK.waterCalmGrade)});
// 灰色の空の日は、水も鉛色に（空だけ灰色で水が晴れの日の青のままにならないよう）
c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,1.,1.045),uLead*${glf(LOOK.leadWater)});
// 真昼の水面に流れる細かな光の網目：湖底の見える浅瀬ではっきり、深い所ではごく淡く（深い所まで強いとプールのように見える）
c+=uSunC*net_*.035*smoothstep(.45,.8,uSun.y)*(.4+.6*uCalm)*(.12+.88*smoothstep(6.,1.,dep));
c*=.97+.06*sin(vP.x*.002+sin(vP.z*.0017)*2.);
float csh=smoothstep(.35,.8,.5+.5*sin((vP.x+uT2*2.6)*.0045+sin(vP.z*.0031)*2.)*sin((vP.z+uT2*1.3)*.0038+sin(vP.x*.0027)*1.7));
c*=1.-csh*${glf(LOOK.cloudShadowWater)}*clamp(uSun.y*3.,0.,1.)*uCSh;
if(uHL.w>.001){vec2 dh=vP.xz-uHL.xz;
float dl=length(dh);
vec3 Lh=normalize(uHL.xyz-vP);
float sh=max(dot(reflect(-V,N),Lh),0.);
// 骨の影の筋：灯りからまっすぐ外へ。波で揺らぎ、離れるほど広がって淡くなる
float rb_=.5+.5*cos((atan(dh.y,dh.x)+uHR.y+(N.x-N.z)*.25)*uHR.x),rs_=1.-.24*smoothstep(.3,1.,rb_)*smoothstep(uHR.z*.4,uHR.z*.75,dl)*exp(-dl*dl/330.),lg_=(exp(-dl*dl/110.)*.55+exp(-dl*dl/480.)*.25)*rs_+exp(-dl*dl/1700.)*.045;
c=mix(c,c*vec3(1.05,.82,.55),min(1.,lg_*uHL.w*2.2)); // 灯りの下では、夜の水の青みが引いて、灯りの色に染まる
c+=uHLc*vec3(1.1,.92,.7)*uHL.w*(lg_*${glf(LOOK.lanternWater)}+exp(-dl/9.)*.08+pow(sh,90.)*1.2*smoothstep(400.,20.,dl));
}c=mix(c,c*vec3(.42,.56,.56)+vec3(.0,.02,.025),uSD);
c=mix(c,mix(uFogC,vec3(1.),.45)*1.05,uMist*smoothstep(30.,700.,dc)*.5);
c=mix(c,uFogC*1.02,smoothstep(1500.,6500.,dc)*(.25+.45*uCalm));
float fd=length(cameraPosition-vP);
c=mix(c,uFogC,smoothstep(uFog.x*.6,uFog.y,fd));
c=mix(c,c*1.05+.03,clamp(WKE,0.,1.)*.6*(1.-uMnt*.7));
gl_FragColor=vec4(c,1.);`;
// 水面の網目：波で上下するのはカメラから500までなので（下の att）、まん中（±約1000。カメラは建築から最大420離れる）だけを
// これまでと同じ細かさ・同じ位置の網目にし、その外の平らな所は外へ行くほど粗くする。見た目は同じで、三角形は約5分の1
function waterGeom() {
  const q = 5000 / QUALITY.waterGrid,
    K = Math.ceil(1000 / q),
    xs = [];
  for (let k = -K; k <= K; k++) xs.push(k * q);
  for (let x = K * q, st = q; x < 2500 - 1e-6; ) {
    st *= 1.4;
    x = 2500 - (x + st) < st * 0.5 ? 2500 : x + st;
    xs.push(x);
    xs.unshift(-x);
  }
  const n = xs.length,
    pos = new Float32Array(n * n * 3),
    idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let o = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) (pos[o++] = xs[i]), (pos[o++] = 0), (pos[o++] = xs[j]);
  o = 0;
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = i + n * j,
        b = i + n * (j + 1),
        c = i + 1 + n * (j + 1),
        d = i + 1 + n * j;
      (idx[o++] = a), (idx[o++] = b), (idx[o++] = d), (idx[o++] = b), (idx[o++] = c), (idx[o++] = d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const water = new THREE.Mesh(
  waterGeom(),
  new THREE.ShaderMaterial({
    uniforms: waterU,
    vertexShader: `uniform float uT;
uniform vec4 uW[${NW}];
uniform vec2 uA[${NW}];
varying vec3 vP;
varying vec3 vP0;
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;
vec3 q=p;
float dc=length(cameraPosition.xz-p.xz);
for(int i=0;
i<3;
i++){float fi=float(i);float ra=.28*sin(p.x*.0017+fi*1.7)*sin(p.z*.0013+fi*2.3);vec2 d=mat2(cos(ra),-sin(ra),sin(ra),cos(ra))*uW[i].xy;
float k=uW[i].z,w=uW[i].w,A=uA[i].x*(.62+.38*sin(dot(p.xz,vec2(.0021,.0016))*(1.+fi*.7)+fi*2.)*sin(dot(p.xz,vec2(-.0014,.0023))*(1.+fi*.4)+fi)),Qs=uA[i].y/(k*A*3.+1e-4);
float f=k*dot(d,p.xz)-w*uT+sin(dot(p.xz,vec2(.013,.017))*(1.+float(i)))*2.;
float att=1.-smoothstep(120.,500.,dc);
q.x+=Qs*A*d.x*cos(f)*att;
q.z+=Qs*A*d.y*cos(f)*att;
q.y+=A*sin(f)*att;
}
vP=q;
vP0=p;
gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`,
    fragmentShader: `${W_FS_HEAD}
void main(){
${W_FS_NORMAL}
${W_FS_COLOR}
${W_FS_REFLECT}
${W_FS_HOUSE}
${W_FS_FOAM}
${W_FS_LIGHT}
${W_FS_MIRROR}
${W_FS_FINISH}
}`,
  }),
);
water.frustumCulled = false;
scene.add(water);
