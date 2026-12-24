/* ---------- 稜線の木立 ----------
   遠い山は、木を描かずに山肌の絵だけで見せる。そのままだと、空との境がなめらかな1本の線になって、粘土の山のように見える。
   湖のまわりの山の尾根すじにだけ、木立を並べて、稜線をこまかくけば立たせる（木の描き方は山の森と同じ。17-trees-1-cards.js）。
   湖から見えて、しかも木の大きさがまだ見分けられる距離（約13km）まで。水には映さない */
const RIDGE_THIN = { value: 0.45 }; // 遠くで薄くする割合。夜は山肌の闇に溶け込ませる（黒い粒に見えないように）
onFrame(134, (f) => (RIDGE_THIN.value = 0.45 + 0.5 * (1 - f.day)));
noRnd(() => {
  const R = rndFor("ridge-trees"),
    pts = { broad: [], cedar: [] },
    at = (i, j) => terrH[j * TW + i],
    m = 5000,
    // 200m（なだらかな山は400m）ほど離れた両側より高い向きが1つでもあれば尾根
    D = Math.max(1, Math.round(190 / tdx)),
    N = [[1, 0], [0, 1], [1, 1], [1, -1]],
    side = (i, j, h, d) => {
      let k = 0;
      for (const [a, b] of N) k = Math.max(k, Math.min(h - at(i + a * d, j + b * d), h - at(i - a * d, j - b * d)));
      return k;
    },
    step = { high: 52, mid: 62, low: 80 }[QUAL] || 62, // 木立の間（実寸 m）
    per = ((tdx * tdy) / 200 / step) * 1.15; // 1升あたりの数
  for (let j = 2 * D; j < TH - 2 * D; j++) {
    const y = ty0 + j * tdy;
    if (y < minY - m || y > maxY + m) continue;
    for (let i = 2 * D; i < TW - 2 * D; i++) {
      const x = tx0 + i * tdx,
        h = at(i, j);
      if (h < 90 || h > 1050 || x < minX - m || x > maxX + m) continue;
      if (side(i, j, h, D) < 10 && side(i, j, h, 2 * D) < 26) continue;
      for (let n = Math.floor(per + R()); n > 0; n--) {
        // 升の中の1点から、坂を登って尾根すじへ寄せる
        let px = x + (R() - 0.5) * tdx,
          py = y + (R() - 0.5) * tdy;
        for (let t = 0; t < 4; t++) {
          const gx = terrainAt(px + 25, py) - terrainAt(px - 25, py),
            gy = terrainAt(px, py + 25) - terrainAt(px, py - 25),
            l = Math.hypot(gx, gy);
          if (l < 4) break;
          px += (gx / l) * 28;
          py += (gy / l) * 28;
        }
        const r = R(),
          c = Math.sin(px * 0.0011 + 1.7) + Math.sin(py * 0.0014) + (R() - 0.5) * 0.8; // 杉はまとまって生える
        if (inLake(px, py)) continue;
        pts[c > 0.75 ? "cedar" : "broad"].push([px, py, landY(px, py) - 1.6, 0.8 + r * 0.9, r * 20]);
      }
    }
  }
  for (const kd in pts)
    cardForest(kd, pts[kd], kd === "cedar" ? 12 : 10, kd === "cedar" ? 7 : 11, 2600, 3200, false, undefined, {
      n: 2,
      size: 0.7,
      r: 5,
      far: 3300,
      keep: 1,
      grow: 0,
      thin: RIDGE_THIN,
      chunk: 12000,
      noRefl: true,
    });
  G.ridgeTrees = pts.broad.length + pts.cedar.length; // 確認用
});
