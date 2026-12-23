/* ---------- 船：定期船は共有時計で決まった航路を走る（サーバー不要） ---------- */
const nearestIn = (x, y) => {
  if (inLake(x, y) && depth(x, y) > 2) return [x, y];
  for (let r = 100; r < 4000; r += 100)
    for (let a = 0; a < 6.28; a += 0.3) {
      const px = x + Math.cos(a) * r,
        py = y + Math.sin(a) * r;
      if (inLake(px, py) && depth(px, py) > 2) return [px, py];
    }
  return [x, y];
};
// 港の位置：長浜・柳が崎は地理院の注記に合わせた（雄琴・琵琶湖大橋は注記がなく概略のまま）
const PORT_LL = {
  imazu: [136.033, 35.413],
  chikubu: [136.143, 35.417],
  nagahama: [136.2641, 35.372],
  otsu: [135.866, 35.012],
  nionohama: [135.879, 35.004],
  yanagasaki: [135.8671, 35.0268],
  ogoto: [135.899, 35.075],
  ohashi: [135.932, 35.104],
};
// 船が着く点（水深2m以上の沖に寄せた点）。港の施設はこれではなく、下の PORT_SITES（岸の点）に建てる
const PORT = Object.fromEntries(
  Object.entries({
    imazu: [136.033, 35.413],
    chikubu: [136.143, 35.417],
    nagahama: [136.2641, 35.372],
    otsu: [135.866, 35.012],
    nionohama: [135.879, 35.004],
    yanagasaki: [135.8671, 35.0268],
    ogoto: [135.899, 35.075],
    ohashi: [135.932, 35.104],
  }).map(([k, [lo, la]]) => [k, nearestIn(...ll(lo, la))]),
);
// 港の施設（防波堤・灯り・桟橋・舟小屋・架台）を建てる岸の点
const PORT_SITES = [...Object.values(PORT_LL).map(([lo, la]) => ll(lo, la)), ...LAKE.ports.map((q) => [q[0], q[1]])].map(([x, y]) => shoreSnap(x, y));
const WP = Object.fromEntries(
  Object.entries({
    s1: [135.9, 35.035],
    s2: [135.925, 35.075],
    s3: [135.945, 35.11],
    s4: [135.985, 35.15],
    oki: [136.055, 35.19],
    takei: [136.205, 35.285],
    shira: [136.02, 35.27],
    mid: [136.12, 35.32],
    m1: [135.885, 35.04],
    m2: [135.905, 35.03],
  }).map(([k, [lo, la]]) => [k, nearestIn(...ll(lo, la))]),
);
const P = (k) => PORT[k] || WP[k];
// 航路：[港・経由点の列, 一日あたりの便数(往復), 速さm/s, 種類, 運航する時間帯]
const ROUTES = [
  {
    path: ["imazu", "chikubu"],
    trips: 2,
    v: 7,
    kind: "cruise",
    hours: [0.3, 0.72],
    stop: ["imazu", "chikubu"],
  },
  {
    path: ["nagahama", "chikubu"],
    trips: 2,
    v: 7,
    kind: "cruise",
    hours: [0.31, 0.73],
    stop: ["nagahama", "chikubu"],
  },
  {
    path: ["imazu", "chikubu", "nagahama"],
    trips: 1,
    v: 7,
    kind: "cruise",
    hours: [0.3, 0.74],
    stop: ["imazu", "chikubu", "nagahama"],
  },
  {
    path: ["otsu", "ogoto", "ohashi", "s4", "oki", "takei", "chikubu", "shira", "s4", "s3", "s2", "otsu"],
    trips: 1,
    v: 9,
    kind: "cruise",
    hours: [0.26, 0.8],
    stop: ["otsu", "chikubu"],
  },
  {
    path: ["otsu", "yanagasaki", "m1", "s2", "m2", "nionohama", "otsu"],
    trips: 2,
    v: 4,
    kind: "michigan",
    hours: [0.33, 0.88],
    stop: ["otsu", "nionohama"],
  },
];
const clearLine = (a, b) => {
  for (let u = 0; u <= 1; u += 0.01) {
    const x = a[0] + (b[0] - a[0]) * u,
      y = a[1] + (b[1] - a[1]) * u;
    if (depth(x, y) < 1.5) return false; // 陸は深さ0なので、湖の外かどうかもこれで分かる
  }
  return true;
};
// 小さい順に取り出す二分ヒープ（経路探しの候補。毎回並べ替えると、200m格子では数秒かかる）
class MinHeap {
  constructor() {
    this.k = [];
    this.v = [];
  }
  get size() {
    return this.k.length;
  }
  push(key, val) {
    const K = this.k,
      V = this.v;
    let i = K.length;
    K.push(key);
    V.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (K[p] <= K[i]) break;
      const k = K[p],
        v = V[p];
      (K[p] = K[i]), (V[p] = V[i]), (K[i] = k), (V[i] = v);
      i = p;
    }
  }
  pop() {
    const K = this.k,
      V = this.v,
      top = V[0],
      lk = K.pop(),
      lv = V.pop();
    if (K.length) {
      K[0] = lk;
      V[0] = lv;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1,
          r = l + 1;
        let m = i;
        if (l < K.length && K[l] < K[m]) m = l;
        if (r < K.length && K[r] < K[m]) m = r;
        if (m === i) break;
        const k = K[m],
          v = V[m];
        (K[m] = K[i]), (V[m] = V[i]), (K[i] = k), (V[i] = v);
        i = m;
      }
    }
    return top;
  }
}
const ASTAR_D = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, 1, -1, -1, 1, -1, -1]; // 隣の8つの升
function astar(a, b) {
  const id = (i, j) => j * GW + i,
    ok = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && depthG[id(i, j)] > 2.5;
  const ci = (p) => [Math.round((p[0] - minX) / CELL), Math.round((p[1] - minY) / CELL)];
  let [s0, s1] = ci(a),
    [g0, g1] = ci(b);
  const fix = (i, j) => {
    if (ok(i, j)) return [i, j];
    for (let r = 1; r < 8; r++)
      for (let di = -r; di <= r; di++)
        for (let dj = -r; dj <= r; dj++) if (ok(i + di, j + dj)) return [i + di, j + dj];
    return [i, j];
  };
  [s0, s1] = fix(s0, s1);
  [g0, g1] = fix(g0, g1);
  const G = new Float32Array(GW * GH).fill(1e9),
    from = new Int32Array(GW * GH).fill(-1),
    open = new MinHeap();
  open.push(0, id(s0, s1));
  G[id(s0, s1)] = 0;
  while (open.size) {
    const f = open.k[0],
      k0 = open.pop(),
      i = k0 % GW,
      j = (k0 / GW) | 0;
    if (f - Math.hypot(i - g0, j - g1) > G[k0] + 1e-6) continue; // すでに短い道が見つかっている古い候補
    if (i === g0 && j === g1) break;
    for (let n = 0; n < 8; n++) {
      const ni = i + ASTAR_D[n * 2],
        nj = j + ASTAR_D[n * 2 + 1];
      if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
      const k = nj * GW + ni;
      if (!(depthG[k] > 2.5)) continue;
      const c = G[k0] + (n < 4 ? 1 : Math.SQRT2) * (1 + 3 / (depthG[k] + 1));
      if (c < G[k]) {
        G[k] = c;
        from[k] = k0;
        open.push(c + Math.hypot(ni - g0, nj - g1), k);
      }
    }
  }
  const path = [];
  let k = id(g0, g1);
  while (k >= 0) {
    path.push([minX + (k % GW) * CELL, minY + Math.floor(k / GW) * CELL]);
    k = from[k];
  }
  path.reverse();
  const out = [a];
  let cur = a;
  for (let i = 1; i < path.length; i++) {
    if (!clearLine(cur, path[i])) {
      out.push(path[i - 1]);
      cur = path[i - 1];
    }
  }
  out.push(b);
  return out;
}
ROUTES.forEach((r, ri) => {
  r.ri = ri;
});
for (const r of ROUTES) {
  const raw = r.path.map((k, ii) => {
    const p = P(k);
    if (!PORT[k]) return p;
    const ang = r.ri * 1.3 + (k === r.path[0] ? 0 : ii),
      o = [p[0] + Math.cos(ang) * (220 + r.ri * 90), p[1] + Math.sin(ang) * (220 + r.ri * 90)];
    return inLake(o[0], o[1]) && depth(o[0], o[1]) > 2 ? o : p;
  });
  r.pts = [raw[0]];
  r.atPt = [0]; // 経由点が、道の何番目の点か
  for (let i = 1; i < raw.length; i++) {
    const seg = clearLine(raw[i - 1], raw[i]) ? [raw[i - 1], raw[i]] : astar(raw[i - 1], raw[i]);
    r.pts.push(...seg.slice(1));
    r.atPt.push(r.pts.length - 1);
  }
  const segs = [];
  let L = 0;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const a = r.pts[i],
      b = r.pts[i + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) * S;
    segs.push([a, b, L, l]);
    L += l;
  }
  r.segs = segs;
  r.L = L;
}
// 漁船：漁港の近くで朝早く動く
const fishPorts = LAKE.ports.length ? LAKE.ports : [[0, 0]];
const FISH = Array.from({ length: 6 }, (_, i) => {
  const p = fishPorts[(i * 5) % fishPorts.length];
  return { home: nearestIn(p[0], p[1]), seed: i * 1.7 };
});

var ROUTE_OFF = [0.05, 0.35, 0.8, 0.65, 0.05];
G.routes = ROUTES; // 確認用（航路の長さと速さ）
// 港での向きかえ：停泊のあいだに、ゆっくり半回りする（往復の航路の両端）
function turnAt(r, local, travel, dwell, loop) {
  if (loop || dwell <= 0) return null;
  const sgA = r.segs[0],
    sgB = r.segs[r.segs.length - 1],
    hA = Math.atan2(sgA[1][1] - sgA[0][1], sgA[1][0] - sgA[0][0]),
    hB = Math.atan2(sgB[1][1] - sgB[0][1], sgB[1][0] - sgB[0][0]),
    ease = (k) => k * k * (3 - 2 * k);
  if (local >= travel && local < travel + dwell) return hB + Math.PI * ease((local - travel) / dwell);
  const t2 = 2 * travel + dwell;
  if (local >= t2) return hA + Math.PI + Math.PI * ease(Math.min(1, (local - t2) / dwell));
  return null;
}
function routePos(ri, dayT) {
  const out = [];
  const r = ROUTES[ri];
  {
    if (dayT < r.hours[0] || dayT > r.hours[1]) return;
    const span = (r.hours[1] - r.hours[0]) * DAY,
      per = span / r.trips,
      local = ((dayT - r.hours[0]) * DAY + (ROUTE_OFF[ri] || 0) * per) % per;
    const loop = r.path[0] === r.path[r.path.length - 1],
      vv = Math.max(r.v, r.L / (per * (loop ? 0.95 : 0.45))),
      travel = r.L / vv,
      dwell = Math.max(0, (per - 2 * travel) / 2); // 往き→停泊→帰り→停泊
    let s,
      dir = 1;
    if (r.path[0] === r.path[r.path.length - 1]) {
      const tt = r.L / vv;
      s = Math.min(r.L, local * vv);
      if (local > tt) s = r.L;
    } else if (local < travel) s = local * vv;
    else if (local < travel + dwell) s = r.L;
    else if (local < 2 * travel + dwell) {
      s = r.L - (local - travel - dwell) * vv;
      dir = -1;
    } else s = 0;
    const sg = r.segs.find((q) => s <= q[2] + q[3]) || r.segs[r.segs.length - 1],
      u = Math.min(1, Math.max(0, (s - sg[2]) / sg[3])),
      a = sg[0],
      b = sg[1];
    const moving = s > 0 && s < r.L;
    const ox = 0,
      oy = 0;
    out.push({
      id: "r" + ri,
      kind: r.kind,
      x: a[0] + (b[0] - a[0]) * u + ox,
      y: a[1] + (b[1] - a[1]) * u + oy,
      h: turnAt(r, local, travel, dwell, loop) ?? Math.atan2((b[1] - a[1]) * dir, (b[0] - a[0]) * dir),
      moving,
      speed: moving ? r.v : 0,
    });
  }
  return out[0] || null;
}
// うみのこ（学習船）：大津 → 沖島の沖 → 竹生島の沖 → 近江舞子の沖 → 大津と、4日で湖を一周する。昼に走り、夜は沖に錨を下ろして窓を灯す。
// 道は竹生島めぐりの船と同じ（橋の下や浅瀬をよける道を、もう一度探さない）。泊まる所は、ほかの船と重ならないよう少しずらす
const UMI_LEGS = { route: 3, stops: [0, 4, 6, 8, 11], from: 0.3, to: 0.76, moor: [-60, -260], side: [-1, 1, -1, 1] }, // side：道の右（1）左（-1）のどちらを行くか（深いほう。3日目は沖の白石をよける）
  UMI_BRIDGE = ll(135.93, 35.1205)[1];
function uminokoPos(c) {
  const L = UMI_LEGS,
    r = ROUTES[L.route],
    d = ((Math.floor(c.t / DAY) % 4) + 4) % 4,
    sAt = (i) => (r.atPt[L.stops[i]] ? r.segs[r.atPt[L.stops[i]] - 1][2] + r.segs[r.atPt[L.stops[i]] - 1][3] : 0),
    s0 = sAt(d),
    s1 = sAt(d + 1),
    k = Math.min(1, Math.max(0, (c.phase - L.from) / (L.to - L.from))),
    a = 0.08, // 走り出しと着く前は、ゆっくり
    v = 1 / (1 - a),
    e = k < a ? (v * k * k) / (2 * a) : k > 1 - a ? 1 - (v * (1 - k) ** 2) / (2 * a) : v * (k - a / 2),
    s = s0 + (s1 - s0) * e,
    q = Math.min(1, Math.min(s - s0, s1 - s) / 350),
    w = 1 - q * q * (3 - 2 * q),
    at = (S0) => {
      const s_ = Math.min(r.L, Math.max(0, S0)),
        [p, n, b, l] = r.segs.find((g) => s_ <= g[2] + g[3]) || r.segs[r.segs.length - 1],
        u = Math.min(1, (s_ - b) / l);
      return [p[0] + (n[0] - p[0]) * u, p[1] + (n[1] - p[1]) * u];
    },
    // 前後90mの点とならして、道の折れを丸く曲がる
    A = at(s - 90),
    C = at(s),
    E = at(s + 90),
    h = Math.atan2(E[1] - A[1], E[0] - A[0]),
    x = (A[0] + C[0] * 2 + E[0]) / 4,
    y = (A[1] + C[1] * 2 + E[1]) / 4,
    // 追いこす船と重ならないよう、道の少し横を行く。琵琶湖大橋の下（橋脚の間）では寄せる
    off = L.side[d] * (56 + 70 * Math.min(1, Math.abs(y - UMI_BRIDGE) / 1500)) * (1 - w),
    moving = k > 0 && k < 1;
  return { id: "umi", kind: "uminoko", x: x - Math.sin(h) * off + L.moor[0] * w, y: y + Math.cos(h) * off + L.moor[1] * w, h, moving, speed: moving ? ((s1 - s0) * v) / ((L.to - L.from) * DAY) : 0 };
}
function boatState(c) {
  const out = [uminokoPos(c)];
  const dayT = c.phase;
  ROUTES.forEach((r, ri) => {
    const p = routePos(ri, dayT);
    if (p) out.push(p);
  });
  if (dayT > 0.19 && dayT < 0.45)
    FISH.forEach((f, i) => {
      const k = (dayT - 0.19) / 0.26,
        out_ = Math.sin(Math.PI * k),
        a = f.seed + c.t / 180,
        R = out_ * 900;
      const x = f.home[0] + Math.cos(a) * R,
        y = f.home[1] + Math.sin(a) * R;
      if (!inLake(x, y)) return;
      out.push({ id: "f" + i, kind: "fish", x, y, h: a + Math.PI / 2, moving: true, speed: 2.5 });
    });
  return out;
}

// 船の形
function makeBoat(kind) {
  const g = new THREE.Group(),
    white = new THREE.MeshLambertMaterial({ color: 0xf2f2ee }),
    dark = new THREE.MeshLambertMaterial({ color: 0x2d3a48 });
  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  // 船体：上から見て舳先のとがった形を、高さ h だけ立ち上げる（長さ L・幅 W、+x が舳先）
  const hullGeo = (L, W, h, bow) => {
    const sh = new THREE.Shape();
    sh.moveTo(-L / 2, -W / 2);
    sh.lineTo(L / 2 - bow, -W / 2);
    sh.quadraticCurveTo(L / 2 - bow * 0.15, -W * 0.3, L / 2, 0);
    sh.quadraticCurveTo(L / 2 - bow * 0.15, W * 0.3, L / 2 - bow, W / 2);
    sh.lineTo(-L / 2, W / 2);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
  };
  // 大きな白い船は日の当たらない側が真っ黒にならないよう、壁の色に比べた明るさを少し足す
  if (kind === "cruise") white.emissive.setScalar(0.16);
  if (kind === "cruise") {
    // 竹生島へ渡る定期船：白い船体に青い帯、窓の並ぶ客室を二層、上に操舵室とマスト
    const blue = new THREE.MeshLambertMaterial({ color: 0x2b5c9a }),
      glassM = new THREE.MeshLambertMaterial({ color: 0x223040 });
    add(hullGeo(32, 8, 3.2, 7), white, 0, -0.6);
    add(new THREE.BoxGeometry(27, 0.7, 8.1), blue, -2, 0.9);
    add(new THREE.BoxGeometry(20, 2.8, 6.6), white, -3, 4);
    add(new THREE.BoxGeometry(20.1, 1.1, 6.7), glassM, -3, 4.3);
    add(new THREE.BoxGeometry(12, 2.4, 5.6), white, -4.5, 6.6);
    add(new THREE.BoxGeometry(12.1, 0.9, 5.7), glassM, -4.5, 6.8);
    add(new THREE.BoxGeometry(3.4, 2, 4.4), white, 2.6, 8.6); // 操舵室
    add(new THREE.BoxGeometry(3.5, 0.8, 4.5), glassM, 2.6, 8.9);
    add(new THREE.CylinderGeometry(0.12, 0.12, 4), white, 1.8, 11.4); // マスト
  } else if (kind === "michigan") {
    shipMichigan(g); // 19b-ship-michigan.js
  } else if (kind === "uminoko") {
    shipUminoko(g); // 19c-ship-uminoko.js
  } else {
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(8, 1.2, 2.6),
      new THREE.MeshLambertMaterial({ color: 0xdedad0 }),
    );
    hull.position.y = 0.4;
    g.add(hull);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 1.8), white);
    cab.position.set(-1.5, 1.6, 0);
    g.add(cab);
  }
  // 灯りの光源は舟ごとには持たない（下の boatLights から、夜に近い舟へ割り当てる）
  g.kind = kind;
  const mast = { michigan: [25.2, 18.8], uminoko: [14, 19.3] }[kind]; // 大きな船の灯りは、帆柱の上に小さく
  g.lampY = kind === "fish" ? 3 : 9;
  g.lampD = kind === "fish" ? 30 : 80;
  const bulbs = new THREE.Mesh(
    new THREE.SphereGeometry(kind === "cruise" ? 0.5 : 0.25, 6, 4),
    new THREE.MeshBasicMaterial({ color: 0xffe2a8 }),
  );
  mast ? bulbs.position.set(mast[0], mast[1], 0) : (bulbs.position.y = g.lampY);
  bulbs.userData.keep = true; // 夜だけ見せる
  g.add(bulbs);
  g.bulbs = bulbs;
  if (kind === "cruise") mergeStatic(g); // 細かい部品を材質ごとに束ねる
  return g;
}
const boatMeshes = (G.boatMeshes = new Map()); // 確認用に G からも見える
// 去った舟の形は捨てずに取っておき、同じ種類の舟が現れたら使い回す（作り直しと、GPU の記憶がたまっていくのを防ぐ）
const boatFree = new Map();
// ミシガンは運航する時間にだけ現れるので、開いた後の手の空いたときに作っておく（近くに現れたコマで止まらないように）。夜の窓の絵も先に送る
LATE.push(() => {
  const out = [];
  if (![...boatMeshes.values()].some((m) => m.kind === "michigan")) {
    const g = makeBoat("michigan");
    boatFree.set("michigan", [g]);
    out.push(g);
  }
  for (const p of [michiganPic(), uminokoPic()]) renderer.initTexture(p.lit);
  return out;
});
// 舟の灯りの光源：数を決めて（BOAT_LIGHTS 個）いつも置いておき、夜は近い舟から順に割り当てる。
// three.js は光源の数が変わるたびに、光を受ける材質の描き方をすべて作り直し、そのコマが一瞬止まる。
// 舟が現れたり去ったりしても数が変わらないようにする。遠い舟の灯りは届く範囲（30〜80m）の外なので、見た目は変わらない
const BOAT_LIGHTS = 3;
let boatLights = [];
function initBoatLights() {
  // 53-frame.js が、読み込みの最後（配置の乱数を使い終え、描き方を用意する前）に呼ぶ
  for (let i = 0; i < BOAT_LIGHTS; i++) {
    const L = new THREE.PointLight(0xfff0d0, 0, 80, 1.5);
    scene.add(L);
    boatLights.push(L);
  }
}
let W_SENSE = 1;
// 航跡：白い泡の点を落として薄れさせる
const WAKE_N = 3000,
  wake = G.wakeMesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0xf2f6f6,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      // 泡のまとまり：小さな泡の輪が重なり、外ほどまばらに消える（輪や丸の縁を見せない）
      map: noRnd(() =>
        cvTex(128, 128, (g) => {
          for (let i = 0; i < 420; i++) {
            const r = 58 * Math.sqrt(Math.random()),
              a = Math.random() * 6.283,
              k = (1 - r / 62) ** 1.3;
            g.strokeStyle = `rgba(255,255,255,${(0.2 + 0.7 * Math.random()) * k})`;
            g.lineWidth = 0.6 + Math.random() * 1.6;
            g.beginPath();
            g.arc(64 + r * Math.cos(a), 64 + r * Math.sin(a), 1.5 + Math.random() * 5, Math.random() * 6, 3 + Math.random() * 4);
            g.stroke();
          }
        }),
      ),
    }),
    WAKE_N,
  );
skipRnd(360); // 前の泡の絵が使っていた乱数の分（あとの配置を変えないため）
wake.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
G.wake = wake;
const wakeP = [];
let wakeI = 0;
scene.add(wake);
wake.frustumCulled = false;
const WAKE_M = new THREE.Matrix4();
let wakeBob = 0;
function updateBoats(boats, dt, t, night) {
  const hx = B.x * S,
    hz = B.y * S;
  const seen = new Set();
  wakeBob *= Math.exp(-dt * 0.6);
  {
    const vm = Math.hypot(B.vx || 0, B.vy || 0);
    if (vm > 0.04 && Math.random() < dt * Math.min(30, vm * 45)) {
      const ux = (B.vx || 0) / vm,
        uz = (B.vy || 0) / vm,
        bk = house.size * 0.55,
        sx = hx - ux * bk,
        sz = hz - uz * bk,
        nx = -uz,
        nz = ux;
      for (const s of [-1, 1])
        wakeP[wakeI++ % WAKE_N] = {
          x: sx + nx * s * house.size * 0.35,
          z: sz + nz * s * house.size * 0.35,
          vx: nx * s * 0.6,
          vz: nz * s * 0.6,
          born: t,
          big: false,
        };
    }
  }
  for (const b of boats) {
    seen.add(b.id);
    let m = boatMeshes.get(b.id);
    if (!m) {
      const fr = boatFree.get(b.kind);
      m = (fr && fr.pop()) || makeBoat(b.kind);
      boatMeshes.set(b.id, m);
      scene.add(m);
    }
    let x = b.x * S,
      z = b.y * S;
    // 建物を避ける：近いときだけ横にずれる（他の人の画面では本来の航路のまま）
    const dx = x - hx,
      dz = z - hz,
      d = Math.hypot(dx, dz);
    let nx, nz; // 定期船は航路を変えない（避けない）
    const hy = waveH(x, z, t);
    // 向きは少しずつ変える（経由点での折れも、急には曲がらない）
    if (m.userData.id !== b.id) (m.userData.id = b.id), (m.userData.h = b.h);
    {
      let e = b.h - m.userData.h;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      const mx = dt * 0.25;
      m.userData.h += Math.max(-mx, Math.min(mx, e));
    }
    const bh = m.userData.h;
    (nx = -Math.sin(bh)), (nz = Math.cos(bh));
    m.position.set(x, water.position.y + hy * 0.5, z);
    m.rotation.set(0, -bh, 0);
    if (m.turn) m.turn(dt, b.moving); // ミシガンの外輪としぶき
    if (m.setNight && m.nightOn !== night) m.setNight((m.nightOn = night)); // 窓の灯り
    m.bulbs.visible = night;
    if (b.moving && Math.random() < dt * (b.kind === "fish" ? 10 : 40)) {
      const bk = { michigan: 36, uminoko: 33, cruise: 17 }[b.kind] || 5, // 船尾までの長さ
        sx = x - Math.cos(bh) * bk,
        sz = z - Math.sin(bh) * bk;
      for (const s of [-1, 1])
        wakeP[wakeI++ % WAKE_N] = {
          x: sx + nx * s * (b.kind === "fish" ? 1 : 3),
          z: sz + nz * s * (b.kind === "fish" ? 1 : 3),
          vx: nx * s * 1.2,
          vz: nz * s * 1.2,
          born: t,
          big: b.kind !== "fish",
        };
    }
    // 航跡の波が建物に届くと揺れる
    const R_ = 400 * (W_SENSE || 1);
    if (b.moving && d < R_) wakeBob = Math.max(wakeBob, (b.kind === "fish" ? 0.25 : 0.7) * (1 - d / R_));
  }
  for (const [id, m] of boatMeshes)
    if (!seen.has(id)) {
      scene.remove(m);
      boatMeshes.delete(id);
      if (!boatFree.has(m.kind)) boatFree.set(m.kind, []);
      boatFree.get(m.kind).push(m);
    }
  // 夜の灯り：カメラに近い舟から順に、光源を割り当てる（余った光源は消しておく）
  if (boatLights.length) {
    const cp = camera.position,
      lit = night ? [...boatMeshes.values()].sort((a, b) => a.position.distanceToSquared(cp) - b.position.distanceToSquared(cp)) : [];
    boatLights.forEach((L, i) => {
      const m = lit[i];
      L.intensity = m ? 3 : 0;
      if (m) {
        L.position.set(m.position.x, m.position.y + m.lampY, m.position.z);
        L.distance = m.lampD;
      }
    });
  }
  const M = WAKE_M;
  let n = 0;
  for (const w of wakeP) {
    if (!w) continue;
    const age = t - w.born;
    if (age > 18) continue;
    const s = (w.big ? 1.1 : 0.5) + age * 0.3,
      f = 1 - age / 18;
    // 1つずつ向きを変え、進む向きに長くも短くもなるように（同じ絵の並びに見えないよう）
    const a = (w.born * 7.3 + w.x) % 6.283,
      sx = (s * f + 0.01) * 1.15,
      sz = sx * 0.72;
    M.makeRotationY(a).scale(TV[4].set(sx, 1, sz));
    M.setPosition(w.x + w.vx * age, 0.35, w.z + w.vz * age);
    wake.setMatrixAt(n++, M);
  }
  wake.count = n;
  uploadTo(wake.instanceMatrix, n * 16); // 泡のある分だけ送る（無ければ送らない）
}

// 港の灯り（常夜灯は各港に）
const portLamps = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.8, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0xffd59a }),
  LAKE.ports.length + 8,
);
{
  const m = new THREE.Matrix4();
  placeLog("港の灯り", "shore", PORT_SITES);
  PORT_SITES.forEach(([x, y], i) => {
    m.makeTranslation(x * S, 5, y * S);
    portLamps.setMatrixAt(i, m);
  });
}
scene.add(portLamps);
// 雨と雪の粒（カメラの周りだけ）
const PN = 2500,
  precipGeo = new THREE.BufferGeometry(),
  pPos = new Float32Array(PN * 6);
for (let i = 0; i < PN; i++) {
  const x = (Math.random() - 0.5) * 160,
    y = Math.random() * 60,
    z = (Math.random() - 0.5) * 160;
  pPos.set([x, y, z, x, y - 1, z], i * 6);
}
precipGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
const rainMesh = new THREE.LineSegments(
  precipGeo,
  new THREE.LineBasicMaterial({ color: 0xcfd8e0, transparent: true, opacity: 0 }),
);
rainMesh.frustumCulled = false;
scene.add(rainMesh);
const snowGeo = new THREE.BufferGeometry(),
  sPos = new Float32Array(PN * 3);
for (let i = 0; i < PN; i++)
  sPos.set([(Math.random() - 0.5) * 160, Math.random() * 60, (Math.random() - 0.5) * 160], i * 3);
snowGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
const snowMesh = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    map: (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 32;
      const g = c.getContext("2d"),
        gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.5, "rgba(255,255,255,.5)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    })(),
  }),
);
snowMesh.frustumCulled = false;
scene.add(snowMesh);
function updatePrecip(wxNow, W, dt, t) {
  const cx = camera.position.x,
    cy = camera.position.y,
    cz = camera.position.z;
  // 時雨：晩秋、日が差したまま細い雨が斜めに光る
  const sg = G.shigure || 0,
    rn = Math.max(wxNow.rain, sg * 0.55);
  rainMesh.material.opacity = Math.min(0.35, rn * 0.4) + sg * 0.12;
  rainMesh.material.color.setHex(sg > wxNow.rain ? 0xfff0d8 : 0xcfd8e0);
  rainMesh.visible = rn > 0.02;
  snowMesh.material.opacity = wxNow.snow * 0.9;
  snowMesh.visible = wxNow.snow > 0.02;
  if (rainMesh.visible) {
    const p = precipGeo.attributes.position.array,
      vy = 28 * dt,
      sx = W.x * (0.15 + sg * 0.25),
      sz = W.y * (0.15 + sg * 0.25);
    for (let i = 0; i < PN; i++) {
      const o = i * 6;
      let y = p[o + 1] - vy;
      if (y < 0) y += 60;
      let x = p[o] + sx * dt * 8,
        z = p[o + 2] + sz * dt * 8;
      x = cx + ((((x - cx + 80) % 160) + 160) % 160) - 80;
      z = cz + ((((z - cz + 80) % 160) + 160) % 160) - 80;
      p[o] = x;
      p[o + 1] = y;
      p[o + 2] = z;
      // カメラに近い粒ほど短く：目の前の粒が、画面を縦に切る長い線にならないように（見かけの長さは、どの距離でも約4度まで）
      const l = Math.min(1, Math.max(0.05, (Math.hypot(x - cx, y - cy, z - cz) - 1.5) / 24));
      p[o + 3] = x - sx * l;
      p[o + 4] = y - 1.6 * l;
      p[o + 5] = z - sz * l;
    }
    precipGeo.attributes.position.needsUpdate = true;
  }
  if (snowMesh.visible) {
    const p = snowGeo.attributes.position.array;
    for (let i = 0; i < PN; i++) {
      const o = i * 3;
      let y = p[o + 1] - 2.2 * dt;
      if (y < 0) y += 60;
      let x = p[o] + (W.x * 0.2 + Math.sin(t + i) * 0.3) * dt,
        z = p[o + 2] + W.y * 0.2 * dt;
      x = cx + ((((x - cx + 80) % 160) + 160) % 160) - 80;
      z = cz + ((((z - cz + 80) % 160) + 160) % 160) - 80;
      p[o] = x;
      p[o + 1] = y;
      p[o + 2] = z;
    }
    snowGeo.attributes.position.needsUpdate = true;
  }
}
// 雷：点滅ではなく、ゆっくり明るむ光（1秒に3回以下）
let flash = 0,
  nextFlash = 0;
