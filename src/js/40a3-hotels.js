/* ---------- 湖岸の宿とボートレース場（40a2-modern-more.js の続き。形の道具と夜の灯りは G.modern.kit を使う） ----------
   琵琶湖マリオットホテル（守山）・奥琵琶湖マキノグランドパークホテル（高木浜）・北ビワコホテルグラツィエ（長浜）・
   琵琶湖グランドホテル（雄琴）・ボートレースびわこ（大津）。置き場所と向きは 03b-meisho-sites.js、形は航空写真から。
   原点は建物の足元の中心、x が幅（湖岸に沿う向き）、z が奥行き、正面（湖の側）は +z ---------- */
{
  const { L, box, skin, prism, sheet, fill, fade, glassWall, panel, deck, flat, concrete } = G.modern.kit,
    rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]],
    // 角を丸めた長方形（r は丸みの半径。奥行きの半分にすると、端が半円になる）
    round = (w, d, r, x = 0, z = 0) => {
      const out = [];
      for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
        for (let i = 0; i <= 5; i++) {
          const t = (a + i / 5) * 1.5708;
          out.push([x + sx * (w / 2 - r) + Math.cos(t) * r, z + sz * (d / 2 - r) + Math.sin(t) * r]);
        }
      return out;
    },
    // 灰みの白い壁に、階ごとのベランダ。奥の窓は暗すぎず、湖と空の明るさを少し映す
    inn = skin(
      8, 6.6,
      (g, w, h) => {
        for (let j = 0; j < 2; j++) {
          const y = (j * h) / 2;
          fill(g, "#cfcbc1", 0, y, w, h / 2);
          for (let i = 0; i < 2; i++) {
            const x = (i * w) / 2;
            fade(g, "#5d686f", "#93a1a8", x + 5, y + 9, w / 2 - 8, h / 2 - 22);
            fill(g, "#b3b7b5", x + w / 4 - 1, y + 9, 1.6, h / 2 - 22);
            fade(g, "rgba(40,46,52,.4)", "rgba(40,46,52,0)", x + 5, y + 9, w / 2 - 8, 12);
          }
          fill(g, "#dcd8ce", 0, y + h / 2 - 25, w, 15);
          fill(g, "rgba(96,90,80,.28)", 0, y + h / 2 - 10, w, 2);
        }
      },
      (g, w, h) => {
        const R = rnd(4047);
        fill(g, "#000", 0, 0, w, h);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (R() < 0.4) fade(g, R() < 0.8 ? "#ffd9a2" : "#fff0d6", "#b98a52", (i * w) / 8 + 3, j * 32 + 5, w / 8 - 5, 18);
      },
    ),
    // クリーム色の石の壁に、縦長の窓と階ごとの帯（ヨーロッパ風の宿）
    palazzo = skin(
      6, 6.8,
      (g, w, h) => {
        fill(g, "#d3c8b1", 0, 0, w, h);
        for (let j = 0; j < 2; j++) {
          const y = (j * h) / 2;
          for (let i = 0; i < 2; i++) {
            const x = (i * w) / 2 + 20;
            fill(g, "#dfd5c0", x - 4, y + 13, 32, 40);
            fade(g, "#5a666c", "#93a0a5", x, y + 17, 24, 34);
            fill(g, "#efe8d8", x + 11, y + 17, 2, 34);
            fill(g, "rgba(120,100,72,.35)", x - 5, y + 53, 34, 2);
          }
          fill(g, "#ddd3bd", 0, y, w, 5);
          fill(g, "rgba(120,100,72,.3)", 0, y + 5, w, 2);
        }
      },
      (g, w, h) => {
        const R = rnd(4043);
        fill(g, "#000", 0, 0, w, h);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (R() < 0.42) fade(g, "#ffd9a2", "#b98a52", (i * w) / 8 + 10, j * 32 + 9, 12, 17);
      },
    ),
    // 階段状の観覧席と、そのガラスの大きな面のうしろの屋根（淡い青緑の金属板）
    teal = skin(6, 6, (g, w, h) => {
      fill(g, "#a9bdb9", 0, 0, w, h);
      for (let i = 0; i < 8; i++) fill(g, "rgba(70,96,96,.3)", (i * w) / 8, 0, 1.5, h);
    }),
    white = L(0xd9d8d2, { emissive: 0x262625, side: THREE.DoubleSide }),
    tent = L(0xc9cecf, { emissive: 0x242627, side: THREE.DoubleSide }),
    poolM = L(0x6fb3c4, { emissive: 0x12262b });

  Object.assign(G.modern.make, {
    // 琵琶湖マリオットホテル：湖に沿って立つ12階の細長い棟。端は丸く、屋上に白い波形の囲い。北に、白い筋の入ったテニスのドーム
    marriott(p) {
      const g = new THREE.Group(),
        { w, d, h } = p;
      g.add(prism(round(w, d, d * 0.42), 4.2, h, inn, flat), prism(round(w * 1.22, d * 1.5, 2, -w * 0.05, -1.5), -3, 4.2, glassWall, deck), prism(round(w * 1.24, d * 1.56, 2, -w * 0.05, -1.5), 4.2, 5, white, null));
      // 屋上の白い囲い：S字にうねる壁
      g.add(sheet(28, 1, (u, v) => [(u - 0.5) * w * 0.86, h - 0.7 + v * 4.4, Math.sin(u * 9.4) * d * 0.2], white), box(9, 4.6, d * 0.5, white, -w * 0.18, h - 0.7, 0));
      // テニスのドーム
      const X = -w * 0.5 - 21;
      g.add(sheet(6, 12, (u, v) => [X + (u - 0.5) * 24, 9.4 * Math.sin(Math.PI * v) ** 0.72, -2 + (v - 0.5) * 22], tent));
      for (const s of [-1, 1]) g.add(sheet(1, 12, (u, v) => [X + s * 12, u * 9.4 * Math.sin(Math.PI * v) ** 0.72, -2 + (v - 0.5) * 22], white));
      for (let i = 0; i < 6; i++) g.add(sheet(1, 12, (u, v) => [X + (i - 2.5) * 4 + (u - 0.5) * 1.1, 0.12 + 9.4 * Math.sin(Math.PI * v) ** 0.72, -2 + (v - 0.5) * 22.2], glassWall, 1, 22)); // 明かり取りの筋
      return g;
    },
    // 奥琵琶湖マキノグランドパークホテル：高木浜の砂浜の松の後ろ。高い棟と、浜に沿って延びる低い棟
    grandpark(p) {
      const g = new THREE.Group(),
        { w, d, h } = p;
      g.add(prism(rect(-w * 0.5, -w * 0.12, -d / 2, d * 0.4), -3, h, inn, flat), box(7, 3.2, 6, panel, -w * 0.32, h - 0.7, -1));
      g.add(prism(rect(-w * 0.12, w * 0.5, -d * 0.3, d * 0.22), -3, h * 0.55, inn, flat));
      g.add(prism(rect(-w * 0.16, w * 0.2, d * 0.22, d * 0.62), -3, 4.4, glassWall, deck), box(w * 0.38, 0.4, d * 0.46, white, w * 0.02, 4.4, d * 0.42));
      return g;
    },
    // 北ビワコホテルグラツィエ：港のそばの、クリーム色の石の宿。1階はアーチの並ぶ回廊、軒に深い蛇腹、角に小さな塔
    grazie(p) {
      const g = new THREE.Group(),
        { w, d, h } = p,
        cornice = (x0, x1, z0, z1, y) => g.add(prism(rect(x0 - 0.8, x1 + 0.8, z0 - 0.8, z1 + 0.8), y, y + 0.8, white, null), box(x1 - x0 + 1.6, 0.12, z1 - z0 + 1.6, flat, (x0 + x1) / 2, y + 0.3, (z0 + z1) / 2));
      g.add(prism(rect(-w / 2, w * 0.12, -d / 2, d * 0.3), 4.6, h, palazzo, flat));
      g.add(prism(rect(w * 0.12, w / 2, -d * 0.36, d * 0.42), 4.6, h * 0.66, palazzo, flat));
      cornice(-w / 2, w * 0.12, -d / 2, d * 0.3, h);
      cornice(w * 0.12, w / 2, -d * 0.36, d * 0.42, h * 0.66);
      g.add(prism(rect(-w / 2, w / 2, -d / 2 + 0.6, d * 0.36), -3, 4.6, glassWall, null), box(w + 1, 0.5, d * 0.98, white, 0, 4.3, -d * 0.06));
      // 回廊の柱とアーチ
      const n = 13;
      for (let i = 0; i <= n; i++) g.add(box(0.7, 4.4, 0.7, panel, (i / n - 0.5) * (w - 0.7), 0, d * 0.42));
      for (let i = 0; i < n; i++) {
        const x0 = (i / n - 0.5) * (w - 0.7) + 0.35,
          x1 = ((i + 1) / n - 0.5) * (w - 0.7) - 0.35;
        g.add(sheet(8, 1, (u, v) => [x0 + (x1 - x0) * u, 4.4 - v * (4.4 - 2.6 - 1.4 * Math.sin(Math.PI * u) ** 0.6), d * 0.42 + 0.2], panel, 2, 1));
      }
      g.add(prism(rect(-w / 2 + 1, -w / 2 + 8, d * 0.3 - 7, d * 0.3 + 0.4), h, h + 5, palazzo, null)); // 塔屋
      g.add(sheet(4, 3, (u, v) => { const a = (u + 0.125) * 6.2832, r = 6 * (1 - v); return [-w / 2 + 4.5 + Math.cos(a) * r, h + 5 + v * 3.2, d * 0.3 - 3.3 + Math.sin(a) * r]; }, L(0x9a6048, { emissive: 0x1c110c, side: THREE.DoubleSide })));
      g.add(box(15, 0.14, 7, deck, 0, 0.06, d * 0.42 + 8), box(12, 0.06, 4.6, poolM, 0, 0.2, d * 0.42 + 8)); // 湖の側のプール
      return g;
    },
    // 琵琶湖グランドホテル（雄琴温泉）：岬の先へ「く」の字に開いた高い棟と、うしろの低い棟
    ogoto(p) {
      const g = new THREE.Group(),
        { w, d, h } = p;
      for (const s of [-1, 1]) {
        const a = 0.5 * s,
          c = Math.cos(a),
          n = Math.sin(a),
          q = ([x, z]) => [x * c - z * n, x * n + z * c + 2];
        const f = rect(s > 0 ? -3 : -w / 2, s > 0 ? w / 2 : 3, -d / 2, d / 2).map(([x, z]) => q([x, -z]).map((v, i) => (i ? -v + 6 : v)));
        g.add(prism(f, -3, h * (s > 0 ? 1 : 0.86), inn, flat));
      }
      g.add(box(10, 4.4, 8, panel, 0, h * 0.86, -1), prism(rect(-w * 0.62, w * 0.2, -d * 1.9, -d * 0.7), -3, 10, inn, flat), prism(rect(w * 0.24, w * 0.66, -d * 1.7, -d * 0.5), -3, 7, palazzo, flat));
      g.add(prism(round(w * 0.7, 10, 3, 0, d * 0.5 + 6), -3, 4.4, glassWall, deck));
      return g;
    },
    // ボートレースびわこ：湖に向いた長い観覧の建物。ガラスの大きな面の下に、階段状の席。淡い青緑の屋根が続く
    kyotei(p) {
      const g = new THREE.Group(),
        { w, d, h } = p,
        parts = [[-w / 2, -w * 0.2, 0.82], [-w * 0.2, w * 0.28, 1], [w * 0.28, w / 2, 0.7]];
      for (const [x0, x1, k] of parts) {
        const H = h * k,
          m = (x0 + x1) / 2,
          l = x1 - x0;
        g.add(prism(rect(x0, x1, -d / 2, d * 0.22), -3, H, panel, null), prism(rect(x0 + 0.4, x1 - 0.4, d * 0.2, d * 0.3), 5.2, H - 0.8, glassWall, null));
        g.add(sheet(1, 3, (u, v) => [x0 - 0.5 + (l + 1) * u, H + 0.6 + 1.5 * v, -d / 2 - 0.6 + (d * 0.95 + 1.2) * v], teal, l, d), box(l + 1, 0.9, 0.3, white, m, H + 1.3, d * 0.45 + 0.6)); // 湖の側へ上がる片流れの屋根
        for (let i = 0; i < 6; i++) g.add(box(l - 1, 0.9 + i * 0.75, d * 0.05, i % 2 ? deck : flat, m, 0, d * (0.52 - i * 0.05))); // 階段状の席
        for (let i = 0; i <= Math.round(l / 9); i++) g.add(box(0.45, H + 0.9, 0.45, white, x0 + 1 + ((l - 2) * i) / Math.round(l / 9), 0, d * 0.4));
      }
      g.add(prism(rect(w / 2 - 1, w / 2 + 11, -d * 0.4, d * 0.3), -3, 8, panel, flat), box(w + 16, 0.6, 3, deck, 4, -0.1, d * 0.62)); // 北の艇庫と、水際の通路
      return g;
    },
  });

  // ---------- ボートレース場の水面：岸に沿う細長い囲い。沖の消波の浮き、2つの回る目印、大時計（航空写真で、岸から約220m・長さ480m）
  const ky = MEISHO.find((m) => m.name === "ボートレースびわこ").parts[0],
    a = (ky.a * Math.PI) / 180,
    F = [-Math.sin(a), Math.cos(a)],
    T = [Math.cos(a), Math.sin(a)],
    at = (u, v) => [ky.x + T[0] * u + F[0] * v, ky.y + T[1] * u + F[1] * v], // 実寸m：u 岸に沿って北へ・v 沖へ
    course = new THREE.Group();
  noRnd(() => {
    const floatM = L(0xb9b4a4, { emissive: 0x1c1b18 }),
      line = [[-205, 20], [-215, 195], [270, 235], [285, 200], [215, 60]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [x0, y0] = at(...line[i]),
        [x1, y1] = at(...line[i + 1]),
        n = Math.max(1, Math.round((Math.hypot(x1 - x0, y1 - y0) * S) / 5));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          x = x0 + (x1 - x0) * t,
          y = y0 + (y1 - y0) * t;
        if (!inLake(x, y)) continue;
        course.add(box(4.5, 0.62, 0.9, floatM, x * S, -0.32, y * S, -Math.atan2(y1 - y0, x1 - x0)));
        if (k % 2 === 0) HIT_PTS.push([x, y]);
      }
    }
    // 回る目印：下に浮き、上に赤と白の三角の布
    for (const [u, c] of [[-120, 0xd9573f], [150, 0xd9573f]]) {
      const [x, y] = at(u, 118);
      if (!inLake(x, y)) continue;
      placeLog("ボートレース場の目印", "water", [[x, y]]);
      for (const [r0, r1, y0, h, m] of [[1.1, 1.2, -0.2, 0.5, white], [0.62, 0.95, 0.3, 0.8, L(c)], [0.3, 0.62, 1.1, 0.8, white], [0.02, 0.3, 1.9, 0.7, L(c)]]) {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14).translate(0, h / 2, 0), m);
        o.position.set(x * S, y0, y * S);
        course.add(o);
      }
    }
    // 大時計と映像の板：囲いのまん中、水の上の小さな建物に
    const [cx, cy] = at(20, 175);
    if (inLake(cx, cy)) {
      const q = new THREE.Group(),
        face = new THREE.Mesh(new THREE.CircleGeometry(2.3, 32), white),
        rim = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.55, 32), L(0x2c3a46)),
        hand = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2).translate(0, 0.85, 0), L(0xc8452f));
      q.add(box(20, 1.2, 4.4, concrete, 0, -0.6, 0), box(19, 2.6, 3.4, panel, 0, 0.6, 0), box(10.5, 5.2, 0.8, L(0x3a4148), 4, 3.4, 0), box(11, 5.7, 0.3, tent, 4, 3.15, -0.5), box(5.6, 6, 0.6, white, -6, 3.2, -0.3));
      face.position.set(-6, 6.2, 0.06);
      rim.position.set(-6, 6.2, 0.08);
      hand.position.set(-6, 6.2, 0.1);
      for (const s of [-1.5, 9.5]) q.add(box(0.4, 3.4, 0.4, flat, s, 3, 0));
      q.add(face, rim, hand);
      q.position.set(cx * S, 0, cy * S);
      q.rotation.y = -a + Math.PI; // 岸の席を向く
      q.scale.setScalar(0.62); // 地図の縮み（1/4）の中で、囲いに対して大きくなりすぎないように
      course.add(q);
      HIT_PTS.push([cx, cy]);
      placeLog("ボートレース場の大時計", "water", [[cx, cy]]);
    }
    mergeStatic(course);
    scene.add(course);
  });
}
