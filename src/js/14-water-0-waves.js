/* ---------- 水①：波（向き・うねり・さざ波の絵） ----------
   ・うねり（長い3波）：水面の形そのものを上下させる。舟や建物の揺れ（waveH）と、水面の描き方（GLSL_SWELL）は同じ式
   ・さざ波：向きと長さの違う波を数十本重ねた「波の傾きの絵」を2枚（長い波 WVF.A・短い波 WVF.B）、毎コマ描き、水面の材質が読む。
     波はそれぞれ水の波の速さで進む。絵には傾きと、その2乗を入れてあり、遠くて見分けられなくなった波は「水面の粗さ」として残る
     （きらめきの道が広がり、映り込みが縦にのびて崩れる。14-water-1-look.js の vr）
   ・波の向き（WV.a）は風にゆっくり従う。波の式は湖の中心からの座標で書いてあるので、向きだけを変えると、
     中心から遠い所ほど波が速く流れてしまう。向きが変わった分は、建物のいる所で波がずれないように補う（ph・ox・oz） */
const NW = 3,
  WV = { a: null, ox: 0, oz: 0 },
  waves = [
    [0, 34, 1],
    [0.42, 23, 0.7],
    [-0.37, 17, 0.55],
  ].map(([da, L, f]) => ({ da, L, f, dx: 1, dz: 0, k: (2 * Math.PI) / L, w: Math.sqrt((9.8 * 2 * Math.PI) / L), A: 0.2, Qs: 0.38, ph: 0 }));
// 毎コマ：px, pz は建物のいる所（作品の単位）
function setWaves(W, px = 0, pz = 0, dt = 0) {
  const amp = (RM ? 0.4 : 1) * Math.min(1.4, (0.06 + W.s * W.s * 0.012) * (W.wave || 1)),
    turn = (a) => {
      for (const v of waves) {
        const x = Math.cos(a + v.da),
          z = Math.sin(a + v.da);
        if (WV.a !== null) v.ph += v.k * ((v.dx - x) * px + (v.dz - z) * pz);
        (v.dx = x), (v.dz = z);
      }
      if (WV.a !== null) {
        const c = Math.cos(WV.a) - Math.cos(a),
          s = Math.sin(WV.a) - Math.sin(a);
        WV.ox += c * px + s * pz;
        WV.oz += -s * px + c * pz;
      }
      WV.a = a;
    };
  if (WV.a === null || G.tFix != null) {
    // はじめと、確認用に時計を止めているとき：風の向きにすぐそろえる（撮るたびに同じ波になるように）
    WV.a = null;
    turn(Math.atan2(W.y, W.x));
    WV.ox = WV.oz = 0;
    for (const v of waves) v.ph = 0;
  } else if (Math.hypot(W.x, W.y) > 0.05) {
    const d = Math.atan2(W.y, W.x) - WV.a,
      e = Math.atan2(Math.sin(d), Math.cos(d)),
      m = 0.0015 * dt; // 1分で約5°まで
    if (Math.abs(e) > 0.02) turn(WV.a + Math.max(-m, Math.min(m, e)));
  }
  for (const v of waves) v.A = ((amp * v.f * v.L) / 34) * 0.8;
}
// うねりの高さのむらと、列のゆらぎ（下の GLSL_SWELL と同じ式）
const swellA = (v, i, x, z) => v.A * (0.62 + 0.38 * Math.sin((x * 0.0021 + z * 0.0016) * (1 + i * 0.7) + i * 2) * Math.sin((-x * 0.0014 + z * 0.0023) * (1 + i * 0.4) + i)),
  swellF = (v, i, x, z, t) => v.k * (v.dx * x + v.dz * z) - v.w * t + v.ph + Math.sin((x * 0.013 + z * 0.017) * (1 + i)) * 2;
function waveH(x, z, t) {
  // 描かれる水面（頂点の計算）とそろえる：高さのむら・カメラから遠いほど平らになる分も同じに
  //（そろえないと、遠くの舟が平らに描かれた水面から浮いて、跳ねて見えた）
  const dc = Math.hypot(camera.position.x - x, camera.position.z - z),
    u = Math.min(1, Math.max(0, (dc - 120) / 380)),
    att = 1 - u * u * (3 - 2 * u);
  if (att <= 0) return 0;
  let h = 0;
  for (let i = 0; i < NW; i++) h += swellA(waves[i], i, x, z) * Math.sin(swellF(waves[i], i, x, z, t));
  return h * att;
}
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
// うねりの高さ A と位相 f（頂点と画素の両方で使う）。uW：向き x, z・細かさ・いまの位相、uA：高さ・波頭のとがり
const GLSL_SWELL = `uniform vec4 uW[${NW}];uniform vec2 uA[${NW}];
void swell(int i,vec2 p,out float A,out float f){float fi=float(i);
A=uA[i].x*(.62+.38*sin(dot(p,vec2(.0021,.0016))*(1.+fi*.7)+fi*2.)*sin(dot(p,vec2(-.0014,.0023))*(1.+fi*.4)+fi));
f=uW[i].z*dot(uW[i].xy,p)+uW[i].w+sin(dot(p,vec2(.013,.017))*(1.+fi))*2.;}
`;

// ---------- さざ波の絵（波の傾き）。1枚の絵は端がつながっていて、くり返し並べられる ----------
const WVF = (() => {
  const TAU = Math.PI * 2,
    R = rndFor("water-ripples"),
    N = 26,
    size = 256,
    tile = { A: 58, B: 8.6 }, // 絵の1枚の広さ（作品の単位）
    an = { high: 4, mid: 2, low: 1 }[QUAL] || 2,
    scene_ = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    uS = { value: Array.from({ length: N }, () => new THREE.Vector4()) },
    mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uS },
      vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}",
      // 長い波から順に。波頭は少しとがり（cos の中の cos）、短い波は長い波の上に寄せられて乗る（d）
      fragmentShader: `varying vec2 vU;uniform vec4 uS[${N}];void main(){vec2 g=vec2(0.),d=vec2(0.);
for(int i=0;i<${N};i++){vec4 s=uS[i];float f=dot(s.xy,vU-d)+s.w,c=cos(f-.32*cos(f));vec2 e=s.xy*(s.z*c);g+=e;d+=e*(.3/dot(s.xy,s.xy));}
gl_FragColor=vec4(g,g*g);}`,
    }),
    // 波の並び：n0〜n1 は、絵の1枚に入る波の数。長い波ほど風の向きにそろい、短い波ほど向きがばらける（s0・s1 はばらけ方。小さいと波頭が長くそろい、風と直角の向きから見たときに、足もとから広がる放射状の筋に見える）。傾きの2乗の平均が 1 になるように整える
    list = (T, n0, n1, s0, s1) => {
      const L = [],
        seen = new Set();
      for (let c = 0; L.length < N && c < 4000; c++) {
        const u = (L.length + R()) / N,
          n = n0 * Math.pow(n1 / n0, u),
          a = ((R() + R() + R() - 1.5) / 1.5) * (s0 + (s1 - s0) * u),
          m = Math.round(n * Math.cos(a)),
          q = Math.round(n * Math.sin(a)),
          p = R() * TAU;
        if ((!m && !q) || seen.has(m + "," + q)) continue;
        seen.add(m + "," + q);
        const k = (TAU * Math.hypot(m, q)) / T;
        L.push({ m, q, p, w: 0.75 * Math.sqrt(9.8 * k + 0.0022 * k * k * k), s: 0.7 + 0.3 * Math.cos(a) ** 2 });
      }
      const v = Math.sqrt(L.reduce((e, o) => e + (o.s * o.s) / 4, 0));
      return L.map((o) => ({ ...o, z: o.s / v / (TAU * Math.hypot(o.m, o.q)) }));
    },
    mk = () =>
      new THREE.WebGLRenderTarget(size, size, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
        anisotropy: an,
      }),
    F = { A: { L: list(tile.A, 3, 24, 3, 4.4), t: mk() }, B: { L: list(tile.B, 4, 40, 3.2, 4.6), t: mk() } },
    q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  q.frustumCulled = false;
  scene_.add(q);
  return {
    tile,
    A: F.A.t.texture,
    B: F.B.t.texture,
    prep: [scene_, cam], // 描き方を先に用意しておくための場面とカメラ（53-frame.js）
    update(t) {
      const o = renderer.getRenderTarget();
      for (const f of [F.A, F.B]) {
        f.L.forEach((v, i) => uS.value[i].set(TAU * v.m, TAU * v.q, v.z, (v.p - v.w * t) % TAU));
        renderer.setRenderTarget(f.t);
        renderer.render(scene_, cam);
      }
      renderer.setRenderTarget(o);
    },
  };
})();
