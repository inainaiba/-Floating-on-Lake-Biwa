/* ---------- 名所の建築：竹生島の宝厳寺（本堂・三重塔・観音堂）と都久夫須麻神社（本殿・舟廊下・竜神拝所と湖の鳥居）、
   多景島の見塔寺（本堂・庫裏・題目塔）、彦根城（天守・太鼓門櫓・天秤櫓・西の丸三重櫓）、長浜城（天守）、
   長命寺（本堂・三重塔・鐘楼）、菅浦の四足門、湖岸の大型商業施設（ピエリ守山・イオンモール草津・Oh!Me大津テラス）。
   置き場所は 03b-meisho-sites.js。形は細部を省いた抽象（基壇・壁・屋根の重なり）。夜の彦根城は白壁が灯りに浮かぶ ---------- */
G.meisho = (() => {
  const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }),
    tile = L(0x4c5157, { map: G.roofTex || null, side: THREE.DoubleSide }), // 瓦
    bark = L(0x5d4a3d, { side: THREE.DoubleSide }), // 檜皮葺
    shu = L(0xb4432f), // 朱塗り
    plaster = L(0xece8de), // 白壁
    wood = L(0x3b3029), // 素木・黒い板
    lacq = L(0x2a2421), // 漆
    gold = L(0xb8913f),
    lattice = L(0x1c1916),
    stone = stoneWall(L(0xa8a294, { side: THREE.DoubleSide })), // 石垣・基壇（23c-stone-skin.js）
    rock = L(0x77736b),
    // 彦根城は夜に灯りで浮かぶので、別の材質にして明るさを変える
    castleWall = L(0xece8de),
    castleStone = stoneWall(L(0xa8a294, { side: THREE.DoubleSide })),
    castleTile = L(0x4c5157, { map: G.roofTex || null, side: THREE.DoubleSide });
  castleWall.userData.live = castleStone.userData.live = true; // 夜に灯りで浮かぶ（下の update。00-head.js の mergeStatic で、ほかの色とまとめない）
  const UP = new THREE.Vector3(0, 1, 0);

  // ---- 形の部品（作品の中の長さ。原点は建物の足元の中心、x が幅、z が奥行き、正面は +z）----
  const mesh = (geo, m, x = 0, y = 0, z = 0, ry = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    return o;
  };
  const box = (w, h, d, m, x = 0, y = 0, z = 0, ry = 0) => mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), m, x, y, z, ry);
  // 三角の面を並べた形（向きを気にしないよう、屋根の材質は両面）
  const tris = (v) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  };
  // 寄棟の屋根：底は w×d の長方形（y=0）、棟は長い辺に沿って高さ h
  function hipGeo(w, d, h) {
    const sw = w >= d,
      Lg = sw ? w : d,
      Dd = sw ? d : w,
      r = Math.max(0, Lg - Dd) / 2,
      P = (a, b, y) => (sw ? [a, y, b] : [b, y, a]),
      A = P(-Lg / 2, -Dd / 2, 0),
      B = P(Lg / 2, -Dd / 2, 0),
      C = P(Lg / 2, Dd / 2, 0),
      D = P(-Lg / 2, Dd / 2, 0),
      R1 = P(-r, 0, h),
      R2 = P(r, 0, h);
    return tris([...A, ...R1, ...B, ...B, ...R1, ...R2, ...D, ...C, ...R2, ...D, ...R2, ...R1, ...A, ...D, ...R1, ...B, ...R2, ...C]);
  }
  // 入母屋の屋根：下は寄棟、上に切妻を載せる。e は軒の出
  function irimoya(g, w, d, h, e, m, y) {
    g.add(mesh(hipGeo(w + 2 * e, d + 2 * e, h * 0.62), m, 0, y));
    const gl = gable(Math.max(w * 0.45, w + 2 * e - d * 0.75), (d + 2 * e) * 0.5, h * 0.69, m);
    gl.position.y = y + h * 0.31;
    g.add(gl);
  }
  // 石垣・基壇：上が w×d、下が b だけ広い四角錐台
  function frustum(w, d, h, b, m) {
    const t = [w / 2, d / 2],
      u = [w / 2 + b, d / 2 + b],
      c = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ],
      v = [];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = c[i],
        [bx, bz] = c[(i + 1) % 4];
      const p0 = [ax * u[0], 0, az * u[1]],
        p1 = [bx * u[0], 0, bz * u[1]],
        p2 = [bx * t[0], h, bz * t[1]],
        p3 = [ax * t[0], h, az * t[1]];
      v.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    }
    v.push(-t[0], h, -t[1], t[0], h, t[1], t[0], h, -t[1], -t[0], h, -t[1], -t[0], h, t[1], t[0], h, t[1]);
    return new THREE.Mesh(tris(v), m);
  }
  // 四角い宝形の屋根（塔の各重）：一辺 s、高さ h
  const pyramid = (s, h, m, y) => mesh(new THREE.ConeGeometry(s / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0), m, 0, y);

  // ---- 建物の種類 ----
  // 堂：基壇・縁・柱の並ぶ壁・正面の格子戸・入母屋の屋根
  function hall(w, d, o) {
    const g = new THREE.Group(),
      h = o.h,
      base = o.base ?? 0.8;
    g.add(box(w + 2.4, base, d + 2.4, stone));
    g.add(box(w + 1.6, 0.35, d + 1.6, wood, 0, base)); // 縁
    g.add(box(w, h, d, o.wall, 0, base + 0.35));
    g.add(box(w * 0.7, h * 0.72, 0.12, lattice, 0, base + 0.35, d / 2 + 0.06)); // 正面の格子戸
    if (o.post)
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) g.add(box(0.45, h, 0.45, o.post, (sx * (w + 0.2)) / 2, base + 0.35, (sz * (d + 0.2)) / 2));
    if (o.band) g.add(box(w + 0.1, 0.35, d + 0.1, o.band, 0, base + 0.35 + h - 0.6)); // 軒下の飾りの帯
    irimoya(g, w, d, o.roofH, o.eave, o.roof, base + 0.35 + h);
    return g;
  }
  // 三重塔：各重の軸部と、四方に張り出す屋根、てっぺんの相輪
  function pagoda(s) {
    const g = new THREE.Group();
    g.add(box(s + 2, 0.9, s + 2, stone));
    let y = 0.9;
    for (let i = 0; i < 3; i++) {
      const k = 1 - i * 0.12,
        bw = s * k,
        th = i ? 2.6 : 3.2;
      g.add(box(bw, th, bw, shu, 0, y));
      g.add(box(bw * 0.55, th * 0.7, 0.1, plaster, 0, y + 0.3, bw / 2 + 0.05));
      y += th;
      g.add(pyramid(bw + 3.6, 1.3, tile, y - 0.15));
      y += 0.55;
    }
    g.add(pyramid(2.2, 1.6, tile, y));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 6, 6).translate(0, 3, 0), gold, 0, y + 1.2));
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 8), gold, 0, y + 2.4 + i * 0.5));
    return g;
  }
  // 拝所：柱だけの開いた小さな堂
  function pavilion(w, d) {
    const g = new THREE.Group();
    g.add(box(w + 1.4, 0.8, d + 1.4, stone));
    g.add(box(w, 0.3, d, wood, 0, 0.8));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.4, 3, 0.4, shu, (sx * w) / 2 - sx * 0.3, 1.1, (sz * d) / 2 - sz * 0.3));
    irimoya(g, w, d, 2.4, 1, tile, 4.1);
    return g;
  }
  // 鳥居（湖の中）：笠木の反った明神鳥居を簡単に
  function torii(H, Wd) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, H + 1.5, 10).translate(0, (H + 1.5) / 2 - 1.5, 0), shu, (s * Wd) / 2));
      g.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.8, 10), lacq, (s * Wd) / 2, -0.2));
    }
    g.add(box(Wd + 1.6, 0.42, 0.35, shu, 0, H - 1.8));
    g.add(box(Wd + 2.6, 0.38, 0.62, shu, 0, H - 0.2));
    g.add(box(Wd + 3.2, 0.4, 0.7, lacq, 0, H + 0.18));
    return g;
  }
  // 題目塔：細長い石の塔と台座
  function tower() {
    const g = new THREE.Group();
    g.add(box(4.2, 0.8, 4.2, stone));
    g.add(box(2.8, 1.2, 2.8, rock, 0, 0.8));
    g.add(mesh(new THREE.CylinderGeometry(0.75, 1.0, 8.5, 4, 1).rotateY(Math.PI / 4).translate(0, 4.25, 0), rock, 0, 2));
    g.add(pyramid(1.6, 1.1, rock, 10.5));
    return g;
  }
  // 天守・櫓：石垣の上に、白壁と黒い腰板の各重。屋根は各重の寄棟に千鳥破風、最上重は入母屋と鯱
  function keep(w, d, tiers, base, o = {}) {
    const g = new THREE.Group(),
      wallM = o.wall || castleWall,
      roofM = o.roof || castleTile;
    g.add(frustum(w + 1, d + 1, base, base * 0.28, o.stone || castleStone));
    let y = base,
      tw = w,
      td = d;
    tiers.forEach((th, i) => {
      g.add(box(tw, th, td, wallM, 0, y));
      g.add(box(tw + 0.06, Math.min(1.1, th * 0.28), td + 0.06, wood, 0, y)); // 腰板
      for (const sz of [-1, 1]) g.add(box(tw * 0.5, 0.7, 0.08, lattice, 0, y + th * 0.5, (sz * td) / 2 + sz * 0.05)); // 窓の列
      y += th;
      const last = i === tiers.length - 1,
        e = last ? 1.3 : 1.6;
      if (last) {
        irimoya(g, tw, td, 3.2, e, roofM, y);
        for (const sx of [-1, 1]) g.add(box(0.5, 1, 0.4, lacq, (sx * Math.max(tw * 0.45, tw + 2 * e - td * 0.75)) / 2, y + 3.1)); // 鯱
      } else {
        g.add(mesh(hipGeo(tw + 2 * e, td + 2 * e, 1.7), roofM, 0, y));
        // 千鳥破風：正面と背面の屋根の上に三角の破風
        for (const sz of [-1, 1]) {
          const p = gable(1.8, tw * 0.34, 1.5, roofM);
          p.rotation.y = Math.PI / 2;
          p.position.set(0, y + 0.3, (sz * (td / 2 + e * 0.4)));
          g.add(p);
        }
        tw *= 0.74;
        td *= 0.74;
        y += 1.1;
      }
    });
    return g;
  }
  // 天秤櫓：長い一重の櫓と、両端の二重の櫓
  function tenbin(w, d) {
    const g = new THREE.Group();
    g.add(frustum(w + 1, d + 1, 4, 1.2, castleStone));
    g.add(box(w, 3.4, d, castleWall, 0, 4));
    g.add(box(w + 0.06, 1, d + 0.06, wood, 0, 4));
    g.add(mesh(hipGeo(w + 2.6, d + 2.6, 2), castleTile, 0, 7.4));
    for (const sx of [-1, 1]) {
      const k = keep(8, 7, [3.4, 2.8], 0.01);
      k.position.set((sx * (w - 8)) / 2, 4, 0);
      g.add(k);
    }
    return g;
  }

  // ---- 現代の建物と、集落の門 ----
  const thatch = L(0x8a7458, { side: THREE.DoubleSide }); // 茅葺
  // 菅浦の四足門：四本の脚の上に、茅葺の屋根をのせた集落の入口の門
  function gate(w, d) {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) {
      g.add(box(0.5, 4.2, 0.5, wood, (sx * w) / 2 * 0.62, 0, 0)); // 本柱
      for (const sz of [-1, 1]) g.add(box(0.35, 3.6, 0.35, wood, (sx * w) / 2 * 0.62, 0, (sz * d) / 2 * 0.7)); // 控柱
    }
    g.add(box(w * 0.8, 0.45, 0.5, wood, 0, 3.8, 0)); // 冠木
    g.add(mesh(hipGeo(w + 1.6, d + 1.8, 2.6), thatch, 0, 4.1));
    g.add(box(w * 0.5, 0.5, 0.7, thatch, 0, 6.5, 0)); // 棟
    return g;
  }

  // 旧・琵琶湖文化館：湖の中の台に建つ、お城の形の博物館。長い棟の先に、八角の館。天守の屋根の上には、大きなトンボ（秋津洲の印）。
  // 今は閉じているので、夜も灯らない。x は長い棟の向き（天守が +x）、岸は +z
  function bunkakan() {
    const g = new THREE.Group(),
      k = 0.75, // 実物の 3/4
      white = L(0xe0dccf, { emissive: 0x3a3833 }),
      roofM = L(0xa88a7d, { emissive: 0x1a1412, map: G.roofTex || null, side: THREE.DoubleSide }), // 色の褪せた赤い屋根
      top = L(0x8b8681, { emissive: 0x161514, map: G.roofTex || null, side: THREE.DoubleSide }),
      deck = L(0xa6a49c, { emissive: 0x1c1c1a, side: THREE.DoubleSide }),
      pane = L(0x46545e),
      bronze = L(0x4d6058, { side: THREE.DoubleSide }),
      X = 22,
      Z = -5.6, // 天守の中心（実寸m）
      oct = (r0, r1, h, m, y) => g.add(mesh(new THREE.CylinderGeometry(r1, r0, h, 8, 1).rotateY(Math.PI / 8).translate(0, h / 2, 0), m, -26, y)),
      // 壁と、窓の帯：n 本の柱で割った窓
      wall = (w, h, d, x, y, z, rows, n, nd = n) => {
        g.add(box(w, h, d, white, x, y, z));
        for (const v of rows) {
          for (const s of [-1, 1]) {
            for (let i = 0; i < n; i++) g.add(box((w / n) * 0.62, 1.35, 0.1, pane, x + ((i + 0.5) / n - 0.5) * w, y + v, z + s * (d / 2 + 0.02)));
            for (let i = 0; i < nd; i++) g.add(box(0.1, 1.35, (d / nd) * 0.62, pane, x + s * (w / 2 + 0.02), y + v, z + ((i + 0.5) / nd - 0.5) * d));
          }
        }
      },
      eaves = (w, d, h, m, x, y, z) => g.add(mesh(hipGeo(w, d, h), m, x, y, z), box(w - 0.3, 0.25, d - 0.3, white, x, y - 0.24, z));
    // 湖の中の台：八角と天守の台、間の廊下の台。水の下まで
    oct(12.6, 12.2, 4.4, deck, -3);
    g.add(box(30, 4.2, 13, deck, -4, -3, 0), box(27, 4.4, 27, deck, X, -3, Z));
    // 岸へ渡る橋
    g.add(box(4.2, 0.5, 17, deck, 16, 0.9, 15), box(0.18, 0.9, 17, white, 14, 1.4, 15), box(0.18, 0.9, 17, white, 18, 1.4, 15));
    // 八角の館
    oct(9.6, 9.6, 6.6, white, 1.4);
    oct(9.68, 9.68, 1.3, pane, 5.1);
    oct(9.7, 9.7, 0.9, deck, 1.4);
    oct(11.4, 0.2, 3.6, roofM, 8);
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.25, 2, 8), bronze, -26, 12.3));
    // 長い棟
    wall(28, 6.4, 10, -4, 1.4, 0, [1.6, 4.2], 8, 3);
    {
      const r = gable(29, 12.4, 2.6, roofM);
      r.position.set(-4, 7.8, 0);
      g.add(r);
    }
    // 天守：三つの階の胴、裳階、二重目、欄干をめぐらせた望楼
    wall(20, 9.6, 20, X, 1.4, Z, [1.5, 4.6, 7.4], 6);
    eaves(24.4, 24.4, 2.9, roofM, X, 11, Z);
    wall(13.6, 4.6, 13.6, X, 12.2, Z, [2.3], 5);
    eaves(17, 17, 2.2, top, X, 16.8, Z);
    wall(9.4, 3.9, 9.4, X, 18, Z, [1.5], 3);
    g.add(box(11.6, 0.25, 11.6, deck, X, 18.2, Z));
    for (const s of [-1, 1]) for (const y of [18.75, 19.2]) g.add(box(11.4, 0.12, 0.12, lacq, X, y, Z + s * 5.6), box(0.12, 0.12, 11.4, lacq, X + s * 5.6, y, Z));
    {
      const q = new THREE.Group();
      irimoya(q, 9.4, 9.4, 4.4, 1.9, top, 21.9);
      // トンボ：胴と、4枚の羽
      const T = new THREE.Group();
      T.add(mesh(new THREE.CylinderGeometry(0.12, 0.22, 3.6, 8).rotateX(Math.PI / 2), bronze, 0, 0, 0.6), mesh(new THREE.SphereGeometry(0.36, 10, 8), bronze, 0, 0.05, -1.4), mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 6), bronze, 0, -0.8, -0.4));
      for (const s of [-1, 1])
        for (const [v, a] of [[-0.75, 0.16], [0, -0.14]]) {
          const f = mesh(new THREE.CircleGeometry(1, 14).scale(1.55, 0.36, 1).translate(1.6, 0, 0).rotateX(-Math.PI / 2), bronze, 0, 0.12, v);
          f.rotation.set(0, s > 0 ? a : Math.PI - a, 0.1);
          T.add(f);
        }
      T.position.set(0, 28, 0);
      T.rotation.y = -0.6;
      q.add(T);
      q.position.set(X, 0, Z);
      g.add(q);
    }
    g.scale.setScalar(k);
    const o = new THREE.Group();
    o.add(g);
    return o;
  }
  function build(p) {
    switch (p.k) {
      case "hondo":
        return hall(p.w, p.d, { h: 5.2, wall: plaster, post: shu, band: shu, roof: tile, roofH: 5.6, eave: 2.2 });
      case "pagoda":
        return pagoda(p.w);
      case "kannon":
        return hall(p.w, p.d, { h: 4.4, wall: wood, roof: bark, roofH: 4.4, eave: 1.8 });
      case "honden":
        return hall(p.w, p.d, { h: 4, wall: lacq, post: lacq, band: gold, roof: bark, roofH: 4.2, eave: 1.6, base: 1.2 });
      case "haisho":
        return pavilion(p.w, p.d);
      case "temple":
        return hall(p.w, p.d, { h: 3.2, wall: wood, post: wood, roof: tile, roofH: 3.4, eave: 1.3, base: 0.6 });
      case "kuri":
        return hall(p.w, p.d, { h: 3, wall: plaster, roof: tile, roofH: 3, eave: 1, base: 0.5 });
      case "daimoku":
        return tower();
      case "tenshu": {
        const g = keep(p.w, p.d, [4.6, 4.2, 3.8], 6.5);
        const wing = keep(10, 5.5, [3.4], 4.4); // 附櫓と多聞櫓（天守の脇に低く続く）
        wing.position.set(p.w / 2 + 4.5, 0, p.d * 0.15);
        g.add(wing);
        return g;
      }
      case "taikomon":
        return keep(p.w, p.d, [3.4, 3], 4.5);
      case "tenbin":
        return tenbin(p.w, p.d);
      case "sanju":
        return keep(p.w, p.d, [3.4, 3, 2.6], 5);
      case "nagahama": // 長浜城：低い石垣の上に、三重の天守と最上階の望楼（昭和の再建。夜は灯らない）
        return keep(p.w, p.d, [4.2, 3.7, 3.2, 2.7], 3.5, { wall: plaster, roof: tile, stone });
      case "chomeiji": // 長命寺の本堂：檜皮葺の大きな屋根
        return hall(p.w, p.d, { h: 5, wall: wood, post: wood, roof: bark, roofH: 6.4, eave: 2.6, base: 1.4 });
      case "belfry": {
        // 鐘楼：柱の上の屋根と、吊られた梵鐘
        const g = pavilion(p.w, p.d);
        g.add(mesh(new THREE.CylinderGeometry(0.9, 1.15, 2, 12), lacq, 0, 2.6));
        return g;
      }
      case "gate":
        return gate(p.w, p.d);
      case "bunkakan":
        return bunkakan();
    }
    return G.modern.build(p); // 今の建物（40a-modern.js）
  }

  // 石垣の上に建つもの。ほか（今の建物）の土台はコンクリート
  const OLD = new Set(["tenshu", "taikomon", "tenbin", "sanju", "nagahama", "chomeiji", "pagoda", "belfry", "gate"]),
    concrete = L(0xa3a19a, { side: THREE.DoubleSide });
  const root = new THREE.Group();
  scene.add(root);
  const gnd = (m, x, y, wet) => (wet ? 0 : m.isle ? isleH(x, y) ?? 0 : landY(x, y));
  for (const m of MEISHO) {
    const site = new THREE.Group();
    site.userData.c = [m.ax * S, m.ay * S]; // 名所の中心（遠いときは描かない）
    root.add(site);
    for (const p of m.parts) {
      const a = (p.a * Math.PI) / 180,
        ux = Math.cos(a),
        uy = Math.sin(a),
        hw = p.w / 2 / S,
        hd = p.d / 2 / S;
      // 足元の高さ：中心といちばん高い隅の中ほどに据え（山側は斜面に少し埋まる）、いちばん低い隅まで石垣を下ろす（斜面に建つため）
      const hs = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => gnd(m, p.x + ux * hw * i - uy * hd * j, p.y + uy * hw * i + ux * hd * j, p.wet)),
        top = (hs[0] + Math.max(...hs)) / 2,
        low = Math.min(...hs);
      const g = build(p);
      if (top - low > 0.3 && !p.fp && !p.deep && p.k !== "bhall") {
        // deep：壁が地面の下まで届いている建物は、石垣が要らない
        const H = top - low + 1,
          f = frustum(p.w + 2.4, p.d + 2.4, H, Math.min(3, H * 0.18), m.isle ? stone : OLD.has(p.k) ? castleStone : concrete);
        f.position.y = -H;
        g.add(f);
      }
      g.position.set(p.x * S, p.fp ? hs[0] : top, p.y * S);
      g.quaternion.setFromAxisAngle(UP, -a);
      site.add(g);
      placeLog(m.name + "の建物", p.wet ? "water" : "land", [[p.x, p.y]]);
      if (p.wet) for (const u of [-0.35, 0, 0.35]) HIT_PTS.push([p.x + (ux * u * p.w) / S, p.y + (uy * u * p.w) / S]);
    }
    // 竹生島：竜神拝所の下の湖に鳥居（かわらけ投げの鳥居）。拝所からいちばん近い岸へ出て、少し沖に立てる
    if (m.name === "竹生島") {
      const p = m.parts.find((q) => q.k === "haisho");
      let best = null;
      for (let t = 0; t < Math.PI * 2; t += 0.05)
        for (let r = 5; r < 600; r += 5)
          if (isleH(p.x + Math.cos(t) * r, p.y + Math.sin(t) * r) === null) {
            if (!best || r < best[1]) best = [t, r];
            break;
          }
      if (best) {
        const [t, r] = best,
          x = p.x + Math.cos(t) * (r + 9 / S),
          y = p.y + Math.sin(t) * (r + 9 / S),
          g = torii(6.5, 4.6);
        g.position.set(x * S, 0, y * S);
        g.quaternion.setFromAxisAngle(UP, -(t - Math.PI / 2));
        site.add(g);
        placeLog("竹生島の鳥居", "water", [[x, y]]);
      }
    }
    site.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true;
    });
    mergeStatic(site); // 材質ごとに束ねて描画の回数を減らす
    site.userData.near = [];
    site.traverse((o) => o.userData.near && site.userData.near.push(o));
  }
  const NIGHT = new THREE.Color(0xffe6c4);
  return {
    root,
    // 夜の彦根城：白壁と石垣が灯りに浮かぶ
    update(day) {
      // 作品の中で1800（実寸で約7km）より遠い名所は描かない（霞に溶けて見えず、描画の回数だけが増えるため）
      const cp = camera.position;
      for (const g of root.children) {
        const d = Math.hypot(g.userData.c[0] - cp.x, g.userData.c[1] - cp.z);
        g.visible = d < 1800;
        for (const o of g.userData.near) o.visible = d < 700; // 商業施設の駐車場と車（作品の中で700、実寸で約3kmより遠いと見分けられない）
      }
      const k = Math.min(1, Math.max(0, (0.2 - day) / 0.12));
      castleWall.emissive.copy(NIGHT).multiplyScalar(0.55 * k);
      castleStone.emissive.copy(NIGHT).multiplyScalar(0.12 * k);
      castleTile.emissive.copy(NIGHT).multiplyScalar(0.06 * k);
      G.modern.night(k);
    },
  };
})();
onFrame(120, (f) => G.meisho.update(f.day)); // 毎フレームの更新（名所の夜の灯り。順番は 00-head.js の onFrame）
