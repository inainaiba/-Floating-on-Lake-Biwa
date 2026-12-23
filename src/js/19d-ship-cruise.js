/* ---------- 竹生島めぐりの観光船（長さ約28m） ----------
   白い船体に大きな窓の客室、上は柵と腰掛けの並ぶ甲板に白い屋根、前に操舵室。
   長浜の便は「べんてん」（金の大きな円と細い金の線）、今津・大津の便は青い帯の船。形は同じで、絵の一部だけを替える */
let CRUISE_PIC = null;
const CRU = { white: "#f3f3ef", blue: "#2a629e", gold: "#c39a3f", win: "#27363f", D1: 1.55, D2: 4.05, D3: 6.35 };
const cruisePic = () => {
  if (CRUISE_PIC) return CRUISE_PIC;
  const Y0 = 2.9, // 船体の絵の上の縁（水面からの高さ）
    hull = (benten) => (g, l, w) => {
      const y = (v) => Y0 - v;
      shipRects(g, l ? "#100f0d" : CRU.white, [[0, 0, w, 3.9]]);
      const band = (c, pts) => {
        g.strokeStyle = c;
        g.beginPath();
        g.moveTo(pts[0][0], y(pts[0][1]));
        g.bezierCurveTo(pts[1][0], y(pts[1][1]), pts[2][0], y(pts[2][1]), pts[3][0], y(pts[3][1]));
        g.stroke();
      };
      if (benten) {
        // 金の大きな円（船体の丈で切れて、昇る月のように見える）と、舳先へ上がる細い線
        g.fillStyle = l ? "#120d05" : CRU.gold;
        g.beginPath(), g.arc(8.2, y(0.35), 1.55, 0, 7), g.fill();
        g.lineWidth = 0.1;
        band(l ? "#120d05" : CRU.gold, [[0, 1.12], [10, 1.12], [18, 1.2], [28, 2.35]]);
        g.lineWidth = 0.05;
        band(l ? "#120d05" : CRU.gold, [[0, 0.92], [10, 0.92], [18, 0.98], [28, 1.95]]);
      } else {
        g.lineWidth = 0.42;
        band(l ? "#050a12" : CRU.blue, [[0, 0.62], [11, 0.62], [19, 0.75], [28, 2.0]]);
        g.lineWidth = 0.09;
        band(l ? "#050a12" : "#6fa7cf", [[0, 1.02], [11, 1.02], [19, 1.2], [28, 2.5]]);
      }
      shipRects(g, l ? "#000" : "#5b2b2c", [[0, y(0.16), w, 2]]); // 水際の下の赤茶
      shipRects(g, l ? "#0a0908" : "#c3c8c8", [[0, y(1.5), w, 0.07]]); // ゴムの当て縁
    },
    name = (s) => (g, l, w, h) => {
      g.fillStyle = l ? "#0b0a08" : "#2c3c4c";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "700 0.5px 'Yu Mincho','Hiragino Mincho ProN','Noto Serif CJK JP',serif";
      g.fillText(s, w / 2, h / 2);
    };
  CRUISE_PIC = shipAtlas(
    [
      ["hullA", 28, 3.9, 34, hull(false)],
      ["hullB", 28, 3.9, 34, hull(true)],
      // 客室：床から天井近くまでの大きな窓が、細い柱をはさんで続く
      ["cabin", 5.4, 2.5, 52, (g, l, w, h) => {
        shipRects(g, l ? "#2a2015" : CRU.white, [[0, 0, w, h]]);
        for (let i = 0; i < 3; i++) {
          const x = 0.1 + i * 1.8;
          shipRects(g, l ? "#0e0b08" : "#b9c1c2", [[x - 0.04, 0.46, 1.68, 1.28]]);
          const q = g.createLinearGradient(0, 0.5, 0, 1.7);
          q.addColorStop(0, l ? "#f3c583" : "#1d2a33");
          q.addColorStop(1, l ? "#c98d4a" : "#4a6470");
          g.fillStyle = q;
          g.fillRect(x, 0.5, 1.6, 1.2);
          if (!l) shipRects(g, "rgba(214,230,236,.16)", [[x + 0.25, 0.5, 0.28, 1.2]]); // 窓に映る空
          if (l) shipRects(g, "rgba(40,24,12,.55)", [[x + 0.2, 1.3, 0.34, 0.4], [x + 0.75, 1.3, 0.34, 0.4], [x + 1.2, 1.3, 0.3, 0.4]]); // 椅子の背
        }
        shipShade(g, l, w, 0.5, 0.28);
      }],
      ["wheel", 1.5, 2.3, 56, (g, l, w, h) => {
        shipRects(g, l ? "#15110c" : CRU.white, [[0, 0, w, h]]);
        shipRects(g, l ? "#3a2d1e" : CRU.win, [[0.08, 0.3, w - 0.16, 0.92]]);
        if (!l) shipRects(g, "rgba(214,230,236,.2)", [[0.3, 0.3, 0.22, 0.92]]);
      }],
      ["rail", 2.4, 1.05, 60, (g, l, w, h) => {
        const v = [[0, 0, w, 0.07], [0, h - 0.12, w, 0.05], [0, 0.34, w, 0.03], [0, 0.6, w, 0.03]];
        for (let i = 0; i < 4; i++) v.push([i * 0.6, 0, 0.05, h]);
        shipRects(g, l ? "#33261a" : "#eceeea", v);
      }],
      ["bench", 2, 0.85, 40, (g, l, w, h) => (shipRects(g, l ? "#1c140c" : "#8a6a48", [[0, 0, w, h]]), shipRects(g, l ? "#0a0705" : "#6b5137", [[0, 0.24, w, 0.05], [0, 0.5, w, 0.06]]))],
      ["door", 0.9, 1.95, 48, (g, l, w, h) => (shipRects(g, l ? "#1a140d" : "#dfe3e2", [[0, 0, w, h]]), shipRects(g, l ? "#e2ad68" : CRU.win, [[0.2, 0.25, 0.5, 0.7]]))],
      ["nameA", 4.6, 0.7, 72, name("びわ湖")],
      ["nameB", 4.6, 0.7, 72, name("べんてん")],
      ["flagJ", 1.35, 0.9, 40, shipFlagJ],
      ["buoy", 0.76, 0.76, 56, shipBuoy],
      shipFlat("white", CRU.white),
      shipFlat("roof", "#e6e8e4", "#0b0a08"),
      shipFlat("under", "#c9cecd", "#58432a"), // 屋根の裏：夜は下の灯りを受ける
      shipFlat("deck", "#7f9088", "#17110a"),
      shipFlat("dark", "#262b2e"),
      shipFlat("metal", "#a9b0b2"),
      shipFlat("blue", CRU.blue),
      shipFlat("gold", CRU.gold),
      shipFlat("orange", "#d9622f"),
    ],
    1024,
  );
  return CRUISE_PIC;
};
function shipCruise(g, benten) {
  const K = shipKit(cruisePic()),
    { quad, box, tube, plan, strip, slab } = K,
    { D1, D2, D3 } = CRU,
    accent = benten ? "gold" : "blue",
    sheer = (x) => D1 + (x > 2 ? 1.2 * ((x - 2) / 12) ** 1.7 : 0),
    bow = (x, a, b, w, p) => (x < a ? w : w * Math.sqrt(Math.max(0, 1 - ((x - a) / (b - a)) ** p)));
  const at = K.hull({ x0: -14, x1: 14, xw: 5, xe: 11.6, wd: (x) => bow(x, 1, 14, 3.3, 2.1), ww: (x) => bow(x, -2, 14, 3.0, 1.6), sheer, yb: -1, yt: 2.9, name: benten ? "hullB" : "hullA", deck: "deck", n: 22 });
  const rim = (s, x0) => Array.from({ length: 11 }, (_, i) => { const x = x0 + ((13.8 - x0) * i) / 10, p = at(x, sheer(x), s, -0.1); return [p[0], p[2]]; });
  for (const s of [1, -1]) {
    strip(rim(s, 7.2), sheer, (x) => sheer(x) + 1.0, "rail");
    K.onHull(at, s, 7.0, 11.0, 1.62, 2.24, benten ? "nameB" : "nameA");
    // 浮き輪と、岸に着くときの丸い当て物
    for (const [x, y, z] of [[-10.2, D1 + 0.15, 3.16], [-4, D2 + 0.18, 3.0], [-9, D2 + 0.18, 3.0]]) quad([x - s * 0.38, y, s * z], [x + s * 0.38, y, s * z], [x + s * 0.38, y + 0.76, s * z], [x - s * 0.38, y + 0.76, s * z], "buoy");
    for (const x of [-11, -5.5, 0]) tube([x, 0.35, s * 3.36], [x, 1.3, s * 3.42], 0.17, 0.17, "dark", 7);
  }
  // 1階の客室：前は丸く、上へ行くほど後ろへ寝る
  const c0 = plan(-8.6, 7.4, 2.72, 4.2, 0.72, 12),
    c1 = plan(-8.6, 6.2, 2.66, 3.9, 0.72, 12);
  strip(c0, D1, D2, "cabin", { top: c1 });
  quad([-8.6, D1, -2.72], [-8.6, D1, 2.72], [-8.6, D2, 2.66], [-8.6, D2, -2.66], "white");
  quad([-8.64, D1, 0.5], [-8.64, D1, 1.4], [-8.64, D1 + 1.95, 1.4], [-8.64, D1 + 1.95, 0.5], "door");
  // 船尾の甲板：柵・腰掛け・上へのはしご段
  strip([[-8.6, 3.18], [-13.9, 3.18], [-13.9, -3.18], [-8.6, -3.18]], D1, D1 + 1.05, "rail");
  for (const z of [-1.9, -0.5]) box(-12.9, -10.6, D1 + 0.4, D1 + 0.5, z - 0.22, z + 0.22, "bench"), box(-12.9, -10.6, D1 + 0.5, D1 + 0.95, z - 0.24, z - 0.18, "bench");
  for (let i = 0; i < 9; i++) box(-9.1 - i * 0.32, -8.8 - i * 0.32, D2 - 0.25 - i * 0.27, D2 - 0.19 - i * 0.27, 1.75, 2.6, "metal");
  // 2階の甲板：白い縁に、船の色の線
  const p2 = plan(-12.6, 7.0, 3.0, 4.2, 0.7, 12);
  slab(p2, D2 + 0.14, 0.16, "deck", "white");
  strip(p2.map(([x, z]) => [x * 1.002, z * 1.006]), D2 + 0.02, D2 + 0.1, accent, { closed: true, tile: 6 });
  const Y2 = D2 + 0.14;
  strip([[1.0, 2.94], [-12.5, 2.94], [-12.5, -2.94], [1.0, -2.94]], Y2, Y2 + 1.05, "rail");
  // 操舵室：窓は上ほど前へ張り出す
  const w0 = plan(0.8, 5.1, 2.35, 1.9, 0.55, 10),
    w1 = plan(0.8, 5.6, 2.5, 2.1, 0.55, 10);
  strip(w0, Y2, D3, "wheel", { top: w1 });
  quad([0.8, Y2, -2.35], [0.8, Y2, 2.35], [0.8, D3, 2.5], [0.8, D3, -2.5], "white");
  slab(plan(0.4, 6.1, 2.75, 2.3, 0.55, 10), D3 + 0.16, 0.16, "roof");
  // 屋根つきの甲板：細い柱と、薄い白い屋根。腰掛けが二列
  slab([[-11.6, 2.85], [0.6, 2.85], [0.6, -2.85], [-11.6, -2.85]], D3 + 0.1, 0.1, "roof");
  quad([-11.5, D3 - 0.02, -2.8], [0.5, D3 - 0.02, -2.8], [0.5, D3 - 0.02, 2.8], [-11.5, D3 - 0.02, 2.8], "under");
  for (const x of [-11.3, -8.4, -5.5, -2.6]) for (const s of [1, -1]) tube([x, Y2, s * 2.74], [x, D3, s * 2.74], 0.045, 0.045, "white", 5);
  for (let x = -10.4; x < -0.5; x += 1.55)
    for (const s of [1, -1]) {
      box(x, x + 0.42, Y2 + 0.38, Y2 + 0.45, s * 1.55 - 0.95, s * 1.55 + 0.95, "bench");
      box(x - 0.05, x, Y2 + 0.45, Y2 + 0.88, s * 1.55 - 0.95, s * 1.55 + 0.95, "bench");
    }
  // 屋上：レーダーの帆柱・救命いかだの筒・空調
  const T = D3 + 0.16;
  tube([1.9, T, 0], [1.2, T + 2.9, 0], 0.16, 0.07, "white", 6);
  for (const s of [1, -1]) tube([0.6, D3 + 0.1, s * 0.8], [1.35, T + 2.1, 0], 0.05, 0.04, "white", 4);
  box(1.3, 2.5, T + 1.5, T + 1.57, -0.35, 0.35, "white");
  box(1.95, 2.15, T + 1.72, T + 1.86, -0.95, 0.95, "white"); // レーダー
  tube([2.05, T + 1.57, 0], [2.05, T + 1.74, 0], 0.12, 0.12, "white", 8);
  box(1.0, 1.35, T + 2.3, T + 2.36, -0.7, 0.7, "white");
  tube([4.2, T, 1.2], [4.2, T + 0.28, 1.2], 0.2, 0.2, "white", 8), tube([4.2, T + 0.28, 1.2], [4.2, T + 0.44, 1.2], 0.2, 0.04, "white", 8);
  for (const s of [1, -1]) {
    tube([-3.4, D3 + 0.45, s * 1.7], [-2.2, D3 + 0.45, s * 1.7], 0.32, 0.32, "white", 9);
    box(-9.4, -8.2, D3 + 0.1, D3 + 0.6, s * 1.4 - 0.5, s * 1.4 + 0.5, "white");
  }
  tube([5.2, T + 0.12, -0.9], [5.5, T + 0.12, -0.9], 0.13, 0.17, "metal", 8); // 前を照らす灯り
  // 舳先の巻き上げ機と、旗
  box(9.6, 10.5, sheer(10), sheer(10) + 0.42, -0.45, 0.45, "metal");
  for (const s of [1, -1]) tube([10, sheer(10) + 0.3, s * 0.4], [10, sheer(10) + 0.3, s * 0.62], 0.24, 0.24, "metal", 8);
  const flag = (x, y, h, n) => {
    tube([x, y, 0], [x - 0.25, y + h, 0], 0.035, 0.025, "white", 4);
    quad([x - 0.18, y + h - 0.95, 0], [x - 1.45, y + h - 1.08, 0.22], [x - 1.5, y + h - 0.2, 0.22], [x - 0.25, y + h - 0.05, 0], n);
  };
  flag(-13.7, D1, 2.7, "flagJ");
  tube([13.5, sheer(13.5), 0], [13.6, sheer(13.5) + 1.9, 0], 0.035, 0.025, "white", 4);
  g.add(K.done(g, 0.95));
}
