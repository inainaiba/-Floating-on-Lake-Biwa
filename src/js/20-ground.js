/* ---------- 地面の窓口：どこでも同じ答えを返す、陸と湖の区別・地面の高さ・いちばん近い地図記号（田・畑・森） ---------- */
// 地面の高さの窓口（実寸の x, y → 作品内の高さ y）。陸・島・湖の振り分けはここだけで行う
//   landY   ：陸の地面（湖の外の地形）
//   groundH ：どこでも使える地面。島なら島の丘、湖なら水面(0)、陸なら landY
//   groundM ：陸の地面の高さ（実寸m）。低画質は細かい地形を描かないので、描く粗い網目の高さに合わせる（置き場所の判定は terrainAt で、画質によらず同じ）
function landY(x, y) {
  return 0.6 + groundM(x, y) * S * VEX;
}
function groundM(x, y) {
  return QUALITY.nearPatch ? terrainAt(x, y) : Math.max(0, meshM(x, y));
}
// 水から出ている地面の高さ（実寸m。水の上なら 0）：岸の線（inLake）より地形のほうが細かいので、湖の中でも砂浜や岩が水から出ている所がある
// （岸から60mまでの3割ほど）。船は家の幅のまわり（16m）まで見る。細い内湖や水路では、真下だけ
const HULL = [[16, 0], [-16, 0], [0, 16], [0, -16]];
function dryAt(x, y) {
  let h = groundM(x, y);
  if (inMain(x, y)) for (const [a, b] of HULL) h = Math.max(h, groundM(x + a, y + b));
  return h;
}
// 家の土台の高さ（実寸m）：ほかの物は地面の少し上（landY の 0.6。田や道が起伏に埋もれないため）に置くが、家は地面にじかに据える（0.05 上）
const houseM = (x, y) => Math.max(0, groundM(x, y) - 0.55 / (S * VEX));
// 石の高さ：地面にじかに置き、下の3割ほどを埋める。水の中では底に沈めず、頭だけ出す（s は石の大きさ）
const stoneY = (x, y, s) => (inLake(x, y) ? Math.max(-0.35, landY(x, y) - 0.6 - 0.3) : landY(x, y) - 0.6) + s * 0.22;
function groundH(x, y) {
  const ih = isleH(x, y);
  if (ih !== null) return ih;
  return inLake(x, y) ? 0 : landY(x, y);
}
function terrainAt(x, y) {
  const nh = nearAt(x, y); // 岸近くは細かい地形（16-terrain-0-ground.js）
  if (nh !== null) return Math.max(0, nh);
  const i = (x - tx0) / tdx,
    j = (y - ty0) / tdy,
    i0 = Math.floor(i),
    j0 = Math.floor(j);
  if (i0 < 0 || j0 < 0 || i0 >= TW - 1 || j0 >= TH - 1) return 0;
  const u = i - i0,
    v = j - j0,
    g = (a, b) => Math.max(0, terrH[b * TW + a]);
  return (
    g(i0, j0) * (1 - u) * (1 - v) +
    g(i0 + 1, j0) * u * (1 - v) +
    g(i0, j0 + 1) * (1 - u) * v +
    g(i0 + 1, j0 + 1) * u * v
  );
}
const isLand = (x, y) => !inLake(x, y);
// 田・畑・森の地図記号（tools/landuse.py → data/landuse.json）：種類 0 田・1 畑・2 広葉樹林・3 針葉樹林・4 竹林。500m四方の升で引く
const LANDUSE = DATA.landuse;
// 升ごとの記号の番号は、1本の並び LU_L に詰めておく（升 k の分は LU_S[k]〜LU_S[k+1]）
const luPts = [],
  LU_CELL = 500;
let luU0 = 0,
  luV0 = 0,
  luW = 0,
  luH = 0,
  LU_S = null,
  LU_L = null,
  LU_P = null; // 並び順のとおりに、記号の [種類, x, y] をひと続きに
if (LANDUSE && LANDUSE.n) {
  const B = Uint8Array.from(atob(LANDUSE.d), (ch) => ch.charCodeAt(0)),
    dv = new DataView(B.buffer);
  let a = 1e9,
    b = -1e9,
    c = 1e9,
    d = -1e9;
  for (let i = 0; i < LANDUSE.n; i++) {
    const p = [B[i * 5], dv.getInt16(i * 5 + 1, true) * 10, dv.getInt16(i * 5 + 3, true) * 10],
      u = Math.floor(p[1] / LU_CELL),
      v = Math.floor(p[2] / LU_CELL);
    luPts.push(p);
    (a = Math.min(a, u)), (b = Math.max(b, u)), (c = Math.min(c, v)), (d = Math.max(d, v));
  }
  (luU0 = a), (luV0 = c), (luW = b - a + 1), (luH = d - c + 1);
  const cell = (p) => (Math.floor(p[2] / LU_CELL) - luV0) * luW + Math.floor(p[1] / LU_CELL) - luU0;
  LU_S = new Int32Array(luW * luH + 1);
  for (const p of luPts) LU_S[cell(p) + 1]++;
  for (let k = 0; k < luW * luH; k++) LU_S[k + 1] += LU_S[k];
  const at = LU_S.slice();
  LU_L = new Int32Array(luPts.length);
  luPts.forEach((p, i) => (LU_L[at[cell(p)]++] = i));
  LU_P = new Float64Array(luPts.length * 3);
  LU_L.forEach((i, k) => LU_P.set(luPts[i], k * 3));
}
// (x, y) からいちばん近い記号（kinds の種類だけ）。r より遠ければ null。近い升から輪のように広げて、それより近いものがなくなったら終える
function luNearest(x, y, r, kinds) {
  if (!LU_S) return null;
  let mask = 0;
  for (const k of kinds) mask |= 1 << k;
  const n = Math.ceil(r / LU_CELL),
    cu = Math.floor(x / LU_CELL) - luU0,
    cv = Math.floor(y / LU_CELL) - luV0,
    fx = x - (cu + luU0) * LU_CELL,
    fy = y - (cv + luV0) * LU_CELL,
    edge = Math.min(fx, LU_CELL - fx, fy, LU_CELL - fy);
  let best = null,
    bd = r * r;
  for (let k = 0; k <= n; k++) {
    const v1 = Math.min(luH - 1, cv + k),
      u1 = Math.min(luW - 1, cu + k);
    for (let v = Math.max(0, cv - k); v <= v1; v++) {
      const side = v === cv - k || v === cv + k;
      for (let u = side ? Math.max(0, cu - k) : cu - k; u <= u1; u += side || !k ? 1 : 2 * k) {
        if (u < 0) continue;
        const c = v * luW + u;
        for (let i = LU_S[c]; i < LU_S[c + 1]; i++) {
          if (!((mask >> LU_P[i * 3]) & 1)) continue;
          const dx = LU_P[i * 3 + 1] - x,
            dy = LU_P[i * 3 + 2] - y,
            d = dx * dx + dy * dy;
          if (d > bd) continue;
          const p = luPts[LU_L[i]];
          // 同じ距離なら、種類・x・y の小さいほう（記号の並び順によらず同じものを選ぶ）
          if (d < bd || (d === bd && best && (p[0] - best[0] || p[1] - best[1] || p[2] - best[2]) < 0)) (bd = d), (best = p);
        }
      }
    }
    if (best && bd < (k * LU_CELL + edge) ** 2) break;
  }
  return best;
}
