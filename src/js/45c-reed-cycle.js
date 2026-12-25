/* ---------- ヨシの一年のめぐり（2026年12月）：刈る → 束ねて運ぶ → 干す → 編む → 使う。人の姿は出さず、途中の物だけを置く ----------
   ・束を積んだ田舟：冬（12〜3月）、ヨシ原の水際の田舟のいくつかに、刈ったヨシの束が積んである（45-boats.js の田舟に載せる）
   ・葦簀（よしず）の編み場：冬、ヨシ原に近い集落の家の脇に、木の枠に掛けた編みかけの葦簀と、立てかけた束
   干した束（円錐に立てる）・ヨシ垣・夏の葦簀は 43d-reed-uses.js、ヨシ焼きは 38-seasonal-events.js、ヨシ灯りは 43h-reed-lanterns.js。
   入切は LOOK.show.reedCycle */
if (LOOK.show.reedCycle) {
  const R = rndFor("reed-cycle");
  // ヨシの束の模様：縦の筋と、縛った帯
  const tx = cvTex(64, 64, (g, w, h) => {
    g.fillStyle = "#bfa066";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      g.fillStyle = `rgba(${90 + Math.random() * 60},${70 + Math.random() * 40},30,${(0.15 + Math.random() * 0.3).toFixed(2)})`;
      g.fillRect(x, 0, 1, h);
    }
    g.fillStyle = "rgba(70,50,25,.55)";
    for (const y of [h * 0.3, h * 0.7]) g.fillRect(0, y, w, 2);
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  const mat = fitGround(new THREE.MeshLambertMaterial({ map: tx, color: 0xffffff, emissive: 0x15110a, side: THREE.DoubleSide }));
  const M = new THREE.Matrix4(),
    M0 = new THREE.Matrix4(),
    ONE = new THREE.Vector3(1, 1, 1),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    inWinter = (mo) => mo >= 11 || mo <= 2;
  // ---------- 束を積んだ田舟：田舟3艘に1艘。束は舟の長さに沿って寝かせ、2段に積む
  const boats = (G.boats.tabune || []).filter((_, i) => i % 3 === 0),
    PER = 7,
    slots = [];
  for (let k = 0; k < PER; k++) slots.push(k < 4 ? [(k - 1.5) * 0.24, 0.36, (R() - 0.5) * 0.3] : [(k - 5) * 0.24, 0.56, (R() - 0.5) * 0.3]);
  // 束：細長い円柱（長さ2.6m）。舟の向き（組み立ての z）に寝かせる
  const bg = new THREE.CylinderGeometry(0.13, 0.15, 2.6, 7, 1).rotateX(Math.PI / 2);
  {
    const uv = bg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2);
  }
  const load = new THREE.InstancedMesh(bg, mat, Math.max(1, boats.length * PER));
  load.userData.noChunk = true;
  load.frustumCulled = false;
  load.count = boats.length * PER;
  load.castShadow = QUALITY.treeShadow;
  load.receiveShadow = true;
  scene.add(load);
  // ---------- 葦簀の編み場：家の脇に、2本の柱と横木の枠。編みかけの葦簀（下の半分だけ編んである）を掛け、脇に束を立てかける
  const spots = [];
  const NEAR = 2500,
    nearReed = (x, y) => REED_SITES.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + NEAR);
  for (const h of houses) {
    if ((h.kind && h.kind !== "house") || bHash(h.x + 17, h.y - 5) > 0.05 || !nearReed(h.x, h.y)) continue;
    // 家の横（妻側）に少し離して
    const sx = Math.cos(h.rot),
      sz = Math.sin(h.rot),
      o = h.w * 0.5 + 1.6,
      x = h.x + (sx * o) / S,
      y = h.y + (sz * o) / S;
    if (inLake(x, y) || inRiver(x, y)) continue;
    spots.push([x, y, h.rot + Math.PI / 2 + (R() - 0.5) * 0.4]);
  }
  placeLog("葦簀の編み場", "land", spots.map(([x, y]) => [x, y]));
  const frameM = fitGround(new THREE.MeshLambertMaterial({ color: 0x5e4a38 }));
  // 枠：柱2本（高さ2.4m・幅3m）と横木。まとめて1つの形に
  const fg = (() => {
    const parts = [new THREE.BoxGeometry(0.1, 2.4, 0.1).translate(-1.5, 1.2, 0), new THREE.BoxGeometry(0.1, 2.4, 0.1).translate(1.5, 1.2, 0), new THREE.BoxGeometry(3.3, 0.09, 0.09).translate(0, 2.3, 0)];
    const pos = [],
      nrm = [];
    for (const p of parts) {
      const q = p.toNonIndexed();
      pos.push(...q.attributes.position.array);
      nrm.push(...q.attributes.normal.array);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    return g;
  })();
  // 編みかけの葦簀：横木から下へ、編んだ所（下の半分）と、上へ縦に並べただけのヨシ（すき間の多い板）
  const sg = new THREE.PlaneGeometry(2.8, 1.1).translate(0, 0.65, 0.02),
    tg = new THREE.PlaneGeometry(2.8, 1.1).translate(0, 1.75, 0.02);
  {
    const uv = tg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.5, uv.getY(i));
  }
  const looseM = new THREE.MeshLambertMaterial({ map: tx, color: 0xffffff, emissive: 0x15110a, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false });
  // 編んでいない所は、縦の筋のすき間を抜く
  looseM.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <alphatest_fragment>", "if (fract(vMapUv.x * 14.) > .55) discard;\n#include <alphatest_fragment>");
  };
  fitGround(looseM);
  const lean = new THREE.ConeGeometry(0.28, 2.5, 6, 1, true).translate(0, 1.25, 0);
  const n = Math.max(1, spots.length),
    fI = new THREE.InstancedMesh(fg, frameM, n),
    sI = new THREE.InstancedMesh(sg, mat, n),
    tI = new THREE.InstancedMesh(tg, looseM, n),
    lI = new THREE.InstancedMesh(lean, mat, n * 3);
  spots.forEach(([x, y, a], i) => {
    const gy = landY(x, y);
    Q.setFromEuler(E.set(0, -a, 0));
    M.compose(V.set(x * S, gy, y * S), Q, Sc.set(1, 1, 1));
    fI.setMatrixAt(i, M);
    sI.setMatrixAt(i, M);
    tI.setMatrixAt(i, M);
    // 脇に立てかけた束（3つ）
    for (let k = 0; k < 3; k++) {
      const ox = 2.1 + k * 0.45,
        lx = x * S + Math.cos(a) * ox,
        lz = y * S + Math.sin(a) * ox;
      M.compose(V.set(lx, gy - 0.05, lz), Q.setFromEuler(E.set(-0.18 + (R() - 0.5) * 0.1, -a + (R() - 0.5) * 0.6, (R() - 0.5) * 0.1, "YXZ")), Sc.setScalar(0.9 + R() * 0.2));
      lI.setMatrixAt(i * 3 + k, M);
    }
  });
  for (const m of [fI, sI, tI]) m.count = spots.length;
  lI.count = spots.length * 3;
  for (const m of [fI, sI, tI, lI]) {
    m.castShadow = QUALITY.treeShadow;
    m.receiveShadow = true;
    scene.add(m);
  }
  G.reedCycle = { boats: boats.map((b) => [b.position.x / S, b.position.z / S]), spots }; // 確認用
  onFrame(132, (f) => {
    const w = inWinter(f.c.month);
    fI.visible = sI.visible = tI.visible = lI.visible = w;
    load.visible = w && boats.length > 0;
    if (!load.visible || isFar) return;
    // 束は舟と一緒に揺れる
    let i = 0;
    for (const b of boats) {
      M0.compose(b.position, Q.setFromEuler(b.rotation), ONE);
      for (const [x, y, z] of slots) {
        M.makeTranslation(x, y, z).premultiply(M0);
        load.setMatrixAt(i++, M);
      }
    }
    load.instanceMatrix.needsUpdate = true;
  });
}
