/* ---------- ヨシ灯り（冬の夜）：刈り取ったヨシで編んだ灯籠を、ヨシ原の端の浜に一列に並べる ----------
   人の姿は出さず、置かれた灯りだけ。ヨシの茎のすき間から暖かい光がもれ、水面に小さく映る。
   ヨシ原（REED_SITES）ごとに1列。ヨシ帯の中ではなく、帯が途切れたすぐ先の浜（湖から見えるように）。
   読み込みの間は置き場所を計算するだけで、物は最初に灯る夜に作る（読み込みの乱数の順番を変えないため。00-head.js） */
{
  const R = rndFor("reed-lanterns"),
    rows = [], // 確認用：列の中心と陸の向き
    spots = []; // [x, y（実寸）, 向き, 背の倍率, 形 0=筒 1=円錐, 揺らぎの位相]
  for (const [cx, cy, r] of REED_SITES) {
    // ヨシ帯の端の先：中心から r〜r+3.5km の岸で、まわりにヨシがなく、いちばん中心に近い所（ヨシ帯は中心から r+1.5km ほどまで）
    let best = null,
      bd = 1e9;
    for (let i = 0; i < outer.length - 1; i++) {
      const [x1, y1] = outer[i],
        [x2, y2] = outer[i + 1];
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1 || Math.hypot(x1 - cx, y1 - cy) > r + 4000) continue;
      for (let s = 0; s < L; s += 40) {
        const x = x1 + ((x2 - x1) * s) / L,
          y = y1 + ((y2 - y1) * s) / L,
          d = Math.hypot(x - cx, y - cy);
        if (d < r || d > r + 3500 || d >= bd) continue;
        let reedy = false;
        for (let a = -120; a <= 120 && !reedy; a += 120) for (let b = -120; b <= 120 && !reedy; b += 120) reedy = inReeds(x + a, y + b);
        if (reedy) continue;
        const nx = -(y2 - y1) / L,
          ny = (x2 - x1) / L,
          sg = inLake(x + nx * 30, y + ny * 30) ? -1 : 1; // 陸の向き
        if (terrainAt(x + nx * sg * 60, y + ny * sg * 60) > 12 || houseNear(x + nx * sg * 15, y + ny * sg * 15, 30)) continue; // なだらかな浜だけ
        best = [x, y, (x2 - x1) / L, (y2 - y1) / L, nx * sg, ny * sg];
        bd = d;
      }
    }
    if (!best) continue;
    const [px, py, tx, ty, nx, ny] = best,
      N = 14 + Math.floor(R() * 7);
    rows.push([px + nx * 11, py + ny * 11, nx, ny]);
    // 間隔は 1.2〜3.2m（作品の中）で揺らし、ところどころ2つ寄り添わせる。列は岸に沿って少しうねる
    const us = [0];
    for (let k = 1; k < N; k++) us.push(us[k - 1] + (R() < 0.2 ? 0.7 + R() * 0.4 : 1.6 + R() * 1.6) / S);
    for (let k = 0; k < N; k++) {
      const u = us[k] - us[N - 1] / 2,
        off = 11 + Math.sin(k * 0.7 + R() * 0.6) * 3, // 水際から陸へ（実寸）
        x = px + tx * u + nx * off,
        y = py + ty * u + ny * off;
      if (inLake(x, y) || inRiver(x, y) || distShore(x, y) > 40) continue;
      spots.push([x, y, R() * 6.28, 0.8 + R() * 0.45, R() < 0.3 ? 1 : 0, R() * 6.28]);
    }
  }
  placeLog("ヨシ灯り", "land", spots.map(([x, y]) => [x, y]));
  G.reedLanterns = { spots, rows, base: ll(136, 35.2) }; // 確認用（?debug のとき外から見える）
  let L = null; // 灯したときに作る { tube, cone, glow, col, base }
  function build() {
    // 灯籠の肌：縦に並んだヨシの茎（暗い）と、そのすき間からもれる光（明るい）。上下と中ほどを縄で縛る
    const tx = cvTex(64, 64, (g, w, h) => {
      g.fillStyle = "#ffd6a0";
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 2.6) {
        const k = R();
        g.fillStyle = `rgba(${70 + k * 50},${45 + k * 30},20,${(0.72 + R() * 0.25).toFixed(2)})`;
        g.fillRect(x, 0, 1.6 + R() * 0.6, h);
      }
      g.fillStyle = "rgba(40,24,10,.9)";
      for (const y of [2, h * 0.5, h - 4]) g.fillRect(0, y, w, 2);
    });
    tx.wrapS = THREE.RepeatWrapping;
    const mat = new THREE.MeshBasicMaterial({ map: tx, color: 0x000000, side: THREE.DoubleSide });
    const tubeG = new THREE.CylinderGeometry(0.17, 0.2, 0.7, 10, 1, true).translate(0, 0.35, 0),
      coneG = new THREE.ConeGeometry(0.32, 1.05, 10, 1, true).translate(0, 0.52, 0);
    for (const g of [tubeG, coneG]) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
    }
    const tubes = spots.filter((p) => !p[4]),
      cones = spots.filter((p) => p[4]),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(),
      V = new THREE.Vector3(),
      Sc = new THREE.Vector3();
    const inst = (geo, list) => {
      const I = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
      list.forEach(([x, y, a, h], i) => I.setMatrixAt(i, M.compose(V.set(x * S, landY(x, y) - 0.03, y * S), Q.setFromEuler(E.set(0, a, 0)), Sc.set(1, h, 1))));
      I.count = list.length;
      I.computeBoundingSphere();
      scene.add(I);
      return I;
    };
    // 光のにじみ：灯籠の少し上に、柔らかい点を一つずつ（色を毎コマ変えて、灯りごとに少しずつ揺らす）
    const pos = new Float32Array(spots.length * 3),
      col = new THREE.BufferAttribute(new Float32Array(spots.length * 3), 3),
      gg = new THREE.BufferGeometry();
    spots.forEach(([x, y, , h, k], i) => pos.set([x * S, landY(x, y) + (k ? 0.75 : 0.55) * h, y * S], i * 3));
    gg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    gg.setAttribute("color", col);
    gg.computeBoundingSphere();
    const glow = new THREE.Points(
      gg,
      new THREE.PointsMaterial({ size: 2.4, map: G.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
    );
    scene.add(glow);
    L = { tube: inst(tubeG, tubes), cone: inst(coneG, cones), glow, col, mat, ON: new THREE.Color(1.0, 0.62, 0.3) };
  }
  // 読み込みの後、手の空いたときに作っておく（初めて灯る夜に止まらないように。53-frame.js）
  LATE.push(() => {
    if (!LOOK.show.reedLanterns || !spots.length) return [];
    if (!L) build();
    return [L.tube, L.cone, L.glow];
  });
  const inSeason = (mo) => {
    const [a, b] = LOOK.months.reedLanterns;
    return a <= b ? mo >= a && mo <= b : mo >= a || mo <= b;
  };
  onFrame(141, (f) => {
    const nt = LOOK.show.reedLanterns && spots.length && inSeason(f.c.month) ? Math.max(0, Math.min(1, (0.16 - f.day) / 0.1)) * (1 - Math.min(1, f.wxNow.rain * 1.5)) : 0;
    if (nt > 0 && !L) build();
    if (!L) return;
    const on = nt > 0;
    L.tube.visible = L.cone.visible = L.glow.visible = on;
    if (!on) return;
    const fl = 1 + LOOK.flicker[0] * 2 * Math.sin(f.t * 1.3) + LOOK.flicker[1] * 2 * Math.sin(f.t * 8.1 + Math.sin(f.t * 2.7));
    L.mat.color.copy(L.ON).multiplyScalar(0.62 * nt * fl);
    L.glow.material.opacity = 0.24 * nt;
    // 灯りごとの小さな揺らぎ（ろうそくのように、ゆっくりと速いのを重ねる）
    const a = L.col.array;
    for (let i = 0; i < spots.length; i++) {
      const ph = spots[i][5],
        v = 1 + 0.06 * Math.sin(f.t * 1.1 + ph) + 0.05 * Math.sin(f.t * 7.3 + ph * 3 + Math.sin(f.t * 2.3 + ph));
      a[i * 3] = v;
      a[i * 3 + 1] = 0.66 * v;
      a[i * 3 + 2] = 0.34 * v;
    }
    L.col.needsUpdate = true;
  });
}
