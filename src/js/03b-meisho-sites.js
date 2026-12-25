/* ---------- 名所の配置：竹生島（宝厳寺・都久夫須麻神社）、多景島（見塔寺）、彦根城、長浜城、長命寺、びわ湖ホール、琵琶湖博物館、
   菅浦の四足門、湖岸の大型商業施設（ピエリ守山・イオンモール草津・Oh!Me大津テラス）。建物は 40b-meisho.js で建てる。
   位置と向きは地理院のベクトルタイルの注記と建物の形（ズーム15・16）から。
   作品の地図は横に1/4へ縮めてあり（01-settings.js の S）、建物は実物大で描くので、そのままでは建物どうしが重なる。
   そこで名所ごとに、建物の間隔を F 倍に広げ、建物の大きさを scale 倍にする（どちらも見た目の釣り合いのため）。
   ・anchor：名所の中心にする建物の経度・緯度
   ・parts：{ k 種類, at 経度・緯度, a 建物の長い辺の向き（度。作品の座標 x 東・y 南で測る。正面はその90°先）, w 幅, d 奥行き（作品の中の長さ） }
   ここでは、建物のまわりの木と家をどける範囲（実寸の x, y と半径）も決める（17-trees.js の cardForest と 20-villages-layout.js の addHouse が見る） ---------- */
const MEISHO = [
  {
    name: "竹生島",
    anchor: [136.14421, 35.42069], // 都久夫須麻神社の本殿
    F: 1.6,
    isle: true,
    parts: [
      { k: "hondo", at: [136.14329, 35.42146], a: -32, w: 14, d: 13 }, // 宝厳寺の本堂（弁才天堂）
      { k: "pagoda", at: [136.14305, 35.42104], a: 46, w: 5.6, d: 5.6 }, // 宝厳寺の三重塔
      { k: "kannon", at: [136.14378, 35.42058], a: 12, w: 12, d: 9 }, // 宝厳寺の観音堂
      { k: "honden", at: [136.14421, 35.42069], a: -16, w: 8, d: 8.5 }, // 都久夫須麻神社の本殿
      { k: "haisho", at: [136.14431, 35.42045], a: -22, w: 7, d: 5.5 }, // 竜神拝所（下の湖に鳥居）
    ],
  },
  {
    name: "多景島",
    anchor: [136.17797, 35.2964], // 見塔寺の本堂
    F: 2.5,
    isle: true,
    parts: [
      { k: "temple", at: [136.17797, 35.2964], a: 15, w: 5.5, d: 4 }, // 見塔寺の本堂
      { k: "kuri", at: [136.1779, 35.29631], a: -13, w: 5.5, d: 3.6 }, // 庫裏
      { k: "daimoku", at: [136.17781, 35.29643], a: 0, w: 2.2, d: 2.2 }, // 題目塔
    ],
  },
  {
    name: "彦根城",
    anchor: [136.25189, 35.27649], // 天守
    F: 2,
    isle: false,
    parts: [
      { k: "tenshu", at: [136.25189, 35.27649], a: 40, w: 16, d: 12 }, // 天守（附櫓・多聞櫓を伴う）
      { k: "taikomon", at: [136.25212, 35.27604], a: 10, w: 10, d: 7 }, // 太鼓門櫓
      { k: "tenbin", at: [136.25255, 35.27555], a: -1, w: 34, d: 7 }, // 天秤櫓（両端に二重の櫓）
      { k: "sanju", at: [136.25065, 35.27783], a: 61, w: 9, d: 7 }, // 西の丸三重櫓
    ],
  },
  {
    name: "長浜城",
    anchor: [136.26122, 35.37764], // 天守（長浜城歴史博物館。豊公園の湖岸）
    F: 1,
    isle: false,
    parts: [{ k: "nagahama", at: [136.26122, 35.37764], a: -21, w: 15, d: 13 }],
  },
  {
    name: "長命寺",
    anchor: [136.06399, 35.16269], // 本堂（長命寺山の中腹）
    F: 2.5,
    isle: false,
    parts: [
      { k: "chomeiji", at: [136.06399, 35.16269], a: 10, w: 18, d: 16 }, // 本堂
      { k: "pagoda", at: [136.06333, 35.16288], a: 10, w: 5.2, d: 5.2 }, // 三重塔
      { k: "belfry", at: [136.06421, 35.16263], a: 10, w: 5.5, d: 5.5 }, // 鐘楼
    ],
  },
  {
    name: "びわ湖ホール",
    anchor: [135.87419, 35.00655], // 大ホール（打出浜の湖岸）
    F: 2,
    isle: false,
    parts: [
      { k: "bhall", at: [135.87419, 35.00655], a: 36, w: 60, d: 41, tower: 1 }, // 大ホール（舞台の上に高い塔）
      { k: "bhall", at: [135.87301, 35.00743], a: 32, w: 51, d: 45 }, // 中ホール
      { k: "bhall", at: [135.87557, 35.00651], a: 32, w: 45, d: 43 }, // 小ホールと入口
    ],
  },
  {
    name: "琵琶湖博物館",
    anchor: [135.93522, 35.07431], // 本館（烏丸半島の先）
    F: 1.5,
    isle: false,
    parts: [
      { k: "museum", at: [135.93522, 35.07431], a: 0, w: 96, d: 76 }, // 本館（実物の約0.55倍）
      { k: "museum", at: [135.93493, 35.07314], a: 30, w: 47, d: 33, low: 1 }, // 別の棟
    ],
  },
  {
    name: "菅浦",
    anchor: [136.1423, 35.4575], // 湖北の集落。家並みは地理院の建物の形から（20-villages-layout.js）
    F: 1,
    isle: false,
    parts: [
      { k: "gate", at: [136.1405, 35.4594], a: 149, w: 6, d: 3.6 }, // 西の四足門（集落の入口）
      { k: "gate", at: [136.1438, 35.4553], a: 149, w: 6, d: 3.6 }, // 東の四足門
    ],
  },
  // ---- 湖岸の大型商業施設：建物の形は地理院の建物の輪郭（ズーム16）をそのまま縮めて使う ----
  //   fp：輪郭（経度・緯度）。sc：大きさの倍率（作品の地図は1/4に縮めてあるので、実物大では周りの家や岸にかかる。
  //   湖に出る場合は 40b-meisho.js で、さらに縮める）。h：高さ（m、概略）。sty：外観の種類（40b-meisho.js の MALL）
  {
    name: "ピエリ守山",
    anchor: [135.94585, 35.12304], // 琵琶湖大橋の東のたもと、湖岸の商業施設
    F: 1,
    isle: false,
    parts: [
      { k: "mall", at: [135.94585, 35.12304], a: 0, sc: 0.3, h: 16, sty: 0,
        fp: [[135.9468,35.12449],[135.94661,35.12449],[135.94627,35.12429],[135.94631,35.12424],[135.9458,35.12383],[135.94556,35.12374],[135.94472,35.1227],[135.94472,35.12161],[135.94596,35.12168],[135.94591,35.12223],[135.94562,35.12221],[135.94567,35.12232],[135.94559,35.12236],[135.94599,35.12284],[135.94606,35.12281],[135.94665,35.12327],[135.94704,35.12341],[135.94693,35.12351],[135.94741,35.12383]] },
    ],
  },
  {
    name: "イオンモール草津",
    anchor: [135.91323, 34.99783], // 矢橋の湖岸。本館と、西の立体駐車場
    F: 1,
    isle: false,
    parts: [
      { k: "mall", at: [135.91323, 34.99783], a: 0, sc: 0.3, h: 18, sty: 1,
        fp: [[135.91264,34.99859],[135.91221,34.99859],[135.91207,34.99844],[135.9118,34.99845],[135.91176,34.9976],[135.91303,34.99755],[135.91446,34.99692],[135.91486,34.99739],[135.91478,34.99744],[135.9149,34.99757],[135.91425,34.99795],[135.91419,34.99788],[135.91341,34.99838],[135.91278,34.99841]] },
      { k: "mall", at: [135.91121, 34.99803], a: 0, sc: 0.3, h: 13, sty: 2,
        fp: [[135.9113,34.99849],[135.91129,34.9984],[135.91117,34.99846],[135.91048,34.99845],[135.91041,34.99769],[135.91196,34.99759],[135.91197,34.99844],[135.9118,34.99845],[135.91179,34.99837],[135.91143,34.99839],[135.91144,34.99848]] },
    ],
  },
  {
    name: "Oh!Me大津テラス",
    anchor: [135.87688, 35.00706], // なぎさ公園の湖岸。びわ湖ホールの東隣
    F: 1,
    isle: false,
    parts: [
      { k: "mall", at: [135.87688, 35.00706], a: 0, sc: 0.36, h: 26, sty: 3,
        fp: [[135.8764,35.00758],[135.87594,35.00707],[135.87633,35.00686],[135.8765,35.00687],[135.87679,35.00658],[135.87722,35.00641],[135.87775,35.00714],[135.87714,35.00747],[135.87683,35.00756],[135.87669,35.00743]] },
    ],
  },
];
// 建物ごとの置き場所（実寸の x, y）を決める。名所の中心からの隔たりを F 倍に広げる
for (const m of MEISHO) {
  const [ax, ay] = ll(...m.anchor);
  m.ax = ax;
  m.ay = ay;
  for (const p of m.parts) {
    const [x, y] = ll(...p.at);
    p.x = ax + (x - ax) * m.F;
    p.y = ay + (y - ay) * m.F;
    if (p.fp) {
      // 商業施設：輪郭の広がり（作品の中の長さ）と、まわりの駐車場の分
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (const q of p.fp) {
        const [qx, qy] = ll(...q);
        (x0 = Math.min(x0, qx)), (x1 = Math.max(x1, qx)), (y0 = Math.min(y0, qy)), (y1 = Math.max(y1, qy));
      }
      p.w = (x1 - x0) * p.sc + 30;
      p.d = (y1 - y0) * p.sc + 30;
    }
    p.r = (Math.hypot(p.w, p.d) / 2 + 4) / S; // まわりをどける半径（実寸m。建物の対角の半分と、木の大きさの分）
  }
}
// 琵琶湖大橋・近江大橋と陸のたもとの坂（45b-ohashi.js）の通り道：中心線を陸へ OHASHI_EXT ずつ延ばし、幅 OHASHI_HW（実寸m）
const OHASHI_EXT = 700,
  OHASHI_HW = 68;
let ohashiLine = null;
function ohashiClear(x, y) {
  if (ohashiLine === null) {
    ohashiLine = [];
    for (const nm of ["琵琶湖大橋", ...(LOOK.show.omiOhashi ? ["近江大橋"] : [])]) {
      const e = LAKE.bridges
        .filter((b) => b.name.includes(nm))
        .flatMap((b) => [b.pts[0], b.pts[b.pts.length - 1]])
        .sort((a, b) => a[0] - b[0]);
      if (e.length < 2) continue;
      const a = e[0],
        b = e[e.length - 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / L,
        uy = (b[1] - a[1]) / L;
      ohashiLine.push({ a, ux, uy, L });
    }
  }
  for (const { a, ux, uy, L } of ohashiLine) {
    const u = (x - a[0]) * ux + (y - a[1]) * uy,
      v = Math.abs(-(x - a[0]) * uy + (y - a[1]) * ux);
    if (u > -OHASHI_EXT && u < L + OHASHI_EXT && v < OHASHI_HW) return true;
  }
  return false;
}
// 唐崎の一つ松（43l-karasaki.js）の置き場所：唐崎神社の岸から陸へ少し入った所。[x, y, 沖への向き, まわりをどける半径（実寸m）]。
// 湖岸の線（07-depth.js）を使うので、初めて聞かれたときに決める
let karasakiAt = null;
function karasakiSpot() {
  if (!karasakiAt) {
    const [x, y] = shoreSnap(...ll(135.8737, 35.0487)); // 唐崎神社の前の岸（地理院の注記から）
    let ang = 0,
      bd = -1;
    for (let t = 0; t < 6.28; t += 0.2) {
      const d = depth(x + Math.cos(t) * 150, y + Math.sin(t) * 150);
      if (d > bd) (bd = d), (ang = t);
    }
    karasakiAt = [x - Math.cos(ang) * 22, y - Math.sin(ang) * 22, ang, 110]; // 半径：神社の境内ほどの広さを空ける
  }
  return karasakiAt;
}
// 湖の出口（43p-outlets.js）：琵琶湖疏水は三保ヶ崎の湖の口から、大津閘門を経て第一トンネルの坑口まで（地理院の地図から）。
// 洗堰は瀬田川の南郷、川の中ほど。水路のまわり hw（実寸m）は家と木を置かない
const SOSUI = { pts: [ll(135.8692, 35.0109), ll(135.864, 35.009), ll(135.8592, 35.0068)], hw: 70 },
  SENZEKI = ll(135.9119, 34.9486);
// 八幡堀（43q-suigo.js）：日牟禮八幡宮の前から東へ、土蔵の並ぶ町の所（地理院の地図から）
const HACHIMAN = { pts: [ll(136.085, 35.1392), ll(136.0935, 35.1385)], hw: 60 };
// 山本山のオオワシの松（43r-owashi.js）：山本山の湖側のふもと、岸の際。まわり OWASHI[2]（実寸m）の木をどけて、湖から見えるように
const OWASHI = [9961, -25399, 45];
// 2026年12月に足した名所（43t-meisho2.js）。位置は地理院の注記から（実寸m）
//   沖の白石：北湖の沖に立つ4つの岩。膳所城跡：湖に突き出た本丸跡の石垣と桜。なぎさ：守山の第1なぎさ公園の花畑（冬の菜の花・夏のひまわり）。
//   早崎：早崎内湖ビオトープ（田を内湖に戻した浅い水辺）。唐橋：瀬田の唐橋（瀬田川をまたぐ）
const SHIRAISHI = ll(136.12404, 35.29351),
  ZEZE = shoreSnapLater(135.8932, 34.9937),
  NAGISA = shoreSnapLater(135.958, 35.114),
  HAYAZAKI = ll(136.2095, 35.417),
  KARAHASHI = ll(135.90618, 34.97309),
  KATSURA = [ll(136.0405, 35.4312), ll(136.0445, 35.4252)]; // 桂浜（今津の北、貫川の口のあたり）：岸の北の端と南の端。彼岸花（43x-higanbana.js）
// 桂浜の岸の沖か：実際の岸は松の浜で、ヨシ原ではない（16-terrain-4-reeds-1-beds.js が、ここだけヨシを空ける）
const katsuraShore = (x, y) => LOOK.show.higanbana && y > KATSURA[0][1] && y < KATSURA[1][1] && Math.abs(x - KATSURA[0][0]) < 1200;
// 岸の点は、湖岸の線（07-depth.js）ができてから決める
function shoreSnapLater(lon, lat) {
  const o = { ll: ll(lon, lat), p: null };
  o.at = () => o.p || (o.p = shoreSnap(...o.ll));
  return o;
}
// 家や木をどける丸（x, y, 半径。実寸m）。岩や橋脚のように、乗っている建物が当たる点は HIT_PTS（45b-ohashi.js が G.piers にまとめる）
const HIT_PTS = [];
function meisho2Clear(x, y) {
  if (LOOK.show.zeze) {
    const [zx, zy] = ZEZE.at();
    if ((x - zx) ** 2 + (y - zy) ** 2 < 160 * 160) return true;
  }
  if (LOOK.show.hayazaki && (x - HAYAZAKI[0]) ** 2 + (y - HAYAZAKI[1]) ** 2 < 420 * 420) return true;
  if (LOOK.show.karahashi && Math.abs(y - KARAHASHI[1]) < 30 && Math.abs(x - KARAHASHI[0]) < 260) return true;
  return false;
}
const CANALS = [];
if (LOOK.show.outlets) CANALS.push(SOSUI);
if (LOOK.show.suigo) CANALS.push(HACHIMAN);
function canalClear(x, y) {
  for (const { pts, hw } of CANALS)
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i],
        [bx, by] = pts[i + 1],
        L2 = (bx - ax) ** 2 + (by - ay) ** 2,
        u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2));
      if ((x - ax - (bx - ax) * u) ** 2 + (y - ay - (by - ay) * u) ** 2 < hw * hw) return true;
    }
  return false;
}
// 名所の建物の上か（木や家を置かない）。琵琶湖大橋のたもとの坂の上と、唐崎の一つ松の下、寺と神社の建物（03d-sacred-sites.js）も
function meishoClear(x, y) {
  if (ohashiClear(x, y) || canalClear(x, y) || meisho2Clear(x, y) || sacredClear(x, y)) return true;
  if (LOOK.show.owashi && (x - OWASHI[0]) ** 2 + (y - OWASHI[1]) ** 2 < OWASHI[2] * OWASHI[2]) return true;
  if (LOOK.show.karasaki) {
    const k = karasakiSpot();
    if ((x - k[0]) ** 2 + (y - k[1]) ** 2 < k[3] * k[3]) return true;
  }
  for (const m of MEISHO)
    if (Math.abs(x - m.ax) < 1500 && Math.abs(y - m.ay) < 1500)
      for (const p of m.parts) if ((x - p.x) ** 2 + (y - p.y) ** 2 < p.r * p.r) return true;
  return false;
}
