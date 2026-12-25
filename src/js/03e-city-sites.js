/* ---------- 湖岸の大きな建物の一覧（tools/city.py → data/city.json。地理院の地図の、実際の位置・大きさ・向き） ----------
   南湖の街（大津・草津）のビルと、ほかの岸の学校・ホテル・病院など。
   1つ8バイト（x/2, y/2, 長い辺, 短い辺, 向き×40, 種類：0 普通の建物・1 堅ろう建物・3 街の外の堅ろう建物）。
   階の数は地図に無いので、形と大きさから見当をつける：細長い堅ろう建物は集合住宅やホテル、奥行きのある大きなものは店や事務所、普通の大きな建物は工場や倉庫。
   建物の間の低い家は、内陸の家（21d-inland.js）が受け持つ。描くのは 47-city.js ---------- */
// 種類：fl 階の高さ・bay 柱の間隔（作品の中の長さ）、色の候補
const CITY_TYPES = {
  tower: { fl: 3.1, bay: 3.6, cols: [0xf1efe9, 0xe4e1da, 0xd9d6cf, 0xe9e2d4] },
  mansion: { fl: 3.0, bay: 3.6, cols: [0xefece6, 0xe4e0d8, 0xd7d4cd, 0xcfcac1, 0xc4c3bf] },
  office: { fl: 4.0, bay: 3.2, cols: [0xa9b8c4, 0x9fb0bb, 0xb9c3c9, 0x8fa2ad] },
  old: { fl: 3.5, bay: 3.0, cols: [0xe6e3dc, 0xd6d2c9, 0xcbc6bd, 0xc6c7c4, 0xbbb4ab] },
  mall: { fl: 5.0, bay: 6.0, cols: [0xe6e2da, 0xd4d0c8, 0xc8c2b6] },
  mansion2: { fl: 3.0, bay: 3.2, cols: [0xd9d3c8, 0xcac5bc, 0xe2ded5, 0xbab7b1] },
  office2: { fl: 3.8, bay: 4.0, cols: [0xe4e2dc, 0xcfd2d2, 0xb7bcbc] },
  old2: { fl: 3.4, bay: 3.0, cols: [0xbfae9f, 0xb0a499, 0xc9bcae, 0xa49d96] },
  apt: { fl: 2.9, bay: 3.4, cols: [0xefebe2, 0xdfd8ca, 0xd6dad8, 0xe4ddd1, 0xcfd5d9] },
  shop: { fl: 3.3, bay: 2.8, cols: [0xe6e2da, 0xd6d1c8, 0xc8ccce, 0xdcd3c4, 0xbfc5c2] },
  hotel: { fl: 3.2, bay: 3.4, cols: [0xc4bfb6, 0xb6b3ad, 0xd6d2ca, 0xaaaaa7] },
  school: { fl: 3.8, bay: 3.6, cols: [0xf2f0ea, 0xe8e6de] },
  works: { fl: 4.0, bay: 4.0, cols: [0xd9dbd8, 0xc3cbca, 0xb7c2c6, 0xd8d2c4, 0xaeb9b2] },
};
// 大津祭の曳山の通り（38c-festivals.js）：大津港から大津駅へまっすぐ上る通り（中央大通り）。建物の角がかからないよう空ける。
// 湖の側の端は岸（港の岸壁）から20m内陸、そこから大津駅の方へ約650m
let otsuSt = null;
function otsuStreet() {
  if (otsuSt) return otsuSt;
  const [qx, qy] = shoreSnap(...ll(135.8636, 35.0108)),
    [ex, ey] = ll(135.8628, 35.0042),
    qd = Math.hypot(ex - qx, ey - qy),
    ux = (ex - qx) / qd,
    uy = (ey - qy) / qd,
    r = [
      [qx + ux * 20, qy + uy * 20],
      [qx + ux * 670, qy + uy * 670],
    ];
  for (let k = 0; k < 40 && inLake(...r[0]); k++) (r[0][0] += ux * 10), (r[0][1] += uy * 10);
  return (otsuSt = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) < 250 ? [] : r);
}
// 目印の建物は、データの形ではなく専用の形で建てる（47-city.js）。at 経度・緯度、R そのまわりでデータの建物を使わない範囲（作品の中の長さ）
const CITY_MARKS = {
  prince: { at: ll(135.8893, 35.0049), w: 56, d: 25, h: 133, rot: 0.68, R: 62 }, // びわ湖大津プリンスホテル（なぎさの湖岸。38階の、細長い楕円の塔と、西に長い大広間の棟）
};
let cityL = null;
const cityG = new Map(); // 升（400m）→ その升の建物
const cityH = (x, y, k) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
// 一覧：[x, y, 幅, 奥行き, 高さ, 向き, 種類, 色, 下の端の高さ, 上に重なる部分か]
function cityList() {
  if (cityL) return cityL;
  cityL = [];
  const D = DATA.city,
    B = Uint8Array.from(atob(D.b), (ch) => ch.charCodeAt(0)),
    dv = new DataView(B.buffer),
    out = [],
    st = otsuStreet(),
    corners = (x, y, w, d, rot, more) => {
      const c = Math.cos(rot),
        s = Math.sin(rot),
        a = (w / 2 + more) / S,
        b = (d / 2 + more) / S;
      return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]].map(([u, v]) => [x + u * a * c - v * b * s, y + u * a * s + v * b * c]);
    },
    offStreet = (x, y, r) => {
      if (st.length < 2) return true;
      const [a, b] = st,
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) * S > r;
    },
    // 湖・川・内湖・名所・寺・曳山の通りにかからないか
    ok = (x, y, w, d, rot) =>
      corners(x, y, w, d, rot, 2).every(([p, q]) => !inLake(p, q) && !inRiver(p, q) && !inInner(p, q) && !meishoBase(p, q) && !sacredClear(p, q, 1) && offStreet(p, q, 6)) &&
      Object.values(CITY_MARKS).every((m) => Math.hypot(m.at[0] - x, m.at[1] - y) * S > m.R + Math.hypot(w, d) / 2 - 8),
    // 細長い建物の種類・広い建物の種類・小さな建物の種類（割合の順）
    PICK = {
      slab: [["mansion", 0.36], ["mansion2", 0.64], ["school", 0.76], ["hotel", 0.86], ["office2", 0.94], ["old", 1]],
      wide: [["mall", 0.4], ["office2", 0.6], ["hotel", 0.74], ["school", 0.86], ["office", 1]],
      mid: [["office", 0.22], ["office2", 0.42], ["mansion", 0.58], ["hotel", 0.68], ["old", 0.86], ["old2", 1]],
      small: [["shop", 0.42], ["old", 0.7], ["old2", 1]],
    },
    // 街の外の細長い建物と広い建物。岸に近いものは宿が多い
    RURAL = { slab: [["school", 0.6], ["old", 0.78], ["mansion", 0.86], ["office2", 1]], wide: [["school", 0.46], ["office2", 0.64], ["mall", 0.86], ["old", 1]] },
    // 階の数の幅。湖岸の一列目は中層・高層が多く、奥ほど低い
    FLOORS = { mansion: [5, 15], mansion2: [5, 13], school: [3, 4], hotel: [6, 13], office: [5, 12], office2: [4, 10], old: [3, 8], old2: [3, 7], shop: [3, 7], mall: [2, 3], apt: [2, 3], works: [2, 2.6] };
  for (let o = 0; o < D.n * 8; o += 8) {
    const x = dv.getInt16(o, true) * 2,
      y = dv.getInt16(o + 2, true) * 2,
      w = B[o + 4],
      d = B[o + 5],
      rot = dv.getInt8(o + 6) / 40,
      solid = B[o + 7] > 0,
      rural = B[o + 7] === 3, // 街の外：学校・ホテル・病院・役所など。低め
      r = cityH(x, y, 1),
      q = cityH(x, y, 2);
    if (!ok(x, y, w, d, rot)) continue;
    const front = 1 - Math.min(1, Math.max(0, (distShore(x, y, 1200) - 250) / 500)),
      set = !solid ? null : d <= 22 && w >= 26 ? "slab" : w >= 45 ? "wide" : w * d >= 230 ? "mid" : "small",
      tower = !rural && set === "mid" && w > 22 && w < 40 && w / d < 1.8 && r < 0.12 + 0.12 * front,
      ty = tower ? "tower" : rural ? (front > 0.8 && r < 0.4 ? "hotel" : RURAL[set === "slab" ? "slab" : "wide"].find((e) => r <= e[1])[0]) : set ? PICK[set].find((e) => r <= e[1])[0] : w >= 24 && d <= 13 && r < 0.6 ? "apt" : r < 0.3 ? "mall" : "works",
      T = CITY_TYPES[ty],
      col = T.cols[Math.floor(cityH(x, y, 3) * T.cols.length)],
      [f0, f1] = rural && ty === "hotel" ? [3, 5.4] : FLOORS[ty] || [15, 25],
      h = Math.round(f0 + (f1 - f0) * Math.min(1, q ** 1.3 * (0.75 + 0.3 * front) + 0.3 * front) * (!rural || ty === "hotel" ? 1 : 0.12)) * T.fl;
    if (tower) {
      // 塔は、低く広い基壇（商業施設の形）の上に
      const hb = 2 * CITY_TYPES.mall.fl;
      out.push([x, y, w, d, hb, rot, "mall", CITY_TYPES.mall.cols[Math.floor(q * 3)], 0]);
      out.push([x, y, Math.min(28, Math.max(21, w * 0.8)), Math.min(23, Math.max(17, d * 0.9)), h, rot, ty, col, hb, true]);
    } else if (h > 20 && w < 50 && cityH(x, y, 4) < 0.36) {
      // 上の階を細くした段々の形：下の部分と、少し細い上の部分（片側に寄せる）
      const h1 = Math.round((h * (0.55 + cityH(x, y, 5) * 0.2)) / T.fl) * T.fl,
        sh = (cityH(x, y, 6) < 0.5 ? -1 : 1) * w * 0.15;
      out.push([x, y, w, d, h1, rot, ty, col, 0]);
      out.push([x + (sh * Math.cos(rot)) / S, y + (sh * Math.sin(rot)) / S, w * 0.68, d * (0.75 + cityH(x, y, 7) * 0.2), h - h1, rot, ty, col, h1, true]);
    } else out.push([x, y, w, d, h, rot, ty, col, 0]);
  }
  for (const [k, m] of Object.entries(CITY_MARKS)) out.push([...m.at, m.w, m.d, m.h, m.rot, k, 0xeceae4, 0]);
  for (const b of out) {
    if (b[9]) continue;
    const mk = CITY_MARKS[b[6]],
      e = { x: b[0], y: b[1], a: mk ? mk.R - 12 : b[2] / 2, b: mk ? mk.R - 12 : b[3] / 2, c: Math.cos(b[5]), s: Math.sin(b[5]) },
      R = Math.hypot(e.a, e.b) / S + 40;
    for (let i = Math.floor((e.x - R) / 400); i <= Math.floor((e.x + R) / 400); i++)
      for (let j = Math.floor((e.y - R) / 400); j <= Math.floor((e.y + R) / 400); j++) {
        const k = i * 65536 + j;
        if (!cityG.has(k)) cityG.set(k, []);
        cityG.get(k).push(e);
      }
  }
  return (cityL = out);
}
// 街の大きな建物の上か（家を置かない）。more：外側へさらに空ける幅（作品の中の長さ）
function cityClear(x, y, more = 0) {
  if (!cityL) cityList();
  const l = cityG.get(Math.floor(x / 400) * 65536 + Math.floor(y / 400));
  return !!l && l.some((e) => Math.abs((x - e.x) * e.c + (y - e.y) * e.s) * S < e.a + more && Math.abs((y - e.y) * e.c - (x - e.x) * e.s) * S < e.b + more);
}
