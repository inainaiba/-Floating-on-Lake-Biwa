/* ---------- ヨシ原を近くで（2026年11月） ----------
   ・すぐ近くのヨシ：カメラのすぐそばでは、板のヨシ（16-terrain-4-reeds-0-look.js）を畳み、同じ所に茎・葉・穂を1本ずつ形にした株を立てる
   ・ヨシ原のそばの水：ヨシが水をきれいにするので、わずかに澄んで明るい青緑に見える（14-water-*.js の uReedC）
   ・小魚の波紋：ヨシ際の水面に、小さな輪がときどき広がって消える（ヨシ原は生き物のゆりかご）。朝夕に多い
   どれも言葉では説明しない */
{
  // ヨシ原の近さの地図（湖の深さの地図と同じ200m升）。近いほど1
  {
    const A = new Uint8Array(GW * GH * 4);
    for (const [x, y] of reedPts) {
      const ci = Math.round((x - minX) / CELL),
        cj = Math.round((y - minY) / CELL);
      for (let b = -2; b <= 2; b++)
        for (let a = -2; a <= 2; a++) {
          const i = ci + a,
            j = cj + b;
          if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
          const v = Math.round(255 * Math.max(0, 1 - Math.hypot(a, b) / 2.6)),
            k = (j * GW + i) * 4;
          if (v > A[k]) A[k] = v;
          A[k + 3] = 255;
        }
    }
    const T = new THREE.DataTexture(A, GW, GH);
    T.magFilter = T.minFilter = THREE.LinearFilter;
    T.needsUpdate = true;
    waterU.uReedC.value = T;
  }
  // 形の株：板1枚分（幅約2.3m）に、茎9本と、弧を描いて垂れる葉、片側へなびく穂。茎と穂の毛はいつもこちらを向く細い帯で描く
  const NC = { high: 420, mid: 260, low: 130 }[QUAL] || 260, // 立てる株の数の上限
    NEAR_R = QUAL === "high" ? 34 : 26, // 形の株で描く距離（作品の単位。数が足りないときは、これより縮める）
    clumpG = (() => {
      const P = [],
        N = [],
        A = [],
        I = [],
        R = rnd(4242),
        // role 0 茎・1 葉・2 穂。hw＝帯の半幅（茎と穂は画面の横へ、葉は面の中で広げてある）。sh＝その茎の明るさ
        v = (x, y, z, nx, ny, nz, role, hw, sh) => (P.push(x, y, z), N.push(nx, ny, nz), A.push(role, hw, sh, R.q), P.length / 3 - 1),
        band = (pts, role, w0, w1, sh) => {
          pts.forEach(([x, y, z], i) => {
            const w = w0 + ((w1 - w0) * i) / (pts.length - 1),
              a = v(x, y, z, 0, 1, 0, role, -w, sh);
            v(x, y, z, 0, 1, 0, role, w, sh);
            if (i) I.push(a - 2, a - 1, a, a - 1, a + 1, a);
          });
        };
      for (let n = 0; n < 9; n++) {
        const bx = (R() + R() - 1) * 1.05,
          bz = (R() - 0.5) * 0.9,
          h = 0.72 + R() * 0.28, // 高さは板の高さとの比
          la = R() * 6.28,
          lb = (0.04 + R() * 0.16) * 4,
          sh = 0.82 + R() * 0.3,
          at = (t) => [bx + Math.cos(la) * lb * t * t, h * t, bz + Math.sin(la) * lb * t * t];
        R.q = R();
        band([0, 0.3, 0.6, 0.85, 1].map(at), 0, 0.021, 0.009, sh);
        for (let k = 0; k < 5; k++) {
          const t = 0.28 + (0.66 * (k + R() * 0.7)) / 5,
            [x, y, z] = at(t),
            a = k * 2.6 + R() * 1.4,
            L = (0.55 + R() * 0.35) * (1.15 - t * 0.5),
            ca = Math.cos(a),
            sa = Math.sin(a),
            // 付け根から斜め上へ、途中から先が垂れる（高さは板の高さ約4mとの比）
            q = [0, 0.4, 0.75, 1].map((u) => [x + ca * L * u, y + (0.42 * u - 0.62 * u * u) * L * 0.3, z + sa * L * u]),
            wd = [0.009, 0.018, 0.012, 0.001];
          R.q = R();
          q.forEach(([qx, qy, qz], i) => {
            const nn = [-ca * (0.42 - 1.24 * [0, 0.4, 0.75, 1][i]) * 1.2, 1, -sa * (0.42 - 1.24 * [0, 0.4, 0.75, 1][i]) * 1.2],
              e = v(qx - sa * wd[i], qy, qz + ca * wd[i], ...nn, 1, 0, sh);
            v(qx + sa * wd[i], qy, qz - ca * wd[i], ...nn, 1, 0, sh);
            if (i) I.push(e - 2, e - 1, e, e - 1, e + 1, e);
          });
        }
        const [tx, ty, tz] = at(1),
          pa = R() * 6.28;
        R.q = R();
        for (let k = 0; k < 9; k++) {
          const u = k / 8,
            s0 = ty - 0.075 * u,
            o = 0.05 + 0.1 * Math.sin(Math.min(1, u * 1.1 + 0.15) * 3),
            b = pa + (R() - 0.5) * 1.6;
          band(
            [
              [tx, s0, tz],
              [tx + Math.cos(b) * o * 0.7, s0 + 0.012, tz + Math.sin(b) * o * 0.7],
              [tx + Math.cos(b) * o * 1.5, s0 - 0.022, tz + Math.sin(b) * o * 1.5],
            ],
            2,
            0.012,
            0.02,
            sh * (0.9 + R() * 0.25),
          );
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute("aRd", new THREE.Float32BufferAttribute(A, 4));
      g.setIndex(I);
      return g;
    })(),
    clumpU = { uCS: { value: new THREE.Color() }, uCL: { value: new THREE.Color() }, uCP: { value: new THREE.Color() }, uShow: { value: new THREE.Vector2(1, 1) } }, // 茎・葉・穂の色、葉と穂を残す割合
    clumpM = (() => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, LITE, clumpU, { uRS: roofSnowU });
        for (const k of ["uT", "uFish", "uW", "uReedN", "uBack"]) sh.uniforms[k] = reedU[k];
        sh.vertexShader = sh.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\n" + FISH_SHAKE + REED_SWAP + LITE_GLSL + REED_SKY + "uniform float uT,uRS;uniform vec2 uW,uShow;uniform vec3 uCS,uCL,uCP;attribute vec4 aRd;varying vec3 vRC;",
          )
          .replace(
            "#include <project_vertex>",
            // 板のヨシと同じなびき方（高い所ほど大きく、風の帯で大きく揺れる）。葉はそれぞれ少し遅れて震える
            `mat4 mi_=modelMatrix*instanceMatrix;vec4 wp=mi_*vec4(transformed,1.);vec2 cc_=(mi_*vec4(0.,0.,0.,1.)).xz;float hh=clamp(transformed.y,0.,1.1);
vec2 wd_=normalize(uW+1e-4);float gb=smoothstep(.45,1.,sin(dot(wp.xz,wd_)*.045-uT*1.25+sin(wp.x*.013+wp.z*.011)*2.));
float sw=(.35+.65*sin(uT*1.6+wp.x*.35+wp.z*.27)+.3*sin(uT*.6+dot(wp.xz,wd_)*.08)+gb*1.4)*hh*hh;wp.xz+=uW*sw;
wp.xz+=fishShake(wp.xz,uT)*hh*.12;
if(aRd.x>.5)wp.y+=sin(uT*(2.2+aRd.w*1.6)+aRd.w*40.)*length(uW)*.05*length(transformed.xz);
vec3 tc_=wp.xyz-cameraPosition;float dc_=length(tc_);
// 細い帯は画面の横へ広げる。離れても1画素より細くならないように（ちらつき止め）。間近では、本物の茎（太さ約1.5cm）と穂の毛に近い細さまで絞る
vec3 sd_=normalize(vec3(tc_.z,0.,-tc_.x)+1e-5);wp.xyz+=sd_*sign(aRd.y)*max(abs(aRd.y)*mix(aRd.x>1.5?.24:.36,1.,smoothstep(2.,12.,dc_)),step(1e-5,abs(aRd.y))*dc_*.00042);
// カメラのすぐ前の葉と茎は、大きな板に見えるので、近づくほど1枚ずつ畳む
float cl_=smoothstep(1.5+2.4*aRd.w,2.6+3.4*aRd.w,dc_);if(aRd.x>.5)wp.xz=mix(cc_,wp.xz,.35+.65*cl_);
float keep_=step(.02,aRd.x<.5?smoothstep(.7,1.,dc_/(1.6+2.2*aRd.w)):cl_);keep_*=aRd.x<.5?1.:aRd.x<1.5?step(aRd.w,uShow.x):step(aRd.w,uShow.y);
wp.xyz=mix(cc_.xyy*vec3(1.,0.,1.)+vec3(0.,-50.,0.),wp.xyz,reedNear(cc_)*keep_);
vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
vec3 n_=normalize(mat3(mi_)*vec3(normal.x,normal.y*4.,normal.z)+1e-5),tv_=normalize(vec3(-tc_.x,0.,-tc_.z)+1e-5);
if(aRd.x<.5||aRd.x>1.5)n_=normalize(tv_*.75+vec3(0.,.35+.3*hh,0.));else n_*=dot(n_,-tc_)<0.?-1.:1.;
vec3 b_=aRd.x<.5?uCS:aRd.x<1.5?uCL:uCP;
if(uRS>0.)b_=mix(mix(b_,dot(b_,vec3(.34,.5,.16))*vec3(1.08,.96,.8),uRS*.5),vec3(.84,.86,.89),uRS*(aRd.x<.5?.04:.26)*smoothstep(.2,.8,aRd.w));
vRC=aRd.z*(reedSky(b_)*lite(n_,.4)+b_*lamp(wp.xyz))*(.6-.15*uBack+(.45+.15*uBack)*smoothstep(0.,.75,hh)); // 曇りの日は、根もとの暗がりも浅い
// 葉と穂は、日を背にすると透けて明るい
if(aRd.x>.5)vRC+=b_*uLS*pow(max(dot(normalize(tc_),uLD),0.),3.)*.32*hh;`,
          );
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRC;").replace("#include <map_fragment>", "diffuseColor.rgb*=vRC;");
      };
      return m;
    })(),
    clumps = new THREE.InstancedMesh(clumpG, clumpM, NC);
  clumps.userData.noChunk = true;
  clumps.userData.noRefl = true;
  clumps.frustumCulled = false;
  clumps.count = 0;
  scene.add(clumps);
  // 小魚の波紋：水面に寝かせた輪。広がりながら薄れる
  const NR = 24,
    ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.35 }),
    rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2), ringM, NR),
    rs = Array.from({ length: NR }, () => ({ a: -1, x: 0, z: 0 }));
  rings.userData.noChunk = true;
  rings.userData.noRefl = true;
  rings.frustumCulled = false;
  rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NR * 3), 3);
  scene.add(rings);
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    c = new THREE.Color(),
    // 茎・葉・穂の色と、葉・穂を残す割合（株の絵 reedTex と同じ調子に）
    LOOKS = {
      summer: [0x6e7e53, 0x788f5c, 0x7a6a50, 1, 0],
      spring: [0x869f5c, 0x92ae62, 0, 1, 0],
      early: [0x7a804e, 0x7c864e, 0x866a64, 1, 0.8],
      autumn: [0xa48e60, 0x988c56, 0x9c826c, 1, 0.8],
      winter: [0xb6a078, 0xbca880, 0xc8b898, 0.35, 0.8],
    };
  // ヨシの先から落ちたしずくの輪（43f-fragments.js から）
  G.dropRing = (x, z) => {
    const r = rs.find((q) => q.a < 0);
    if (r) (r.x = x), (r.z = z), (r.a = 0.25);
  };
  // 大きくゆっくり広がる一つの輪（日暮れの鐘の余韻：43g-prayer.js から）
  G.wideRing = (x, z) => {
    const r = rs.find((q) => q.a < 0);
    if (r) (r.x = x), (r.z = z), (r.a = 0), (r.k = 3.2), (r.sp = 11);
  };
  // 魚の跳ねた輪（秋の河口のビワマス：43n-fishing.js から）。小魚よりひとまわり大きい
  G.fishRing = (x, z) => {
    const r = rs.find((q) => q.a < 0);
    if (r) (r.x = x), (r.z = z), (r.a = 0), (r.k = 1.7), (r.sp = 5.5);
  };
  let at = null,
    kindNow = "",
    near = [],
    nearR = 0,
    nextFish = 0;
  onFrame(133, (f) => {
    const mo = f.c.month,
      kind = REED_MONTH[mo],
      tall = kind !== "cut" && kind !== "burnt" && REED_CUT[mo] === 0,
      cx = camera.position.x,
      cz = camera.position.z;
    const show = tall && !isFar;
    if (kind !== kindNow && LOOKS[kind]) {
      const L = LOOKS[(kindNow = kind)];
      clumpU.uCS.value.set(L[0]);
      clumpU.uCL.value.set(L[1]);
      clumpU.uCP.value.set(L[2]);
      clumpU.uShow.value.set(L[3], L[4]);
      at = null;
    }
    // 置き直す：カメラのそばのまとまり（16-terrain-4-reeds-1-beds.js の G.reedCells）の、板の1枚ずつの所へ。近い順に数の上限まで
    if (!at || Math.hypot(at[0] - cx, at[1] - cz) > 5) {
      at = [cx, cz];
      near = reedPts.filter(([x, y]) => Math.abs(x * S - cx) < 120 && Math.abs(y * S - cz) < 120); // 波紋にも使う
      const hk = kind === "spring" ? 0.6 : 1,
        L = [],
        lim = NEAR_R + 6;
      for (let a = Math.floor((cx - lim) / 32); a <= Math.floor((cx + lim) / 32); a++)
        for (let b = Math.floor((cz - lim) / 32); b <= Math.floor((cz + lim) / 32); b++)
          for (const q of G.reedCells.get(a * 65536 + b) || [])
            REED_CARDS.forEach((k, i) => {
              if (QUALITY.reedPlanes === 2 && i > 5) return;
              const x = q[0] + q[2] * k.x + q[3] * k.z,
                z = q[1] + q[4] * k.x + q[5] * k.z,
                d = Math.hypot(x - cx, z - cz);
              if (d < lim) L.push([d, x, z, q, k]);
            });
      L.sort((p, q) => p[0] - q[0]);
      const n = Math.min(NC, L.length);
      nearR = L.length > NC ? L[NC][0] - 5 : NEAR_R; // 立てきれないときは、境目を手前に寄せる（5＝次に置き直すまでに動く分）
      for (let i = 0; i < n; i++) {
        const [, x, z, q, k] = L[i],
          s = Math.hypot(q[2], q[4]);
        M.compose(V.set(x, 0, z), Q.setFromEuler(E.set(0, Math.atan2(q[3], q[5]) - k.a, 0)), Sc.set(s, k.h * q[6] * hk, s));
        clumps.setMatrixAt(i, M);
      }
      clumps.count = n;
      clumps.instanceMatrix.needsUpdate = true;
    }
    clumps.visible = show && clumps.count > 0;
    clumps.position.y = reeds.position.y;
    reedU.uReedN.value = show ? Math.max(0, nearR) : 0;
    // 小魚の波紋：ヨシの近くの水面に。朝夕に多く、真夜中や雨の日は少ない
    const h = f.c.phase * 24,
      rate = (0.55 + 1.3 * Math.max(0, 1 - Math.abs(h - 6.5) / 2.5) + 1.2 * Math.max(0, 1 - Math.abs(h - 18) / 2.5)) * (f.wxNow.rain > 0.3 ? 0.3 : 1) * (h < 4 || h > 22 ? 0.2 : 1);
    if (!isFar && near.length && f.t > nextFish && mo >= 3 && mo <= 10) {
      nextFish = f.t + (1.5 + Math.random() * 4) / rate / (mo === 4 || mo === 5 ? 2.5 : 1); // 5〜6月は産卵で浅瀬の波紋が増える
      const r = rs.find((q) => q.a < 0);
      if (r) {
        const p = near[Math.floor(Math.random() * near.length)],
          a = Math.random() * 6.28,
          d = 6 + Math.random() * 10; // ヨシの縁の少し沖
        r.x = p[0] * S + Math.cos(a) * d;
        r.z = p[1] * S + Math.sin(a) * d;
        if (inLake(r.x / S, r.z / S)) r.a = 0;
      }
    }
    let n = 0;
    for (const r of rs) {
      if (r.a < 0) continue;
      r.a += f.dt / (r.sp || 3.6); // 波紋はゆっくり広がって消える
      if (r.a >= 1) {
        r.a = -1;
        r.k = r.sp = 0;
        continue;
      }
      const s = (0.25 + r.a * 1.6) * (r.k || 1);
      M.compose(V.set(r.x, water.position.y + 0.06, r.z), Q.identity(), Sc.set(s, 1, s));
      rings.setMatrixAt(n, M);
      rings.setColorAt(n++, c.setScalar((1 - r.a) * (r.k ? 0.55 * Math.sin(Math.PI * Math.min(1, r.a * 4)) ** 0.5 : 1) * (0.25 + 0.75 * Math.min(1, f.day * 2.5))));
    }
    rings.count = n;
    rings.instanceMatrix.needsUpdate = true;
    rings.instanceColor.needsUpdate = true;
  });
}

// 柿の木：集落の家の脇に、秋（10〜12月）は葉の落ちた枝に橙の実が残る。誰も採らない実が、暮らしの気配になる
{
  const R = rndFor("kaki"),
    P = [];
  for (const h of houses) {
    if (h.kind && h.kind !== "house") continue;
    if (bHash(h.x - 9, h.y + 4) > 0.06) continue;
    const a = R() * 6.28,
      d = Math.max(h.w, h.d) * 0.7 + 3,
      x = h.x + (Math.cos(a) * d) / S,
      y = h.y + (Math.sin(a) * d) / S;
    if (inLake(x, y) || inRiver(x, y)) continue;
    P.push([x, y]);
  }
  placeLog("柿の木", "land", P);
  // 枝：幹と、斜めに張った枝（4本）。実：小さな橙の玉を枝先に
  const trunkG = new THREE.CylinderGeometry(0.12, 0.2, 2.6, 5).translate(0, 1.3, 0),
    branchG = new THREE.CylinderGeometry(0.04, 0.08, 2.2, 4).translate(0, 1.1, 0),
    fruitG = new THREE.SphereGeometry(0.11, 6, 4),
    bm = fitGround(new THREE.MeshLambertMaterial({ color: 0x4a3a2e })),
    fm = fitGround(new THREE.MeshLambertMaterial({ color: 0xe8701e, emissive: 0x2a1004 })),
    NB = 4,
    NF = 14,
    tr = new THREE.InstancedMesh(trunkG, bm, Math.max(1, P.length)),
    br = new THREE.InstancedMesh(branchG, bm, Math.max(1, P.length * NB)),
    fr = new THREE.InstancedMesh(fruitG, fm, Math.max(1, P.length * NF)),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(1, 1, 1);
  P.forEach(([x, y], i) => {
    const gy = landY(x, y),
      px = x * S,
      pz = y * S;
    M.compose(V.set(px, gy, pz), Q.identity(), Sc.set(1, 1, 1));
    tr.setMatrixAt(i, M);
    for (let k = 0; k < NB; k++) {
      const a = (k / NB) * 6.28 + R(),
        tilt = 0.6 + R() * 0.4;
      Q.setFromEuler(E.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt));
      M.compose(V.set(px, gy + 2.3, pz), Q, Sc.set(1, 0.9 + R() * 0.4, 1));
      br.setMatrixAt(i * NB + k, M);
      for (let j = 0; j < NF / NB; j++) {
        const u = 0.45 + R() * 0.55,
          tip = new THREE.Vector3(0, 2.2 * u, 0).applyQuaternion(Q);
        M.compose(V.set(px + tip.x + (R() - 0.5) * 0.3, gy + 2.3 + tip.y - 0.12, pz + tip.z + (R() - 0.5) * 0.3), Q.identity(), Sc.setScalar(0.85 + R() * 0.3));
        fr.setMatrixAt(Math.min(P.length * NF - 1, i * NF + k * Math.floor(NF / NB) + j), M);
      }
    }
  });
  for (const m of [tr, br, fr]) {
    m.count = m === tr ? P.length : m === br ? P.length * NB : P.length * NF;
    m.castShadow = QUALITY.treeShadow;
    scene.add(m);
  }
  onFrame(134, (f) => {
    const mo = f.c.month;
    tr.visible = br.visible = true;
    fr.visible = mo >= 9 && mo <= 11; // 実は秋から冬のはじめ
    // 春〜夏は葉が茂る季節なので枝だけでは寂しい：その間は木ごと隠す（ほかの木が茂っている）
    tr.visible = br.visible = mo >= 9 || mo <= 2;
  });
}
