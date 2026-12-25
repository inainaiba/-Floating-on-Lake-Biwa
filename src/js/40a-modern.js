/* ---------- 湖岸の今の建物（名所の建築 40b-meisho.js から、現代の建物を分けたもの） ----------
   びわ湖ホール・琵琶湖ホテル・浜大津アーカス・びわ湖大津館・佐川美術館・琵琶湖博物館・湖岸の大型商業施設。置き場所は 03b-meisho-sites.js。
   形は航空写真と、地理院の建物の輪郭から。原点は建物の足元の中心、x が幅、z が奥行き、正面は +z（輪郭 fp のある物は、x 東・z 南のまま）。
   夜に灯る窓の材質は lit に入れておくと、night(k) がまとめて明るさを変える ---------- */
G.modern = (() => {
  const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }),
    lit = [], // 夜に灯る材質：[材質, 明るさ]
    NK = { value: 0 }; // 夜の度合い
  const mesh = (geo, m, x = 0, y = 0, z = 0, ry = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    return o;
  };
  const box = (w, h, d, m, x = 0, y = 0, z = 0, ry = 0) => mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), m, x, y, z, ry);
  const concrete = L(0xe9e7e2),
    glass = L(0x6f8a9c),
    metal = L(0x8d9398),
    beige = L(0xd9d2c4);
  // 白い現代の建物は湖に向いた北側がいつも日陰になるので、壁の色に比べた明るさを少し足す（南湖の街の建物と同じくらい）
  for (const m of [concrete, glass, metal, beige]) m.emissive.copy(m.color).multiplyScalar(0.2);
  // 今の建物の材質：昼の絵 day と、夜に灯る所の絵 night（どちらも mx×my メートルの升のくり返し）。日陰でも沈みすぎないよう、壁の色に比べた明るさを少し足す
  function skin(mx, my, day, night, o = {}, k = 0.7) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, map: cvTex(128, 128, day), side: THREE.DoubleSide, ...o });
    const ts = [m.map];
    if (night) {
      m.emissiveMap = cvTex(256, 256, night);
      m.emissive = new THREE.Color(0xffffff);
      m.emissiveIntensity = 0;
      ts.push(m.emissiveMap);
      lit.push([m, k]);
    }
    ts.forEach((t, i) => ((t.wrapS = t.wrapT = THREE.RepeatWrapping), (t.anisotropy = 4), t.repeat.set(1 / (mx * (i ? 4 : 1)), 1 / (my * (i ? 4 : 1)))));
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNk = NK;
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNk;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(.17, .035, uNk);");
    };
    m.customProgramCacheKey = () => "modern-skin" + (night ? "-lit" : "");
    return m;
  }
  const geoOf = (P, U) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    return g;
  };
  // 輪郭 pts（[x, z] の並び）を立ち上げた壁。u は輪郭に沿った長さ、v は高さ（m）。top：屋上の材質（縁の立ち上がりの分だけ低く張る）
  function prism(pts, y0, y1, wall, top) {
    const g = new THREE.Group(),
      P = [],
      U = [];
    let s = 0;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const [q, y, u] of [[a, y0, s], [b, y0, s + l], [b, y1, s + l], [a, y0, s], [b, y1, s + l], [a, y1, s]]) P.push(q[0], y, q[1]), U.push(u, y - y0);
      s += l;
    });
    g.add(new THREE.Mesh(geoOf(P, U), wall));
    if (top) g.add(mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), top, 0, y1 - 0.7));
    return g;
  }
  // なめらかな面：f(u, v) → [x, y, z]
  function sheet(nu, nv, f, m, su = 1, sv = 1) {
    const P = [],
      U = [],
      I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)), U.push((i / nu) * su, (j / nv) * sv);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return new THREE.Mesh(g.toNonIndexed(), m);
  }
  const fill = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
    fade = (g, a, b, x, y, w, h) => {
      const q = g.createLinearGradient(0, y, 0, y + h);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      fill(g, q, x, y, w, h);
    };
  // ガラスの壁：細い方立と、階の境。夜は、中の灯りが床へ向かって淡くなる
  const glassWall = skin(
      8, 8,
      (g, w, h) => {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) fade(g, ["#6d8493", "#7a909d", "#647b8a"][(i + j) % 3], ["#a4b8c2", "#aebfc7", "#9bb0bb"][(i + j) % 3], (i * w) / 4, (j * h) / 2, w / 4, h / 2);
        for (let i = 0; i < 4; i++) fill(g, "#dfe4e5", (i * w) / 4, 0, 3, h);
        for (let j = 0; j < 2; j++) fill(g, "#d3d9da", 0, (j * h) / 2, w, 4);
      },
      (g, w, h) => {
        for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) fade(g, "#c79a62", "#5c4226", (i * w) / 16 + 1, (j * h) / 8 + 1, w / 16 - 2, h / 8 - 2);
      },
      { roughness: 0.25, metalness: 0.1 },
      0.5,
    ),
    // 石や打ち放しの大きな板：目地
    panel = skin(6, 6, (g, w, h) => {
      fill(g, "#dedbd3", 0, 0, w, h);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) fill(g, `rgba(${(i + j) % 2 ? "255,255,255" : "90,88,80"},.07)`, (i * w) / 2, (j * h) / 3, w / 2, h / 3);
      for (let i = 0; i < 2; i++) fill(g, "rgba(70,68,62,.28)", (i * w) / 2, 0, 1.2, h);
      for (let j = 0; j < 3; j++) fill(g, "rgba(70,68,62,.28)", 0, (j * h) / 3, w, 1.2);
    }),
    // 金属の大屋根：縦に走る継ぎ目
    seam = skin(6, 6, (g, w, h) => {
      fill(g, "#d5d9db", 0, 0, w, h);
      for (let i = 0; i < 8; i++) fill(g, "rgba(90,98,104,.35)", (i * w) / 8, 0, 1.5, h);
    }, null, { roughness: 0.42, metalness: 0.25 }),
    deck = L(0xb9b6ad),
    flat = L(0x9b9c99);
  /* びわ湖ホール（打出浜の湖岸）：翼を広げたような、反りのある銀色の大屋根が2つ。大きい方が大ホール（舞台の上へ高まる）、小さい方が中ホール。
     湖の側はガラスのホワイエ、まわりに広い石の壇 */
  function bhall(p) {
    const g = new THREE.Group(),
      k = p.w / 100;
    // 屋根の高さの線：奥 t=0 から湖の側 t=1 へ。舞台の上でいちばん高い
    const hall = (cx, cz, w, d, h) => {
      const H = (t) => h * (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.92)) - 0.17 * t * t * t),
        X = (s, e) => cx + s * (w / 2 + e),
        Z = (t, e) => cz + (t - 0.5) * (d + 2 * e);
      const top = (s, t, dy) => H(t) + (1 - s * s) * w * 0.055 + dy;
      g.add(sheet(8, 16, (u, v) => [X(u * 2 - 1, 1.6), top(u * 2 - 1, v, 0.9), Z(v, 2.4)], seam, w, d));
      g.add(sheet(8, 16, (u, v) => [X(u * 2 - 1, 1.6), top(u * 2 - 1, v, 0.1), Z(v, 2.4)], flat));
      for (const s of [-1, 1]) {
        g.add(sheet(16, 1, (u, v) => [X(s, 1.6), top(s, u, 0.1 + 0.8 * v), Z(u, 2.4)], flat)); // 屋根の縁の厚み
        g.add(sheet(8, 1, (u, v) => [X(u * 2 - 1, 1.6), top(u * 2 - 1, (s + 1) / 2, 0.1 + 0.8 * v), Z((s + 1) / 2, 2.4)], flat));
        g.add(sheet(16, 1, (u, v) => [X(s, 0), v * top(s, u, 0), Z(u, 0)], panel, d, h)); // 側の壁
      }
      g.add(sheet(8, 1, (u, v) => [X(u * 2 - 1, 0), v * top(u * 2 - 1, 0, 0), Z(0, 0)], panel, w, h));
      g.add(sheet(8, 1, (u, v) => [X(u * 2 - 1, 0), v * top(u * 2 - 1, 1, 0), Z(1, 0)], glassWall, w, h * 0.8));
    };
    hall(-20 * k, 0, 38 * k, 72 * k, 26 * k);
    hall(25 * k, 7 * k, 28 * k, 48 * k, 19 * k);
    const rect = (x0, x1, z0, z1) => [[x0 * k, z0 * k], [x1 * k, z0 * k], [x1 * k, z1 * k], [x0 * k, z1 * k]];
    g.add(prism(rect(-46, 46, -38, 40), -4, 2.4, panel, deck)); // 石の壇
    g.add(prism(rect(-42, 42, -26, 33), 1.6, 7.5 * k + 2, glassWall, deck)); // ホワイエ
    g.add(box(88 * k, 0.7, 9 * k, flat, 0, 7.5 * k + 2, 33 * k)); // 庇
    for (let i = 0; i < 12; i++) g.add(box(0.7, 7.5 * k - 0.4, 0.7, panel, (-40 + i * 7.3) * k, 2.4, 37 * k)); // 湖に向いた柱の列
    return g;
  }
  // 宿の壁：階ごとの白い手すりと、奥まった窓。夜は、窓の一部だけが灯る
  const stay = skin(
      8, 6.6,
      (g, w, h) => {
        for (let j = 0; j < 2; j++) {
          const y = (j * h) / 2;
          fill(g, "#ece6d9", 0, y, w, h / 2);
          for (let i = 0; i < 2; i++) {
            const x = (i * w) / 2;
            fade(g, "#4a5259", "#8c969b", x + 7, y + 10, w / 2 - 12, h / 2 - 24);
            fill(g, "#c9ccca", x + w / 4 - 1, y + 10, 2, h / 2 - 24);
            fade(g, "rgba(30,34,40,.5)", "rgba(30,34,40,0)", x + 7, y + 10, w / 2 - 12, 10);
            fill(g, "#f6f2e8", x + 4, y + h / 2 - 25, w / 2 - 6, 14);
          }
          fill(g, "rgba(120,112,98,.25)", 0, y + h / 2 - 3, w, 2);
        }
      },
      (g, w, h) => {
        const R = rnd(4021);
        fill(g, "#000", 0, 0, w, h);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (R() < 0.46) fade(g, R() < 0.8 ? "#ffd9a2" : "#fff0d6", "#b98a52", (i * w) / 8 + 4, (j * h) / 8 + 5, w / 8 - 6, h / 8 - 14);
      },
    ),
    // 昭和初めの洋館の壁：縦長の窓が、階ごとに規則正しく並ぶ
    washi = skin(
      7.2, 7.2,
      (g, w, h) => {
        fill(g, "#eee5d0", 0, 0, w, h);
        for (let j = 0; j < 2; j++) {
          for (let i = 0; i < 3; i++) {
            const x = (i * w) / 3 + 12,
              y = (j * h) / 2 + 14;
            fill(g, "#faf5e8", x - 3, y - 3, 25, 40);
            fade(g, "#434c52", "#87929a", x, y, 19, 34);
            fill(g, "#f3eddd", x + 9, y, 1.5, 34), fill(g, "#f3eddd", x, y + 12, 19, 1.5);
          }
          fill(g, "#d8cbb0", 0, (j * h) / 2 + h / 2 - 5, w, 4);
        }
      },
      (g, w, h) => {
        const R = rnd(1934);
        fill(g, "#000", 0, 0, w, h);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) if (R() < 0.6) fade(g, "#ffd49a", "#c0935a", (i * w) / 12 + 6, (j * h) / 8 + 7, 9, 17);
      },
    ),
    // 娯楽と店の館（浜大津アーカス）：窓の少ない壁と、階ごとの細い帯窓
    arcade = skin(
      10, 9,
      (g, w, h) => {
        fill(g, "#d9d8d2", 0, 0, w, h);
        for (let j = 0; j < 2; j++) fade(g, "#59676f", "#93a2a9", 0, (j * h) / 2 + 18, w, 13), fill(g, "rgba(80,82,80,.2)", 0, (j * h) / 2 + 60, w, 1.5);
        for (let i = 0; i < 4; i++) fill(g, "#c4c4bf", (i * w) / 4, 0, 2, h);
      },
      (g, w, h) => {
        const R = rnd(77);
        fill(g, "#000", 0, 0, w, h);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) if (R() < 0.6) fade(g, "#ffe0ae", "#c79a62", (i * w) / 16, (j * h) / 8 + 9, w / 16, 6);
      },
    );
  // 地理院の輪郭と航空写真からとった形 fp を、階の高さごとに積む。lv：[輪郭の番号, 下の高さ, 上の高さ, 壁, 屋上]
  function outline(p) {
    const [cx, cy] = ll(...p.at);
    let sc = p.sc,
      F;
    for (let k = 0; k < 8; k++, sc *= 0.88) {
      // 湖や川にかからない大きさまで縮める
      F = p.fp.map((f) => f.map((q) => ll(...q)).map(([x, y]) => [(x - cx) * sc, (y - cy) * sc]));
      if (F.every((f) => f.every(([x, z]) => !inLake(p.x + x / S, p.y + z / S) && !inRiver(p.x + x / S, p.y + z / S)))) break;
    }
    return F;
  }
  // 琵琶湖ホテル：湖に向かって弓なりに張り出す客室棟と、東の端の少し高い棟。上の階は少し引っ込む
  function biwahotel(p) {
    const g = new THREE.Group(),
      [arc, end] = outline(p),
      inset = (f, k) => {
        const c = f.reduce((a, q) => [a[0] + q[0] / f.length, a[1] + q[1] / f.length], [0, 0]);
        return f.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]);
      };
    g.add(prism(arc, -3, 5, glassWall, null), prism(arc, 5, 31.4, stay, flat), prism(end, -3, 5, glassWall, null), prism(end, 5, 34.7, stay, flat));
    g.add(prism(inset(end, 0.72), 34, 38, panel, flat), prism(inset(arc, 0.86), 30.7, 33, panel, flat));
    return g;
  }
  function arcus(p) {
    const g = new THREE.Group(),
      [f] = outline(p);
    g.add(prism(f, -3, 5, glassWall, null), prism(f, 5, 23, arcade, flat));
    for (const [x, z, w, d] of [[-6, -9, 13, 7], [8, 8, 9, 12]]) g.add(box(w, 2.6, d, panel, x, 22.3, z, 0.43)); // 屋上の設備
    return g;
  }
  // 反りのある入母屋の瓦屋根：w×d の壁の上（高さ y）に、棟の高さ rh、軒の出 e。u1 までが寄棟、その上が切妻
  const kawara = skin(6, 6, (g, w, h) => {
      fill(g, "#5d656c", 0, 0, w, h);
      for (let i = 0; i < 16; i++) fill(g, "rgba(24,28,34,.42)", (i * w) / 16, 0, 3, h), fill(g, "rgba(200,208,214,.16)", (i * w) / 16 + 3, 0, 2, h);
    }),
    muneM = L(0x43494f);
  function irimoya(g, w, d, rh, e, y, x = 0, z = 0) {
    const u1 = 0.45,
      H = (u) => y + rh * (0.6 * u + 0.4 * u * u),
      W = (u) => (w / 2 + e) * 1 - Math.min(u, u1) * (d / 2) * 0.95 - (e * Math.min(u, u1)) / 1,
      sori = (s, u) => 0.7 * s ** 4 * (1 - u) ** 2;
    for (const k of [-1, 1]) {
      g.add(sheet(8, 6, (i, u) => [x + (i * 2 - 1) * W(u), H(u) + sori(i * 2 - 1, u), z + k * (1 - u) * (d / 2 + e)], kawara, w, d / 2));
      g.add(sheet(6, 3, (i, v) => [x + k * W(v * u1), H(v * u1) + sori(i * 2 - 1, v * u1), z + (i * 2 - 1) * (1 - v * u1) * (d / 2 + e)], kawara, d, d / 4));
      g.add(sheet(6, 1, (i, v) => [x + k * (W(1) - 0.7), v ? H(1 - Math.abs(i * 2 - 1) * (1 - u1)) : H(u1), z + (i * 2 - 1) * (1 - u1) * (d / 2 + e)], concrete)); // 妻壁
    }
    g.add(box(W(1) * 2 + 0.4, 0.9, 0.8, muneM, x, H(1) - 0.15, z)); // 大棟
  }
  // びわ湖大津館（柳が崎。昭和9年の旧琵琶湖ホテル）：クリーム色の壁の三階建てに、桃山風の瓦の大屋根。両の端と中ほどが、湖の側へ張り出す
  function otsukan(p) {
    const g = new THREE.Group(),
      w = p.w,
      d = p.d,
      wall = (x, z, a, b, h) => g.add(prism([[x - a / 2, z - b / 2], [x + a / 2, z - b / 2], [x + a / 2, z + b / 2], [x - a / 2, z + b / 2]], -3, h, washi, null));
    wall(0, 0, w, d, 10.8);
    irimoya(g, w, d, 5.6, 1.7, 10.8);
    for (const s of [-1, 1]) {
      wall(s * (w / 2 - 4.5), d / 2 + 1.5, 9, 9, 10.8);
      const q = new THREE.Group();
      irimoya(q, 11, 9, 4.6, 1.4, 10.8);
      q.rotation.y = Math.PI / 2;
      q.position.set(s * (w / 2 - 4.5), 0, d / 2 + 1);
      g.add(q);
    }
    wall(0, 1, 11, d + 2, 14.2);
    irimoya(g, 11, d + 2, 5, 1.6, 14.2, 0, 1);
    g.add(box(9, 0.5, 5, muneM, 0, 3.8, d / 2 + 4), box(0.6, 3.8, 0.6, concrete, -3.8, 0, d / 2 + 6), box(0.6, 3.8, 0.6, concrete, 3.8, 0, d / 2 + 6)); // 車寄せ
    return g;
  }
  // 佐川美術館：水の庭に浮かぶ、2棟の長い切妻の屋根と、列柱の回廊
  const pool = new THREE.MeshStandardMaterial({ color: 0x35505c, roughness: 0.12, metalness: 0.2 });
  function sagawa(p) {
    const g = new THREE.Group(),
      w = p.w * 0.72,
      d = p.d * 0.23;
    g.add(box(p.w, 1, p.d, deck, 0, -0.75, 0), box(p.w - 3, 0.08, p.d - 3, pool, 0, 0.26, 0));
    for (const z of [-p.d * 0.235, p.d * 0.235]) {
      g.add(box(w, 4.4, d * 0.66, panel, 0, 0.2, z));
      for (const s of [-1, 1]) {
        g.add(sheet(1, 1, (u, v) => [(u - 0.5) * (w + 3), 4.2 + v * 4.6, z + s * (1 - v) * (d / 2 + 1)], seam, w, d / 2));
        g.add(sheet(1, 1, (u, v) => [(u - 0.5) * (w + 3), 3.8 + 0.4 * v, z + s * (d / 2 + 1)], flat));
        const e = s * (w / 2 + 1.2);
        g.add(new THREE.Mesh(geoOf([e, 4.2, z - d / 2 - 0.8, e, 4.2, z + d / 2 + 0.8, e, 8.7, z], [0, 0, d, 0, d / 2, 4.5]), panel));
        for (let i = 0; i <= 16; i++) g.add(box(0.5, 4, 0.5, panel, (i / 16 - 0.5) * w, 0.2, z + s * d * 0.45));
      }
    }
    return g;
  }
  // 琵琶湖博物館：低く広い棟が重なり、中ほどにガラスの高い吹き抜け
  function museum(w, d, low) {
    const g = new THREE.Group(),
      h = low ? 9 : 14;
    g.add(box(w, h, d, beige));
    g.add(box(w * 0.55, h + 4, d * 0.5, concrete, w * 0.18, 0, -d * 0.12));
    g.add(box(w * 1.01, 0.8, d * 1.01, metal, 0, h - 0.8));
    if (!low) g.add(box(w * 0.24, h + 9, d * 0.3, glass, -w * 0.2, 0, d * 0.12));
    return g;
  }
  // ---- 湖岸の大型商業施設：地理院の輪郭を立ち上げた本体、1階の店先のガラスと色の帯、入口のガラスの吹き抜け、
  //      屋上の設備（駐車場の屋上は白線）、まわりの駐車場と車。夜は店先と帯が灯る ----
  const MALL = [
    { wall: "#ebe6da", band: "#2f8f9a", roof: 0x9a9c9a, floors: 0 }, // ピエリ守山：砂色の壁に青緑の帯
    { wall: "#f3f1ec", band: "#a8287a", roof: 0x7c7f80, floors: 0, deckRoof: true }, // イオンモール：白い壁に赤紫の帯、屋上は駐車場
    { wall: "#c9c6bf", band: "#c9c6bf", roof: 0x7c7f80, deck: true, deckRoof: true }, // 立体駐車場：床の縁の帯と、開いた階
    { wall: "#e4d9c6", band: "#d07a2c", roof: 0x9a9c9a, floors: 5 }, // Oh!Me大津テラス：階ごとの窓
  ];
  function mall(p) {
    const g = new THREE.Group(),
      st = MALL[p.sty],
      H = p.h;
    // 湖や川にかからない大きさまで縮める（輪郭の頂点で調べる）
    let sc = p.sc,
      pts;
    for (let k = 0; k < 8; k++) {
      pts = p.fp.map((q) => {
        const [x, y] = ll(...q);
        return [(x - p.x) * sc, (y - p.y) * sc];
      });
      if (pts.every(([x, y]) => !inLake(p.x + x / S, p.y + y / S) && !inRiver(p.x + x / S, p.y + y / S))) break;
      sc *= 0.85;
    }
    // 壁の絵（横16m・縦は建物の高さ全体）：昼の色と、夜に灯る所
    const wallTex = (lit) =>
      cvTex(256, 256, (x, w, hh) => {
        const py = (m) => hh - (m / H) * hh; // 高さ m → 絵の縦の位置
        x.fillStyle = lit ? "#000" : st.wall;
        x.fillRect(0, 0, w, hh);
        if (st.deck) {
          // 立体駐車場：3mごとの床の縁（明るい帯）と、その間の暗い開口
          for (let m = 0; m < H; m += 3) {
            x.fillStyle = lit ? "#000" : "#3c4044";
            x.fillRect(0, py(m + 2.2), w, py(m + 0.9) - py(m + 2.2));
            if (lit) (x.fillStyle = "#806a50"), x.fillRect(0, py(m + 2.1), w, 3);
          }
          return;
        }
        // 1階の店先：ガラスと方立
        x.fillStyle = lit ? "#ffe6c0" : "#4e5d68";
        x.fillRect(0, py(4.6), w, py(0.4) - py(4.6));
        if (!lit) for (let i = 0; i < w; i += 32) (x.fillStyle = "#d8d8d4"), x.fillRect(i, py(4.6), 3, py(0.4) - py(4.6));
        // 上の階の窓（Oh!Me大津テラス）、または壁の目地
        if (st.floors)
          for (let f = 1; f < st.floors; f++)
            for (let i = 8; i < w; i += 32) {
              const on = Math.sin(i * 7.1 + f * 13.3) > -0.1;
              x.fillStyle = lit ? (on ? "#ffd9a0" : "#000") : "#5d6a74";
              x.fillRect(i, py(4.6 + f * 4 + 2.6), 20, py(4.6 + f * 4 + 0.6) - py(4.6 + f * 4 + 2.6));
            }
        else if (!lit) for (let i = 0; i < w; i += 64) (x.fillStyle = "rgba(0,0,0,.06)"), x.fillRect(i, 0, 2, py(5));
        // 屋根の下の色の帯
        x.fillStyle = lit ? st.band : st.band;
        x.fillRect(0, py(H - 1), w, py(H - 2.6) - py(H - 1));
      });
    const roofTex = cvTex(64, 64, (x, w, hh) => {
      x.fillStyle = "#fff";
      x.fillRect(0, 0, w, hh);
      if (st.deckRoof) for (let i = 0; i < w; i += 8) (x.fillStyle = "rgba(255,255,255,.9)"), x.fillRect(i, 0, 1, hh * 0.42), x.fillRect(i, hh * 0.58, 1, hh * 0.42);
      else (x.fillStyle = "rgba(0,0,0,.08)"), x.fillRect(0, hh / 2, w, 1), x.fillRect(w / 2, 0, 1, hh);
    });
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, map: wallTex(false), emissiveMap: wallTex(true), emissive: 0xffffff, emissiveIntensity: 0 }),
      rm = new THREE.MeshStandardMaterial({ color: st.roof, roughness: 0.95, map: roofTex });
    wm.map.wrapS = wm.emissiveMap.wrapS = roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping;
    // 日の当たらない面も暗くなりすぎないように（南湖の街の建物と同じ明るさの足し方）
    wm.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .16;");
    };
    wm.customProgramCacheKey = () => "mall-wall";
    // 壁の模様：横は16mごとに繰り返し、縦は下から上へ建物の高さ全体（押し出しの面の座標は m 単位）
    for (const t of [wm.map, wm.emissiveMap]) (t.repeat.set(1 / 16, -1 / H)), t.offset.set(0, 1 / H);
    roofTex.repeat.set(1 / 18, 1 / 18);
    lit.push([wm, 0.6]);
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false }).rotateX(-Math.PI / 2), [rm, wm]);
    g.add(body);
    // 入口のガラスの吹き抜け：いちばん長い辺の中ほどに、外へ少し張り出す
    if (!st.deck) {
      let bi = 0,
        bl = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[(i + 1) % pts.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l > bl) (bl = l), (bi = i);
      }
      const a = pts[bi],
        b = pts[(bi + 1) % pts.length],
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      let nx = -Math.sin(ang),
        ny = Math.cos(ang);
      const mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2;
      // 外向き：中心から離れる向き
      if (nx * mx + ny * my < 0) (nx = -nx), (ny = -ny);
      const at = mesh(new THREE.BoxGeometry(14, H + 4, 6).translate(0, (H + 4) / 2, 0), glassMall, mx + nx * 2, 0, my + ny * 2);
      at.rotation.y = -ang;
      g.add(at);
      const cap = mesh(new THREE.BoxGeometry(18, 0.8, 9).translate(0, 0.4, 0), mallBand(st.band), mx + nx * 3, H + 4, my + ny * 3);
      cap.rotation.y = -ang;
      g.add(cap);
    }
    // 屋上の設備（駐車場の屋上でないもの）
    if (!st.deckRoof)
      for (let k = 0; k < 4; k++) {
        const q = pts[Math.floor((k / 4) * pts.length)];
        g.add(box(6, 2.4, 4, concrete, q[0] * 0.5, H, q[1] * 0.5));
      }
    // まわりの駐車場：輪郭の外接長方形を広げた灰色の地面と、白線、とめてある車
    {
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (const [x, y] of pts) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      let m = 14;
      const ok = (mm) => [[x0 - mm, y0 - mm], [x1 + mm, y0 - mm], [x1 + mm, y1 + mm], [x0 - mm, y1 + mm]].every(([x, y]) => !inLake(p.x + x / S, p.y + y / S));
      while (m > 3 && !ok(m)) m -= 3;
      const lot = mesh(new THREE.PlaneGeometry(x1 - x0 + 2 * m, y1 - y0 + 2 * m).rotateX(-Math.PI / 2), parkLot(x1 - x0 + 2 * m, y1 - y0 + 2 * m), (x0 + x1) / 2, 0.12, (y0 + y1) / 2);
      lot.userData.keep = lot.userData.near = true; // 駐車場と車は近くに来たときだけ描く（下の update）
      g.add(lot);
      // 車：建物の外の駐車場に並べる
      const inPolyL = (x, y) => {
        let c = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i],
            [xj, yj] = pts[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
        }
        return c;
      };
      const cars = [];
      for (let y = y0 - m + 4; y < y1 + m - 4; y += 6)
        for (let x = x0 - m + 4; x < x1 + m - 4; x += 3) {
          const hsh = Math.sin(x * 12.9898 + y * 78.233 + p.sty) * 43758.5453;
          if (hsh - Math.floor(hsh) < 0.45 || inPolyL(x, y) || inPolyL(x + 3, y) || inPolyL(x - 3, y) || inPolyL(x, y + 4) || inPolyL(x, y - 4)) continue;
          cars.push([x, y, hsh - Math.floor(hsh)]);
        }
      if (cars.length) {
        const I = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.45, 4.4).translate(0, 0.72, 0), L(0xffffff), cars.length),
          Mx = new THREE.Matrix4(),
          cc = new THREE.Color(),
          CAR = [0xf2f2f2, 0x1f2124, 0x9ea2a6, 0x6f7377, 0x7a1f22, 0x24395c, 0xd9d4c8, 0x3a4a3a];
        cars.forEach(([x, y, r], i) => {
          Mx.makeTranslation(x, 0.12, y);
          I.setMatrixAt(i, Mx);
          I.setColorAt(i, cc.setHex(CAR[Math.floor(r * 1000) % CAR.length]));
        });
        I.userData.keep = I.userData.near = true;
        g.add(I);
      }
    }
    return g;
  }
  const glassMall = new THREE.MeshStandardMaterial({ color: 0x9fb4c2, roughness: 0.2, metalness: 0.15, emissive: 0x2a3540 }),
    bandMats = {},
    mallBand = (c) => bandMats[c] || (bandMats[c] = L(new THREE.Color(c).getHex())),
    lotMats = {},
    parkLot = (w, d) => {
      const k = Math.round(w) + "x" + Math.round(d);
      if (lotMats[k]) return lotMats[k];
      const t = cvTex(64, 64, (x, ww, hh) => {
        x.fillStyle = "#6e7072";
        x.fillRect(0, 0, ww, hh);
        x.fillStyle = "rgba(255,255,255,.75)";
        for (let i = 0; i < ww; i += 6) (x.fillRect(i, 4, 1, 22), x.fillRect(i, 38, 1, 22));
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(w / 30, d / 12);
      return (lotMats[k] = L(0xffffff, { map: t }));
    };
  return {
    build(p) {
      switch (p.k) {
        case "bhall":
          return bhall(p);
        case "biwahotel":
          return biwahotel(p);
        case "arcus":
          return arcus(p);
        case "otsukan":
          return otsukan(p);
        case "sagawa":
          return sagawa(p);
        case "museum":
          return museum(p.w, p.d, p.low);
        case "mall":
          return mall(p);
      }
      return new THREE.Group();
    },
    // 夜の度合い k（0〜1）：窓と店先の灯り
    night(k) {
      NK.value = k;
      for (const [m, s] of lit) m.emissiveIntensity = k * s;
    },
  };
})();
