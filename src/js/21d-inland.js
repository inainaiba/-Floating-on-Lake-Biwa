/* ---------- 内陸の家並み ----------
   岸の帯より奥の家（20-villages-layout.js の INLAND。約8万7千軒）と、画質の上限で作り込まない岸の帯の家（townRest）を、
   1軒あたり三角形9枚の軽い形で描く。
   ・壁はカメラの側の2面だけ・屋根は2面・妻は1枚。カメラが回り込むと、形を裏返して見える側の面に使い回す（頂点の計算の中で）
   ・1軒の値は20バイト（位置・向き・幅・奥行き・順番）。色・階数・屋根の高さは位置から決める
   ・1km×4 の区画ごとに1回で描き、画面の外の区画は描かない。遠くなるほど軒数を減らし、残る家は少し大きくして家並みの濃さを保つ
     （QUALITY.inland。減らす家は区画の並びの後ろから。1軒ずつ縮んで消えるので、入れ替わりは見えない）
   ・山腹の家は、色を落とし、梢の形に下を抜いて、木立に半分隠れて見せる（奥行きの値の3分の1ごとに、傾きの段を入れてある）
   ・夜は窓が灯る。家のまわりの庭や路地の色は、平地の絵に塗る（23b-land-picture.js） ---------- */
// 陸の建物のかすみ（内陸の家と、寺社 21e-temples.js）。山肌と同じ考えで：近くは青く、谷の霧は空の色。遠い家ほど、まわりの景色に溶ける
// （白や青の粒に見えないよう）。wp：置いた所の座標、td：カメラからの水平の距離、vHc・vHz：かすみの色と濃さ
const LAND_HAZE = `vHc=mix(uAirN,uHaze,.35+.3*smoothstep(800.,3000.,td))*mix(lite(vec3(0.,1.,0.),0.)+uLT,vec3(1.),uNt*.3);
vHz=(1.-exp(-td/${glf(LOOK.hazeDist)}))*(.55+.45*smoothstep(5.,160.,wp.y))*${glf(LOOK.hazeAmount)};vHz=1.-(1.-vHz)*(1.-(1.-smoothstep(8.,90.,wp.y))*smoothstep(40.,350.,td)*(.06+.16*uMist));vHz=vHz*.8+(1.-vHz*.8)*.5*smoothstep(700.,3600.,td);
`;
G.inland = noRnd(() => {
  const P = [],
    F = [],
    face = (nx, ny, nz, ...v) => {
      for (const q of v.length === 3 ? v : [v[0], v[1], v[2], v[0], v[2], v[3]]) P.push(...q), F.push(nx, ny, nz);
    };
  // y：0〜1 壁・1〜2 屋根。x が棟の向き。カメラのある側を +x・+z とした、見える面だけ
  face(0, 0, 1, [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]);
  face(1, 0, 0, [0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5]);
  face(1, 0, 0, [0.5, 1, 0.5], [0.5, 1, -0.5], [0.5, 2, 0]);
  face(0, 1, 1, [-0.54, 1, 0.58], [0.54, 1, 0.58], [0.54, 2, 0], [-0.54, 2, 0]);
  face(0, 1, -1, [0.54, 1, -0.58], [-0.54, 1, -0.58], [-0.54, 2, 0], [0.54, 2, 0]);
  const base = new THREE.BufferGeometry();
  base.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  base.setAttribute("aN", new THREE.Float32BufferAttribute(F, 3));
  const uniforms = { ...LITE, ...TREE_U, uHaze: reedU.uHaze, uNt: reedU.uNt, uMist: MIST_U, uRS: roofSnowU, uFar: { value: new THREE.Vector2(...QUALITY.inland) }, uOn: { value: 0 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) };
  const mat = fitShader(
    new THREE.ShaderMaterial({
      uniforms,
      fog: true,
      side: THREE.DoubleSide, // 裏返した形は、面の巻きも裏返る
      vertexShader: `${FIT_GLSL}${LITE_GLSL}uniform float fogNear;${FOG_LOW}attribute vec3 aN,aP;attribute vec4 aQ;uniform float uRS,uMist,uLT,uNt;uniform vec3 uHaze,uAirN;uniform vec2 uFar,uCS;
varying vec3 vC,vW,vHc;varying vec2 vU,vTr;varying float vHz,vL,fogDepth_;
float hs(float k){return fract(sin(dot(floor(aP.xz*4.),vec2(12.9898,78.233))+k)*43758.5453);}
void main(){
vec2 tc=cameraPosition.xz-aP.xz;float td=length(tc),a=aQ.x*6.28319,c=cos(a),s=sin(a);
float lim=uFar.x+(1.-aQ.w)*(uFar.y-uFar.x),k=(1.-smoothstep(lim*.9,lim,td))*(1.+.45*smoothstep(uFar.x,uFar.y,td));
vec2 lc=vec2(tc.x*c+tc.y*s,-tc.x*s+tc.y*c),sg=vec2(lc.x<0.?-1.:1.,lc.y<0.?-1.:1.);
float two=step(.5,hs(1.)),h=2.9+2.5*two+hs(2.)*.7,w=aQ.y*40.,hill=floor(aQ.z*3.)*.5,d=(aQ.z*3.-hill*2.)*13.3333,rh=d*(.2+.1*hs(3.));
vec3 p=position;p.xz*=sg*vec2(w,d);p.y=position.y>1.5?h+rh:position.y>.5?h:-2.5;
vec3 n=aN.y>.5?normalize(vec3(0.,d*.5,rh*sign(aN.z))):aN;n.xz*=sg;
n=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);p*=k;
vec3 wp=vec3(aP.x+p.x*c-p.z*s,aP.y+p.y+fitY(aP.xz),aP.z+p.x*s+p.z*c);
// 色：瓦と板壁の古い家・明るい外壁の今の家
float o=hs(4.),q=hs(5.);
vec3 wall=o<.27?mix(vec3(.2,.14,.095),vec3(.33,.26,.19),q):o<.6?vec3(.55,.53,.48)*(.85+.2*q):mix(vec3(.54,.5,.43),vec3(.38,.39,.4),q);
// 屋根：青灰のいぶし瓦が大半。今の家は濃い灰や茶のほか、ところどころに赤茶・青・緑・銀色の金属の屋根
float r_=hs(7.);vec3 roof=o<.6?mix(vec3(.15,.158,.17),vec3(.3,.31,.32),q):q<.66?mix(vec3(.13,.135,.145),vec3(.27,.235,.205),q*1.5):r_<.38?vec3(.27,.125,.085):r_<.6?vec3(.1,.19,.32):r_<.72?vec3(.13,.23,.19):vec3(.4,.415,.43);
wall=mix(wall,vec3(.3,.29,.26)*(.75+.5*q),hill*.62);roof=mix(roof,roof*.62+.03,hill*.5); // 山腹の家：木立の陰の、落ち着いた色
vTr=vec2(hill*smoothstep(90.,320.,td)*(2.6+2.4*hs(8.)),hs(9.)*40.); // 木立に隠れる高さと、梢の並びのずれ
roof=mix(roof,vec3(.8,.83,.87),uRS*.85);
float cs=smoothstep(.35,.8,.5+.5*sin((aP.x+uCS.x*2.6)*.0045+sin(aP.z*.0031)*2.)*sin((aP.z+uCS.x*1.3)*.0038+sin(aP.x*.0027)*1.7));
vC=(aN.y>.5?roof:wall)*lite(n,.35)*1.42*(1.-cs*${glf(LOOK.cloudShadowLand)}*uCS.y);
vC=mix(vC,uHaze*1.15,uNt*smoothstep(200.,3500.,td)*.72); // 夜は、山と同じく地平の空の色へ沈む
// 灯る家：近所どうしで寄り集まり、暗い所もできるように、ゆるいむらを付ける
vL=aN.y>.5||position.y>1.5?0.:clamp(hs(6.)+.16*sin(aP.x*.021+2.*sin(aP.z*.009))*sin(aP.z*.024+1.7*sin(aP.x*.007)),.001,1.);vW=wall;
vU=vec2(abs(aN.z)>.5?position.x*w:position.z*d,p.y);
${LAND_HAZE}vec4 mv=viewMatrix*vec4(wp,1.);fogDepth_=fogLow(-mv.z,wp,fogNear);gl_Position=k<=0.?vec4(0.,0.,2.,1.):projectionMatrix*mv;}`,
      fragmentShader: `${FOG_AIR}uniform vec3 fogColor;uniform float fogNear,fogFar,uOn;varying vec3 vC,vW,vHc;varying vec2 vU,vTr;varying float vHz,vL,fogDepth_;
void main(){vec3 c=vC;
// 山腹の家は、梢の形に下から抜いて、後ろの山肌（森の絵）を見せる：木立に半分隠れた家に見える
if(vTr.x>0.){float x=vU.x+vTr.y,t=max(abs(sin(x*.62)),.8*abs(sin(x*1.07+1.3)))+.16*sin(x*3.7);if(vU.y<vTr.x*(t*.75+.3))discard;}
if(vL>0.){ // 窓：間口2.6mごと・階ごとに1つ。遠くで細かくなると、壁の色にならす
vec2 q=vU/vec2(2.6,2.75),f=fwidth(q),g=abs(fract(q)-vec2(.5,.52)),e=smoothstep(vec2(.27,.2)+f,vec2(.27,.2)-f,g);
float w=mix(e.x*e.y,.22,smoothstep(.25,.7,max(f.x,f.y)))*step(0.,vU.y);
c=mix(c,c*vec3(.32,.36,.42),w);
float lk=fract(sin(dot(floor(q),vec2(41.3,17.7))+vL*91.)*4375.5); // 灯るのは、その家の窓の一部だけ。明るさもまちまち
c+=mix(vec3(1.,.6,.27),vec3(1.,.76,.5),fract(vL*37.))*w*step(1.-uOn,vL)*smoothstep(.3,.42,lk)*(.2+.95*lk*lk);}
c=mix(c,vHc,vHz);
float ff_=smoothstep(fogNear,fogFar,fogDepth_);gl_FragColor=vec4(mix(c,fogAir(fogColor,ff_),ff_),1.);}`,
    }),
  );
  // 区画（実寸4km四方）ごとに集める
  const C = 4000,
    cells = new Map(),
    put = (x, y, rot, w, d, r) => {
      if (inRiver(x, y) || inInner(x, y) || meishoClear(x, y) || sacredClear(x, y, 5) || cityClear(x, y, 5) || railAt(x, y, (Math.max(w, d) / 2 + 3) / S)) return;
      const k = Math.floor(x / C) * 4096 + Math.floor(y / C);
      if (!cells.has(k)) cells.set(k, []);
      // 山腹か（0 平地・1 ゆるい斜面・2 急な斜面）：高い所の家だけ、まわりの地面の傾きから。山腹では向きをばらす
      const h = landY(x, y),
        q = 50,
        sl = h < 8 ? 0 : Math.hypot(landY(x + q, y) - landY(x - q, y), landY(x, y + q) - landY(x, y - q)) / (2 * q * S),
        hill = sl > 0.3 ? 2 : sl > 0.14 ? 1 : 0;
      if (hill) rot += (r - 0.5) * 1.6;
      cells.get(k).push([x, y, ((rot / 6.28319) % 1 + 1) % 1, w / 40, Math.min(0.32, d / 40) + hill / 3, r, h]);
    };
  for (let j = 0; j < INLAND.h; j++)
    for (let i = 0; i < INLAND.w; i++)
      if (inlandAt(i, j)) {
        // 向き：約500m四方ごとにそろえ、4軒に1軒は横向き、少しずつずらす
        const u = i >> 3,
          v = j >> 3,
          r = inlandR(i, j, 2);
        put(inlandX(i, j), inlandY(i, j), (inlandR(u, v, 3) - 0.5) * 1.2 + (inlandR(i, j, 4) < 0.26 ? 1.571 : 0) + (r - 0.5) * 0.12, 7.6 + inlandR(i, j, 5) * 4, 6 + inlandR(i, j, 6) * 2.2, inlandR(i, j, 7));
      }
  for (const [x, y, rot, w, d] of townRest) put(x, y, rot, Math.min(14, Math.max(7, w)), Math.min(10, Math.max(5.5, d)), bHash(x, y));
  const list = [];
  for (const a of cells.values()) {
    a.sort((p, q) => p[5] - q[5]); // 遠くで先に減らす家を後ろに
    const n = a.length,
      p = new Float32Array(n * 3),
      q = new Uint8Array(n * 4),
      e = new Float32Array(n),
      b = new THREE.Box3(),
      V = new THREE.Vector3();
    a.forEach(([x, y, rot, w, d, r, h], i) => {
      V.set(x * S, h, y * S);
      V.toArray(p, i * 3);
      b.expandByPoint(V);
      q.set([rot * 255, w * 255, d * 255, r * 255], i * 4);
      e[i] = gdy(x, y);
    });
    const g = new THREE.InstancedBufferGeometry();
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    g.setAttribute("aP", new THREE.InstancedBufferAttribute(p, 3));
    g.setAttribute("aQ", new THREE.InstancedBufferAttribute(q, 4, true));
    g.setAttribute("aGdy", new THREE.InstancedBufferAttribute(e, 1));
    g.instanceCount = n;
    g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    g.boundingSphere.radius += 15;
    const o = new THREE.Mesh(g, mat);
    o.userData.noRefl = true; // 岸の家並みの後ろに隠れるので、水には映さない
    o.userData.r = Float32Array.from(a, (v) => v[5]);
    o.matrixAutoUpdate = false;
    scene.add(o);
    list.push(o);
  }
  const [near, far] = QUALITY.inland;
  return {
    list,
    uOn: uniforms.uOn,
    n: list.reduce((s, o) => s + o.userData.r.length, 0),
    // カメラが動いたとき（50b-frame-far.js）：区画までの近いほうの距離から、描く軒数を決める
    update(cp) {
      for (const o of list) {
        const s = o.geometry.boundingSphere,
          d = Math.max(0, Math.hypot(s.center.x - cp.x, s.center.z - cp.z) - s.radius),
          t = 1 - (d - near) / (far - near), // この値より順番の小さい家だけ見える
          r = o.userData.r;
        let a = 0,
          b = r.length;
        while (a < b) {
          const m = (a + b) >> 1;
          if (r[m] < t) a = m + 1;
          else b = m;
        }
        o.geometry.instanceCount = a;
        o.visible = a > 0;
      }
    },
  };
});
// 夜、窓の灯る家の割合：夕餉のころに多く、夜が更けると減り、明け方にまた少し
onFrame(133, (f) => {
  const h = f.c.phase * 24,
    k = h > 12 ? 0.68 - 0.56 * Math.min(1, Math.max(0, (h - 20) / 4)) : h < 4.5 ? 0.12 - 0.05 * Math.min(1, h / 2) : 0.34 * Math.max(0, 1 - Math.abs(h - 6) / 1.6);
  G.inland.uOn.value = k * Math.min(1, Math.max(0, (0.2 - f.day) / 0.14));
});
