/* ---------- 湖の深さ（国土地理院の等深線から。data/depth.json） ---------- */
const CELL = 200, // 深さのデータ（data/depth.json）と同じ200m間隔
  GW = Math.ceil((maxX - minX) / CELL) + 1,
  GH = Math.ceil((maxY - minY) / CELL) + 1;
const depthG = new Float32Array(GW * GH);
const segs = [];
for (const poly of [outer, ...islands])
  for (let i = 0; i < poly.length - 1; i++) segs.push(poly[i], poly[i + 1]);
// 岸の線分を1km四方の升に分けておき、近い升から順に調べる（全部の線分を毎回調べると、何十万回も呼ぶ所で重いため）。
// 線分は数の並び SEG_A（始点の x, y・終点までの dx, dy・長さの2乗）に、升ごとの線分の番号は1本の並び SEG_L に詰めておく（升 k の分は SEG_S[k]〜SEG_S[k+1]）
const SEG_CELL = 1000,
  SEG_N = segs.length / 2,
  SEG_A = new Float64Array(SEG_N * 5);
let segU0 = 1e9,
  segV0 = 1e9,
  segW = -1e9,
  segH = -1e9;
for (let i = 0; i < SEG_N; i++) {
  const a = segs[i * 2],
    b = segs[i * 2 + 1],
    dx = b[0] - a[0],
    dy = b[1] - a[1];
  SEG_A.set([a[0], a[1], dx, dy, dx * dx + dy * dy || 1], i * 5);
  segU0 = Math.min(segU0, Math.floor(a[0] / SEG_CELL));
  segV0 = Math.min(segV0, Math.floor(a[1] / SEG_CELL));
  segW = Math.max(segW, Math.floor(a[0] / SEG_CELL));
  segH = Math.max(segH, Math.floor(a[1] / SEG_CELL));
}
segW += 1 - segU0;
segH += 1 - segV0;
const [SEG_S, SEG_L] = (() => {
  const each = (f) => {
      for (let i = 0; i < SEG_N; i++) {
        const a = segs[i * 2],
          b = segs[i * 2 + 1];
        for (let u = Math.floor(Math.min(a[0], b[0]) / SEG_CELL); u <= Math.floor(Math.max(a[0], b[0]) / SEG_CELL); u++)
          for (let v = Math.floor(Math.min(a[1], b[1]) / SEG_CELL); v <= Math.floor(Math.max(a[1], b[1]) / SEG_CELL); v++) f((v - segV0) * segW + u - segU0, i);
      }
    },
    st = new Int32Array(segW * segH + 1);
  each((k) => st[k + 1]++);
  for (let k = 0; k < segW * segH; k++) st[k + 1] += st[k];
  const at = st.slice(),
    l = new Int32Array(st[segW * segH]);
  each((k, i) => (l[at[k]++] = i));
  return [st, l];
})();
// 点 (x, y) から、升の並び [k0, k1) の線分までの距離の2乗の、いちばん小さい値（m より近いものがなければ m のまま）
function segMin(k0, k1, x, y, m) {
  for (let n = k0; n < k1; n++) {
    const q = SEG_L[n] * 5,
      ax = SEG_A[q],
      ay = SEG_A[q + 1],
      dx = SEG_A[q + 2],
      dy = SEG_A[q + 3];
    let t = ((x - ax) * dx + (y - ay) * dy) / SEG_A[q + 4];
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + t * dx - x,
      ey = ay + t * dy - y,
      d = ex * ex + ey * ey;
    if (d < m) m = d;
  }
  return m;
}
// cap：それより遠いかどうかだけ分かればよいときの上限（遠ければ cap を返す。地形のように遠くで値が変わらない所で使う）
function distShore(x, y, cap = Infinity) {
  const cu = Math.floor(x / SEG_CELL) - segU0,
    cv = Math.floor(y / SEG_CELL) - segV0,
    fx = x - (cu + segU0) * SEG_CELL,
    fy = y - (cv + segV0) * SEG_CELL,
    edge = Math.min(fx, SEG_CELL - fx, fy, SEG_CELL - fy), // 自分の升の縁までの近さ
    kMax = Math.min(8, Math.ceil(cap / SEG_CELL) + 1);
  let m = 1e12;
  // 輪の幅 k の升まで調べて、見つかった距離が調べ終えた範囲の内側なら、それより近い線分はない
  for (let k = 0; k <= kMax; k++) {
    const v1 = Math.min(segH - 1, cv + k),
      u1 = Math.min(segW - 1, cu + k);
    for (let v = Math.max(0, cv - k); v <= v1; v++) {
      const side = v === cv - k || v === cv + k; // 輪の上下の辺は全部、途中の段は左右の端だけ
      for (let u = side ? Math.max(0, cu - k) : cu - k; u <= u1; u += side || !k ? 1 : 2 * k) {
        if (u < 0) continue;
        const c = v * segW + u;
        if (SEG_S[c] !== SEG_S[c + 1]) m = segMin(SEG_S[c], SEG_S[c + 1], x, y, m);
      }
    }
    if (m < (k * SEG_CELL + edge) ** 2) break;
  }
  if (m < (kMax * SEG_CELL) ** 2) return Math.sqrt(m);
  if (cap < Infinity) return Math.min(cap, Math.sqrt(m));
  return distShoreAll(x, y); // 岸から8km以上離れた所は、すべての線分を調べる
}
function distShoreAll(x, y) {
  let m = 1e12;
  for (let i = 0; i < segs.length; i += 2) {
    const a = segs[i],
      b = segs[i + 1],
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    let t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = a[0] + t * dx - x,
      ey = a[1] + t * dy - y,
      d = ex * ex + ey * ey;
    if (d < m) m = d;
  }
  return Math.sqrt(m);
}
// 本湖の升の表（200m四方）：升の中心が岸から升の対角の半分より遠ければ、升全体が湖か陸のどちらか（0 陸・1 湖・2 岸にかかる）
{
  const c = 200,
    x0 = minX - c,
    y0 = minY - c,
    w = Math.ceil((maxX - minX) / c) + 3,
    h = Math.ceil((maxY - minY) / c) + 3,
    a = new Uint8Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) * c,
        y = y0 + (j + 0.5) * c;
      a[j * w + i] = distShore(x, y, c) > c * 0.75 ? (inMainPoly(x, y) ? 1 : 0) : 2;
    }
  LAKE_MASK = { x0, y0, c, w, h, a };
}
// いちばん近い岸の点（湖岸・島の輪郭の上）
function shoreSnap(x, y) {
  let m = 1e12,
    best = [x, y];
  for (let i = 0; i < segs.length; i += 2) {
    const a = segs[i],
      b = segs[i + 1],
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    let t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = a[0] + t * dx,
      py = a[1] + t * dy,
      d = (px - x) ** 2 + (py - y) ** 2;
    if (d < m) (m = d), (best = [px, py]);
  }
  return best;
}
// 湖の深さの格子（tools/depth.py）：地理院のベクトルタイルの等深線から補間した、200m間隔の実際の深さ。1マス1バイトで d = top·(v/255)²
const DEPTH = DATA.depth;
{
  const D = Uint8Array.from(atob(DEPTH.d || ""), (c) => c.charCodeAt(0)),
    q = (i, j) => (D[Math.min(DEPTH.h - 1, Math.max(0, j)) * DEPTH.w + Math.min(DEPTH.w - 1, Math.max(0, i))] / 255) ** 2 * DEPTH.top;
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      const x = minX + i * CELL,
        y = minY + j * CELL;
      if (!inLake(x, y)) continue;
      if (!inMain(x, y)) {
        depthG[j * GW + i] = 1.4; // 内湖
        continue;
      }
      const u = (x - DEPTH.x0) / DEPTH.step,
        v = (y - DEPTH.y0) / DEPTH.step,
        i0 = Math.floor(u),
        j0 = Math.floor(v),
        f = u - i0,
        g = v - j0;
      depthG[j * GW + i] =
        (q(i0, j0) * (1 - f) + q(i0 + 1, j0) * f) * (1 - g) + (q(i0, j0 + 1) * (1 - f) + q(i0 + 1, j0 + 1) * f) * g;
    }
}
function depth(x, y) {
  if (!inMain(x, y) && inInner(x, y)) return 1.4;
  const fx = (x - minX) / CELL,
    fy = (y - minY) / CELL,
    i = Math.floor(fx),
    j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= GW - 1 || j >= GH - 1) return 0;
  const u = fx - i,
    v = fy - j,
    g = (a, b) => depthG[b * GW + a];
  return (
    g(i, j) * (1 - u) * (1 - v) +
    g(i + 1, j) * u * (1 - v) +
    g(i, j + 1) * (1 - u) * v +
    g(i + 1, j + 1) * u * v
  );
}
