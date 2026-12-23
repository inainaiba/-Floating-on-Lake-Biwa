/* ---------- 外輪船ミシガン ----------
   黒い船体に白い甲板を三層。飾りの手すり、赤白青の飾り布、星の梁でつないだ2本の黒い煙突、舳先の白い帆柱、船尾の赤い外輪としぶき */
let MICHIGAN_PIC = null;
const michiganPic = () =>
  MICHIGAN_PIC ||
  (MICHIGAN_PIC = shipAtlas([
    // 3階の広い板格子の窓・1階の壁・2階の縦長の窓（茶色の枠）
    ["wall2", 8, 3.1, 60, (g, l, w, h) => {
      shipRects(g, l ? "#1d150d" : "#f1f1ec", [[0, 0, w, h]]);
      for (let i = 0; i < 6; i++) {
        const x = 0.24 + i * 1.33;
        shipRects(g, l ? "#1a0f07" : "#5b3c28", [[x, 0.42, 0.86, 2.02]]);
        shipRects(g, l ? "#e8a552" : "#262c33", [[x + 0.08, 0.5, 0.7, 1.86]]);
        shipRects(g, l ? "#1a0f07" : "#5b3c28", [[x, 1.32, 0.86, 0.07]]);
        shipRects(g, l ? "#1d150d" : "#dcdcd6", [[x - 0.06, 2.46, 0.98, 0.06]]);
      }
      shipRects(g, l ? "#1d150d" : "#d9d9d2", [[0, h - 0.12, w, 0.12]]);
    }],
    ["wall1", 8, 3.4, 48, (g, l, w, h) => {
      shipRects(g, l ? "#4a331b" : "#ecece6", [[0, 0, w, h]]);
      shipRects(g, l ? "#6b4a26" : "#d6d7d3", [[0, 0, w, 0.5]]);
      for (const [x, ww, y, hh, door] of [[0.4, 0.7, 0.9, 1.4, 0], [1.3, 0.7, 0.9, 1.4, 0], [2.5, 1.2, 0.85, 2.55, 1], [4.4, 0.7, 0.9, 1.4, 0], [5.3, 0.7, 0.9, 1.4, 0], [6.7, 0.9, 0.85, 2.55, 1]]) {
        shipRects(g, l ? "#20120a" : "#5b3c28", [[x, y, ww, hh]]);
        shipRects(g, l ? "#e2a052" : "#2a3037", [[x + 0.1, y + 0.1, ww - 0.2, door ? 1.2 : hh - 0.2]]);
      }
      shipShade(g, l, w, h, 0.42);
    }],
    ["wall3", 8, 3, 48, (g, l, w, h) => {
      shipRects(g, l ? "#46301a" : "#efefe9", [[0, 0, w, h]]);
      for (const [x, ww, y, hh, door] of [[0.3, 0.75, 0.75, 1.15, 0], [1.25, 0.75, 0.75, 1.15, 0], [2.4, 0.95, 0.7, 2.3, 1], [3.8, 0.75, 0.75, 1.15, 0], [4.75, 0.75, 0.75, 1.15, 0], [6.4, 0.95, 0.7, 2.3, 1]]) {
        shipRects(g, l ? "#20120a" : door ? "#7a4a2a" : "#4b382c", [[x, y, ww, hh]]);
        shipRects(g, l ? "#dc9c50" : "#2a3037", [[x + 0.1, y + 0.1, ww - 0.2, door ? 1.1 : hh - 0.2]]);
      }
      shipShade(g, l, w, h, 0.28);
    }],
    ["wall3b", 4, 3, 48, (g, l, w, h) => {
      shipRects(g, l ? "#46301a" : "#efefe9", [[0, 0, w, h]]);
      shipRects(g, l ? "#b67d3e" : "#59636a", [[0.15, 0.6, 3.7, 1.5]]);
      const v = [];
      for (let i = 1; i < 12; i++) v.push([0.15 + i * 0.31, 0.6, 0.05, 1.5]);
      shipRects(g, l ? "#46301a" : "#dfe1de", v);
      shipShade(g, l, w, h, 0.28);
    }],
    // 2階の吹きさらしの柱：上の角に、葉の形の飾り
    ["arcade", 2.2, 3.1, 56, (g, l, w) => {
      const c = l ? "#5a3f22" : "#f4f4f0";
      shipRects(g, c, [[0, 0, w, 0.16], [w / 2 - 0.07, 0, 0.14, 3.1], [w / 2 - 0.14, 0.75, 0.28, 0.1]]);
      g.strokeStyle = c;
      g.lineWidth = 0.11;
      for (const s of [-1, 1])
        for (const [r, y] of [[0.52, 0.72], [0.3, 0.5]]) {
          g.beginPath();
          g.moveTo(w / 2, y);
          g.quadraticCurveTo(w / 2 + s * r * 0.35, 0.18, w / 2 + s * r, 0.14);
          g.stroke();
        }
    }],
    // 1階のまっすぐな柱
    ["post1", 3.2, 3.3, 24, (g, l, w, h) => shipRects(g, l ? "#5a3f22" : "#f2f2ee", [[w / 2 - 0.13, 0, 0.26, h], [0, 0, w, 0.14]])],
    // 手すり：飾りの縦桟（茶色の笠木）と、3本の横桟
    ["balus", 3, 1.12, 72, (g, l, w, h) => {
      const c = l ? "#3a2917" : "#f5f5f1";
      shipRects(g, l ? "#1c1008" : "#7d5236", [[0, 0, w, 0.09]]);
      shipRects(g, c, [[0, 0.09, w, 0.07], [0, h - 0.14, w, 0.14]]);
      g.fillStyle = c;
      for (let i = 0; i < 12; i++) {
        const x = (i + 0.5) * 0.25;
        g.fillRect(x - 0.035, 0.1, 0.07, h - 0.2);
        g.beginPath();
        g.ellipse(x, 0.42, 0.075, 0.2, 0, 0, 7);
        g.ellipse(x, 0.8, 0.075, 0.16, 0, 0, 7);
        g.fill();
      }
    }],
    ["rail", 3, 1.05, 48, (g, l, w, h) => shipRects(g, l ? "#33241a" : "#f3f3ef", [[0, 0, w, 0.11], [0, 0.36, w, 0.09], [0, 0.7, w, 0.09], [0.02, 0, 0.1, h], [1.5, 0, 0.1, h]])],
    ["panel", 3, 1.1, 32, (g, l, w, h) => {
      shipRects(g, l ? "#2c1f12" : "#efefe9", [[0, 0, w, h]]);
      shipRects(g, l ? "#1c1008" : "#7d5236", [[0, 0, w, 0.08]]);
      shipRects(g, l ? "#1c1008" : "#d2d3cd", [[0, 0.1, 0.05, h], [1.5, 0.1, 0.05, h]]);
    }],
    // 赤白青の飾り布：半円のひだ
    ["bunting", 3.4, 1.05, 76, (g, l, w, h) => {
      const col = l ? ["#0a1020", "#2a2119", "#2a0a06"] : ["#2a5cc4", "#f3f1ec", "#c8352c"];
      for (let i = 0; i < 2; i++) {
        const x = 0.85 + i * 1.7;
        for (const [r, c] of [[0.86, 0], [0.62, 1], [0.36, 2]]) {
          g.fillStyle = col[c];
          g.beginPath();
          g.ellipse(x, 0.06, r, (r * 0.96) / 0.86, 0, 0, Math.PI);
          g.fill();
        }
        g.strokeStyle = l ? "rgba(0,0,0,.35)" : "rgba(30,40,80,.28)";
        g.lineWidth = 0.025;
        for (let k = 1; k < 8; k++) {
          const q = (k / 8) * Math.PI;
          g.beginPath();
          g.moveTo(x, 0.06);
          g.lineTo(x + Math.cos(q) * 0.84, 0.06 + Math.sin(q) * 0.94);
          g.stroke();
        }
      }
      shipRects(g, l ? "#1c1008" : "#7d5236", [[0, 0, w, 0.09]]);
    }],
    // 甲板の縁の飾り板：下の端が波形。夜は小さな灯りが並ぶ
    ["fringe", 2, 0.42, 72, (g, l, w, h) => {
      shipRects(g, l ? "#3a2917" : "#f5f5f1", [[0, 0, w, 0.22]]);
      g.fillStyle = l ? "#3a2917" : "#ecece7";
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.arc(0.125 + i * 0.25, 0.22, 0.12, 0, Math.PI);
        g.fill();
      }
      if (l) {
        g.fillStyle = "#ffdf9e";
        for (let i = 0; i < 2; i++) {
          g.beginPath();
          g.arc(0.5 + i, 0.14, 0.09, 0, 7);
          g.fill();
        }
      } else shipRects(g, "#cfd0ca", [[0, 0.17, w, 0.025]]);
    }],
    ["pilot", 2, 2.6, 48, (g, l, w, h) => {
      shipRects(g, l ? "#1d150d" : "#f1f1ec", [[0, 0, w, h]]);
      shipRects(g, l ? "#3b2a18" : "#262d34", [[0.12, 0.5, 0.82, 1.0], [1.06, 0.5, 0.82, 1.0]]);
    }],
    // 操舵室の屋根の、渦巻きの飾り
    ["crown", 7, 1.3, 64, (g, l, w, h) => {
      const c = l ? "#241910" : "#f5f5f1";
      g.strokeStyle = g.fillStyle = c;
      shipRects(g, c, [[0, h - 0.16, w, 0.16]]);
      g.lineWidth = 0.17;
      for (const s of [-1, 1])
        for (const [o, r] of [[1.0, 0.42], [2.15, 0.34], [3.05, 0.24]]) {
          const x = w / 2 + s * o;
          g.beginPath();
          g.arc(x, h - 0.12 - r, r, s > 0 ? Math.PI * 0.6 : Math.PI * 0.4, s > 0 ? Math.PI * 2.1 : -Math.PI * 1.1, s < 0);
          g.stroke();
          g.beginPath();
          g.arc(x + s * r * 0.35, h - 0.16 - r * 0.8, r * 0.3, 0, 7);
          g.fill();
        }
      for (const x of [w / 2, w / 2 - 1.6, w / 2 + 1.6, 0.25, w - 0.25]) {
        shipRects(g, c, [[x - 0.05, 0.35, 0.1, h - 0.4]]);
        g.beginPath();
        g.arc(x, 0.55, 0.12, 0, 7);
        g.fill();
      }
    }],
    ["sign", 5.6, 2.75, 64, (g, l, w, h) => {
      shipRects(g, l ? "#1d150d" : "#f1f1ec", [[0, 0, w, h]]);
      g.scale(4 / 3, 1.25);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.save();
      g.translate(2.1, 0.62);
      g.font = "900 1.12px Georgia, 'Times New Roman', serif";
      g.scale(0.86 * Math.min(1, 4.6 / Math.max(1, g.measureText("MICHIGAN").width)), 1);
      g.fillStyle = l ? "#050403" : "#17181a";
      g.fillText("MICHIGAN", 0, 0);
      g.restore();
      // 赤い帯
      g.strokeStyle = l ? "#2a0906" : "#b8352c";
      g.lineWidth = 0.42;
      g.beginPath();
      g.moveTo(0.55, 1.75);
      g.quadraticCurveTo(2.1, 1.3, 3.65, 1.75);
      g.stroke();
      g.strokeStyle = l ? "#3a2a20" : "#f0ddd4";
      g.lineWidth = 0.07;
      g.setLineDash([0.1, 0.06]);
      g.beginPath();
      g.moveTo(0.8, 1.7);
      g.quadraticCurveTo(2.1, 1.32, 3.4, 1.7);
      g.stroke();
      g.setLineDash([]);
    }],
    ["name", 3, 0.95, 72, (g, l) => {
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = l ? "#0c0b0a" : "#e6e4dc";
      g.font = "700 0.56px 'Hiragino Kaku Gothic ProN','Noto Sans CJK JP',sans-serif";
      g.fillText("ミ シ ガ ン", 1.5, 0.32);
      g.font = "700 0.34px Georgia, serif";
      g.fillText("M I C H I G A N", 1.5, 0.76);
    }],
    // 船体：黒。上の縁に茶色の帯、水際に赤い線
    ["hull", 8, 4.8, 24, (g, l, w, h) => {
      shipRects(g, l ? "#000" : "#17181b", [[0, 0, w, h]]);
      shipRects(g, l ? "#000" : "#5e2a24", [[0, h - 1.35, w, 0.16]]);
    }],
    ["star", 1.1, 1.1, 48, (g, l) => {
      g.strokeStyle = l ? "#000" : "#1c1d20";
      g.lineWidth = 0.1;
      g.strokeRect(0.05, 0.05, 1, 1);
      g.fillStyle = l ? "#6a4c20" : "#cf9c4a";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const q = -Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 0.17 : 0.42;
        g.lineTo(0.55 + Math.cos(q) * r, 0.57 + Math.sin(q) * r);
      }
      g.fill();
    }],
    ["flagJ", 1.5, 1, 40, shipFlagJ],
    ["flagU", 1.6, 1, 48, (g, l, w, h) => {
      for (let i = 0; i < 7; i++) shipRects(g, l ? "#0c0605" : i % 2 ? "#f3f1ec" : "#bf3a34", [[0, (i * h) / 7, w, h / 7 + 0.01]]);
      shipRects(g, l ? "#04060c" : "#31407c", [[0, 0, w * 0.42, h * 0.57]]);
    }],
    ["flagW", 1.3, 0.9, 32, (g, l, w, h) => shipRects(g, l ? "#0c0b0a" : "#eceae4", [[0, 0, w, h]])],
    ["buoy", 0.8, 0.8, 56, shipBuoy],
    ["stairs", 3, 3, 24, (g, l, w, h) => {
      shipRects(g, l ? "#2a190c" : "#7a4a2b", [[0, 0, w, h]]);
      for (let i = 0; i < 10; i++) shipRects(g, l ? "#150b05" : "#53301b", [[0, i * 0.3 + 0.16, w, 0.12]]);
    }],
    shipFlat("white", "#f2f2ed"),
    shipFlat("lamp", "#f2f2ed", "#6b4a26"), // 夜、甲板の灯りを受ける白
    shipFlat("deck", "#b9b5a8", "#1a130b"),
    shipFlat("black", "#1b1c1f"),
    shipFlat("gold", "#c39a4c"),
    shipFlat("brown", "#7d5236"),
    shipFlat("red", "#c23a30", "#120302"),
    shipFlat("wire", "#8f979c"),
  ]));
function shipMichigan(g) {
  const pic = michiganPic(),
    K = shipKit(pic),
    { quad, box, tube, plan, strip, slab } = K,
    D1 = 1.6, // 甲板の高さ（1階〜屋上）
    D2 = 5.05,
    D3 = 8.2,
    D4 = 11.25;
  // 船体：舳先は丸く、上へ反る
  const sheer = (x) => D1 + (x > 6 ? 1.9 * ((x - 6) / 23) ** 2 : 0),
    bow = (x, a, b, w, p) => (x < a ? w : w * Math.sqrt(Math.max(0, 1 - ((x - a) / (b - a)) ** p)));
  const at = K.hull({ x0: -27, x1: 29, xw: 8, xe: 25.6, wd: (x) => bow(x, 13, 29, 5.8, 2.3), ww: (x) => bow(x, 8, 29, 5.4, 1.8), sheer, yb: -1.2, yt: 3.6, name: "hull", deck: "deck" });
  // 上の縁の茶色の帯と、手すり（舳先まで）
  const edge = [];
  for (let i = 0; i <= 30; i++) edge.push([-27 + 56 * Math.min(1, i / 30), 0]);
  const rimS = (s, off) => edge.map(([x]) => { const p = at(x, sheer(x), s, off); return [p[0], p[2]]; });
  for (const s of [1, -1]) {
    strip(rimS(s, 0.09), (x) => sheer(x) - 0.2, (x) => sheer(x) + 0.05, "brown");
    strip(rimS(s, -0.25), sheer, (x) => sheer(x) + 1.05, "rail");
    // 船尾の、外輪を抱く腕と筋かい
    box(-33, -27, -1, D1, s * 5.6 - 0.35, s * 5.6 + 0.35, "black");
    box(-33.05, -27, D1 - 0.16, D1 + 0.04, s * 5.6 - 0.42, s * 5.6 + 0.42, "brown");
    tube([-25.4, D2, s * 5.6], [-30.6, D1 + 0.5, s * 5.6], 0.15, 0.15, "white");
    // 船名と看板（どちらの舷からも読める向き）
    K.onHull(at, s, 14.6, 18.2, 0.65, 1.72, "name");
    const z = s * 5.86, x0 = -10.35, x1 = -4.75;
    s > 0 ? quad([x0, 5.2, z], [x1, 5.2, z], [x1, 7.95, z], [x0, 7.95, z], "sign") : quad([x1, 5.2, z], [x0, 5.2, z], [x0, 7.95, z], [x1, 7.95, z], "sign");
    // 前の階段
    const st = (xa, ya, xb, yb, zz) => quad([xa, ya, zz - 0.55], [xa, ya, zz + 0.55], [xb, yb, zz + 0.55], [xb, yb, zz - 0.55], "stairs");
    st(17.6, D1 + 0.1, 13.4, D2, s * 3.6);
    st(13.2, D2, 9.6, D3, s * 4.6);
    st(-23.6, D2, -20, D3, s * 4.4);
  }
  // 1階：引っこんだ壁、縁の柱
  strip(plan(-24.6, 14.5, 4.2, 1.2, 0.5, 6), D1, D2, "wall1", { closed: true });
  for (const s of [1, -1]) {
    const row = s > 0 ? [[-25, 5.55], [13.4, 5.55]] : [[13.4, -5.55], [-25, -5.55]];
    strip(row, D1, D2 - 0.12, "post1");
  }
  // 2階：横は縦長の窓の壁、前と後ろは吹きさらし（柱・飾り布）
  const p2 = plan(-25.6, 21, 5.95, 5.6, 0.72, 16),
    front = (p, x) => p.filter((q) => q[0] >= x - 0.01), // 輪郭の、x より前の部分
    fore = [[7.6, 5.8], ...front(p2, 15.3).map(([x, z]) => [x - 0.15, z * 0.975]), [7.6, -5.8]];
  slab(p2, D2, 0.16, "deck", "white");
  strip(p2, D2 - 0.42, D2 + 0.02, "fringe", { closed: true });
  strip([[-16.8, 5.8], [7.6, 5.8]], D2, D3 - 0.05, "wall2");
  strip([[7.6, -5.8], [-16.8, -5.8]], D2, D3 - 0.05, "wall2");
  strip(plan(7.6, 14.6, 3.7, 2.4, 0.7, 8), D2, D3, "wall3");
  strip([[-16.8, -3.7], [-24.2, -3.7], [-24.2, 3.7], [-16.8, 3.7]], D2, D3, "wall3");
  quad([7.6, D2, 5.8], [7.6, D2, -5.8], [7.6, D3, -5.8], [7.6, D3, 5.8], "lamp");
  quad([-16.8, D2, -5.8], [-16.8, D2, 5.8], [-16.8, D3, 5.8], [-16.8, D3, -5.8], "lamp");
  const aft2 = [[-25.4, -5.8], [-25.4, 5.8]],
    aftS = [[-25.4, 5.8], [-16.8, 5.8]],
    aftP = [[-16.8, -5.8], [-25.4, -5.8]];
  for (const w of [fore, aft2, aftS, aftP]) {
    strip(w, D2, D3 - 0.12, "arcade");
    strip(w, D2 + 0.02, D2 + 1.07, "bunting", { tile: 3.4 });
  }
  // 3階：ぐるりと白い手すり
  const p3 = plan(-26, 21.4, 6.05, 5.8, 0.72, 16);
  slab(p3, D3, 0.16, "deck", "white");
  strip(p3, D3 - 0.42, D3 + 0.02, "fringe", { closed: true });
  strip(p3, D3 + 0.02, D3 + 1.14, "balus", { closed: true });
  strip(plan(-3, 14.6, 4.3, 3.4, 0.75, 10), D3, D4, "wall3");
  strip([[-3, -4.3], [-19.5, -4.3], [-19.5, 4.3], [-3, 4.3]], D3, D4, "wall3b");
  strip([[-19.5, 5.2], [14, 5.2]], D3, D4 - 0.1, "post1");
  strip([[14, -5.2], [-19.5, -5.2]], D3, D4 - 0.1, "post1");
  // 屋上：前は操舵室と白い囲い、後ろは見晴らしの甲板
  const p4 = plan(-20.8, 17.4, 5.35, 5, 0.72, 14);
  slab(p4, D4, 0.16, "deck", "white");
  strip(p4, D4 - 0.42, D4 + 0.02, "fringe", { closed: true });
  strip([[1.2, 5.3], ...front(p4, 12.3), [1.2, -5.3]], D4, D4 + 1.1, "panel");
  strip([[1.2, -5.3], [-20.7, -5.3], [-20.7, 5.3], [1.2, 5.3]], D4, D4 + 1.05, "rail");
  strip(plan(7.4, 13.4, 3.2, 1.8, 0.6, 8), D4, 13.85, "pilot", { closed: true });
  const roof = plan(6.8, 14.6, 4, 2.4, 0.6, 8);
  slab(roof, 14, 0.14, "white");
  strip(roof, 13.62, 14.02, "fringe", { closed: true });
  strip([[14.3, 3.5], [14.3, -3.5]], 14, 15.3, "crown");
  for (const s of [1, -1]) strip(s > 0 ? [[7, 3.95], [14, 3.95]] : [[14, -3.95], [7, -3.95]], 14, 15.1, "crown");
  strip(plan(-0.6, 6.4, 2.5, 0.2, 1, 2), D4, 13.6, "wall3", { closed: true });
  slab(plan(-1.6, 6.8, 2.9, 0.2, 1, 2), 13.75, 0.16, "white");
  strip(plan(-1.6, 6.8, 2.9, 0.2, 1, 2), 13.36, 13.77, "fringe", { closed: true });
  // 煙突：左右に2本。金の帯、花びらの冠、星をつけた梁
  for (const s of [1, -1]) {
    const z = s * 4.1, X = 5.8;
    tube([X, D4, z], [X, 13.9, z], 0.8, 0.74, "black", 12);
    tube([X, 13.9, z], [X, 21.6, z], 0.5, 0.5, "black", 12);
    for (const y of [15.9, 16.2, 18.7, 19.1, 19.9]) tube([X, y, z], [X, y + 0.1, z], 0.53, 0.53, "gold", 12);
    for (let k = 0; k < 9; k++) {
      const q = (k / 9) * Math.PI * 2, e = 0.33;
      const c = (r, a, y) => [X + Math.cos(a) * r, y, z + Math.sin(a) * r];
      quad(c(0.5, q - e, 21.5), c(0.5, q + e, 21.5), c(0.74, q + e * 0.8, 22.3), c(0.74, q - e * 0.8, 22.3), "black");
      quad(c(0.74, q - e * 0.8, 22.3), c(0.74, q + e * 0.8, 22.3), c(1.02, q, 22.9), c(1.02, q, 22.9), "black");
    }
    // 梁：真ん中がふくらむ細い格子
    let pu = null, pl = null;
    for (let i = 0; i <= 5; i++) {
      const zz = s * (3.6 - 3.05 * (i / 5)), o = 0.14 + 0.4 * (i / 5), u = [X, 18.9 + o, zz], w = [X, 18.9 - o, zz];
      if (pu) tube(pu, u, 0.045, 0.045, "black", 4), tube(pl, w, 0.045, 0.045, "black", 4), tube(i % 2 ? pu : pl, i % 2 ? w : u, 0.035, 0.035, "black", 4);
      (pu = u), (pl = w);
    }
    tube([X, 21, z], [10.5, 14, s * 3.4], 0.025, 0.025, "wire", 3);
    // 灯具の細い柱・旗竿・舳先の腕木
    tube([2.4, D4, s * 2.9], [2.4, 15.1, s * 2.9], 0.06, 0.06, "white", 5);
    box(2.2, 2.6, 15, 15.3, s * 2.9 - 0.25, s * 2.9 + 0.25, "white");
    tube([20.6, sheer(20.6), s * 3.6], [20.6, 13.4, s * 3.6], 0.1, 0.06, "white");
    tube([24.6, 3.1, s * 1.3], [30.8, 7.4, s * 1.7], 0.11, 0.08, "white");
    tube([25.4, 7.2, 0], [17, 4.3, s * 4.4], 0.09, 0.09, "white");
    quad([20.6, 11.9, s * 3.6], [19, 11.7, s * 3.7], [19, 12.8, s * 3.7], [20.6, 13, s * 3.6], s > 0 ? "flagU" : "flagJ");
    for (const [x, y, zz] of [[8.2, D3 + 0.15, 6.1], [-15, D3 + 0.15, 6.1], [3.4, D4 + 0.18, 5.38]]) quad([x, y, s * zz], [x + s * 0.8, y, s * zz], [x + s * 0.8, y + 0.8, s * zz], [x, y + 0.8, s * zz], "buoy");
  }
  quad([5.8, 18.35, 0.55], [5.8, 18.35, -0.55], [5.8, 19.45, -0.55], [5.8, 19.45, 0.55], "star");
  // 舳先の帆柱と綱、屋上の後ろの柱
  tube([25.2, 3, 0], [25.2, 18.6, 0], 0.24, 0.1, "white", 8);
  box(24.8, 25.6, 14, 14.12, -0.5, 0.5, "white");
  tube([25.2, 17.7, 0], [23.9, 17.8, 0], 0.05, 0.05, "white", 4);
  quad([23.9, 16.3, 0], [22.9, 16, 0.2], [22.9, 17, 0.2], [23.9, 17.6, 0], "flagW");
  for (const [x, z] of [[20.6, 3.6], [20.6, -3.6], [28.4, 0.6], [28.4, -0.6]]) tube([25.2, 18, 0], [x, x > 25 ? 3.6 : 13, z], 0.025, 0.025, "wire", 3);
  tube([-14.5, D4, 0], [-14.5, 18.2, 0], 0.17, 0.09, "white", 8);
  box(-15, -14, 15, 15.1, -0.6, 0.6, "white");
  box(-14.9, -14.1, 17, 17.1, -0.5, 0.5, "white");
  tube([-26, D3, 0], [-27.2, D3 + 2.6, 0], 0.05, 0.04, "white", 4);
  quad([-27.1, D3 + 1.5, 0], [-28.5, D3 + 1.2, 0.2], [-28.5, D3 + 2.2, 0.2], [-27.2, D3 + 2.5, 0], "flagJ");
  // 舳先のまるい巻き上げ機
  for (const s of [1, -1]) tube([22.4, 3.4, s * 0.5], [22.4, 3.4, s * 1.6], 0.4, 0.4, "black", 8);
  g.add(K.done(g, 1));
  // 船尾の外輪：回すので、別の形に
  const W = shipKit(pic),
    ring = (r, z0, z1, n = 28) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.2832, b = ((k + 1) / n) * 6.2832, p = (q, rr, z) => [Math.cos(q) * rr, Math.sin(q) * rr, z];
        W.quad(p(a, r, z1), p(b, r, z1), p(b, r, z0), p(a, r, z0), "red");
        W.quad(p(a, r - 0.28, z1), p(b, r - 0.28, z1), p(b, r, z1), p(a, r, z1), "red");
        W.quad(p(b, r - 0.28, z0), p(a, r - 0.28, z0), p(a, r, z0), p(b, r, z0), "red");
      }
    };
  for (const z of [-4.5, -1.5, 1.5, 4.5]) {
    ring(3.55, z - 0.1, z + 0.1);
    ring(1.9, z - 0.07, z + 0.07, 18);
    for (let k = 0; k < 12; k++) {
      const q = (k / 12) * 6.2832;
      W.tube([Math.cos(q) * 0.4, Math.sin(q) * 0.4, z], [Math.cos(q) * 3.5, Math.sin(q) * 3.5, z], 0.08, 0.08, "red", 4);
    }
  }
  for (let k = 0; k < 12; k++) {
    const q = (k / 12) * 6.2832, c = Math.cos(q), s = Math.sin(q), p = (r, z) => [c * r, s * r, z];
    W.quad(p(2.75, 4.7), p(2.75, -4.7), p(3.7, -4.7), p(3.7, 4.7), "red");
  }
  W.tube([0, 0, -5.2], [0, 0, 5.2], 0.32, 0.32, "black", 8);
  const wheel = W.done(g, 1);
  wheel.position.set(-29.9, 2.1, 0);
  g.add(wheel);
  g.wheel = wheel;
  // 外輪がはね上げる水：後ろへ弧を描いて落ちる、白い筋の幕（走っている間だけ）
  const tx = cvTex(128, 128, (c) => {
    for (let i = 0; i < 260; i++) {
      const x = (i * 47.3) % 128, y = (i * 83.7) % 128, L = 8 + ((i * 13) % 30);
      c.fillStyle = `rgba(255,255,255,${0.1 + 0.25 * (((i * 29) % 17) / 17)})`;
      c.fillRect(x, y, 1 + (i % 3), L);
      if (y + L > 128) c.fillRect(x, y - 128, 1 + (i % 3), L);
    }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  const sp = new THREE.PlaneGeometry(1, 1, 10, 10),
    ps = sp.attributes.position,
    al = new Float32Array(ps.count * 4);
  for (let i = 0; i < ps.count; i++) {
    const u = ps.getX(i) + 0.5, v = 0.5 - ps.getY(i); // v：0 外輪の上 → 1 水面
    ps.setXYZ(i, -32.9 - 6.4 * v, 3.3 + 1.7 * v * (1 - v) * 2 - 3.6 * v * v, (u - 0.5) * (9 + 2.2 * v));
    al.set([1, 1, 1, Math.min(1, 6 * u * (1 - u)) * Math.min(1, v * 5) * (1 - v * 0.35)], i * 4);
  }
  sp.setAttribute("color", new THREE.BufferAttribute(al, 4));
  sp.computeVertexNormals();
  const spray = new THREE.Mesh(sp, new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.05 }));
  spray.renderOrder = 3;
  g.add(spray);
  g.turn = (dt, moving) => {
    spray.visible = moving;
    if (!moving) return;
    wheel.rotation.z -= dt * 1.7; // 下の羽根が水を後ろへかく向き
    tx.offset.y += dt * 0.9;
  };
}
