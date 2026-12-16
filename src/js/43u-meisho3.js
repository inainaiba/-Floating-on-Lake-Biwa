/* ---------- 湖の名所 その3（2026年12月）：早崎内湖ビオトープ・瀬田の唐橋 ----------
   ・早崎内湖ビオトープ（長浜）：干拓して田にした内湖を、もう一度水辺に戻している所。浅い池がいくつか、縁にヨシ。
     冬（11〜2月）はコハクチョウと、黒っぽい雁がゆっくり浮かぶ。ヨシと内湖を取り戻すことの、言葉にしない例として
   ・瀬田の唐橋：瀬田川をまたぐ橋。唐茶色の欄干に、擬宝珠（ぎぼし）の並ぶ親柱。湖からは見えないが、瀬田川の口へ寄ると遠くに
   位置は 03b-meisho-sites.js（HAYAZAKI・KARAHASHI）。家と木は meisho2Clear でどける。入切は LOOK.show.hayazaki・karahashi */
// ---------- 早崎内湖ビオトープ
if (LOOK.show.hayazaki) {
  const R = rndFor("hayazaki"),
    [hx, hy] = HAYAZAKI,
    // 池：中心のずれ（実寸m）・半径・縦横の比
    PONDS = [
      [0, 0, 150, 0.7],
      [-210, 120, 95, 0.8],
      [170, -150, 85, 0.65],
    ],
    waterM = new THREE.MeshLambertMaterial({ color: 0x7d97a0, side: THREE.DoubleSide }),
    mudM = new THREE.MeshLambertMaterial({ color: 0x6b6a52, side: THREE.DoubleSide }),
    grp = new THREE.Group(),
    rim = [];
  // 縁を揺らした円板（地面に沿わせる）。泥の縁を一回り大きく下に敷く
  const disc = (ox, oy, r, k, rot, lift, m, grow) => {
    const N = 40,
      P = [],
      I = [],
      ph = [R() * 6, R() * 6];
    P.push((hx + ox) * S, landY(hx + ox, hy + oy) + lift, (hy + oy) * S);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.28,
        rr = (r + grow) * (1 + 0.16 * Math.sin(a * 3 + ph[0]) + 0.08 * Math.sin(a * 5 + ph[1])),
        lx = Math.cos(a) * rr,
        ly = Math.sin(a) * rr * k,
        x = hx + ox + lx * Math.cos(rot) - ly * Math.sin(rot),
        y = hy + oy + lx * Math.sin(rot) + ly * Math.cos(rot);
      P.push(x * S, landY(x, y) + lift, y * S);
      if (!grow) rim.push([x, y, a]);
      I.push(0, 1 + i, 1 + ((i + 1) % N));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    grp.add(new THREE.Mesh(g, m));
  };
  const rots = PONDS.map(() => R() * 3.14);
  PONDS.forEach(([ox, oy, r, k], i) => disc(ox, oy, r, k, rots[i], 0.16, mudM, 22));
  PONDS.forEach(([ox, oy, r, k], i) => disc(ox, oy, r, k, rots[i], 0.24, waterM, 0));
  mergeStatic(grp);
  scene.add(grp);
  placeLog("早崎内湖ビオトープ", "land", [[hx, hy]]);
  // 縁のヨシ：池の縁に沿って、ところどころ途切れる帯
  const rp = rim.filter(([x, y, a]) => Math.sin(a * 2 + x * 0.01) > -0.4);
  const NR = rp.length * 2,
    rd = new THREE.InstancedMesh(reedGeo, reedMat(), Math.max(1, NR));
  {
    const M = new THREE.Matrix4();
    let n = 0;
    for (const [x, y] of rp)
      for (let k = 0; k < 2; k++) {
        const s = 0.55 + R() * 0.25,
          px = x + (R() - 0.5) * 14,
          py = y + (R() - 0.5) * 14;
        M.makeRotationY(R() * 3.14).premultiply(new THREE.Matrix4().makeScale(s, s, s));
        M.setPosition(px * S, landY(px, py) + 0.1, py * S);
        rd.setMatrixAt(n++, M);
      }
    rd.count = n;
  }
  scene.add(rd);
  G.reedExtra = [rd]; // 49-frame-sky-light.js：ヨシの季節の絵と明るさ
  // 冬の水鳥：コハクチョウ（白）と雁（黒っぽい茶）。池の上をゆっくり漂う
  const birdG = (() => {
    const parts = [
      new THREE.SphereGeometry(0.5, 8, 6).scale(1, 0.55, 1.6).translate(0, 0.22, 0), // 胴
      new THREE.CylinderGeometry(0.07, 0.1, 0.75, 5).rotateX(-0.25).translate(0, 0.62, 0.55), // 首
      new THREE.SphereGeometry(0.12, 6, 4).scale(1, 0.9, 1.5).translate(0, 0.98, 0.68), // 頭
    ];
    const g = new THREE.BufferGeometry(),
      pos = [],
      idx = [];
    let o = 0;
    for (const q of parts) {
      pos.push(...q.attributes.position.array);
      idx.push(...q.index.array.map((v) => v + o));
      o += q.attributes.position.count;
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  const NB = 22,
    fowl = new THREE.InstancedMesh(birdG, new THREE.MeshLambertMaterial({ color: 0xffffff }), NB),
    fb = [];
  for (let i = 0; i < NB; i++) {
    const p = PONDS[i % 2],
      goose = i >= 14;
    fb.push({ p, rot: rots[i % 2], a: R() * 6.28, r: 0.2 + R() * 0.55, v: (R() - 0.5) * 0.004, sc: goose ? 0.75 : 1 });
    fowl.setColorAt(i, new THREE.Color(goose ? 0x4a4036 : 0xf4f3ee));
  }
  fowl.visible = false;
  scene.add(fowl);
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  onFrame(134, (f) => {
    const mo = f.c.month;
    fowl.visible = (mo >= 10 || mo <= 1) && !isFar;
    if (!fowl.visible) return;
    fb.forEach((b, i) => {
      b.a += b.v * f.dt * 6;
      const [ox, oy, r, k] = b.p,
        lx = Math.cos(b.a) * r * b.r,
        ly = Math.sin(b.a) * r * b.r * k,
        x = hx + ox + lx * Math.cos(b.rot) - ly * Math.sin(b.rot),
        y = hy + oy + lx * Math.sin(b.rot) + ly * Math.cos(b.rot);
      M.compose(V.set(x * S, landY(x, y) + 0.22, y * S), Q.setFromAxisAngle(UP, -b.a + (b.v > 0 ? 0 : Math.PI)), Sc.setScalar(b.sc));
      fowl.setMatrixAt(i, M);
    });
    fowl.instanceMatrix.needsUpdate = true;
  });
}
// ---------- 瀬田の唐橋
if (LOOK.show.karahashi) {
  const [kx, ky] = KARAHASHI;
  // 川の幅：橋の線（東西）の上で、川の水面が続く所
  let x0 = null,
    x1 = null;
  for (let d = 0; d <= 400; d += 2) {
    if (x1 === null && inRiver(kx + d, ky) && !inRiver(kx + d + 2, ky)) x1 = kx + d;
    if (x0 === null && inRiver(kx - d, ky) && !inRiver(kx - d - 2, ky)) x0 = kx - d;
  }
  if (x0 !== null && x1 !== null && x1 > x0) {
    const grp = new THREE.Group(),
      a = x0 - 18,
      b = x1 + 18,
      L = b - a,
      wy = landY((x0 + x1) / 2, ky) + 0.8, // 川の水面（26b-rivers.js と同じ）
      // 桁の上の高さ：川の上は水面から約5m、中ほどがわずかに高い。両岸は地面へ
      deckY = (x) => {
        const u = (x - a) / L;
        return Math.max(wy + 5 + 1.2 * Math.sin(u * Math.PI), landY(x, ky) + 0.4);
      },
      W = 12, // 幅（実物大）
      N = 40,
      woodM = new THREE.MeshLambertMaterial({ color: 0x8a5a36 }), // 唐茶色の欄干
      concM = new THREE.MeshLambertMaterial({ color: 0xb7b2a6 }),
      giboM = new THREE.MeshLambertMaterial({ color: 0x55664f }); // 青銅の擬宝珠
    // 桁：短い箱をつないで、ゆるい弧に
    for (let i = 0; i < N; i++) {
      const xa = a + (L * i) / N,
        xb = a + (L * (i + 1)) / N,
        ya = deckY(xa),
        yb = deckY(xb),
        len = Math.hypot((xb - xa) * S, yb - ya),
        m = new THREE.Mesh(new THREE.BoxGeometry(len + 0.05, 1.2, W), concM);
      m.position.set(((xa + xb) / 2) * S, (ya + yb) / 2 - 0.6, ky * S);
      m.rotation.z = Math.atan2(yb - ya, (xb - xa) * S);
      grp.add(m);
      for (const s of [-1, 1]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(len + 0.05, 0.22, 0.25), woodM); // 笠木
        r.position.set(((xa + xb) / 2) * S, (ya + yb) / 2 + 1.05, ky * S + s * (W / 2 - 0.2));
        r.rotation.z = m.rotation.z;
        grp.add(r);
        const r2 = r.clone(); // 中ほどの貫
        r2.position.y -= 0.55;
        grp.add(r2);
      }
    }
    // 親柱と擬宝珠：欄干に一定の間隔で
    const giboG = new THREE.SphereGeometry(0.28, 8, 6).scale(1, 1.25, 1),
      tipG = new THREE.ConeGeometry(0.1, 0.35, 6),
      postG = new THREE.BoxGeometry(0.32, 1.35, 0.32);
    for (let x = a; x <= b + 0.1; x += L / 12)
      for (const s of [-1, 1]) {
        const y = deckY(x),
          z = ky * S + s * (W / 2 - 0.2);
        const p = new THREE.Mesh(postG, woodM);
        p.position.set(x * S, y + 0.6, z);
        grp.add(p);
        const g = new THREE.Mesh(giboG, giboM);
        g.position.set(x * S, y + 1.45, z);
        grp.add(g);
        const t = new THREE.Mesh(tipG, giboM);
        t.position.set(x * S, y + 1.8, z);
        grp.add(t);
      }
    // 橋脚：川の中に、短い間隔で
    for (let x = x0 + 25; x < x1 - 15; x += 45) {
      const y = deckY(x),
        p = new THREE.Mesh(new THREE.BoxGeometry(1.4, y - wy + 2, W * 0.8), concM);
      p.position.set(x * S, (y + wy - 2) / 2 - 1, ky * S);
      grp.add(p);
    }
    mergeStatic(grp);
    grp.traverse((o) => o.isMesh && (o.receiveShadow = true));
    scene.add(grp);
    placeLog("瀬田の唐橋の袂", "land", [
      [a - 6, ky],
      [b + 6, ky],
    ]);
    G.karahashi = grp; // 確認用
  } else placeLog("瀬田の唐橋（川が見つからない）", "land", [[kx, ky]]);
}
