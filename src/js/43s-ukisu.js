/* ---------- カイツブリの浮巣（2026年12月）：琵琶湖の古い名「鳰（にお）の海」は、カイツブリ（鳰）から ----------
   初夏（5〜7月）、ヨシ原の縁の水面に、ヨシや水草の切れ端を積んだ小さな浮巣がぽつんと浮かぶ。
   親鳥は描かない（近づくと潜って離れる。巣のそばに小さな輪がひとつ残る）。巣には白い卵が見えるものと、水草をかぶせて隠したものがある。
   泳ぐカイツブリは 43b-birds-1-flocks.js。入切は LOOK.show.ukisu */
if (LOOK.show.ukisu) {
  const R = rndFor("ukisu");
  // 置き場所：ヨシの点から水の方へ少し出た、浅い所（ヨシ原ごとに間をあけて）
  const nests = [];
  for (let i = 0; i < reedPts.length && nests.length < 60; i += 37) {
    const [x, y] = reedPts[i];
    if (nests.some(([a, b]) => Math.hypot(a - x, b - y) < 600)) continue;
    const a0 = R() * 6.28;
    for (let k = 0; k < 8; k++) {
      const a = a0 + (k / 8) * 6.28,
        d = 14 + R() * 10,
        nx = x + Math.cos(a) * d,
        ny = y + Math.sin(a) * d,
        dp = depth(nx, ny);
      if (inMain(nx, ny) && dp > 0.2 && dp < 1.6) {
        nests.push([nx, ny, R() * 6.28, R() < 0.6]);
        break;
      }
    }
  }
  placeLog("カイツブリの浮巣", "water", nests.map(([x, y]) => [x, y]));
  // 巣：低い、いびつな円盤（上はくぼむ）。水草の色
  const ng = new THREE.CylinderGeometry(0.42, 0.55, 0.16, 12, 2);
  {
    const p = ng.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        r = Math.hypot(x, z),
        k = 1 + 0.15 * Math.sin(Math.atan2(z, x) * 3 + 1) + 0.08 * Math.sin(Math.atan2(z, x) * 7);
      p.setXYZ(i, x * k, y > 0 ? y - 0.08 * Math.max(0, 1 - r / 0.3) : y, z * k);
    }
    ng.computeVertexNormals();
  }
  const nestM = new THREE.MeshLambertMaterial({ color: 0x6b6a45 }),
    stickM = new THREE.MeshLambertMaterial({ color: 0x9c8a5e }),
    eggM = new THREE.MeshLambertMaterial({ color: 0xe8e4d6 });
  // 巣からはみ出したヨシの切れ端（細い棒を数本）
  const sg = new THREE.BoxGeometry(0.9, 0.025, 0.03);
  const N = Math.max(1, nests.length),
    nI = new THREE.InstancedMesh(ng, nestM, N),
    sI = new THREE.InstancedMesh(sg, stickM, N * 5),
    eI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4).scale(1, 0.8, 1.35), eggM, N * 3);
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(1, 1, 1);
  let ne = 0;
  nests.forEach(([x, y, a, eggs], i) => {
    M.compose(V.set(x * S, 0.03, y * S), Q.setFromEuler(E.set(0, a, 0)), Sc.set(1, 1, 1));
    nI.setMatrixAt(i, M);
    for (let k = 0; k < 5; k++) {
      const b = a + k * 1.3 + R() * 0.5,
        r = 0.25 + R() * 0.2;
      M.compose(V.set(x * S + Math.cos(b) * r, 0.1 + R() * 0.03, y * S + Math.sin(b) * r), Q.setFromEuler(E.set((R() - 0.5) * 0.2, -b + (R() - 0.5) * 1.2, 0)), Sc.set(0.6 + R() * 0.5, 1, 1));
      sI.setMatrixAt(i * 5 + k, M);
    }
    if (eggs)
      for (let k = 0; k < 2 + Math.floor(R() * 2); k++) {
        const b = R() * 6.28,
          r = 0.05 + R() * 0.06;
        M.compose(V.set(x * S + Math.cos(b) * r, 0.1, y * S + Math.sin(b) * r), Q.setFromEuler(E.set(0, R() * 6.28, 0)), Sc.set(1, 1, 1));
        eI.setMatrixAt(ne++, M);
      }
  });
  nI.count = nests.length;
  sI.count = nests.length * 5;
  eI.count = ne;
  const all = [nI, sI, eI];
  for (const m of all) {
    m.receiveShadow = true;
    m.userData.noChunk = true; // 水位に合わせて上下させる
    scene.add(m);
  }
  G.ukisu = nests; // 確認用
  G.ukisuM = all;
  // 近づくと、巣の脇に小さな輪がひとつ（親鳥が潜って離れた跡）。巣ごとに一度だけ
  const left = new Set();
  onFrame(148, (f) => {
    const mo = f.c.month,
      on = !isFar && mo >= 4 && mo <= 6;
    for (const m of all) {
      m.visible = on;
      m.position.y = water.position.y + Math.sin(f.t * 0.7) * 0.02; // 水に浮いて、わずかに揺れる
    }
    if (!on || !G.dropRing) return;
    for (let i = 0; i < nests.length; i++) {
      const [x, y] = nests[i];
      if (left.has(i) || Math.hypot(x - B.x, y - B.y) > 160) continue;
      left.add(i);
      G.dropRing(x * S + 1.2, y * S + 0.6);
    }
  });
}
