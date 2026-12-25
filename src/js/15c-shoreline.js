/* ---------- 湖岸の線：描かれる地形の「水と陸の境目」を、地図の湖岸線に合わせる ----------
   標高の格子は 200m、描く粗い網目は約240m 間隔なので、そのままでは岸の線が数十mずれ、地図では陸の松並木や花が波をかぶっていた。
   ・細かい地形（30m 間隔。16-terrain-0-ground.js の nearAt）：岸から SHORE_R までの点で、岸までの距離から決めた高さとの差 shoreCorr を足す。
     岸までの距離は、湖岸線の線分ごとに、まわりの点へ書き込んで求める（点ごとに線分を探すより、ずっと速い）
   ・粗い網目（遠景）：湖の側の点の深さを、境目がちょうど湖岸線を通るように決め直す（shoreFit） */
const SHORE_R = 270;
let shoreSD = null; // 区画 → 岸までの距離の2乗（点ごと）
const shoreCor = new Map(); // 区画 → 計算し終えた差（点ごと。まだなら NaN）
function shoreSplat() {
  shoreSD = new Map();
  const { x0, y0, step, bs } = NEAR,
    R = SHORE_R,
    side = (a, b, s) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return inLake((a[0] + b[0]) / 2 - ((b[1] - a[1]) / L) * s, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / L) * s);
    };
  for (const [P, inner] of [[outer, false], ...INNER_ALL.map((p) => [p, true])])
    for (let s = 0; s < P.length; s++) {
      const a = P[s],
        b = P[(s + 1) % P.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        LL = dx * dx + dy * dy;
      if (!LL || ((inner || inInner((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) && side(a, b, 6) === side(a, b, -6))) continue; // 内湖の口など、両側とも水の所は岸ではない
      const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - R - x0) / step)),
        i1 = Math.floor((Math.max(a[0], b[0]) + R - x0) / step),
        j0 = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - R - y0) / step)),
        j1 = Math.floor((Math.max(a[1], b[1]) + R - y0) / step);
      for (let u = Math.floor(i0 / bs); u <= Math.floor(i1 / bs); u++)
        for (let v = Math.floor(j0 / bs); v <= Math.floor(j1 / bs); v++) {
          const k = u * 65536 + v;
          if (!nearBlk.has(k)) continue;
          let D = shoreSD.get(k);
          if (!D) shoreSD.set(k, (D = new Float32Array(bs * bs).fill(1e9)));
          for (let j = Math.max(j0, v * bs); j <= Math.min(j1, v * bs + bs - 1); j++)
            for (let i = Math.max(i0, u * bs); i <= Math.min(i1, u * bs + bs - 1); i++) {
              const px = x0 + i * step - a[0],
                py = y0 + j * step - a[1],
                t = Math.max(0, Math.min(1, (px * dx + py * dy) / LL)),
                ex = px - t * dx,
                ey = py - t * dy,
                q = ex * ex + ey * ey,
                o = (j - v * bs) * bs + i - u * bs;
              if (q < D[o]) D[o] = q;
            }
        }
    }
}
const ISLE_BOX = polyBoxes(islands);
// 細かい地形の点（区画 B の中の p, q）で、元の高さに足す差（実寸m）
function shoreCorr(key, B, p, q) {
  if (!shoreSD) shoreSplat();
  const D = shoreSD.get(key),
    o = q * NEAR.bs + p;
  if (!D || D[o] >= SHORE_R * SHORE_R) return 0;
  let C = shoreCor.get(key);
  if (!C) shoreCor.set(key, (C = new Float32Array(NEAR.bs * NEAR.bs).fill(NaN)));
  if (C[o] === C[o]) return C[o];
  const x = NEAR.x0 + (Math.floor(key / 65536) * NEAR.bs + p) * NEAR.step,
    y = NEAR.y0 + ((key % 65536) * NEAR.bs + q) * NEAR.step,
    d = Math.sqrt(D[o]),
    wet = inLake(x, y);
  let c = 0;
  if (wet || !islands.some((h, i) => inBox(ISLE_BOX, i, x, y) && inPoly(x, y, h))) {
    // 島は別に描く（16-terrain-3-isles.js）
    let h = terrShapeAt(d, wet, wet ? 0 : landH(x, y));
    if (wet) h = -Math.min(14, 0.12 + d * 0.055);
    else {
      // 浜の幅：砂浜は広く、岩や草の土手は狭い
      const [k, g] = shoreKind(x, y),
        W = (78 - 58 * Math.min(1, k)) * (1 - g) + 26 * g,
        t = 1 - Math.min(1, d / W);
      h += nearCell(B, p, q) * terrShapeB - 1.5 * t * t;
    }
    const u = Math.max(0, Math.min(1, (d / SHORE_R - 0.45) / 0.55)),
      w = 1 - u * u * (3 - 2 * u);
    c = (h - terrGrid(x, y) - nearCell(B, p, q) * terrGrid(x, y, terrB)) * w;
  }
  return (C[o] = c);
}
// 粗い網目：岸をまたぐ辺の上で、高さ0の所が湖岸線に来るように、湖の側の点の深さを決める
function shoreFit(H) {
  const cell = Math.max(tdx, tdy),
    sd = new Map(),
    at = (i, j) => {
      const k = j * TW + i;
      if (!sd.has(k)) {
        const x = tx0 + i * tdx,
          y = ty0 + j * tdy;
        sd.set(k, distShore(x, y, cell * 1.6) * (inLake(x, y) ? -1 : 1));
      }
      return sd.get(k);
    };
  for (let j = 1; j < TH - 1; j++)
    for (let i = 1; i < TW - 1; i++) {
      const x = tx0 + i * tdx,
        y = ty0 + j * tdy;
      if (x < minX - cell || y < minY - cell || x > maxX + cell || y > maxY + cell) continue;
      const d = at(i, j);
      if (Math.abs(d) >= cell * 1.5) continue;
      const k = j * TW + i;
      if (d > 0) {
        H[k] = Math.max(H[k], 0.6 + d * 0.01); // 陸の点は、必ず水の上に
        continue;
      }
      let s = 0,
        n = 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]) {
        const e = at(i + a, j + b); // 網目の三角形の辺でつながる6点
        if (e > 0) (s += (Math.max(0.6, H[k + b * TW + a]) * -d) / Math.max(e, 12)), n++;
      }
      if (n) H[k] = -Math.max(0.3, Math.min(24, s / n));
    }
}
