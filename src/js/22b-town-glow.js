/* ---------- 町の灯り：遠くから見た夜の家並み。近くでは家の窓の灯り（22-village-lights-roads.js）が見えるので、少し離れてから現れる
   ・灯りの粒：実際の家の位置（data/towns.json の全部・内陸の家 data/inland.json の5軒に1つ・集落の家）に、小さな光の点を1つずつ。家並みの形どおりの細かい光の帯になる
   ・にじみ：地面に沿った横長のうすい光。置く所は家の集まり方から選び、間隔も大きさも明るさもまちまちにする
     （升目ごとに1つずつ置くと、奥へ向かう列がそろって、光の帯が等間隔に並んで見える）。遠いほど淡く（いくつも重なって、地平が白い帯にならないように）
   家の集まる所の一覧（list）は、雲に映る街明かりの方角にも使う（49-frame-sky-light.js） ---------- */
G.towns = (() => {
  // 家の位置：data/towns.json は品質による数の上限（QUALITY.towns）を気にせず全部、集落の家は重ならないものだけ
  const P = [],
    seen = new Set(),
    key = (x, y) => Math.floor(x / 30) * 65536 + Math.floor(y / 30);
  if (TOWNS && TOWNS.n) {
    const B = Uint8Array.from(atob(TOWNS.b), (ch) => ch.charCodeAt(0)),
      dv = new DataView(B.buffer);
    for (let i = 0; i < TOWNS.n; i++) {
      const x = dv.getInt16(i * 8, true) * 2,
        y = dv.getInt16(i * 8 + 2, true) * 2;
      P.push([x, y, 1]);
      seen.add(key(x, y));
    }
  }
  // 内陸の家（data/inland.json）は5軒に1つ。粒は遠くで1画素ほどなので、家並みの帯の形はこれで残る
  for (let j = 0; j < INLAND.h; j++) for (let i = 0; i < INLAND.w; i++) if ((i * 2 + j) % 5 === 0 && inlandAt(i, j)) P.push([inlandX(i, j), inlandY(i, j), 0]);
  for (const h of houses) if (!seen.has(key(h.x, h.y))) P.push([h.x, h.y, 1]);

  // 家の集まる所（1km四方で8軒以上）：中心と広がり
  const C = 1000,
    cells = new Map();
  for (const [x, y, sh] of P) {
    const k = Math.floor(x / C) * 4096 + Math.floor(y / C);
    const c = cells.get(k) || { n: 0, ns: 0, x: 0, y: 0, xx: 0, yy: 0 };
    c.n++;
    c.ns += sh; // 岸の帯の家の数（水上建築の着く浜を選ぶのに使う）
    c.x += x;
    c.y += y;
    c.xx += x * x;
    c.yy += y * y;
    cells.set(k, c);
  }
  const list = [...cells.values()]
    .filter((c) => c.n >= 8)
    .map((c) => {
      const x = c.x / c.n,
        y = c.y / c.n;
      return { x, y, n: c.n, ns: c.ns, r: Math.sqrt(Math.max(0, c.xx / c.n - x * x + c.yy / c.n - y * y)) };
    })
    .sort((a, b) => b.n - a.n);

  // 灯りの粒とにじみで共有する明るさ（49-frame-sky-light.js が夜の深さに合わせて変える）
  const uniforms = { uOp: { value: 0 }, uScale: { value: 1 }, tDot: { value: G.dotTex } };
  const R = rndFor("town-lights");

  // 灯りの多い所と少ない所：数百mから2kmほどのゆるいむら（0〜1）
  const patch = (x, y) => {
    const v = Math.sin(x * 0.0047 + 2.1 * Math.sin(y * 0.0021 + 1)) * Math.sin(y * 0.0053 + 1.8 * Math.sin(x * 0.0017)) + 0.7 * Math.sin(x * 0.0113 + y * 0.0071 + 1.3 * Math.sin(y * 0.0067));
    return Math.min(1, Math.max(0, 0.5 + 0.36 * v));
  };

  // 灯りの粒：画面の上で1〜3画素の点。内陸の家は、まばらな所と寄り集まる所ができるように選び、升の並びが見えないようにずらす
  const pos = [],
    kk = [],
    dot = (x, y) => {
      pos.push(x * S, landY(x, y) + 1.2, y * S);
      kk.push(0.28 + 0.9 * R() ** 1.7, R()); // 多くは淡く、ところどころ明るい
    };
  for (const [x, y, sh] of P) if (sh && R() > 0.35 - 0.3 * patch(x, y)) dot(x, y);
  for (let j = 0; j < INLAND.h; j++)
    for (let i = 0; i < INLAND.w; i++)
      if (inlandAt(i, j)) {
        const r = R();
        if (r > 0.29) continue;
        const x = inlandX(i, j),
          y = inlandY(i, j);
        if (r < 0.05 + 0.24 * patch(x, y)) dot(x + (R() - 0.5) * 70, y + (R() - 0.5) * 70);
      }
  const dotG = new THREE.BufferGeometry();
  dotG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  dotG.setAttribute("aK", new THREE.Float32BufferAttribute(kk, 2));
  const dots = new THREE.Points(
    dotG,
    fitShader(new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `${FIT_GLSL}attribute vec2 aK;uniform float uScale;varying float vA;varying vec3 vC;
void main(){vec4 mv=modelViewMatrix*vec4(position+vec3(0.,fitY(position.xz),0.),1.);gl_Position=projectionMatrix*mv;
float d=-mv.z;gl_PointSize=clamp(uScale*1.6/max(d,1.),1.,3.);
// 近くは窓の灯りに任せ、遠いほど霞む
vA=aK.x*smoothstep(120.,450.,d)*mix(1.,.35,smoothstep(800.,6000.,d))*(1.-smoothstep(7000.,11000.,d));
vC=mix(vec3(1.,.72,.42),vec3(1.,.9,.75),step(.8,aK.y));}`,
      fragmentShader: `uniform sampler2D tDot;uniform float uOp;varying float vA;varying vec3 vC;
void main(){float a=texture2D(tDot,gl_PointCoord).a;gl_FragColor=vec4(vC*a*vA*uOp,1.);}`,
    })),
  );

  // にじみ：カメラに向いた横長の板（幅は家の広がりから、高さは幅の約2割）。下の縁が少し地面に沈むように置く
  const glowM = fitShader(new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `${FIT_GLSL}attribute float aN;varying vec2 vU;varying float vA;
void main(){vec3 c=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float w=length(instanceMatrix[0].xyz);c.y+=fitY(c.xz);
vec4 mv=modelViewMatrix*vec4(c,1.);mv.xy+=position.xy*vec2(w,w*.22);gl_Position=projectionMatrix*mv;
float d=-mv.z;vU=position.xy*2.;
vA=aN*smoothstep(250.,900.,d)*mix(1.,.2,smoothstep(1200.,5500.,d))*(1.-smoothstep(8000.,12000.,d));}`,
    fragmentShader: `uniform float uOp;varying vec2 vU;varying float vA;
void main(){float r=dot(vU,vU);float a=exp(-r*3.2)*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4(vec3(1.,.56,.25)*a*vA*uOp*.27,1.);}`,
  }));
  // 置く所：家を250mごとにまとめ、順不同に見て、近くにまだ無ければそこを中心にする。間隔は 450m〜1.5km でまちまち。
  // 残りはいちばん近い中心に入れる
  const heap = new Map();
  for (const [x, y] of P) {
    const k = Math.floor(x / 250) * 65536 + Math.floor(y / 250),
      h = heap.get(k);
    if (h) h.n++, (h.x += x), (h.y += y);
    else heap.set(k, { n: 1, x, y, k: 0 });
  }
  const spots = [],
    near = new Map(),
    G2 = 1500,
    RG = rndFor("town-glow"),
    around = (x, y, f) => {
      const a = Math.floor(x / G2),
        b = Math.floor(y / G2);
      for (let v = b - 1; v <= b + 1; v++) for (let u = a - 1; u <= a + 1; u++) for (const s of near.get(u * 4096 + v) || []) f(s, (s.x - x) ** 2 + (s.y - y) ** 2);
    };
  const lumps = [...heap.values()];
  for (const h of lumps) (h.x /= h.n), (h.y /= h.n), (h.k = RG());
  lumps.sort((p, q) => p.k - q.k);
  for (const { x, y } of lumps) {
    const gap = 450 + 1050 * RG() ** 1.4;
    let ok = true;
    around(x, y, (s, d) => (ok = ok && d > ((gap + s.gap) / 2) ** 2));
    if (!ok) continue;
    const s = { x, y, gap, n: 0, sx: 0, sy: 0, q: 0 },
      k = Math.floor(x / G2) * 4096 + Math.floor(y / G2);
    if (!near.has(k)) near.set(k, []);
    near.get(k).push(s);
    spots.push(s);
  }
  for (const { x, y, n } of lumps) {
    let b = null,
      e = 1e12;
    around(x, y, (s, d) => d < e && ((e = d), (b = s)));
    b.n += n;
    b.sx += x * n;
    b.sy += y * n;
    b.q += e * n;
  }
  const blots = spots
    .filter((s) => s.n >= 6)
    .map((s) => {
      const r = Math.sqrt(s.q / s.n);
      return { x: s.sx / s.n, y: s.sy / s.n, w: (2 * r + 260) * (0.8 + 0.9 * RG() ** 2), a: Math.min(1, Math.sqrt(s.n) / 9) * (0.4 + 0.45 * patch(s.x, s.y) + 0.45 * RG() ** 2) };
    });
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowM, Math.max(1, blots.length)),
    aN = new Float32Array(Math.max(1, blots.length)),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3();
  blots.forEach((t, i) => {
    const w = t.w * S;
    M.compose(V.set(t.x * S, landY(t.x, t.y) + w * 0.05, t.y * S), Q, Sc.set(w, w, w));
    glow.setMatrixAt(i, M);
    aN[i] = t.a;
  });
  glow.geometry.setAttribute("aN", new THREE.InstancedBufferAttribute(aN, 1));
  glow.count = blots.length;

  const pts = new THREE.Group();
  for (const o of [dots, glow]) {
    o.frustumCulled = false;
    o.userData.noChunk = true; // 1つの塊のまま描く（区画に分けない）
    pts.add(o);
  }
  pts.visible = false;
  scene.add(pts);
  return { list, pts, mat: { uniforms } };
})();
