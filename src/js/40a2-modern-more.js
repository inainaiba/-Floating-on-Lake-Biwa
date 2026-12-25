/* ---------- 湖岸の公共の建物（40a-modern.js の続き。形の道具と夜の灯りは G.modern.kit を使う） ----------
   長浜ドーム・湖北野鳥センターと道の駅・水生植物公園みずの森・びわ湖大橋米プラザ・琵琶湖博物館。置き場所と向きは 03b-meisho-sites.js。
   形は航空写真から。原点は建物の足元の中心、x が幅（湖岸に沿う向き）、z が奥行き、正面（湖の側）は +z ---------- */
{
  const { L, mesh, box, skin, prism, sheet, fill, fade, glassWall, panel, seam, deck, flat, concrete } = G.modern.kit,
    rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]],
    TAU = Math.PI * 2,
    oval = (n, w, d) => Array.from({ length: n }, (_, i) => [(Math.cos((i / n) * TAU) * w) / 2, (Math.sin((i / n) * TAU) * d) / 2]);
  // 金属板の屋根：灰緑と茶。細い継ぎ目
  const roofSkin = (base, line) =>
      skin(6, 6, (g, w, h) => {
        fill(g, base, 0, 0, w, h);
        for (let i = 0; i < 12; i++) fill(g, line, (i * w) / 12, 0, 1.5, h);
        for (let i = 0; i < 5; i++) fill(g, "rgba(255,255,255,.04)", 0, i * 27, w, 9);
      }),
    brown = roofSkin("#5e4f48", "rgba(40,28,22,.35)"),
    sage = roofSkin("#b9c2b4", "rgba(80,92,84,.3)"),
    silver = roofSkin("#a3aaae", "rgba(70,78,84,.35)"), // 長浜ドームの灰銀色
    steel = roofSkin("#7f8d98", "rgba(50,60,70,.3)"),
    pale = roofSkin("#b7bcbd", "rgba(90,98,104,.35)"),
    // 煉瓦色のタイルの壁に、横に長い窓
    brick = skin(6, 3.6, (g, w, h) => {
      fill(g, "#8d6a5a", 0, 0, w, h);
      for (let i = 0; i < 16; i++) fill(g, "rgba(60,40,32,.22)", 0, i * (h / 16), w, 1.2);
      fade(g, "#49535a", "#8b989f", 10, 34, w - 20, 40);
      for (let i = 1; i < 4; i++) fill(g, "#a7a49c", (i * w) / 4, 34, 2, 40);
    }),
    // 白い壁に、小さめの窓
    plain = skin(
      6, 8,
      (g, w, h) => {
        fill(g, "#e9e4d8", 0, 0, w, h);
        for (let j = 0; j < 2; j++) {
          fade(g, "#4a555c", "#8a979e", 34, (j * h) / 2 + 16, 60, 26);
          fill(g, "#f4f1e8", 63, (j * h) / 2 + 16, 2, 26);
          fill(g, "rgba(90,84,74,.25)", 30, (j * h) / 2 + 43, 68, 2);
        }
      },
      (g, w, h) => {
        const R = rnd(3608);
        fill(g, "#000", 0, 0, w, h);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) if (R() < 0.25) fade(g, "#ffdca8", "#b98a52", i * 64 + 17, j * 32 + 8, 30, 13);
      },
      {},
      0.5,
    );
  // ガラスの帯：幅 w・高さ h・厚さ d（箱に貼ると絵が引き伸びるので、長さに合わせて繰り返す壁で）
  const band = (g, w, h, d, x, y, z) => g.add(prism(rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2), y, y + h, glassWall, null));
  // 寄棟の屋根：w×d の壁の上（高さ y）に、棟の高さ rh、軒の出 e、棟の長さ rl
  function yosemune(g, w, d, y, rh, e, rl, m, x = 0, z = 0) {
    const X = w / 2 + e,
      Z = d / 2 + e,
      sori = (v) => 0.75 * v + 0.25 * v * v; // 軒先ほどゆるい
    for (const k of [-1, 1]) {
      g.add(sheet(1, 4, (u, v) => [x + (u * 2 - 1) * (X + (rl / 2 - X) * v), y + rh * sori(v), z + k * Z * (1 - v)], m, w, d / 2));
      g.add(sheet(1, 4, (u, v) => [x + k * (X + (rl / 2 - X) * v), y + rh * sori(v), z + (u * 2 - 1) * Z * (1 - v)], m, d, w / 2));
    }
    g.add(prism(rect(x - X, x + X, z - Z, z + Z), y - 0.35, y + 0.02, flat, null)); // 軒の厚み
  }
  // 円い屋根（円錐）
  const cone = (g, r, y, rh, m, x, z) => g.add(sheet(24, 3, (u, v) => [x + Math.cos(u * TAU) * r * (1 - v), y + rh * (0.8 * v + 0.2 * v * v), z + Math.sin(u * TAU) * r * (1 - v)], m, r * 5, r));

  Object.assign(G.modern.make, {
    // 長浜ドーム：卵形の大きな金属の屋根。まん中に一段高い輪と、縦に長い明かり取り。軒の下はガラスと柱の列
    dome(p) {
      const g = new THREE.Group(),
        { w, d } = p,
        H = 18,
        at = (r, dy = 0) => (u) => [(Math.cos(u * TAU) * w * r) / 2, 4.6 + (H - 4.6) * (1 - r ** 2.5) + dy, ((Math.sin(u * TAU) + 0.06 * (1 - r)) * d * r) / 2];
      const shell = (r0, r1, dy) => g.add(sheet(48, 7, (u, v) => at(r0 + (r1 - r0) * v, dy)(u), silver, 150, 20));
      shell(1, 0.44, 0);
      shell(0.46, 0.02, 0.7);
      g.add(sheet(48, 1, (u, v) => at(0.46, 0.7 * v)(u), flat), sheet(48, 1, (u, v) => at(1, -0.9 * v)(u), flat)); // 輪の段と、軒の厚み
      // 明かり取り：先のとがった細い葉の形
      g.add(sheet(2, 10, (u, v) => [(u * 2 - 1) * 2.4 * Math.sin(Math.PI * v), H + 0.75 + (1 - Math.abs(u * 2 - 1)) * 1.1 * Math.sin(Math.PI * v), (v - 0.5) * d * 0.36], glassWall, 6, 30));
      g.add(prism(oval(40, w * 0.93, d * 0.94), -3, 4.4, glassWall, null));
      for (const [x, z] of oval(40, w * 0.985, d * 0.988)) g.add(box(0.55, 4.6, 0.55, concrete, x, 0, z));
      g.add(prism(oval(40, w * 1.06, d * 1.05), -3, 0.25, panel, deck));
      return g;
    },
    // 琵琶湖博物館：弓なりに張り出す銀色の屋根とガラスの吹き抜け。東に、水族の棟の円いドーム（渡り廊下でつながる）。
    // 寸法は航空写真から（m。原点から東が x、南が z）、広さは実物の約半分に
    museum() {
      const g = new THREE.Group(),
        k = 0.5,
        // 弓形の屋根の、北の縁と南の縁（u：西の端 0 → 東の端 1）
        X = (u) => (-59 + 120 * u) * k,
        N = (u) => (8.6 * u - 64 * u * (1 - u)) * k,
        Z = (u) => (8.6 * u + 5) * k,
        wallN = (u) => N(u) + 2.2 * Math.sin(Math.PI * u) + 0.4;
      g.add(sheet(30, 6, (u, v) => [X(u), 11.2 + 3.6 * Math.sin(v * 1.5708) * (0.35 + 0.65 * Math.sin(Math.PI * u)), N(u) + (Z(u) - N(u)) * v], silver, 60, 9));
      g.add(sheet(30, 1, (u, v) => [X(u), 11.2 - 0.7 * v, N(u)], flat), sheet(30, 1, (u, v) => [X(u), 10.5, N(u) + (Z(u) - N(u)) * v], flat)); // 軒の厚みと裏
      const arc = Array.from({ length: 21 }, (_, i) => [X(0.04 + i * 0.046), wallN(0.04 + i * 0.046)]);
      g.add(prism([...arc, [X(0.96), Z(0.96)], [X(0.04), Z(0.04)]], -3, 10.6, glassWall, null));
      // 展示の2つの棟と、間の細い棟、足元の煉瓦色の低い棟
      const blk = (x0, x1, z0, z1, h, wall = plain, top = flat) => g.add(prism(rect(x0 * k, x1 * k, z0 * k, z1 * k), -3, h, wall, top));
      blk(-38, -7, 2.4, 40, 12.4);
      blk(7, 36, 6, 41, 12.4);
      blk(-8, 8, 4, 30, 13.2, plain, silver);
      blk(-47, 58, 38, 58, 3.6, brick, deck);
      blk(-52, 46, 10, 40, 6.4, panel, flat);
      // 東の細長い棟（少し振れている）
      {
        const c = Math.cos(0.27),
          n = Math.sin(0.27),
          q = rect(-26, 26, -8.5, 8.5).map(([x, z]) => [(75 + x * c - z * n) * k, (37 + x * n + z * c) * k]);
        g.add(prism(q, -3, 7.4, plain, flat));
      }
      // 水族の棟：まわりを囲む低い輪の上に、浅く丸い銀の屋根
      const cx = 67 * k,
        cz = -44 * k,
        ring = (r, n = 40) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * r * k, cz + Math.sin((i / n) * TAU) * r * k]);
      g.add(prism(ring(29), -3, 4.2, plain, deck), prism(ring(24), 4.2, 7.6, glassWall, null), prism(ring(25.4), 7.6, 8.2, concrete, null));
      g.add(sheet(48, 6, (u, v) => [cx + Math.cos(u * TAU) * 25.4 * k * (1 - v), 8.2 + 4 * (1 - (1 - v) ** 2), cz + Math.sin(u * TAU) * 25.4 * k * (1 - v)], steel, 70, 12));
      blk(64, 88, -14, 14, 6.6);
      // 渡り廊下と、その先の円い階段室
      g.add(prism(Array.from({ length: 18 }, (_, i) => [(50 + Math.cos((i / 18) * TAU) * 7.4) * k, (-32 + Math.sin((i / 18) * TAU) * 7.4) * k]), -3, 9.4, concrete, flat));
      const L0 = Math.hypot(20, 18) * k,
        br = new THREE.Group();
      br.add(prism(rect(-L0 / 2, L0 / 2, -1.3, 1.3), 5.4, 8.2, glassWall, null), box(L0, 0.3, 3, panel, 0, 5.1, 0), box(L0, 0.3, 3, panel, 0, 8.2, 0), box(0.6, 5.1, 0.6, concrete));
      br.position.set(37 * k, 0, -19 * k);
      br.rotation.y = Math.atan2(18, 20);
      g.add(br);
      return g;
    },
    // 湖北野鳥センターと水鳥・湿地センター：茶色の寄棟の2棟を、低い廊下がつなぐ。湖の側は、鳥を見る横に長い窓
    tori(p) {
      const g = new THREE.Group();
      for (const [x, w, d, h] of [[-11, 15, 14, 7.2], [11, 16, 15, 7.8]]) {
        g.add(prism(rect(x - w / 2, x + w / 2, -d / 2, d / 2), -3, h, plain, null));
        band(g, w * 0.86, 2.3, 0.5, x, h - 3.1, d / 2 + 0.1);
        g.add(box(w * 0.92, 0.25, 1.6, flat, x, h - 3.4, d / 2 + 0.7)); // 観察の窓と、細い張り出し
        yosemune(g, w, d, h, 6.4, 1.3, 3.4, brown, x, 0);
        g.add(box(2.2, 1.4, 2.2, plain, x, h + 5.4, 0));
        yosemune(g, 2.2, 2.2, h + 6.8, 1.2, 0.5, 0.2, brown, x, 0); // 越屋根
      }
      g.add(prism(rect(-4, 4, -4, 2), -3, 3.4, glassWall, null), box(9, 0.4, 7.4, flat, 0, 3.4, -1));
      return g;
    },
    // 道の駅 湖北みずどりステーション：淡い灰緑の、長くゆるい屋根が3つ続く
    eki(p) {
      const g = new THREE.Group(),
        { w, d } = p;
      g.add(prism(rect(-w / 2, w / 2, -d / 2, d / 2), -3, 4.2, plain, null));
      band(g, w * 0.7, 2.6, 0.3, 0, 0.2, d / 2 + 0.1);
      for (let k = -1; k <= 1; k++) yosemune(g, w / 3 - 1.4, d, 4.3, k ? 3.4 : 4.6, 1.3, w / 3 - 5, sage, (k * w) / 3, 0);
      g.add(box(w * 0.86, 0.25, 3, flat, 0, 3.2, d / 2 + 1.6)); // 店先の庇
      for (let i = 0; i <= 8; i++) g.add(box(0.22, 3.2, 0.22, concrete, (i / 8 - 0.5) * w * 0.84, 0, d / 2 + 2.9));
      return g;
    },
    // 水生植物公園みずの森：とがったガラスの温室と、円錐の屋根の2つの広間を、平らな棟がつなぐ
    mizu(p) {
      const g = new THREE.Group();
      g.add(prism(rect(4, 18, -8, 10), -3, 4.4, glassWall, null));
      yosemune(g, 14, 18, 4.4, 7.6, 0.3, 0.5, glassWall, 11, 1); // 温室
      for (const [x, z, r] of [[-12, 9, 6.6], [-4, -10, 6]]) {
        g.add(prism(oval(20, r * 1.8, r * 1.8).map(([a, b]) => [a + x, b + z]), -3, 4, plain, null));
        cone(g, r + 0.9, 4, 4.4, sage, x, z);
      }
      g.add(prism(rect(-13, 5, -6, 5), -3, 4.4, plain, flat));
      return g;
    },
    // びわ湖大橋米プラザ：岸に沿う長い棟。青灰の2つのかまぼこ屋根と、白い長い屋根。湖の側はガラスと木の床
    kome(p) {
      const g = new THREE.Group(),
        { w, d } = p,
        vault = (x0, x1, y, rh, m) => g.add(sheet(1, 10, (u, v) => [x0 + (x1 - x0) * u, y + rh * Math.sin(Math.PI * v), (v - 0.5) * (d + 1.8)], m, x1 - x0, d));
      g.add(prism(rect(-w / 2, w / 2, -d / 2, d / 2), -3, 5, plain, null));
      band(g, w * 0.94, 3.6, 0.4, 0, 0.5, d / 2 + 0.1);
      for (let i = 0; i <= 9; i++) g.add(box(0.5, 4.6, 0.7, flat, (i / 9 - 0.5) * w * 0.95, 0, d / 2 + 0.2)); // 柱
      g.add(box(w * 0.98, 0.3, 1.8, flat, 0, 4.4, d / 2 + 0.8)); // 庇
      // x の正の側が北：青灰の2つ、南に白い長い屋根
      for (const [x0, x1, m, h] of [[w * 0.27, w / 2 + 0.6, steel, 3.2], [w * 0.1, w * 0.27, steel, 2.4], [-w / 2 - 0.6, w * 0.1, pale, 2.8]]) {
        vault(x0, x1, 5, h, m);
        for (const x of [x0 + 0.05, x1 - 0.05]) g.add(sheet(1, 10, (u, v) => [x, 5 + u * h * Math.sin(Math.PI * v), (v - 0.5) * (d + 1.8)], flat)); // 妻の壁
      }
      g.add(box(w, 0.5, 4, deck, 0, 0, d / 2 + 2));
      return g;
    },
  });

  // 米プラザの桟橋：岸から沖へ、細い橋と、緑の床の浮桟橋（航空写真で約100mと60m。作品の中では、その約3分の1）
  const kome = MEISHO.find((m) => m.name === "びわ湖大橋米プラザ").parts[0],
    a = (kome.a * Math.PI) / 180,
    F = [-Math.sin(a), Math.cos(a)], // 沖の向き
    T = [Math.cos(a), Math.sin(a)], // 岸に沿う向き（x の向き。北）
    pier = new THREE.Group(),
    wood = L(0x8f8878),
    pile = L(0x6f6a60),
    green = L(0x5f9a86),
    hull = L(0xd6d8d4);
  noRnd(() => {
    for (const [off, len] of [[14, 24], [-4, 14]]) {
      const x0 = kome.x + (T[0] * off) / S,
        y0 = kome.y + (T[1] * off) / S;
      let r = 0;
      while (r < 400 && !inLake(x0 + F[0] * r, y0 + F[1] * r)) r += 3; // 岸まで
      const q = new THREE.Group();
      q.add(box(1.5, 0.22, len + 5, wood, 0, 1, len / 2 - 2.5), box(3.4, 0.8, 12, hull, 0, -0.2, len + 5), box(3.1, 0.12, 11.6, green, 0, 0.6, len + 5));
      for (let z = 1; z < len; z += 4) for (const s of [-0.6, 0.6]) q.add(box(0.2, 3.4, 0.2, pile, s, -2.3, z));
      for (const s of [-0.7, 0.7]) q.add(box(0.05, 0.05, len + 4, hull, s, 2, len / 2 - 2));
      for (let z = -4; z <= len; z += 2) for (const s of [-0.7, 0.7]) q.add(box(0.05, 0.9, 0.05, hull, s, 1.2, z));
      for (const [s, z] of [[-1.9, len], [1.9, len + 10]]) q.add(box(0.3, 4, 0.3, pile, s, -2, z));
      q.position.set((x0 + F[0] * r) * S, 0, (y0 + F[1] * r) * S);
      q.rotation.y = -a;
      pier.add(q);
      placeLog("米プラザの桟橋", "water", [[x0 + F[0] * (r + (len + 5) / S), y0 + F[1] * (r + (len + 5) / S)]]);
      HIT_PTS.push([x0 + F[0] * (r + (len + 5) / S), y0 + F[1] * (r + (len + 5) / S)]);
    }
    mergeStatic(pier);
    scene.add(pier);
  });
}
