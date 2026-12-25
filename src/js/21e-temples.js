/* ---------- 集落の寺と、鎮守の森 ----------
   湖国の集落は、家並みの中にひときわ大きな寺の屋根があり、田の中や山の裾に鎮守の森がこんもりと立つ。
   場所と向きは地理院の地図の実際の位置（03d-sacred-sites.js）。寺 約1,500・神社 約800。
   ・本堂：反りのある入母屋の瓦屋根（大棟・降り棟・隅棟・鬼瓦・破風）、白壁と柱、正面の格子戸と向拝、縁と石の基壇
   ・岸に近い寺には、鐘楼と山門と築地塀。神社には、鳥居・石灯籠・拝殿・本殿と、杉と広葉樹の杜（cardForest の木立）
   ・形は1つで、寺ごとの幅・奥行きに合わせて頂点の計算の中で伸ばす。遠くは粗い形（湖全体を大きな区画ごとに1回で描く）
   ・夕方、本堂の格子戸と石灯籠にほのかな灯り ---------- */
G.sacred = noRnd(() => {
  const sites = sacredSites();
  if (!sites.length) return null;
  // ---- 形：頂点の位置は、幅 w・奥行き d・軒の高さ eh・屋根の高さ rh と、決まった長さ（× 建物の大きさ sc）の足し算で決める ----
  //   v = [x の w 倍, x の d 倍, x の長さ, 軒の高さの倍, z の d 倍, z の長さ, 屋根の高さの倍, y の長さ]
  // 種類 k：0 瓦・1 壁・2 木・3 石・4 棟瓦・5 妻壁・6 軒裏や床下の暗がり・7 鐘・8 石灯籠の火袋・9 鳥居
  const E = 2.3, // 軒の出
    U1 = 0.44, // 入母屋の、寄棟の部分の終わり（軒0〜棟1）
    NOM = { w: 15, d: 12.5, eh: 5, rh: 6.2 }, // 面の向きを決めるときの大きさ
    pos = (v) => [v[0] * NOM.w + v[1] * NOM.d + v[2], v[3] * NOM.eh + v[6] * NOM.rh + v[7], v[4] * NOM.d + v[5]],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    unit = (a) => a.map((q) => q / (Math.hypot(...a) || 1)),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function shape(build) {
    const A = [],
      N = [],
      K = [],
      put = (v, n, k) => (A.push(...v), N.push(...n), K.push(k));
    // なめらかな面：f(i/nu, j/nv) が頂点。out は外側のおよその向き
    const patch = (nu, nv, k, f, out) => {
      const nAt = (i, j) => {
          const e = 0.02,
            n = unit(cross(sub(pos(f(Math.min(1, i + e), j)), pos(f(Math.max(0, i - e), j))), sub(pos(f(i, Math.min(1, j + e))), pos(f(i, Math.max(0, j - e))))));
          return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? n.map((q) => -q) : n;
        },
        V = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) V.push([f(i / nu, j / nv), nAt(i / nu, j / nv)]);
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = j * (nu + 1) + i;
          for (const q of [a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1]) put(V[q][0], V[q][1], k);
        }
    };
    // 箱：x は [w倍, d倍, 長さ]、y は [軒倍, 屋根倍, 長さ]、z は [d倍, 長さ] の両端。底は描かない
    const box = (x0, x1, y0, y1, z0, z1, k, side = k) => {
      const P = (x, y, z) => [x[0], x[1], x[2], y[0], z[0], z[1], y[1], y[2]],
        q = (a, b, c, d, n, kk) => [a, b, c, a, c, d].forEach((v) => put(v, n, kk));
      q(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), [0, 1, 0], k);
      q(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), [0, 0, 1], side);
      q(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), [0, 0, -1], side);
      q(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), [1, 0, 0], side);
      q(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), [-1, 0, 0], side);
    };
    build(patch, box);
    const g = new THREE.BufferGeometry(),
      n = A.length / 8,
      a = new Float32Array(n * 4),
      b = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) a.set(A.slice(i * 8, i * 8 + 4), i * 4), b.set(A.slice(i * 8 + 4, i * 8 + 8), i * 4);
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); // 位置はシェーダーで決める
    g.setAttribute("aA", new THREE.BufferAttribute(a, 4));
    g.setAttribute("aB", new THREE.BufferAttribute(b, 4));
    g.setAttribute("aN", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 1));
    return g;
  }
  const hOf = (u) => 0.58 * u + 0.42 * u * u, // 屋根の反り：軒先はゆるく、棟に近いほど急
    ends = [-1, 1];
  // 入母屋の堂。fine：近い形（軒の反り・降り棟・軒裏・縁・向拝）
  const hall = (fine) =>
    shape((patch, box) => {
      const NX = fine ? 8 : 1,
        NL = fine ? 3 : 1,
        sori = (s, u) => (fine ? 0.75 * s ** 4 * (1 - u) ** 2 : 0),
        // 屋根の面の点：s 左右（-1〜1）・u 軒0〜棟1・dy 上へのずれ。front は平側、hip は妻側
        front = (g, s, u, dy = 0, dx = 0) => [0.5 * s, -0.5 * s * u, s * E * (1 - u) + dx, 1, 0.5 * g * (1 - u), g * E * (1 - u), hOf(u), sori(s, u) + dy],
        hip = (g, t, u, dy = 0) => [0.5 * g, -0.5 * g * u, g * E * (1 - u), 1, 0.5 * t * (1 - u), t * E * (1 - u), hOf(u), sori(t, u) + dy],
        XG = E * (1 - U1) + 0.7, // 切妻の部分の、けらばの出
        up = (g, s, u, dy = 0, dx = 0) => [0.5 * s, -0.5 * s * U1, s * XG + dx, 1, 0.5 * g * (1 - u), g * E * (1 - u), hOf(u), dy];
      for (const g of ends) {
        patch(NX, NL, 0, (i, j) => front(g, i * 2 - 1, j * U1), [0, 1, g]);
        patch(1, fine ? 3 : 1, 0, (i, j) => up(g, i * 2 - 1, U1 + j * (1 - U1)), [0, 1, g]);
        patch(fine ? 4 : 1, NL, 0, (i, j) => hip(g, i * 2 - 1, j * U1), [g, 1, 0]);
        // 妻壁（三角）と破風
        patch(1, fine ? 3 : 1, 5, (i, j) => {
          const u = U1 + j * (1 - U1),
            t = i * 2 - 1;
          return [0.5 * g, -0.5 * g * U1, g * (XG - 0.75), 1, 0.5 * t * (1 - u), t * E * (1 - u), hOf(u), -0.05];
        }, [g, 0, 0]);
        if (!fine) continue;
        for (const s of ends) {
          patch(3, 1, 2, (i, j) => up(g, s, U1 + i * (1 - U1), j ? -0.5 : 0.02), [s, 0, 0]); // 破風板
          const tent = (f) => patch(3, 2, 4, f, [0, 1, 0]);
          tent((i, j) => up(g, s, U1 + i * (1 - U1), j === 0.5 ? 0.42 : 0, s * (j * 0.6 - 0.75))); // 降り棟
          tent((i, j) => front(g, s, i * U1, j === 0.5 ? 0.4 : -0.02, (j - 0.5) * 0.7)); // 隅棟
        }
        // 軒先の厚みと軒裏
        patch(8, 1, 2, (i, j) => front(g, i * 2 - 1, 0, -0.34 * j), [0, 0, g]);
        patch(4, 1, 2, (i, j) => hip(g, i * 2 - 1, 0, -0.34 * j), [g, 0, 0]);
        patch(4, 1, 6, (i, j) => (j ? [0.5 * (i * 2 - 1), 0, 0, 1, 0.5 * g, 0, 0, 0.5] : front(g, i * 2 - 1, 0, -0.34)), [0, -1, 0]);
        patch(4, 1, 6, (i, j) => (j ? [0.5 * g, 0, 0, 1, 0.5 * (i * 2 - 1), 0, 0, 0.5] : hip(g, i * 2 - 1, 0, -0.34)), [0, -1, 0]);
        // 鬼瓦
        box([0.5 * g, -0.5 * g * U1, g * XG - 0.25], [0.5 * g, -0.5 * g * U1, g * XG + 0.35], [1, 1, -0.3], [1, 1, 1.25], [0, -0.55], [0, 0.55], 4);
      }
      box([-0.5, 0.5 * U1, -XG - 0.1], [0.5, -0.5 * U1, XG + 0.1], [1, 1, -0.2], [1, 1, 0.78], [0, -0.4], [0, 0.4], 4); // 大棟
      box([-0.5, 0, 0], [0.5, 0, 0], [0, 0, -3], [1, 0, 0.6], [-0.5, 0], [0.5, 0], 1); // 壁
      if (!fine) return;
      box([-0.5, 0, -1.3], [0.5, 0, 1.3], [0, 0, 0.8], [0, 0, 1.02], [-0.5, -1.3], [0.5, 1.3], 2); // 縁
      box([-0.5, 0, -1.9], [0.5, 0, 1.9], [0, 0, -4], [0, 0, 0.32], [-0.5, -1.9], [0.5, 1.9], 3); // 基壇
      // 向拝：正面の階段の上へ延びる小さな屋根と、2本の柱
      patch(1, 3, 0, (i, j) => [0.17 * (i * 2 - 1), 0, 0, 1, 0.45, E * 0.9 + j * 2.1, hOf(0.1) * (1 - j), 0.12 - 0.62 * j + 0.1 * j * j], [0, 1, 0.2]);
      patch(1, 1, 2, (i, j) => [0.17 * (i * 2 - 1), 0, 0, 1, 0.45, E * 0.9 + 2.1, 0, -0.4 - 0.3 * j], [0, 0, 1]);
      for (const s of ends) box([0.15 * s, 0, -0.16], [0.15 * s, 0, 0.16], [0, 0, 0], [1, 0, -0.45], [0.45, E + 1.1], [0.45, E + 1.42], 2);
      box([-0.13, 0, 0], [0.13, 0, 0], [0, 0, -1], [0, 0, 0.6], [0.5, 1.2], [0.5, 2.6], 3); // 石段
      // 鐘（鐘楼だけに見せる）
      patch(8, 1, 7, (i, j) => [0, 0, Math.cos(i * 6.2832) * (0.95 - 0.2 * j), 0.45 + 0.42 * j, 0, Math.sin(i * 6.2832) * (0.95 - 0.2 * j), 0, 0], [0, 0, 0]);
    });
  // 築地塀：境内のまわり。白い壁に瓦の屋根。正面は門の幅だけ空ける
  const fence = shape((patch, box) => {
    const wall = (x0, x1, z0, z1, alongX) => {
      box(x0, x1, [0, 0, -2.5], [0, 0, 1.55], z0, z1, 1);
      const o = 0.42;
      if (alongX) patch(1, 2, 0, (i, j) => [i ? x1[0] : x0[0], 0, i ? x1[2] : x0[2], 0, z0[0], (z0[1] + z1[1]) / 2 + (j - 0.5) * (0.4 + 2 * o), 0, j === 0.5 ? 2.0 : 1.5], [0, 1, 0]);
      else patch(2, 1, 0, (i, j) => [x0[0], 0, (x0[2] + x1[2]) / 2 + (i - 0.5) * (0.4 + 2 * o), 0, j ? z1[0] : z0[0], j ? z1[1] : z0[1], 0, i === 0.5 ? 2.0 : 1.5], [0, 1, 0]);
    };
    for (const s of ends) {
      const x = [0.5 * s, 0, s * 4.2];
      wall([x[0], 0, x[2] - 0.2], [x[0], 0, x[2] + 0.2], [-0.5, -3.2], [0.5, 8.2], false);
      wall(s < 0 ? x : [0, 0, 2.6], s < 0 ? [0, 0, -2.6] : x, [0.5, 8], [0.5, 8.4], true);
    }
    wall([-0.5, 0, -4.2], [0.5, 0, 4.2], [-0.5, -3.4], [-0.5, -3], true);
  });
  // 鳥居と石灯籠（石灯籠は、鳥居の少し奥の両脇）
  const torii = shape((patch, box) => {
    const X = (o) => [0, 0, o],
      Y = (o) => [0, 0, o],
      zT = 0;
    for (const s of ends) {
      patch(8, 1, 9, (i, j) => [0, 0, s * (1.75 - 0.12 * j) + Math.cos(i * 6.2832) * 0.2, 0, 0, zT + Math.sin(i * 6.2832) * 0.2, 0, -1.5 + 5.4 * j], [0, 0, 0]);
      const lx = s * 3.1;
      box(X(lx - 0.42), X(lx + 0.42), Y(-2.5), Y(0.3), [0, -2.8], [0, -1.96], 3);
      box(X(lx - 0.16), X(lx + 0.16), Y(0.3), Y(1.25), [0, -2.54], [0, -2.22], 3);
      box(X(lx - 0.3), X(lx + 0.3), Y(1.25), Y(1.72), [0, -2.68], [0, -2.08], 3, 8);
      box(X(lx - 0.48), X(lx + 0.48), Y(1.72), Y(1.92), [0, -2.86], [0, -1.9], 3);
    }
    box(X(-2.1), X(2.1), Y(2.9), Y(3.16), [0, zT - 0.1], [0, zT + 0.1], 9);
    patch(6, 1, 9, (i, j) => [0, 0, (i * 2 - 1) * 2.75, 0, 0, zT + 0.22, 0, 3.86 + 0.42 * j + 0.22 * (i * 2 - 1) ** 2], [0, 0, 1]);
    patch(6, 1, 9, (i, j) => [0, 0, (i * 2 - 1) * 2.75, 0, 0, zT - 0.22, 0, 3.86 + 0.42 * j + 0.22 * (i * 2 - 1) ** 2], [0, 0, -1]);
    patch(6, 1, 9, (i, j) => [0, 0, (i * 2 - 1) * 2.85, 0, 0, zT + (j - 0.5) * 0.6, 0, 4.28 + 0.22 * (i * 2 - 1) ** 2], [0, 1, 0]);
  });
  // ---- 描き方：光とかすみは内陸の家（21d-inland.js）と同じ ----
  const U = { ...LITE, uHaze: reedU.uHaze, uNt: reedU.uNt, uMist: MIST_U, uRS: roofSnowU, uOn: { value: 0 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
    matOf = (from, to) =>
      fitShader(
        new THREE.ShaderMaterial({
          uniforms: { ...U, uSw: { value: new THREE.Vector2(from, to) } }, // 描く距離（近い形と粗い形の境目）
          fog: true,
          side: THREE.DoubleSide,
          vertexShader: `${FIT_GLSL}${LITE_GLSL}uniform float fogNear;${FOG_LOW}attribute vec4 aA,aB,aQ;attribute vec3 aN,aP;attribute vec2 aF;attribute float aK;uniform float uMist,uLT,uNt;uniform vec3 uHaze,uAirN;uniform vec2 uSw;
varying vec3 vP,vHf,vN,vNl,vHc,vLm;varying vec2 vK;flat varying vec2 vR;varying float vHz,fogDepth_;
void main(){
float td=distance(cameraPosition.xz,aP.xz),ld=distance(cameraPosition,aP),a=aQ.x*6.28319,c=cos(a),s=sin(a),w=aQ.y*40.,d=aQ.z*40.,sc=aF.y,eh=5.*sc,rh=(d*.5+2.3*sc)*.7;
vec3 p=vec3(aA.x*w+aA.y*d+aA.z*sc,aA.w*eh+aB.z*rh+aB.w*sc,aB.x*d+aB.y*sc);
vec3 wp=vec3(aP.x+p.x*c-p.z*s,aP.y+p.y+fitY(aP.xz),aP.z+p.x*s+p.z*c);
vN=vec3(aN.x*c-aN.z*s,aN.y,aN.x*s+aN.z*c);vNl=aN;vP=p;vHf=vec3(w*.5,eh,d*.5);vK=vec2(aK,aF.x);vR=vec2(aQ.w,fract(aQ.w*37.7));
vLm=lamp(wp)*.5;
${LAND_HAZE}
vec4 mv=viewMatrix*vec4(wp,1.);fogDepth_=fogLow(-mv.z,wp,fogNear);
gl_Position=ld<uSw.x||ld>=uSw.y||(aK>6.5&&aK<7.5&&aF.x!=1.)?vec4(0.,0.,2.,1.):projectionMatrix*mv;}`,
          fragmentShader: `${LITE_GLSL}${FOG_AIR}uniform vec3 fogColor;uniform float fogNear,fogFar,uOn,uRS;
varying vec3 vP,vHf,vN,vNl,vHc,vLm;varying vec2 vK;flat varying vec2 vR;varying float vHz,fogDepth_;
float line_(float x,float w){float f=fwidth(x),q=abs(fract(x)-.5);return mix(smoothstep(w+f,w-f,.5-q),w*2.,smoothstep(.3,.8,f));}
void main(){
int k=int(vK.x+.5);vec3 n=normalize(vN),c;float gl=0.,wr=.35;
bool open_=vK.y>.5&&vK.y<2.5,shr=vK.y>2.5&&vK.y<3.5;
if(k==0||k==4){ // 瓦：青みの灰。社は、銅板の緑青・檜皮の茶・瓦
c=mix(vec3(.115,.122,.135),vec3(.2,.21,.225),vR.y);
if(shr)c=vR.x<.38?vec3(.15,.235,.2):vR.x<.8?vec3(.16,.125,.095):c;
float x=abs(vNl.x)>abs(vNl.z)?vP.z:vP.x; // 縦に走る丸瓦の筋
if(k==0)c*=1.12-.42*line_(x/.62,.2)-.1*line_(vP.y/.36,.16);else c*=.82;
}else if(k==1){ // 壁：柱と貫の間に白壁。正面は格子戸
bool fr=abs(vNl.z)>.5;float x=fr?vP.x:vP.z,hw=fr?vHf.x:vHf.z,y=vP.y/vHf.y,e=hw-abs(x);
if(vK.y>3.5){c=vec3(.6,.57,.5)*(.9+.2*vR.y);} // 築地塀
else{
if(open_&&e>.32&&y<.86)discard; // 鐘楼と門は柱だけ
float bay=2.*hw/max(3.,floor(hw/1.15+.5)),pl=max(line_(x/bay+.5*mod(max(3.,floor(hw/1.15+.5)),2.),.075),step(e,.24));
c=mix(vec3(.56,.53,.46),vec3(.1,.075,.055),max(pl,max(line_(y*1.02+.02,.05),step(y,.2))));
if(fr&&vP.z>0.&&abs(x)<hw*.62&&y<.8){float lt=max(line_(x/.34,.16),line_(vP.y/.42,.1));vec3 pap=vec3(.42,.38,.3);c=mix(pap,vec3(.085,.062,.045),max(lt,pl));gl=(1.-lt)*(1.-pl)*step(vR.y,.4);}
}
c*=mix(.5,1.,smoothstep(0.,.34,1.-y)); // 軒の下の陰
}else if(k==2)c=vec3(.13,.095,.07);
else if(k==3)c=vec3(.33,.32,.29);
else if(k==5)c=mix(vec3(.5,.47,.41),vec3(.1,.075,.055),max(line_(vP.z/1.1,.12),line_(vP.y/1.1,.1)));
else if(k==6){c=vec3(.05,.038,.03);wr=.8;}
else if(k==7)c=vec3(.09,.12,.1);
else if(k==8){c=vec3(.3,.28,.24);gl=1.3;}
else c=vR.x<.3?vec3(.42,.075,.035):vR.x<.86?vec3(.36,.35,.32):vec3(.17,.125,.09);
if(!gl_FrontFacing&&k!=0&&k!=9)n=-n;
c=mix(c,vec3(.8,.83,.87),uRS*.9*smoothstep(.25,.6,n.y)*(k==6?0.:1.));
vec3 o=c*(lite(n,wr)*1.42+vLm);
if(k==0&&!shr)o+=(uLH*(.05+.02*n.y))*(1.-.7*uRS)*smoothstep(.3,.7,n.y)*.5; // いぶし瓦に映る空
o+=vec3(1.,.62,.28)*gl*uOn;
o=mix(o,vHc,vHz);float ff_=smoothstep(fogNear,fogFar,fogDepth_);gl_FragColor=vec4(mix(o,fogAir(fogColor,ff_),ff_),1.);}`,
        }),
      );
  // ---- 置く ----
  const NEAR = 240, // 近い形を描く距離
    SMALL = [150, 700], // 鐘楼・門・社：近い形・粗い形を描く距離
    LOW = 420, // 塀・鳥居・石灯籠を描く距離
    FAR = QUALITY.inland[1] * 1.15,
    near = [],
    far = [],
    small = [],
    walls = [],
    toriis = [];
  for (const s of sites) {
    s.h = landY(s.x, s.y) - 0.25;
    s.r = bHash(s.x, s.y);
    // 斜面が急な所は、境内の付属の建物を置かない（宙に浮くため）
    const flat = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => Math.abs(landY(...s.at(u * s.a, v > 0 ? s.f : -s.b)) - 0.25 - s.h) < 0.7),
      shore = distShore(s.x, s.y, 1500) < 1400,
      put = (l, u, v, w, d, kind, sc) => {
        const [x, y] = s.at(u, v);
        l.push({ x, y, h: u || v ? landY(x, y) - 0.25 : s.h, rot: s.rot, w, d, kind, sc, r: s.r });
      };
    if (s.shrine) {
      put(small, 0, 1, s.w, s.d, 3, 0.6); // 拝殿
      put(small, 0, -5.8, 3.4, 2.9, 3, 0.52); // 本殿
      if (!inLake(...s.at(0, 9.5))) put(toriis, 0, 8.4, s.w, s.d, 3, 1);
      continue;
    }
    put(far, 0, 0, s.w, s.d, 0, 1);
    if (!shore) continue;
    put(near, 0, 0, s.w, s.d, 0, 1);
    if (!flat) continue;
    put(walls, 0, 0, s.w, s.d, 4, 1);
    put(small, 0, s.d / 2 + 8.2, 3.6, 2.4, 2, 0.62); // 山門
    if (s.r < 0.72) put(small, (s.r < 0.36 ? -1 : 1) * (s.w / 2 + 0.6), s.d / 2 + 5, 2.6, 2.4, 1, 0.55); // 鐘楼
  }
  // 区画ごとに1つの物にまとめる
  const list = [];
  function place(geo, mat, items, cell, reach) {
    const cells = new Map();
    for (const q of items) {
      const k = chunkOf(q.x, q.y, cell);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(q);
    }
    for (const a of cells.values()) {
      const n = a.length,
        P = new Float32Array(n * 3),
        Q = new Uint8Array(n * 4),
        F = new Float32Array(n * 2),
        G_ = new Float32Array(n),
        b = new THREE.Box3(),
        V = new THREE.Vector3();
      a.forEach((q, i) => {
        V.set(q.x * S, q.h, q.y * S).toArray(P, i * 3);
        b.expandByPoint(V);
        Q.set([((q.rot / 6.28319) % 1 + 1) % 1 * 255, (q.w / 40) * 255, (q.d / 40) * 255, q.r * 255].map(Math.round), i * 4);
        F.set([q.kind, q.sc], i * 2);
        G_[i] = gdy(q.x, q.y);
      });
      const g = new THREE.InstancedBufferGeometry();
      for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      g.setAttribute("aP", new THREE.InstancedBufferAttribute(P, 3));
      g.setAttribute("aQ", new THREE.InstancedBufferAttribute(Q, 4, true));
      g.setAttribute("aF", new THREE.InstancedBufferAttribute(F, 2));
      g.setAttribute("aGdy", new THREE.InstancedBufferAttribute(G_, 1));
      g.instanceCount = n;
      g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
      g.boundingSphere.radius += 28;
      const o = new THREE.Mesh(g, mat);
      o.matrixAutoUpdate = false;
      o.userData.reach = reach;
      scene.add(o);
      list.push(o);
    }
  }
  const fineG = hall(true),
    roughG = hall(false),
    nearM = matOf(0, NEAR),
    lowM = matOf(0, LOW);
  place(fineG, nearM, near, 4000, NEAR);
  // 岸から遠い寺は粗い形だけなので、近い形の分は「岸に近い寺」と「それ以外」で材質を分ける
  const nearSet = new Set(near.map((q) => q.x + "," + q.y));
  place(roughG, matOf(NEAR, FAR), far.filter((q) => nearSet.has(q.x + "," + q.y)), 12000, FAR);
  place(roughG, matOf(0, FAR), far.filter((q) => !nearSet.has(q.x + "," + q.y)), 12000, FAR);
  place(fineG, matOf(0, SMALL[0]), small, 4000, SMALL[0]);
  place(roughG, matOf(...SMALL), small, 6000, SMALL[1]);
  place(fence, lowM, walls, 6000, LOW);
  place(torii, lowM, toriis, 6000, LOW);
  // ---- 杜と境内の木 ----
  const gv = { ...QUALITY.grove, r: 5.5, size: 0.9, far: QUALITY.grove.far * 1.6 },
    sugi = [],
    leafy = [],
    pine = [];
  for (const s of sites) {
    const tree = (l, u, v, k, sp) => {
      const [x, y] = s.at(u, v);
      if (!inLake(x, y) && !inRiver(x, y)) l.push([x, y, landY(x, y) - 0.2, k, (s.r * 7.3 + u * 0.13) % 1, sp]);
    };
    if (s.shrine) {
      tree(sugi, 0, -13.5, 0.95 + s.r * 0.25, 1);
      tree(s.r < 0.5 ? sugi : leafy, -9.5, -4 + s.r * 4, 0.9, 1);
      tree(s.r < 0.5 ? leafy : sugi, 9.5, -2 - s.r * 4, 0.92, 1);
      if (s.r > 0.3) tree(leafy, s.r > 0.65 ? 9 : -9, 7, 0.7, 1);
    } else if (s.r > 0.25) tree(pine, (s.r > 0.6 ? -1 : 1) * (s.w / 2 + 1.5), s.d / 2 + 4.5 + s.r, 0.75 + s.r * 0.3);
  }
  cardForest("cedar", sugi, 15, 6, QUALITY.nearTrees[0] * 1.5, QUALITY.nearTrees[1] * 1.6, false, undefined, gv);
  cardForest("broad", leafy, 11, 9.5, QUALITY.nearTrees[0] * 1.5, QUALITY.nearTrees[1] * 1.6, false, undefined, gv);
  cardForest("pine", pine, 9, 8, QUALITY.nearTrees[0], QUALITY.nearTrees[1], false);
  placeLog("寺", "land", far.map((q) => [q.x, q.y]));
  placeLog("神社", "land", toriis.map((q) => [q.x, q.y]));
  return {
    list,
    sites,
    uOn: U.uOn,
    // カメラが動いたとき（50b-frame-far.js）：届かない区画は描かない
    update(cp) {
      for (const o of list) {
        const s = o.geometry.boundingSphere;
        o.visible = Math.hypot(s.center.x - cp.x, s.center.z - cp.z) < o.userData.reach + s.radius + FAR_STEP;
      }
    },
  };
});
// 夕方から宵、本堂の格子戸と石灯籠にほのかな灯り。夜が更けると消える
onFrame(134, (f) => {
  if (!G.sacred) return;
  const h = f.c.phase * 24,
    k = h > 12 ? 1 - Math.min(1, Math.max(0, (h - 20.5) / 1.5)) : 0.5 * Math.max(0, 1 - Math.abs(h - 5.5) / 1.2);
  G.sacred.uOn.value = 0.5 * k * Math.min(1, Math.max(0, (0.16 - f.day) / 0.14));
});
