/* ---------- 湖岸集落：黒い瓦屋根の家並み、岸沿いの道、背後の田んぼ、港の防波堤（位置は概略。家は実物大、集落の広がりは縮尺どおり） ---------- */
const VILLAGES = [
  [136.075, 35.342],
  [136.03, 35.41],
  [136.075, 35.478],
  [136.06, 35.458],
  [136.13, 35.5],
  [136.165, 35.47],
  [136.17, 35.518],
  [136.222, 35.462],
  [136.21, 35.432],
  [136.262, 35.38],
  [136.275, 35.33],
  [136.245, 35.28],
  [136.205, 35.228],
  [136.1166, 35.2108], // 栗見出在家（岸から5km離れていた点を、湖岸の集落へ）
  [136.065, 35.2],
  [136.06, 35.16],
  [136.01, 35.11],
  [135.97, 35.09],
  [135.942, 35.06],
  [135.875, 35.01],
  [135.872, 35.065],
  [135.897, 35.09],
  [135.92, 35.115],
  [135.935, 35.165],
  [135.96, 35.23],
  [136.005, 35.265],
  [136.06, 35.31],
];
const houses = [],
  paddies = [],
  roads = [],
  breaks = [],
  streets = []; // 実際の道（地理院のベクトルタイル）：{ w: 幅の段, p: [[x, y], …] }。描くのは 22-village-lights-roads.js
// 実際の家並み（tools/towns.py → data/towns.json）：岸に近い順に並んでいる。1軒8バイト（x/2, y/2, 幅, 奥行き, 向き×40, 種類）
const TOWNS = DATA.towns;
// 内陸の家（tools/inland.py → data/inland.json）：岸から 900m〜10km。60m の升ごとに「家がある」の1ビットだけを持ち、
// 家の場所・大きさ・向きは升の番号から決める（約8万7千軒で約19KB）。描くのは 21d-inland.js
const INLAND = DATA.inland,
  INL_B = Uint8Array.from(atob(INLAND.d), (ch) => ch.charCodeAt(0)),
  inlandAt = (i, j) => i >= 0 && j >= 0 && i < INLAND.w && j < INLAND.h && (INL_B[(j * INLAND.w + i) >> 3] >> (7 - (i & 7))) & 1,
  // 升ごとの 0〜1 の値（k 番め）
  inlandR = (i, j, k) => {
    let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca77) ^ Math.imul(k + 1, 0xc2b2ae3d);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  },
  inlandX = (i, j) => INLAND.x0 + (i + 0.5 + (inlandR(i, j, 0) - 0.5) * 0.36) * INLAND.c,
  inlandY = (i, j) => INLAND.y0 + (j + 0.5 + (inlandR(i, j, 1) - 0.5) * 0.36) * INLAND.c;
// 実際の屋根の色（tools/roofs.py が、航空写真から1軒ずつ読んだ種類 h.rc）：灰の瓦・明るい灰（スレートや金属板）・白・黒・茶・赤・青〜青緑。
// v は同じ種類の中での違い（0〜1）。種類が分からない家（0）と、作り話の家は null（呼ぶ側の、これまでの決め方で）
const ROOF_REAL = [
    null,
    [0x737b84, 0x7d858d, 0x6e7680, 0x868d93, 0x7c7d7d],
    [0x979da2, 0x8f979d, 0xa19e98, 0x8b959c],
    [0xb4b9bb, 0xbdbdb8, 0xaab2b7],
    [0x5e646c, 0x666a70, 0x585f68],
    [0x867364, 0x7c6858, 0x8d7a69, 0x76655a],
    [0x966050, 0x8f5447, 0x9c6a55, 0x87503f],
    [0x607e98, 0x5e8494, 0x6a8d9b, 0x567489],
  ],
  roofReal = (h, v) => (h.rc ? ROOF_REAL[h.rc][Math.floor(v * 0.999 * ROOF_REAL[h.rc].length)] : null);
// 家の位置の升（120m四方）：近くに家があるかを、全部の家を調べずに確かめる（森・田の置き場所で何十万回も使う）
const houseGrid = new Map();
// 位置から決まる 0〜1 の値（家の見た目の種類に使う。乱数の列をずらさない）
const bHash = (x, y) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
function addHouse(hs) {
  if (meishoClear(hs.x, hs.y) || sacredClear(hs.x, hs.y, Math.hypot(hs.w, hs.d) / 2) || cityClear(hs.x, hs.y, Math.hypot(hs.w, hs.d) / 2)) return; // 名所の建物と、寺社の境内には建てない（03b-meisho-sites.js・03d-sacred-sites.js）
  // 線路（24a-rail-line.js）と重なる家は、線路に直角に脇へずらす。ずらした先に場所がなければ建てない
  const q = railAt(hs.x, hs.y, 140);
  if (q) {
    const half = (Math.abs(Math.cos(hs.rot) * q.nx + Math.sin(hs.rot) * q.ny) * hs.w + Math.abs(Math.cos(hs.rot) * q.ny - Math.sin(hs.rot) * q.nx) * hs.d) / 2,
      go = (half + 3.2) / S - q.d;
    if (go > 0) {
      hs.x += q.nx * go;
      hs.y += q.ny * go;
      if (houseNear(hs.x, hs.y, 44) || !houseOk(hs)) return;
    }
  }
  houses.push(hs);
  const k = Math.floor(hs.x / 120) * 65536 + Math.floor(hs.y / 120);
  if (!houseGrid.has(k)) houseGrid.set(k, []);
  houseGrid.get(k).push(hs);
}
// (x, y) から r 以内に家があるか。box が真なら縦横それぞれ r 以内（四角）で調べる
function houseNear(x, y, r, box = false) {
  const n = Math.ceil(r / 120),
    cu = Math.floor(x / 120),
    cv = Math.floor(y / 120);
  for (let u = cu - n; u <= cu + n; u++)
    for (let v = cv - n; v <= cv + n; v++) {
      const l = houseGrid.get(u * 65536 + v);
      if (l) for (const h of l) if (box ? Math.abs(h.x - x) < r && Math.abs(h.y - y) < r : Math.hypot(h.x - x, h.y - y) < r) return true;
    }
  const c = INLAND.c,
    i1 = Math.floor((x + r - INLAND.x0) / c),
    j1 = Math.floor((y + r - INLAND.y0) / c);
  for (let j = Math.floor((y - r - INLAND.y0) / c); j <= j1; j++)
    for (let i = Math.floor((x - r - INLAND.x0) / c); i <= i1; i++)
      if (inlandAt(i, j)) {
        const dx = inlandX(i, j) - x,
          dy = inlandY(i, j) - y;
        if (box ? Math.abs(dx) < r && Math.abs(dy) < r : Math.hypot(dx, dy) < r) return true;
      }
  return false;
}
// 家を建ててよいか：陸の上で、内湖・川・急な斜面でなく、四隅が湖に出ず、敷地に川が通らない
function houseOk(hs) {
  const { x, y } = hs;
  if (!isLand(x, y) || inInner(x, y) || distShore(x, y, 55 + 10) < 55) return false;
  const th = terrainAt(x, y);
  if (th > 60) return false;
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * 6.283;
    if (terrainAt(x + Math.cos(q) * 350, y + Math.sin(q) * 350) > th + 70) return false;
  }
  const c = Math.cos(hs.rot),
    sn = Math.sin(hs.rot),
    hw = (hs.w / 2 + 1) / S,
    hd = (hs.d / 2 + 1) / S;
  if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([u, v]) => inLake(x + u * hw * c - v * hd * sn, y + u * hw * sn + v * hd * c))) return false;
  // 陸の川は細いので、四隅の間を抜けることがある：敷地の中を7×7の点で調べる
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const u = i / 3 - 1,
        v = j / 3 - 1;
      if (inRiver(x + u * hw * c - v * hd * sn, y + u * hw * sn + v * hd * c)) return false;
    }
  hs.ground = houseM(x, y);
  return true;
}
const townRest = []; // 画質の上限（QUALITY.towns）を超えた、岸の帯の奥寄りの家。内陸の家と同じ軽い形で描く（21d-inland.js）：[x, y, 向き, 幅, 奥行き]
if (TOWNS && TOWNS.n) {
  const R = rndFor("towns"),
    B = Uint8Array.from(atob(TOWNS.b), (ch) => ch.charCodeAt(0)),
    dv = new DataView(B.buffer),
    cap = QUALITY.towns;
  for (let i = 0; i < TOWNS.n; i++) {
    const o = i * 8,
      x = dv.getInt16(o, true) * 2,
      y = dv.getInt16(o + 2, true) * 2;
    if (houses.length >= cap) {
      townRest.push([x, y, dv.getInt8(o + 6) / 40, B[o + 4], B[o + 5]]);
      continue;
    }
    const
      sturdy = (B[o + 7] & 1) === 1,
      north = (y - minY) / (maxY - minY) < 0.45,
      south = (y - minY) / (maxY - minY) > 0.75;
    // 大きさは実際の建物の外接長方形から（作品の中では実物大）。とても大きな建物（工場など）は家並みに合う大きさまで
    const hs = {
      x,
      y,
      north,
      south,
      rot: dv.getInt8(o + 6) / 40 + (R() - 0.5) * 0.04, // 作品の座標（x 東・y 南）での向き
      w: Math.min(19, Math.max(6.5, B[o + 4])),
      d: Math.min(13, Math.max(5.5, B[o + 5])),
      h: sturdy ? 6.5 + R() * 3 : 3.1 + (R() < (south ? 0.65 : north ? 0.25 : 0.4) ? 2.7 : 0) + R() * 0.5,
      roof: R(),
      rc: B[o + 7] >> 1, // 航空写真から読んだ屋根の色の種類（→ roofReal）
      ground: 0,
    };
    // 建物の種類：実際の建物の面積と、地理院の種類（普通の建物／堅ろうな建物）から。乱数は位置から決めて、ほかの家の乱数をずらさない
    {
      const W0 = B[o + 4],
        D0 = B[o + 5],
        A = W0 * D0,
        hv = bHash(x, y),
        cl = (v, a, b) => Math.min(b, Math.max(a, v));
      hs.kind = sturdy ? (A >= 1500 ? "rcBig" : "rc") : A < 30 ? "shed" : A < 220 ? "house" : A < 700 ? "barn" : "factory";
      if (hs.kind === "shed") Object.assign(hs, { w: cl(W0, 3, 7.5), d: cl(D0, 2.4, 5.5), h: 2.3 + hv * 0.9 }); // 物置・小屋
      else if (hs.kind === "barn") Object.assign(hs, { w: cl(W0, 11, 24), d: cl(D0, 8, 15), h: 4.6 + hv * 1.6 }); // 納屋・作業場・大きな農家
      else if (hs.kind === "factory") Object.assign(hs, { w: cl(W0, 18, 44), d: cl(D0, 12, 28), h: 6 + hv * 5.5 }); // 工場・倉庫
      else if (hs.kind === "rc") {
        const fl = A < 250 ? 2 : A < 700 ? 2 + Math.floor(hv * 2) : 3 + Math.floor(hv * 3); // 鉄筋の建物：店・事務所・集合住宅
        Object.assign(hs, { w: cl(W0, 8, 30), d: cl(D0, 7, 18), h: fl * 3.3 + 0.5 });
      } else if (hs.kind === "rcBig") Object.assign(hs, { w: cl(W0, 24, 56), d: cl(D0, 12, 26), h: (3 + Math.floor(hv * 2)) * 3.8 + 0.6 }); // 学校・病院・大きな店
      else {
        // 住宅：古い家（瓦と板壁）と、今の家（明るい外壁とスレートの屋根）。南ほど今の家が多い
        hs.modern = bHash(y, x) < (south ? 0.45 : north ? 0.12 : 0.3);
        if (hs.modern && bHash(x + 7, y) < 0.7) hs.h = 5.6 + hv * 0.5;
        // 湖国の古い形（21b2-old-houses.js）：小さく四角に近い建物の一部は土蔵、湖北・湖西の大きめの古い家の一部は、トタンで覆った茅葺き（屋根が茶や赤の家に多く）
        const v = bHash(x - 3, y + 4);
        if (A < 62 && W0 < D0 * 1.9 && v < 0.34) Object.assign(hs, { kind: "kura", modern: false, w: cl(W0, 5.2, 8), d: cl(D0, 4.2, 6), h: 4.6 + hv * 0.8 });
        else if (!hs.modern && !south && A > 84 && v > (hs.rc === 5 || hs.rc === 6 ? 0.5 : north ? 0.8 : 0.93)) Object.assign(hs, { kind: "kaya", w: cl(W0, 10, 14), d: cl(D0, 8, 10.5), h: 2.7 + hv * 0.4 });
      }
    }
    if (!houseOk(hs) && hs.kind !== "house" && hs.kind !== "shed" && hs.kind !== "kura") {
      // 大きな建物は、岸や川にかかるなら小さくして置き直す
      hs.w = Math.max(8, hs.w * 0.6);
      hs.d = Math.max(6, hs.d * 0.6);
    }
    if (houseOk(hs)) addHouse(hs);
  }
  // 大きな建物が隣の家に重ならないよう、いちばん近い家との間に収まる大きさまで縮める
  for (const h of houses) {
    if (h.kind === "house" || h.kind === "shed" || h.kind === "kura" || !h.kind) continue;
    const hd0 = Math.hypot(h.w, h.d) / 2,
      n = Math.ceil((hd0 + 30) / S / 120);
    let allow = hd0;
    const cu = Math.floor(h.x / 120),
      cv = Math.floor(h.y / 120);
    for (let u = cu - n; u <= cu + n; u++)
      for (let v = cv - n; v <= cv + n; v++)
        for (const o of houseGrid.get(u * 65536 + v) || []) {
          if (o === h) continue;
          allow = Math.min(allow, Math.hypot(o.x - h.x, o.y - h.y) * S - Math.hypot(o.w, o.d) * 0.4 - 1);
        }
    if (allow < hd0) {
      const f = Math.max(0.35, allow / hd0);
      h.w *= f;
      h.d *= f;
      if (h.kind === "kaya" && h.w < 9) h.kind = "house"; // 小さく縮めた大屋根は、ふつうの家に
    }
  }
  const rb = Uint8Array.from(atob(TOWNS.r), (ch) => ch.charCodeAt(0)),
    rv = new DataView(rb.buffer);
  for (let o = 0; o < rb.length; ) {
    const w = rb[o],
      n = rb[o + 1],
      p = [];
    o += 2;
    for (let k = 0; k < n; k++, o += 4) p.push([rv.getInt16(o, true) * 10, rv.getInt16(o + 2, true) * 10]); // 10m単位（build.py）
    streets.push({ w, p });
  }
}
{
  for (const [lo, la] of VILLAGES) {
    const R = rndFor("village:" + lo + "," + la); // 集落ごとの乱数（ほかの集落を足し引き・移動しても、この集落の家・道・田は変わらない）
    const [vx, vy] = ll(lo, la);
    // 岸の一番近い点と、陸へ向かう向き
    let best = null,
      bd = 1e12;
    for (const poly of [outer, ...islands])
      for (let i = 0; i < poly.length - 1; i++) {
        const p = poly[i],
          d = (p[0] - vx) ** 2 + (p[1] - vy) ** 2;
        if (d < bd) {
          bd = d;
          best = [poly, i];
        }
      }
    const [poly, i0] = best;
    const n = TOWNS && TOWNS.n ? 0 : 110 + Math.floor(R() * 90); // 実際の家並みがあるときは、作り話の家を建てない
    for (let k = 0; k < n * 3 && houses.length < 7000; k++) {
      const i =
          (i0 + Math.floor((R() - 0.5) * Math.min(26, poly.length / 3)) + poly.length * 4) %
          (poly.length - 1),
        a = poly[i],
        b = poly[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        u = R();
      let nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      const px = a[0] + (b[0] - a[0]) * u,
        py = a[1] + (b[1] - a[1]) * u;
      if (!isLand(px + nx * 80, py + ny * 80)) {
        nx = -nx;
        ny = -ny;
      }
      const back = (R() < 0.45 ? 65 : 120) + Math.pow(R(), 1.5) * 400,
        x = px + nx * back,
        y = py + ny * back;
      if (!isLand(x, y) || inInner(x, y) || distShore(x, y, 55 + 10) < 55) continue;
      const th = terrainAt(x, y);
      if (th > 45) continue;
      {
        let steep = false;
        for (let k = 0; k < 8 && !steep; k++) {
          const q = (k / 8) * 6.283;
          if (terrainAt(x + Math.cos(q) * 350, y + Math.sin(q) * 350) > th + 70) steep = true;
        }
        if (steep) continue;
      }
      if (houseNear(x, y, 62)) continue; // 家どうしの間隔（実寸62m＝作品内で約15m）
      if (R() < 0.07) continue;
      const north = (y - minY) / (maxY - minY) < 0.45,
        south = (y - minY) / (maxY - minY) > 0.75;
      const hs = {
        x,
        y,
        north,
        south,
        rot: Math.atan2(b[1] - a[1], b[0] - a[0]) + (R() < 0.7 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.06,
        w: 7 + R() * 6 + (R() < 0.15 ? 6 : 0) + (south ? 2 : 0),
        d: 6 + R() * 3.5 + (north ? 0.8 : 0),
        h: 3.1 + (R() < (south ? 0.65 : north ? 0.25 : 0.4) ? 2.7 : 0) + R() * 0.5,
        roof: R(),
        ground: houseM(x, y),
      };
      // 家の四隅（と少しの余白）まで陸に収まるときだけ建てる（内湖や湖にはみ出さない）
      {
        const c = Math.cos(hs.rot),
          sn = Math.sin(hs.rot),
          hw = (hs.w / 2 + 1) / S,
          hd = (hs.d / 2 + 1) / S;
        if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([u, v]) => inLake(x + u * hw * c - v * hd * sn, y + u * hw * sn + v * hd * c))) continue;
        // 陸の川は細いので、四隅の間を抜けることがある：敷地の中を7×7の点で調べる
        let wet = false;
        for (let i = 0; i < 7 && !wet; i++)
          for (let j = 0; j < 7 && !wet; j++) {
            const u = i / 3 - 1,
              v = j / 3 - 1;
            wet = inRiver(x + u * hw * c - v * hd * sn, y + u * hw * sn + v * hd * c);
          }
        if (wet) continue;
      }
      addHouse(hs);
    }
    // 岸沿いの道
    for (let k = -8; k < 8; k++) {
      const i = (i0 + k + poly.length * 4) % (poly.length - 1),
        a = poly[i],
        b = poly[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      if (!isLand(a[0] + nx * 80, a[1] + ny * 80)) {
        nx = -nx;
        ny = -ny;
      }
      roads.push([a[0] + nx * 35, a[1] + ny * 35, b[0] + nx * 35, b[1] + ny * 35]);
    }
    // 背後の田んぼ
    {
      const a = poly[i0],
        b = poly[(i0 + 1) % (poly.length - 1)],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L,
        tx = (b[0] - a[0]) / L,
        ty = (b[1] - a[1]) / L;
      if (!isLand(a[0] + nx * 80, a[1] + ny * 80)) {
        nx = -nx;
        ny = -ny;
      }
      for (let r = 0; r < 4; r++)
        for (let c = -5; c <= 5; c++) {
          const x = a[0] + nx * (560 + r * 170) + tx * c * 190,
            y = a[1] + ny * (560 + r * 170) + ty * c * 190;
          if (
            !luPts.length && // 地図記号の田があるときは、そちらから置く（下）
            isLand(x, y) &&
            !inInner(x, y) &&
            !inRiver(x, y) &&
            terrainAt(x, y) < 25 &&
            !houseNear(x, y, 120)
          )
            paddies.push({ x, y, rot: Math.atan2(ty, tx), v: R() });
        }
    }
  }
  // 港の防波堤
  for (const p of Object.values(PORT)) {
    if (p === PORT.chikubu) continue; // 竹生島は沖の防波堤がない（岸壁と浮き桟橋だけ。41b-chikubu-port.js）
    let a = 0,
      bd2 = 1e12;
    for (let t = 0; t < 6.28; t += 0.2) {
      const d = depth(p[0] + Math.cos(t) * 300, p[1] + Math.sin(t) * 300);
      if (d > 0 && d < bd2) {
      }
      if (
        inLake(p[0] + Math.cos(t) * 300, p[1] + Math.sin(t) * 300) &&
        depth(p[0] + Math.cos(t) * 300, p[1] + Math.sin(t) * 300) > (breaks.a || 0)
      ) {
        a = t;
      }
    }
    breaks.push({ x: p[0] + Math.cos(a) * 120, y: p[1] + Math.sin(a) * 120, rot: a + Math.PI / 2 });
    placeLog("防波堤", "water", [[breaks.at(-1).x, breaks.at(-1).y]]);
  }
}
// 実際の田：地図記号の田（と畑）のまわりを、区画（80×45m）の格子で隙間なく埋める。格子の向きは2km四方ごとにそろえる（条里の田のように）
if (luPts.length) {
  const R = rndFor("paddies"),
    PW = 81,
    PD = 46,
    cells = new Set();
  for (const [k, px, py] of luPts) if (k <= 1) cells.add(Math.floor(px / 2000) * 65536 + Math.floor(py / 2000));
  for (const key of [...cells].sort((a, b) => a - b)) {
    const cu = Math.floor(key / 65536),
      cv = key - cu * 65536,
      rot = Math.round(Math.sin(cu * 12.9 + cv * 78.2) * 3) * 0.15,
      c = Math.cos(rot),
      s = Math.sin(rot),
      mx = (cu + 0.5) * 2000,
      my = (cv + 0.5) * 2000;
    for (let a = -1500; a <= 1500; a += PW)
      for (let b = -1500; b <= 1500; b += PD) {
        const x = mx + a * c - b * s,
          y = my + a * s + b * c;
        if (Math.floor(x / 2000) !== cu || Math.floor(y / 2000) !== cv) continue; // 隣の升の格子と重ねない
        const p = luNearest(x, y, 75, [0, 1]);
        if (!p || !isLand(x, y) || inInner(x, y) || inRiver(x, y) || distShore(x, y, 60 + 10) < 60 || terrainAt(x, y) > 40 || houseNear(x, y, 45)) continue;
        const v = R();
        paddies.push({ x, y, rot, v: p[0] === 1 ? 0.15 * v : v, field: p[0] === 1 });
      }
  }
}
