/* ---------- 南湖の街（大津・草津の湖岸）：現代の建物を12種類で。タワーマンション・中層マンション（横に続くバルコニー／縦の格子）・
   ガラス張りのオフィス（縦の方立／横の帯窓）・窓の並ぶ古いビル（白い壁／砂色のタイル）・低く横に長い商業施設・
   低層のアパート・細い雑居ビル（色とりどりの看板の帯）・ホテル・学校や役所（横に長い白い建物）。
   形も一様にしない：高い建物の一部は上の階を細くし（段々）、塔は低い基壇の上に立てる。向きも少しずつずらす。
   湖岸の目印に、びわ湖大津プリンスホテル（38階）。
   建物は実物大。窓の模様は建物の大きさに合わせて繰り返す（階の高さと柱の間隔をそろえる）。夜は種類ごとに窓が灯る ---------- */
G.city = (() => {
  const KX_ = 111320 * Math.cos((35.25 * Math.PI) / 180),
    R = rnd(5150),
    bl = [];
  // 種類：fl 階の高さ・bay 柱の間隔（作品の中の長さ）、w・d・h の幅、色の候補
  const TYPES = {
    tower: { fl: 3.1, bay: 3.6, w: [18, 26], d: [14, 20], h: [45, 80], cols: [0xf1efe9, 0xe4e1da, 0xd9d6cf, 0xe9e2d4] },
    mansion: { fl: 3.0, bay: 3.6, w: [22, 38], d: [10, 14], h: [16, 42], cols: [0xefece6, 0xe4e0d8, 0xd7d4cd, 0xcfcac1, 0xc4c3bf] },
    office: { fl: 4.0, bay: 3.2, w: [16, 30], d: [14, 24], h: [20, 54], cols: [0xa9b8c4, 0x9fb0bb, 0xb9c3c9, 0x8fa2ad] },
    old: { fl: 3.5, bay: 3.0, w: [14, 26], d: [10, 18], h: [10, 30], cols: [0xe6e3dc, 0xd6d2c9, 0xcbc6bd, 0xc6c7c4, 0xbbb4ab] },
    mall: { fl: 5.0, bay: 6.0, w: [40, 70], d: [28, 46], h: [9, 16], cols: [0xe6e2da, 0xd4d0c8, 0xc8c2b6] },
    mansion2: { fl: 3.0, bay: 3.2, w: [20, 34], d: [11, 15], h: [18, 36], cols: [0xd9d3c8, 0xcac5bc, 0xe2ded5, 0xbab7b1] },
    office2: { fl: 3.8, bay: 4.0, w: [18, 32], d: [16, 26], h: [16, 40], cols: [0xe4e2dc, 0xcfd2d2, 0xb7bcbc] },
    old2: { fl: 3.4, bay: 3.0, w: [12, 22], d: [10, 16], h: [10, 24], cols: [0xbfae9f, 0xb0a499, 0xc9bcae, 0xa49d96] },
    apt: { fl: 2.9, bay: 3.4, w: [14, 24], d: [8, 11], h: [6, 12], cols: [0xefebe2, 0xdfd8ca, 0xd6dad8, 0xe4ddd1, 0xcfd5d9] },
    shop: { fl: 3.3, bay: 2.8, w: [8, 13], d: [10, 16], h: [10, 24], cols: [0xe6e2da, 0xd6d1c8, 0xc8ccce, 0xdcd3c4, 0xbfc5c2] },
    hotel: { fl: 3.2, bay: 3.4, w: [20, 34], d: [12, 18], h: [24, 44], cols: [0xc4bfb6, 0xb6b3ad, 0xd6d2ca, 0xaaaaa7] },
    school: { fl: 3.8, bay: 3.6, w: [34, 52], d: [12, 15], h: [11, 15], cols: [0xf2f0ea, 0xe8e6de] },
  };
  const pick = (t) => {
    const r = R();
    // 大津・草津の湖岸は中層のマンションと古いビルが多く、高い塔はところどころ
    // 湖岸の一列目は中層・高層が多く、奥ほど低いアパート・雑居ビル・学校が混じる
    const P0 = [["tower", 0.07], ["mansion", 0.2], ["mansion2", 0.14], ["office", 0.08], ["office2", 0.07], ["hotel", 0.07], ["old", 0.12], ["old2", 0.07], ["shop", 0.06], ["mall", 0.08], ["apt", 0.04]],
      P1 = [["tower", 0.04], ["mansion", 0.14], ["mansion2", 0.1], ["office", 0.05], ["office2", 0.06], ["hotel", 0.03], ["old", 0.13], ["old2", 0.1], ["shop", 0.12], ["mall", 0.07], ["apt", 0.12], ["school", 0.04]];
    let acc = 0;
    for (const [k, w] of t === 0 ? P0 : P1) if (r < (acc += w)) return k;
    return "old";
  };
  const span = ([a, b]) => a + R() * (b - a);
  // 建物どうしが重ならないか（作品の中の大きさで、中心の間隔が半径の和の8割以上）
  const free = (x, y, rr) => bl.every((b) => Math.hypot(b[0] - x, b[1] - y) * S >= (rr + Math.hypot(b[2], b[3]) / 2) * 0.8);
  // 大津祭の曳山の通り（38c-festivals.js）：建物の角が通りにかからないように
  const street = (G.fest && G.fest.street) || [],
    offStreet = (x, y, w, d) => {
      if (street.length < 2) return true;
      const [a, b] = street,
        dx = b[0] - a[0],
        dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) * S > Math.hypot(w, d) * 0.5 + 7;
    };
  // 川（瀬田川など）の上にかからないか：中心と、まわり8方の建物の縁（2026年12月。それまでは川の上にも建ち、瀬田川の口をふさいでいた）
  const offRiver = (x, y, w, d) => {
    const r = (Math.hypot(w, d) * 0.5 + 3) / S;
    if (inRiver(x, y)) return false;
    for (let k = 0; k < 8; k++) if (inRiver(x + Math.cos(k * 0.785) * r, y + Math.sin(k * 0.785) * r)) return false;
    return true;
  };
  const onLand = (x, y, w, d) => !inLake(x, y) && !inInner(x, y) && !meishoClear(x, y) && offStreet(x, y, w, d) && distShore(x, y) * S >= Math.hypot(w, d) * 0.5 + 3 && offRiver(x, y, w, d); // 名所（びわ湖ホールなど）の上には建てない
  // 湖岸の目印：びわ湖大津プリンスホテル（なぎさの湖岸。高さ約133m・38階、細長い楕円の塔）
  {
    let [x, y] = ll(135.8884, 35.0062);
    for (let k = 0; k < 60 && !onLand(x, y, 40, 18); k++) y += 20; // 岸の内側へ
    if (onLand(x, y, 40, 18)) bl.push([x, y, 40, 18, 133, -0.35, "prince", 0xeceae4]);
  }
  for (let i = 0; i < outer.length - 1; i++) {
    const [x1, y1] = outer[i],
      [x2, y2] = outer[i + 1];
    const lo = 136.08 + x1 / KX_,
      la = 35.25 - y1 / 110540;
    if (!(la < 35.035 && lo > 135.85 && lo < 135.99)) continue;
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) continue;
    let nx = -(y2 - y1) / L,
      ny = (x2 - x1) / L;
    if (inLake(x1 + nx * 60, y1 + ny * 60)) {
      nx = -nx;
      ny = -ny;
    }
    for (let s = 0; s < L; s += 55) {
      const u = s / L;
      for (let k = 0; k < 3; k++) {
        const off = 60 + k * 90 + R() * 60,
          x = x1 + (x2 - x1) * u + nx * off + (R() - 0.5) * 30,
          y = y1 + (y2 - y1) * u + ny * off + (R() - 0.5) * 30,
          ty = pick(k),
          T = TYPES[ty],
          bw = span(T.w),
          bd = span(T.d);
        // 建物の角まで陸に収まり、ほかの建物と重ならない所だけ
        if (!onLand(x, y, bw * (ty === "tower" ? 1.7 : 1), bd * (ty === "tower" ? 1.6 : 1)) || !free(x, y, Math.hypot(bw, bd) / 2)) continue;
        const h = Math.round((span(T.h) * (ty === "tower" || ty === "office" ? (k ? 1 : 0.85) : 1)) / T.fl) * T.fl,
          rot = Math.atan2(y2 - y1, x2 - x1) + (R() < 0.3 ? Math.PI / 2 : 0) + (R() - 0.5) * 0.24, // 向きを少しずつずらす
          col = T.cols[Math.floor(R() * T.cols.length)];
        if (ty === "tower") {
          // 塔は、低く広い基壇（商業施設の形）の上に
          const hb = 2 * TYPES.mall.fl;
          bl.push([x, y, bw * 1.7, bd * 1.6, hb, rot, "mall", TYPES.mall.cols[Math.floor(R() * 3)], 0, true]);
          bl.push([x, y, bw, bd, h, rot, ty, col, hb]);
        } else if ((ty === "mansion" || ty === "mansion2" || ty === "office" || ty === "office2" || ty === "hotel") && h > 20 && R() < 0.4) {
          // 上の階を細くした段々の形：下の部分と、少し細い上の部分（片側に寄せる）
          const h1 = Math.round((h * (0.55 + R() * 0.2)) / T.fl) * T.fl,
            sh = (R() < 0.5 ? -1 : 1) * bw * 0.15,
            cr = Math.cos(rot),
            sr = Math.sin(rot);
          bl.push([x, y, bw, bd, h1, rot, ty, col, 0]);
          bl.push([x + (sh * cr) / S, y + (sh * sr) / S, bw * 0.68, bd * (0.75 + R() * 0.2), h - h1, rot, ty, col, h1, true]);
        } else bl.push([x, y, bw, bd, h, rot, ty, col, 0]);
      }
    }
  }

  // ---- 窓の模様：1枚の絵が「柱の間隔4つ×2階」（升の大きさは16×32。絵は2倍の細かさで描く）。昼の壁（map）と、夜に灯る窓（emissiveMap）----
  // 灯る所（1つの升の中の x, y, 幅, 高さ）
  const LIT = { mansion2: [3, 7, 10, 14], office2: [0, 8, 16, 12], old2: [5, 7, 6, 15], apt: [9, 9, 5, 6], shop: [3, 8, 10, 12], hotel: [3, 7, 10, 16], mansion: [2, 7, 12, 13], tower: [2, 7, 12, 13], office: [1, 1, 14, 22], old: [4, 8, 9, 13] };
  const paint = (ty, lit) =>
    cvTex(128, 128, (g) => {
      const Rr = rnd(ty.length * 131 + (lit ? 7 : 0)),
        box = (c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
        // 縦に色の移る面（奥まった所は、上の庇の影で上ほど暗い）
        fade = (a, b, x, y, w, h) => {
          const q = g.createLinearGradient(0, y, 0, y + h);
          q.addColorStop(0, a);
          q.addColorStop(1, b);
          box(q, x, y, w, h);
        },
        // 窓：枠・ガラス（上は庇の影、下は空の照り返し）・ところどころにカーテン・まん中の桟
        win = (x, y, w, h, mull = true) => {
          box("#c9ccca", x - 0.5, y - 0.5, w + 1, h + 1);
          const k = Rr();
          fade(k < 0.5 ? "#3f4b55" : "#4a5660", k < 0.5 ? "#7c8c99" : "#8d9ba5", x, y, w, h);
          if (Rr() < 0.4) fade("#8f8f8a", "#c4c3bc", x + (Rr() < 0.5 ? 0 : w * 0.55), y + 1, w * 0.45, h - 1);
          if (mull) box("#aeb4b5", x + w / 2 - 0.25, y, 0.5, h);
          fade("rgba(20,26,32,.45)", "rgba(20,26,32,0)", x, y, w, 3);
        },
        shade = (x, y, w, h, a = 0.3) => fade(`rgba(40,44,52,${a})`, "rgba(40,44,52,0)", x, y, w, h); // 庇や階の境の下に落ちる影
      g.scale(2, 2);
      box(lit ? "#000" : "#fff", 0, 0, 64, 64);
      for (let f = 0; f < 2; f++) {
        const y0 = f * 32;
        for (let b = 0; b < 4; b++) {
          const x0 = b * 16;
          if (lit) {
            const on = Rr() < (ty === "office" ? 0.55 : 0.4),
              warm = ty === "office" ? "#f4ead6" : Rr() < 0.75 ? "#ffd9a0" : "#fff1d8",
              q = LIT[ty];
            if (ty === "school") {
              if (f === 1 && Rr() < 0.25) fade("#ffe8c6", "#d9b98c", x0 + 0.6, y0 + 9, 14.6, 13);
            } else if (ty === "mall" || (ty === "shop" && f === 0)) {
              if (f === 0) fade("#ffe2b4", "#c79a62", x0 + 1, y0 + 5, 14, 17);
            } else if (on || (ty === "hotel" && Rr() < 0.25)) fade(warm, "#c89a62", x0 + q[0], y0 + q[1], q[2], q[3]);
            if (ty === "apt" && Rr() < 0.5) box("#fff4dc", x0 + 1, y0 + 22, 14, 1.5); // 廊下の灯り
            if (ty === "shop" && Rr() < 0.35) box(["#ffb070", "#a0d8ff", "#ff9aa8", "#c8ff9a"][Math.floor(Rr() * 4)], x0 + 2, y0 + 25, 12, 3);
          } else if (ty === "mansion" || ty === "tower") {
            // 横に続くバルコニー：奥まった窓の上に、上の階の床の影。手すりと、階の床の白い線
            fade("#59626b", "#a3a6a5", x0, y0 + 3, 16, 25);
            win(x0 + 2, y0 + 7, 12, 15);
            shade(x0, y0 + 3, 16, 6, 0.5);
            box("#dcdad4", x0 + 15, y0 + 3, 1, 25); // 住戸の境
            fade("#f1efea", "#dddad3", x0, y0 + 18, 16, 10);
            box("#ffffff", x0, y0 + 17.5, 16, 1);
            shade(x0, y0 + 31, 16, 1, 0.25);
          } else if (ty === "mansion2") {
            // 縦の格子の手すりと、住戸ごとの奥まった窓
            fade("#565f67", "#8f9391", x0 + 1, y0 + 4, 14, 23);
            win(x0 + 3, y0 + 7, 10, 16);
            shade(x0 + 1, y0 + 4, 14, 5, 0.5);
            for (let k = 0; k < 14; k += 1.5) box("#ecebe6", x0 + 1 + k, y0 + 18, 0.6, 9);
            box("#f6f5f1", x0 + 0.5, y0 + 17, 15, 1);
          } else if (ty === "office2") {
            // 横に続く帯窓：各階に1本の長い窓と、白い腰壁
            fade("#46535d", "#8496a2", x0, y0 + 8, 16, 12);
            if (Rr() < 0.35) box("rgba(214,214,206,.55)", x0 + 1, y0 + 8, 14, 3 + Rr() * 6); // 下ろした日よけ
            box("#b3bbbf", x0 + 15.3, y0 + 8, 0.7, 12);
            shade(x0, y0 + 8, 16, 3, 0.45);
            box("#ffffff", x0, y0 + 20, 16, 0.8);
            shade(x0, y0 + 20.8, 16, 4, 0.12);
          } else if (ty === "old2") {
            // タイルの壁：目地の細い線と、白い枠の縦長の窓
            for (let yy = 0; yy < 32; yy += 2) box("rgba(70,60,52,.1)", x0, y0 + yy, 16, 0.5);
            win(x0 + 5, y0 + 7, 6, 15, false);
            box("#eeece6", x0 + 4, y0 + 22, 8, 1);
            shade(x0 + 4, y0 + 23, 8, 4, 0.22);
          } else if (ty === "apt") {
            // 低層のアパート：庇の影の落ちる外の廊下と玄関の扉、小さな窓、手すり
            shade(x0, y0, 16, 12, 0.42);
            fade("#5d5a56", "#86817a", x0 + 2, y0 + 7, 5, 15);
            win(x0 + 9, y0 + 9, 5, 6, false);
            box("#e4e5e2", x0, y0 + 20, 16, 1);
            for (let k = 0; k < 16; k += 2) box("#d2d4d2", x0 + k, y0 + 21, 0.7, 7);
            box("#f3f2ee", x0, y0 + 28, 16, 4);
          } else if (ty === "shop") {
            // 細い雑居ビル：一階は店先、上の階は窓と、落ち着いた色の看板の帯（字は書かない）
            if (f === 0) fade("#39434b", "#7f8a90", x0 + 1, y0 + 5, 14, 20);
            else win(x0 + 3, y0 + 8, 10, 12);
            shade(x0, y0, 16, 5, 0.2);
            if (Rr() < 0.55) box(["#a8705f", "#c4a76c", "#6f8ba0", "#7f9a80", "#dcd8cc", "#8d8596"][Math.floor(Rr() * 6)], x0 + 2, y0 + 25, 12, 3);
          } else if (ty === "hotel") {
            // ホテル：深い窓の列と、細い柱型
            fade("#4a5056", "#8b8e8c", x0 + 2.5, y0 + 6, 11, 18);
            win(x0 + 4, y0 + 8, 8, 15);
            shade(x0 + 2.5, y0 + 6, 11, 4, 0.5);
            fade("#ffffff", "#f1f0ec", x0, y0, 2, 32);
            shade(x0 + 2, y0, 0.8, 32, 0.25);
          } else if (ty === "school") {
            // 学校や役所：横に長い窓の帯と、白い庇
            fade("#4d5a65", "#8b9ba6", x0, y0 + 9, 16, 13);
            if (Rr() < 0.4) box("rgba(226,224,214,.6)", x0 + 1, y0 + 9, 6, 13);
            box("#d8dcdc", x0 + 15.2, y0 + 9, 0.8, 13);
            box("#d8dcdc", x0 + 7.6, y0 + 9, 0.6, 13);
            shade(x0, y0 + 9, 16, 4, 0.5);
            box("#ffffff", x0, y0 + 22, 16, 2.5);
            shade(x0, y0 + 24.5, 16, 4, 0.22);
          } else if (ty === "office") {
            // ガラスの壁：縦の方立と、各階の腰の帯。ガラスの1枚ごとに、映る空の明るさが少し違う
            const k = Math.floor(Rr() * 24);
            fade(`rgb(${84 + k},${104 + k},${120 + k})`, `rgb(${128 + k},${150 + k},${166 + k})`, x0, y0, 16, 24);
            fade("#56646e", "#6b7982", x0, y0 + 24, 16, 8);
            box("#c3cbd0", x0 + 15.2, y0, 0.8, 32);
            box("#dfe5e8", x0, y0 + 23.6, 16, 0.6);
          } else if (ty === "old") {
            // 窓の並ぶビル：壁に四角い窓と、窓台の影
            win(x0 + 4, y0 + 8, 9, 13);
            box("#f4f2ec", x0 + 3.5, y0 + 21, 10, 1);
            shade(x0 + 3.5, y0 + 22, 10, 4, 0.22);
            if (b === 3) box("rgba(70,74,80,.16)", x0 + 15, y0, 0.7, 32); // 雨樋
          } else if (f === 0) {
            // 商業施設：下の階はガラスの店先（庇の影）、上は窓の少ない壁と、細い帯
            fade("#3f4a52", "#8a969d", x0, y0 + 5, 16, 18);
            box("#d5d9d9", x0 + 15.2, y0 + 5, 0.8, 18);
            shade(x0, y0 + 5, 16, 6, 0.5);
          } else {
            shade(x0 + 15.4, y0, 0.6, 32, 0.12);
            box(b % 4 < 2 ? "#8fa3ad" : "#a9b6ba", x0, y0 + 22, 16, 2.5);
            shade(x0, y0 + 24.5, 16, 3, 0.15);
          }
        }
      }
    });
  // 陰の面がつぶれないよう、壁の色に比べた明るさを少し足す（以前の建物の自己照明と同じくらい）
  // 夜は弱める（白い壁が光って、暗い窓と白黒の市松に見えないよう）。昼の窓ガラス（絵の暗い所）は、湖の上の空を映してうっすら明るい
  const CITY_FILL = `totalEmissiveRadiance+=diffuseColor.rgb*mix(.24,.042,uNk);
#ifdef USE_MAP
totalEmissiveRadiance+=uSkyC*(.2*(1.-uNk)*(1.-smoothstep(.12,.5,dot(sampledDiffuseColor.rgb,vec3(.33)))));
#endif
`,
    CITY_U = "uniform float uNk;uniform vec3 uSkyC;";
  const CITY_NK = { value: 0 }; // 夜の度合い
  const WIN_ON = { value: 1 }; // 灯る窓の割合（下の update で時刻から）
  const M = new THREE.Matrix4(),
    Qq = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    c = new THREE.Color(),
    mats = [];
  const g = new THREE.Group();
  for (const ty of Object.keys(TYPES)) {
    const list = bl.filter((b) => b[6] === ty);
    if (!list.length) continue;
    const T = TYPES[ty],
      m = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: ty === "office" ? 0.35 : 0.85,
        metalness: ty === "office" ? 0.15 : 0,
        map: paint(ty, false),
        emissiveMap: paint(ty, true),
        emissive: 0xffffff,
        emissiveIntensity: 0,
      });
    for (const t of [m.map, m.emissiveMap]) (t.wrapS = t.wrapT = THREE.RepeatWrapping), (t.anisotropy = 4);
    // 窓の模様を、建物の大きさに合わせて繰り返す（箱の面ごとに、幅と高さを柱の間隔・階の高さで割る）。屋根は、縁の立ち上がり（パラペット）に囲まれた灰色の床
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
float sx_=length(instanceMatrix[0].xyz),sy_=length(instanceMatrix[1].xyz),sz_=length(instanceMatrix[2].xyz);
vec2 cu_=abs(normal.y)>.5?vec2(.02,.02):vec2(uv.x*(abs(normal.x)>.5?sz_:sx_)/${(T.bay * 4).toFixed(2)},uv.y*sy_/${(T.fl * 2).toFixed(2)});
vMapUv=cu_;vEmissiveMapUv=cu_;vSd_=floor(instanceMatrix[3].xz);
vTop_=vec3(position.x*sx_,position.z*sz_,step(.5,normal.y));vHb_=vec3(sx_,sz_,position.y*sy_);`,
      ).replace("#include <common>", "#include <common>\nflat varying vec2 vSd_;varying vec3 vTop_,vHb_;");
      sh.uniforms.uOn = WIN_ON;
      sh.uniforms.uNk = CITY_NK;
      sh.uniforms.uSkyC = skyU.uHor;
      // 灯る窓の割合（WIN_ON）：窓ひとつ（柱の間×階）ごとに、建物の位置から決まる乱数で灯すかを決める（夕方はまばら、宵に多く、夜更けに減る）
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nflat varying vec2 vSd_;varying vec3 vTop_,vHb_;uniform float uOn;" + CITY_U)
        .replace(
          "#include <color_fragment>",
          // 屋上：明るい縁と、その内側の影、雨じみのむらのある灰色の床。壁：足もとほど暗く、上ほど空の光で明るい
          `#include <color_fragment>
if(vTop_.z>.5){vec2 e_=vHb_.xy*.5-abs(vTop_.xy);float ed_=min(e_.x,e_.y),pw_=max(fwidth(ed_),.05),n_=sin(vTop_.x*.7+vSd_.x)*sin(vTop_.y*.9+vSd_.y*1.3)*.5+.5;
vec3 fl_=mix(vec3(.3,.31,.31),vec3(.42,.42,.4),fract(sin(dot(vSd_,vec2(12.9,78.2)))*437.5))*(.88+.2*n_);
diffuseColor.rgb=mix(diffuseColor.rgb*.9,fl_*mix(.62,1.,smoothstep(.6,2.6,ed_)),smoothstep(.6-pw_*.5,.6+pw_*.5,ed_));}
else diffuseColor.rgb*=mix(.7,1.,smoothstep(0.,9.,vHb_.z))*(.94+.08*smoothstep(8.,60.,vHb_.z));`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n{float r_=fract(sin(dot(floor(vEmissiveMapUv*vec2(4.,2.))+vSd_*1.37,vec2(12.9898,78.233)))*43758.5);totalEmissiveRadiance*=step(r_,uOn)*(.45+.55*fract(r_*7.13))*mix(vec3(1.,.9,.74),vec3(1.,.97,.92),step(.8,fract(r_*3.7)));}\n" + CITY_FILL,
        );
    };
    m.customProgramCacheKey = () => "city-" + ty;
    mats.push(m);
    const I = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), m, list.length);
    list.forEach(([x, y, w, d, h, r, , col, y0 = 0], i) => {
      // y0：段々の上の部分・基壇の上の塔は、下の部分の高さから
      M.compose(V.set(x * S, landY(x, y) - 0.3 + y0, y * S), Qq.setFromEuler(E.set(0, -r, 0)), Sc.set(w, h + (y0 ? 0 : 0.3), d));
      I.setMatrixAt(i, M);
      I.setColorAt(i, c.setHex(col).multiplyScalar(0.92 + R() * 0.12));
    });
    I.castShadow = I.receiveShadow = false;
    g.add(I);
  }
  // 屋上の設備（機械室・塔屋）：高い建物の屋上に小さな箱を1〜2つ
  {
    const tops = [];
    for (const [x, y, w, d, h0, r, ty, , y0 = 0] of bl) {
      const h = h0 + y0;
      if (ty === "prince" || ty === "mall" || ty === "school" || h < 18) continue;
      const n = 1 + (R() < 0.5 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const ox = (R() - 0.5) * w * 0.5,
          oz = (R() - 0.5) * d * 0.5,
          cr = Math.cos(r),
          sr = Math.sin(r);
        tops.push([x * S + ox * cr - oz * sr, landY(x, y) + h, y * S + ox * sr + oz * cr, 3 + R() * 4, 2 + R() * 2.5, 3 + R() * 3, r]);
      }
    }
    const T = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xb8b8b2, roughness: 0.9 }), Math.max(1, tops.length));
    tops.forEach(([x, y, z, w, h, d, r], i) => {
      M.compose(V.set(x, y, z), Qq.setFromEuler(E.set(0, -r, 0)), Sc.set(w, h, d));
      T.setMatrixAt(i, M);
    });
    T.count = tops.length;
    g.add(T);
  }
  // びわ湖大津プリンスホテル：細長い楕円の塔。白い壁に、階ごとの窓の帯
  {
    const p = bl.find((b) => b[6] === "prince");
    if (p) {
      const [x, y, w, d, h, r] = p,
        m = new THREE.MeshStandardMaterial({
          color: 0xeceae4,
          roughness: 0.6,
          map: cvTex(64, 128, (gg, cw, ch) => {
            // 階ごとに、白い腰壁と、庇の影の落ちる窓の帯。窓は細い柱で区切る
            gg.fillStyle = "#f4f2ed";
            gg.fillRect(0, 0, cw, ch);
            for (let yy = 0; yy < ch; yy += 16) {
              const q = gg.createLinearGradient(0, yy + 5, 0, yy + 12);
              q.addColorStop(0, "#5f6b75");
              q.addColorStop(1, "#a3afb7");
              gg.fillStyle = q;
              gg.fillRect(0, yy + 5, cw, 7);
              gg.fillStyle = "#e6e5e0";
              for (let xx = 0; xx < cw; xx += 8) gg.fillRect(xx, yy + 5, 1.5, 7);
            }
          }),
          emissiveMap: cvTex(32, 64, (gg, cw, ch) => {
            const Rr = rnd(77);
            gg.fillStyle = "#000";
            gg.fillRect(0, 0, cw, ch);
            for (let yy = 0; yy < ch; yy += 8) for (let xx = 0; xx < cw; xx += 4) if (Rr() < 0.45) (gg.fillStyle = "#ffe2b0"), gg.fillRect(xx + 0.75, yy + 2.5, 3.25, 3.5);
          }),
          emissive: 0xffffff,
          emissiveIntensity: 0,
        });
      for (const t of [m.map, m.emissiveMap]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(10, h / 3.5 / 8);
      }
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uNk = CITY_NK;
      sh.uniforms.uSkyC = skyU.uHor;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\n" + CITY_U)
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CITY_FILL);
      };
      m.customProgramCacheKey = () => "city-prince";
      mats.push(m);
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 28, 1).translate(0, 0.5, 0), m);
      tw.position.set(x * S, landY(x, y) - 0.3, y * S);
      tw.scale.set(w, h, d);
      tw.rotation.y = -r;
      g.add(tw);
      // 足もとの低い棟：1階は柱の並ぶガラスのロビー、2階は宴会場の横長の窓。上の縁に庇
      const lobby = (paint) =>
          cvTex(128, 64, (gg, cw, ch) => {
            const Rr = rnd(78),
              rect = (c, x0, y0, w0, h0) => ((gg.fillStyle = c), gg.fillRect(x0, y0, w0, h0));
            paint(rect, Rr, cw, ch, gg);
          }),
        m2 = new THREE.MeshStandardMaterial({
          color: 0xe6e2d8,
          roughness: 0.75,
          map: lobby((rect, Rr, cw, ch, gg) => {
            rect("#f1eee6", 0, 0, cw, ch);
            rect("#c9c6be", 0, 6, cw, 1.5); // 庇の影
            const q = gg.createLinearGradient(0, 16, 0, 30);
            q.addColorStop(0, "#55626c");
            q.addColorStop(1, "#93a2ac");
            rect(q, 0, 17, cw, 11);
            for (let xx = 0; xx < cw; xx += 8) rect("#dcd9d1", xx, 17, 1, 11);
            rect("#bdbab2", 0, 36, cw, 2);
            const q2 = gg.createLinearGradient(0, 38, 0, ch);
            q2.addColorStop(0, "#3f4a52");
            q2.addColorStop(1, "#8b9aa3");
            rect(q2, 0, 38, cw, ch - 40);
            for (let xx = 0; xx < cw; xx += 4) rect("rgba(225,228,226,.5)", xx, 38, 0.6, ch - 40);
            for (let xx = 2; xx < cw; xx += 32) rect("#e9e6de", xx, 36, 4, ch - 36); // 柱
            rect("#a8a59c", 0, ch - 2, cw, 2);
          }),
          emissiveMap: lobby((rect, Rr, cw, ch, gg) => {
            rect("#000", 0, 0, cw, ch);
            for (let xx = 0; xx < cw; xx += 8) if (Rr() < 0.55) rect("#ffdfae", xx + 1, 18, 7, 9);
            const q = gg.createLinearGradient(0, 39, 0, ch); // ロビー：天井の灯りが、床へ向かって淡くなる
            q.addColorStop(0, "#a37d4e");
            q.addColorStop(1, "#33261a");
            for (let xx = 6; xx < cw; xx += 32) for (let k = 0; k < 7; k++) rect(q, xx + k * 4, 40, 3.2, ch - 43);
          }),
          emissive: 0xffffff,
          emissiveIntensity: 0,
        }),
        bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        bu = bg.attributes.uv;
      for (const t of [m2.map, m2.emissiveMap]) t.wrapS = THREE.RepeatWrapping;
      for (let k = 0; k < 24; k++) {
        const side = k >> 2; // 面の順は +x -x +y -y +z -z
        if (side === 2 || side === 3) bu.setXY(k, 0.02, 0.98);
        else bu.setX(k, (bu.getX(k) * (side < 2 ? d * 2.2 : w * 1.6)) / 24);
      }
      m2.onBeforeCompile = m.onBeforeCompile;
      m2.customProgramCacheKey = m.customProgramCacheKey;
      mats.push(m2);
      const base = new THREE.Mesh(bg, m2);
      base.position.copy(tw.position);
      base.scale.set(w * 1.6, 12, d * 2.2);
      base.rotation.y = -r;
      g.add(base);
    }
  }
  scene.add(g);
  g.userData.bl = bl; // 確認用（はみ出しの検査）
  return {
    g,
    userData: g.userData,
    // 夜は窓が灯る（種類ごとに灯る窓の割合と色が違う）
    // 灯る割合は時刻で：日暮れはまばら（帰ってくる人の家から）、宵（19〜22時）がいちばん多く、夜更けに減り、明け方にまた少し灯る
    update(day, hr) {
      const k = Math.min(1, Math.max(0, (0.22 - day) / 0.14)),
        sm = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a))),
        h = hr < 12 ? hr + 24 : hr; // 正午から翌日の正午までを続けて数える
      WIN_ON.value = 0.3 + 0.55 * sm(16.5, 19.5, h) - 0.6 * sm(22, 26, h) + 0.2 * sm(28.5, 30, h);
      CITY_NK.value = k;
      for (const m of mats) m.emissiveIntensity = 0.85 * k; // 窓ごとに明るさを変え（上の r_）、全体は少し控えめに：白黒の市松模様に見えないよう
    },
  };
})();
onFrame(130, (f) => G.city.update(f.day, f.c.phase * 24)); // 毎フレームの更新（南湖の街の夜の窓。順番は 00-head.js の onFrame）
