G.rocks = (() => {
  const R = rnd(9191),
    pts = [];
  for (let i = 0; i < outer.length - 1; i++) {
    const [x1, y1] = outer[i],
      [x2, y2] = outer[i + 1];
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    let nx = (y1 - y2) / L, // 陸の側への向き
      ny = (x2 - x1) / L;
    if (inLake((x1 + x2) / 2 + nx * 20, (y1 + y2) / 2 + ny * 20)) (nx = -nx), (ny = -ny);
    for (let s = 0; s < L; s += 30) {
      const u = s / L,
        x = x1 + (x2 - x1) * u,
        y = y1 + (y2 - y1) * u;
      // 岸の種類（15b-shore-kinds.js）：岩の岸は石が続き、礫浜はところどころ、砂浜や草の土手にはほとんど無い
      const [kr, kw] = shoreKind(x, y),
        many = Math.min(1, Math.max(0, (kr - 0.2) / 0.55)) * (1 - 0.8 * kw);
      if (vnoise(x / 1400, y / 1400) < 0.8 - 0.42 * many || reedMask.has(Math.floor(x / 120) + "," + Math.floor(y / 120)))
        continue;
      for (let k = 0; k < 2; k++) {
        const a = R() * 6.28,
          r = R() * 14;
        let px = x + Math.cos(a) * r,
          py = y + Math.sin(a) * r;
        const s = 0.25 + R() * 0.7;
        // 岸の線より地形が低くて水をかぶる所では、陸の側へ寄せて水際に置く。乾いた所が近くに無ければ置かない
        for (let i = 0; i < 6 && landY(px, py) < 0.63; i++) (px += nx * 8), (py += ny * 8);
        const h = landY(px, py);
        if (h > 0.63 && h < 1.75) pts.push([px, py, s]); // 浜より上の草や森の斜面には置かない
      }
      if (pts.length > 6000) break;
    }
    if (pts.length > 6000) break;
  }
  thinQ(pts);
  const I = new THREE.InstancedMesh(
    stoneGeo(1),
    fitGround(stoneMat()),
    Math.max(1, pts.length),
  );
  const M = new THREE.Matrix4(),
    Qq = new THREE.Quaternion(),
    E = new THREE.Euler(),
    c = new THREE.Color();
  pts.forEach(([x, y, s], i) => {
    const gy = stoneY(x, y, s);
    M.compose(
      new THREE.Vector3(x * S, gy, y * S),
      Qq.setFromEuler(E.set(R() * 3, R() * 3, R() * 3)),
      new THREE.Vector3(s * 1.3, s * 0.75, s),
    );
    I.setMatrixAt(i, M);
    I.setColorAt(i, stoneTone(c, (R() + R() + R()) % 1));
  });
  scene.add(I);
  return I;
})();
