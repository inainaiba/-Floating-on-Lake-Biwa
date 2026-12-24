/* ---------- 暮らしの中のヨシ（2026年11月）：人の姿は出さず、ヨシが使われている様子だけを見せる ----------
   ・ヨシ簀（よしず）：ヨシ原に近い集落の家の正面に、夏（5〜9月）だけ立てかける
   ・ヨシ垣：ヨシ原のそばの岸沿いに、ヨシを編んだ低い垣根
   ・干したヨシの束：冬（12〜3月）、浜に円錐形に立てて干す（刈ったヨシ。43-moments.js の小さな束より大きい）
   どれもヨシ原（REED_SITES）から実寸2.5km以内だけ */
{
  const NEAR_REED = 2500,
    nearReed = (x, y) => REED_SITES.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r + NEAR_REED);
  const R = rndFor("reed-uses");
  // ヨシの縦縞の模様（簀・垣・束に共通）
  const reedTx = cvTex(64, 64, (g, w, h) => {
    g.fillStyle = "#bda880";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      g.fillStyle = `rgba(${92 + Math.random() * 60},${80 + Math.random() * 45},56,${(0.15 + Math.random() * 0.25).toFixed(2)})`;
      g.fillRect(x, 0, 1, h);
    }
    g.fillStyle = "rgba(60,40,20,.45)"; // 編み糸
    for (const y of [h * 0.22, h * 0.55, h * 0.85]) g.fillRect(0, y, w, 1.5);
  });
  reedTx.wrapS = reedTx.wrapT = THREE.RepeatWrapping;
  const mat = fitGround(new THREE.MeshLambertMaterial({ map: reedTx, color: 0xffffff, emissive: 0x15110a, side: THREE.DoubleSide }));
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3();
  // ヨシ簀：家の正面に、少し傾けて立てかける板（幅2m・高さ2.4m）
  const sudare = [];
  for (const h of houses) {
    if (h.kind && h.kind !== "house") continue;
    if (bHash(h.x + 3, h.y + 11) > 0.35 || !nearReed(h.x, h.y)) continue;
    sudare.push(h);
  }
  const sI = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2.4).translate(0, 1.2, 0), mat, Math.max(1, sudare.length));
  sudare.forEach((h, i) => {
    const fx = -Math.sin(h.rot),
      fz = Math.cos(h.rot),
      o = (bHash(h.x, h.y + 7) - 0.5) * h.w * 0.5;
    V.set(h.x * S + Math.cos(h.rot) * o + fx * (h.d * 0.51 + 0.45), 0.6 + h.ground * S * VEX, h.y * S + Math.sin(h.rot) * o + fz * (h.d * 0.51 + 0.45));
    Q.setFromEuler(E.set(-0.2, -h.rot, 0, "YXZ"));
    M.compose(V, Q, Sc.set(0.8 + bHash(h.x, h.y) * 0.5, 1, 1));
    sI.setMatrixAt(i, M);
  });
  sI.count = sudare.length;
  scene.add(sI);
  // ヨシ垣と干したヨシの束：ヨシ原のそばの岸（陸側）に沿って
  const fence = [],
    stack = [];
  for (let i = 0; i < outer.length - 1; i++) {
    const [x1, y1] = outer[i],
      [x2, y2] = outer[i + 1];
    if (!nearReed(x1, y1)) continue;
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) continue;
    const nx = -(y2 - y1) / L,
      ny = (x2 - x1) / L,
      sg = inLake(x1 + nx * 30, y1 + ny * 30) ? -1 : 1; // 陸の向き
    for (let s = 0; s < L; s += 90) {
      const u = s / L,
        bx = x1 + (x2 - x1) * u,
        by = y1 + (y2 - y1) * u,
        rr = R();
      if (rr < 0.1) {
        const off = 14 + R() * 10,
          x = bx + nx * sg * off,
          y = by + ny * sg * off;
        if (!inLake(x, y) && !inRiver(x, y) && distShore(x, y) < 40) fence.push([x, y, Math.atan2(y2 - y1, x2 - x1), 14 + R() * 16]);
      } else if (rr < 0.16) {
        for (let k = 0; k < 2 + Math.floor(R() * 3); k++) {
          const off = 10 + R() * 18,
            t = (R() - 0.5) * 22,
            x = bx + nx * sg * off + (x2 - x1) / L * t,
            y = by + ny * sg * off + (y2 - y1) / L * t;
          if (!inLake(x, y) && !inRiver(x, y)) stack.push([x, y]);
        }
      }
    }
  }
  placeLog("ヨシ垣", "land", fence.map(([x, y]) => [x, y]));
  placeLog("干したヨシの束", "land", stack);
  // ヨシ垣の1区切り（幅2.4m・高さ1.5m）：縦に並べた茎を、割り竹3本で両側から押さえ、杭に結ぶ。茎の先は不ぞろい
  const PW_ = 2.4,
    fenceTx = noRnd(() =>
      cvTex(256, 160, (g, w, h) => {
        const r = rndFor("reed-fence-tex");
        g.clearRect(0, 0, w, h);
        for (let k = 0; k < 330; k++) {
          const x = r() * w,
            top = 3 + r() * r() * 26, // 茎の先の高さ
            v = r(),
            c = v < 0.18 ? [112, 101, 78] : v < 0.7 ? [172, 157, 122] : [201, 189, 156], // 古びた灰・枯れ草色・日の当たる淡い色
            n = 0.86 + r() * 0.24;
          g.strokeStyle = `rgb(${c.map((q) => Math.round(Math.min(255, q * n))).join(",")})`;
          g.lineWidth = 0.9 + r() * 1.1;
          g.beginPath();
          g.moveTo(x, h);
          g.lineTo(x + (r() - 0.5) * 7, top);
          g.stroke();
        }
        for (const y of [0.3, 0.57, 0.84]) {
          g.fillStyle = "rgba(48,40,30,.5)"; // 竹の下の影
          g.fillRect(0, h * y + 4, w, 3);
          g.fillStyle = "#8f8560";
          g.fillRect(0, h * y, w, 4.5);
          g.fillStyle = "rgba(222,212,176,.55)";
          g.fillRect(0, h * y, w, 1.4);
          g.fillStyle = "#3c342a"; // 結び目（黒い縄）
          for (let x = 21; x < w; x += 42.7) g.fillRect(x, h * y - 1.5, 2.4, 8);
        }
        g.fillStyle = "#5b5040"; // 杭の色（右の端の帯。杭の面はここだけを読む）
        g.fillRect(w - 5, 0, 5, h);
      }),
    ),
    fenceG = noRnd(() => {
      const p = new THREE.PlaneGeometry(PW_, 1.85).translate(0, 0.575, 0), // 下の35cmは地面の中へ（段差の隙間をふさぐ）
        q = new THREE.CylinderGeometry(0.05, 0.06, 1.95, 5, 1, true).translate(PW_ / 2, 0.6, 0),
        u = p.attributes.uv,
        v = q.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 0.97);
      for (let i = 0; i < v.count; i++) v.setXY(i, 0.992, 0.5);
      const g = new THREE.BufferGeometry(),
        L = [p.toNonIndexed(), q.toNonIndexed()];
      for (const [k, n] of [["position", 3], ["normal", 3], ["uv", 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(L.flatMap((o) => [...o.attributes[k].array]), n));
      return g;
    }),
    fenceM = noRnd(() => softEdge(fitGround(new THREE.MeshLambertMaterial({ map: fenceTx, alphaTest: 0.4, color: 0xffffff, emissive: 0x0c0a07, side: THREE.DoubleSide })))),
    pan = [];
  for (const [x, y, a, len] of fence) {
    const n = Math.round((len * S * 5) / PW_),
      ca = Math.cos(a) / S,
      sa = Math.sin(a) / S;
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * PW_,
        px = x + ca * o,
        py = y + sa * o;
      if (!inLake(px, py) && !inRiver(px, py) && !katsuraShore(px, py)) pan.push([px, py, a]); // 桂浜は彼岸花の前なので立てない
    }
  }
  const fI = noRnd(() => new THREE.InstancedMesh(fenceG, fenceM, Math.max(1, pan.length))),
    fC = new THREE.Color();
  for (let i = 0; i < 8; i++) Math.random(); // 前の作りで使っていた乱数の数だけ進める（後の部品の配置を変えない）
  pan.forEach(([x, y, a], i) => {
    const h = bHash(x + 5, y + 2),
      h2 = bHash(x + 9, y + 4),
      e = PW_ / 2 / S,
      sl = Math.atan2(landY(x + Math.cos(a) * e, y + Math.sin(a) * e) - landY(x - Math.cos(a) * e, y - Math.sin(a) * e), PW_); // 地面の傾き
    // 1区切りずつ、地面の高さと傾きに沿って置き、ほんの少しゆがめる。明るさも少しずつ違える（古い所・直した所）
    M.compose(V.set(x * S, landY(x, y), y * S), Q.setFromEuler(E.set((h2 - 0.5) * 0.09, -a, Math.max(-0.3, Math.min(0.3, sl)) + (h - 0.5) * 0.03, "YXZ")), Sc.set(1.01, 0.94 + h * 0.12, 1));
    fI.setMatrixAt(i, M);
    fI.setColorAt(i, fC.setScalar(0.84 + h2 * 0.22));
  });
  fI.count = pan.length;
  scene.add(fI);
  // 束：細い円錐（高さ2.6m）。上を縛った形に、少しずつ傾けて
  const stG = new THREE.ConeGeometry(0.75, 2.6, 7, 1, true).translate(0, 1.3, 0);
  {
    const uv = stG.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 1.5);
  }
  const kI = new THREE.InstancedMesh(stG, mat, Math.max(1, stack.length));
  stack.forEach(([x, y], i) => {
    M.compose(V.set(x * S, landY(x, y) - 0.1, y * S), Q.setFromEuler(E.set((R() - 0.5) * 0.12, R() * 6.28, (R() - 0.5) * 0.12)), Sc.setScalar(0.85 + R() * 0.35));
    kI.setMatrixAt(i, M);
  });
  kI.count = stack.length;
  scene.add(kI);
  for (const m of [sI, fI, kI]) {
    m.castShadow = QUALITY.treeShadow;
    m.receiveShadow = true;
  }
  onFrame(131, (f) => {
    const mo = f.c.month;
    sI.visible = mo >= 4 && mo <= 8; // ヨシ簀は夏だけ
    kI.visible = mo >= 11 || mo <= 2; // 干した束は冬から3月のはじめまで
  });
}
