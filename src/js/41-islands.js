G.isl = (() => {
  const R = rnd(3131),
    rk = [],
    tr = [];
  for (const poly of islands) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [x1, y1] = poly[i],
        [x2, y2] = poly[i + 1];
      const L = Math.hypot(x2 - x1, y2 - y1);
      for (let s = 0; s < L; s += 14) {
        const u = s / L,
          x = x1 + (x2 - x1) * u,
          y = y1 + (y2 - y1) * u;
        for (let k = 0; k < 2; k++) {
          const a = R() * 6.28,
            r = R() * 10;
          if (!okiZone(x, y) && Math.hypot(x - PORT_SITES[1][0], y - PORT_SITES[1][1]) > 160) rk.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 0.6 + R() * 1.1]);
        }
      }
    }
    let cx = 0,
      cy = 0;
    for (const p of poly) {
      cx += p[0];
      cy += p[1];
    }
    cx /= poly.length;
    cy /= poly.length;
    let area = 0;
    for (let i = 0; i < poly.length - 1; i++) area += poly[i][0] * poly[i + 1][1] - poly[i + 1][0] * poly[i][1];
    // 島は岸から山の上まで木に覆われている（沖島・竹生島の写真のように、地肌がほとんど見えない）
    // 1か所に3本の木立で植える（1本ずつ並べると、丸い木がブロッコリーのように粒立って見える）
    const NT = Math.min(MOBILE ? 1100 : 2600, Math.max(170, Math.abs(area) / 2 / 330));
    // 島の外接長方形の中から一様に選び、輪郭の内側だけ使う（輪郭の頂点の多い側に偏らないように）
    let bx0 = 1e9,
      by0 = 1e9,
      bx1 = -1e9,
      by1 = -1e9;
    for (const [x, y] of poly) (bx0 = Math.min(bx0, x)), (by0 = Math.min(by0, y)), (bx1 = Math.max(bx1, x)), (by1 = Math.max(by1, y));
    for (let k = 0, got = 0; k < NT * 4 && got < NT; k++) {
      const x = bx0 + (bx1 - bx0) * R(),
        y = by0 + (by1 - by0) * R();
      if (!inPoly(x, y, poly)) continue;
      got++;
      if (inLake(x, y)) continue;
      const gy = isleH(x, y);
      if (gy === null) continue;
      if (okiZone(x, y) && gy < 3) continue;
      if (Math.hypot(x - PORT_SITES[1][0], y - PORT_SITES[1][1]) < 45) continue; // 竹生島の港の岸壁と石段（41b-chikubu-port.js）の上には木を立てない // 沖島の集落の平地（家並みと岸の道）には木を立てない。木は家の裏の山から
      tr.push([x, y, gy - 0.3, 0.8 + R() * 0.6, R()]);
    }
  }
  // 竹生島の北側の木は、巣をつくるカワウの糞で白く枯れている（近年よく知られた姿）。その一部を白っぽい色で別に描く
  const [ckx, cky] = ll(136.1434, 35.4221),
    dead = [];
  for (let i = tr.length - 1; i >= 0; i--) {
    const [x, y] = tr[i];
    if (Math.abs(x - ckx) < 450 && Math.abs(y - cky) < 450 && y < cky + 60 && R() < 0.55) dead.push(...tr.splice(i, 1));
  }
  thinQ(rk);
  const I = new THREE.InstancedMesh(
    stoneGeo(1),
    stoneMat(),
    Math.max(1, rk.length),
  );
  const M = new THREE.Matrix4(),
    Qq = new THREE.Quaternion(),
    E = new THREE.Euler(),
    c = new THREE.Color();
  rk.forEach(([x, y, s], i) => {
    M.compose(
      new THREE.Vector3(x * S, s * 0.25, y * S),
      Qq.setFromEuler(E.set(R() * 3, R() * 3, R() * 3)),
      new THREE.Vector3(s, s * 1.4, s),
    );
    I.setMatrixAt(i, M);
    I.setColorAt(i, stoneTone(c, (R() + R() + R()) % 1)); // 湖の岩：灰茶（白いと雪の塊に見える）
  });
  scene.add(I);
  // 島の木は遠くからも見えるように、消える距離を岸の木の2倍に（島の山肌が裸に見えないように）
  const NEAR = QUALITY.nearTrees[0] * 2,
    FAR = QUALITY.nearTrees[1] * 2,
    grove = { n: 3, size: 0.92, r: 6, far: FAR * 1.17, keep: 1, grow: 0, at: (x, y) => isleH(x, y) ?? 0 },
    // 松は、まとまって生える（広葉樹と1本おきに混ぜると、明暗の市松に見える）
    pineAt = ([x, y, , , r]) => Math.sin(x / 95 + 1.3) * Math.cos(y / 80) + 0.6 * Math.sin((x + y) / 52) + (r - 0.5) * 1.1 > 0.55;
  if (tr.length) {
    cardForest("pine", tr.filter(pineAt), 12, 7.5, NEAR, FAR, false, undefined, grove);
    cardForest("broad", tr.filter((p) => !pineAt(p)), 11, 9.5, NEAR, FAR, false, undefined, grove);
  }
  if (dead.length) cardForest("broad", dead, 10, 8, NEAR, FAR, false, [2.5, 1.7, 4.2], grove);
  return I;
})();

/* ---------- 沖島の南側：山を背に、湖に面して家が密に並ぶ漁村（石積みの護岸、舫われた白い漁船、電柱） ---------- */
G.okishima = (() => {
  if (!LOOK.show.okishima) return null;
  const R = rnd(5151),
    [ox, oy] = ll(136.065, 35.205);
  const I = ISLES.find((I) => Math.hypot((I.box[0] + I.box[2]) / 2 - ox, (I.box[1] + I.box[3]) / 2 - oy) < 2500);
  if (!I) return null;
  const poly = I.h,
    [a, , c] = I.box;
  // 村の岸：南向きで、島の西寄りの岸
  const segs = [];
  for (let i = 0; i < poly.length - 1; i++) {
    const [x1, y1] = poly[i],
      [x2, y2] = poly[i + 1],
      L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) continue;
    let nx = -(y2 - y1) / L,
      ny = (x2 - x1) / L;
    const mx = (x1 + x2) / 2,
      my = (y1 + y2) / 2;
    if (inPoly(mx + nx * 5, my + ny * 5, poly)) (nx = -nx), (ny = -ny); // 外向き（湖側）
    if (ny > 0.2 && mx < a + (c - a) * 0.55) segs.push({ x1, y1, x2, y2, L, nx, ny });
  }
  const g = new THREE.Group();
  scene.add(g);
  const roofM = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.7, map: G.roofTex || null }),
    stoneM = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.95 }),
    baseM = new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: 1 }),
    // 壁：潮風と雨で色の抜けた板張り（茶・焦げ茶・灰茶）が多く、ところどころ漆喰やモルタルの明るい壁
    WALLS = [0x8a6248, 0x76523a, 0x9a7250, 0x684e3c, 0xa07a58, 0x8a7460, 0xd0c4b0, 0xb89c82, 0xb8805e],
    wallMs = WALLS.map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })),
    winM = new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.3 }),
    // トタン屋根：錆びた赤茶と、塗り直した青
    rustM = new THREE.MeshStandardMaterial({ color: 0x8a4630, roughness: 0.8 }),
    blueM = new THREE.MeshStandardMaterial({ color: 0x4f6f8c, roughness: 0.6 }),
    netMs = [0xd88aa0, 0x5aa8a0, 0x4a78b8, 0xc8c070].map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 1 })),
    vinylM = new THREE.MeshStandardMaterial({ color: 0xe8ece8, roughness: 0.6 }),
    redM = new THREE.MeshStandardMaterial({ color: 0xc8341e, roughness: 0.7 }),
    blackM = new THREE.MeshStandardMaterial({ color: 0x1c1a1a, roughness: 0.8 }),
    woodM = new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 1 }),
    reedM = new THREE.MeshStandardMaterial({ color: 0xa8905e, roughness: 1 }),
    whiteM = new THREE.MeshStandardMaterial({ color: 0xf0f0ec, roughness: 0.5 }),
    tireM = new THREE.MeshStandardMaterial({ color: 0x1e1e20, roughness: 0.9 }),
    poleM = new THREE.MeshStandardMaterial({ color: 0x8a8880, roughness: 0.8 });

  const add = (o, x, y, z, ry = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.castShadow = o.receiveShadow = QUALITY.treeShadow;
    g.add(o);
    return o;
  };
  let houses = 0;
  const foot = []; // 家の足元（確認用：中心・幅・奥行き・向き、作品内の座標）
  for (const s of segs) {
    const tx = (s.x2 - s.x1) / s.L,
      ty = (s.y2 - s.y1) / s.L,
      rot = -Math.atan2(ty, tx);
    const Lw = s.L * S;
    // 石積みの護岸：水際に沿って
    {
      const mx = ((s.x1 + s.x2) / 2) * S - s.nx * 0.8,
        mz = ((s.y1 + s.y2) / 2) * S - s.ny * 0.8;
      add(new THREE.Mesh(new THREE.BoxGeometry(Lw + 0.4, 2.6, 2.4), stoneM), mx, -0.5, mz, rot);
      add(new THREE.Mesh(new THREE.BoxGeometry(Lw + 0.4, 0.25, 2.6), baseM), mx, 0.85, mz, rot);
    }
    // 家並み：岸から3列、山の斜面に重なるように。小さな家が軒を寄せ、奥へ行くほど少しずつ高い所に建つ
    for (let row = 0; row < 3; row++)
      for (let u = R() * 3; u < Lw; u += 6 + R() * 3) {
        if (R() < 0.16) continue;
        const off = 4.5 + row * 6.5 + R() * 2.2,
          wx = s.x1 * S + tx * u + -s.nx * off,
          wz = s.y1 * S + ty * u + -s.ny * off,
          gy = isleH(wx / S, wz / S);
        if (gy === null) continue;
        const turn = R() < 0.3, // 妻（三角の面）を湖に向ける家
          w = 5 + R() * 2.5,
          d = 4.5 + R() * 2,
          floors = R() < 0.65 ? 2 : 1,
          h = floors * 2.7,
          wm = wallMs[Math.floor(R() * wallMs.length)],
          rr = R(),
          rm = rr < 0.62 ? roofM : rr < 0.84 ? rustM : blueM,
          ry = rot + (turn ? Math.PI / 2 : 0),
          [W_, D_] = turn ? [d, w] : [w, d];
        // 家の四隅まで島の上に収まるときだけ建てる
        if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([u, v]) => isleH((wx + (u * w * 0.5 * Math.cos(rot) - v * d * 0.5 * Math.sin(rot)) * 1.05) / S, (wz + (-u * w * 0.5 * Math.sin(rot) - v * d * 0.5 * Math.cos(rot)) * 1.05) / S) === null)) continue;
        // 斜面に建つので、石の基礎で地面まで下ろす
        add(new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), baseM), wx, gy - 2, wz, rot);
        add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm), wx, gy + h / 2, wz, rot);
        // 窓：湖側の面に小さな窓を各階に二つ
        for (let f = 0; f < floors; f++)
          for (const k of [-0.25, 0.22]) {
            const ox = tx * w * k,
              oz = ty * w * k;
            add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, 0.8, 0.1), winM), wx + ox + s.nx * (d / 2 + 0.03), gy + 1.3 + f * 2.7, wz + oz + s.ny * (d / 2 + 0.03), rot);
          }
        // 一階の庇
        add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 1.1), rm), wx + s.nx * (d / 2 + 0.5), gy + 2.5, wz + s.ny * (d / 2 + 0.5), rot);
        // 屋根（切妻）：瓦が多く、ところどころ錆びたトタンや青いトタン
        add(gable(W_ + 0.8, D_ + 1, 1.3 + R() * 0.6, rm), wx, gy + h, wz, ry);
        foot.push([wx, wz, w, d, rot]);
        houses++;
      }
    // 岸の道に干した網（色とりどりの網の束）と、白いビニールの小屋
    for (let u = 4 + R() * 8; u < Lw - 4; u += 10 + R() * 12) {
      const wx = s.x1 * S + tx * u - s.nx * 2.6,
        wz = s.y1 * S + ty * u - s.ny * 2.6;
      if (R() < 0.18) {
        const v = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 5, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), vinylM);
        add(v, wx - s.nx * 1, 1, wz - s.ny * 1, rot);
        continue;
      }
      for (let k = 0; k < 2 + Math.floor(R() * 3); k++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.9 + R() * 0.8, 0.35 + R() * 0.35, 0.8 + R() * 0.5), netMs[Math.floor(R() * netMs.length)]);
        add(b, wx + tx * k * 1.1, 1.1, wz + ty * k * 1.1, rot + R() * 0.4);
      }
    }
    // 電柱：道に沿って
    for (let u = R() * 10; u < Lw; u += 18) {
      const wx = s.x1 * S + tx * u - s.nx * 1.2,
        wz = s.y1 * S + ty * u - s.ny * 1.2;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 10, 6), poleM), wx, 5.8, wz);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), poleM), wx, 10, wz, rot);
    }
    // 舫われた白い漁船：護岸に横付け、舷側に古タイヤ
    for (let u = 3 + R() * 5; u < Lw - 3; u += 8 + R() * 3) {
      if (R() < 0.15) continue;
      const wx = s.x1 * S + tx * u + s.nx * 1.8,
        wz = s.y1 * S + ty * u + s.ny * 1.8,
        bg = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.1, 2.1), whiteM);
      hull.position.y = 0.35;
      bg.add(hull);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4), whiteM);
      bow.scale.set(1, 0.55, 1);
      bow.position.set(4.6, 0.4, 0);
      bg.add(bow);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 1.6), whiteM);
      cab.position.set(-0.8 + R() * 1.6, 1.6, 0);
      bg.add(cab);
      const cw = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.5, 1.65), winM);
      cw.position.set(cab.position.x, 1.9, 0);
      bg.add(cw);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.5), poleM);
      mast.position.set(cab.position.x, 3.5, 0);
      bg.add(mast);
      // 漁の竿と枠：舳先と艫に細い竿を立て、上で横木を渡す。竿の先に小さな旗
      if (R() < 0.7) {
        const ph = 4 + R() * 2.5;
        for (const px of [2.8, -3]) {
          const q = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, ph), poleM);
          q.position.set(px, 0.9 + ph / 2, 0);
          bg.add(q);
        }
        const bar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 0.06), poleM);
        bar.position.set(-0.1, 0.9 + ph - 0.3, 0);
        bg.add(bar);
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.45, 0.7), netMs[Math.floor(R() * netMs.length)]);
        fl.position.set(2.8, 0.9 + ph - 0.25, 0.36);
        bg.add(fl);
      }
      for (let k = -1; k <= 1; k++) {
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 10), tireM);
        t.position.set(k * 2, 0.4, 1.07);
        bg.add(t);
      }
      bg.position.set(wx, 0, wz);
      placeLog("沖島の漁船", "water", [[wx / S, wz / S]]);
      bg.rotation.y = rot + (R() < 0.5 ? 0 : Math.PI);
      bg.userData.ph = R() * 6.28;
      g.add(bg);
    }
  }
  // 漁港の防波堤：村の西端の沖に、岸と平行な長い堤
  if (segs.length) {
    const s = segs[0],
      tx = (s.x2 - s.x1) / s.L,
      ty = (s.y2 - s.y1) / s.L;
    const bx = s.x1 * S + s.nx * 22 + tx * 20,
      bz = s.y1 * S + s.ny * 22 + ty * 20;
    add(new THREE.Mesh(new THREE.BoxGeometry(60, 2.2, 3), noRnd(() => solidSkin(new THREE.MeshLambertMaterial({ color: 0x9c988d }), { joint: 6, axis: [tx, ty] }))), bx, 0.1, bz, -Math.atan2(ty, tx)).userData.keep = true; // 肌の模様が向きを使うので、束ねない
  }
  // 浜の赤い鳥居：村の東の外れ、石の浜に湖を向いて立つ。脇に細い木の桟橋と、ひと群れのヨシ
  {
    const v = [];
    for (let i = 0; i < poly.length - 1; i++) {
      const [x1, y1] = poly[i],
        [x2, y2] = poly[i + 1],
        L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1) continue;
      let nx = -(y2 - y1) / L,
        ny = (x2 - x1) / L;
      const mx = (x1 + x2) / 2,
        my = (y1 + y2) / 2;
      if (inPoly(mx + nx * 5, my + ny * 5, poly)) (nx = -nx), (ny = -ny);
      if (ny > 0.2 && mx >= a + (c - a) * 0.6) v.push({ mx, my, nx, ny, d: mx - (a + (c - a) * 0.6) });
    }
    v.sort((p, q) => p.d - q.d);
    const q = v[Math.min(v.length - 1, 2)];
    if (q) {
      const bx = q.mx * S - q.nx * 3,
        bz = q.my * S - q.ny * 3,
        gy = isleH(bx / S, bz / S) ?? 0.8,
        ry = -Math.atan2(q.ny, q.nx) + Math.PI / 2, // 鳥居の貫は岸と平行
        ex = Math.cos(-ry + Math.PI / 2) * 0 + Math.cos(ry), // 岸に沿う向き
        ez = -Math.sin(ry);
      placeLog("沖島の浜の鳥居", "shore", [[bx / S, bz / S]]);
      const H = 6.2,
        Wd = 4.6;
      for (const k of [-1, 1]) {
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, H, 10), redM), bx + ex * k * Wd / 2, gy + H / 2, bz + ez * k * Wd / 2);
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 1.1, 10), blackM), bx + ex * k * Wd / 2, gy + 0.5, bz + ez * k * Wd / 2);
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.4, 10), stoneM), bx + ex * k * Wd / 2, gy, bz + ez * k * Wd / 2);
      }
      add(new THREE.Mesh(new THREE.BoxGeometry(Wd + 3.2, 0.35, 0.7), blackM), bx, gy + H + 0.55, bz, ry);
      add(new THREE.Mesh(new THREE.BoxGeometry(Wd + 2.6, 0.45, 0.55), redM), bx, gy + H + 0.15, bz, ry);
      add(new THREE.Mesh(new THREE.BoxGeometry(Wd + 2, 0.4, 0.35), redM), bx, gy + H - 1.1, bz, ry);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.3), redM), bx, gy + H - 0.5, bz, ry);
      // 細い木の桟橋：鳥居の脇から沖へ、杭の上に板
      const sx = bx - ex * 9,
        sz = bz - ez * 9;
      for (let k = 0; k < 9; k++) {
        const px = sx + q.nx * (k * 2.2 + 1),
          pz = sz + q.ny * (k * 2.2 + 1);
        for (const j of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2), woodM), px + ex * j * 0.7, 0.2 + (k % 3) * 0.1, pz + ez * j * 0.7);
      }
      add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 20), woodM), sx + q.nx * 10, 1.2, sz + q.ny * 10, Math.atan2(q.nx, q.ny));
      placeLog("沖島の桟橋", "water", [[(sx + q.nx * 15) / S, (sz + q.ny * 15) / S]]);
      // ヨシの群れ：鳥居の反対側の水際に、細い茎を束ねて
      for (let k = 0; k < 160; k++) {
        const r = Math.sqrt(R()) * 5,
          an = R() * 6.28,
          hh = 1.6 + R() * 1.4,
          px = bx + ex * 10 + Math.cos(an) * r + q.nx * 2,
          pz = bz + ez * 10 + Math.sin(an) * r + q.ny * 2;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, hh, 3), reedM);
        st.rotation.set((R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3);
        st.position.set(px, 0.6 + hh / 2, pz);
        g.add(st);
      }
    }
  }
  mergeStatic(g); // 家並み・護岸・漁船・電柱を材質ごとに束ねる
  return { g, houses, foot };
})();
