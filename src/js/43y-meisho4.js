/* ---------- 湖の名所 その4（2026年12月）：伊崎の棹・新旭の風車 ----------
   ・伊崎の棹（近江八幡）：湖へ突き出した岩の岬に、柱で支えられた小さなお堂。その足もとから、長い角材が一本、水の上へ伸びる。
     夏の行（棹飛び）の場所。人の姿は出さず、いつも誰もいない棹だけを置く。夕方、格子の奥にほのかな灯り
   ・新旭の風車（高島）：水辺の公園に残る、オランダ風の風車。風のある日はゆっくり回り、凪ぐと止まる
   位置は 03b-meisho-sites.js（IZAKI・FUSHA）。家と木は meisho2Clear でどける。入切は LOOK.show.izaki・fusha */
// ---------- 伊崎の棹
if (LOOK.show.izaki)
  noRnd(() => {
    const R = rndFor("izaki"),
      [hx, hy] = IZAKI;
    // 岬の先（お堂から北へ、水に出る所）
    let tip = hy;
    while (tip > hy - 400 && !inLake(hx, tip)) tip -= 2;
    const L = (c) => new THREE.MeshLambertMaterial({ color: c }),
      wood = L(0x6d5743),
      old = L(0x8d7c66), // 棹：雨ざらしの角材
      wall = L(0xd8d1c2),
      tile = L(0x5b6268),
      grp = new THREE.Group();
    grp.position.set(hx * S, 0, hy * S);
    const box = (w, h, d, m, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      grp.add(o);
      return o;
    };
    const g0 = landY(hx, hy),
      F = Math.max(5.4, g0 + 2.6), // 床の高さ
      T = (tip - hy) * S; // 岬の先（お堂から見た z。北が負）
    // 岬の先から、お堂の足もとまで積み重なる岩
    const NR = 46,
      rocks = new THREE.InstancedMesh(stoneGeo(1), stoneMat(), NR),
      D = new THREE.Object3D(),
      c = new THREE.Color();
    for (let i = 0; i < NR; i++) {
      const u = i / (NR - 1), // 0 が岬の先、1 がお堂の下
        z = T - 1.8 + u * (3.5 - T),
        side = (R() * 2 - 1) * (3.2 + 3 * u),
        r = 1.1 + R() * 1.3 + 0.5 * u,
        x = hx + side / S,
        y = hy + z / S;
      D.position.set(side, (inLake(x, y) ? -0.5 : landY(x, y)) + r * 0.2 + Math.max(0, 1 - Math.abs(side) / 5) * (0.7 + 1.5 * u), z);
      D.rotation.set(R() * 0.6, R() * 6.28, R() * 0.6);
      D.scale.set(r * (1 + R() * 0.5), r * (0.75 + R() * 0.45), r * (1 + R() * 0.4));
      D.updateMatrix();
      rocks.setMatrixAt(i, D.matrix);
      rocks.setColorAt(i, stoneTone(c, R()));
    }
    grp.add(rocks);
    // お堂：柱・縁側と欄干・白壁と格子・宝形の瓦屋根
    const W = 6.4,
      V = 9;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) box(0.26, F + 1.5, 0.26, wood, i * (V / 2 - 0.5), F - (F + 1.5) / 2, j * (V / 2 - 0.5));
    box(V, 0.26, V, wood, 0, F, 0);
    for (const s of [-1, 1]) {
      for (const h of [0.45, 0.95]) box(V, 0.09, 0.09, wood, 0, F + h, s * (V / 2 - 0.1)), box(0.09, 0.09, V, wood, s * (V / 2 - 0.1), F + h, 0);
      for (let k = -4; k <= 4; k++) box(0.1, 1, 0.1, wood, k * 1.1, F + 0.5, s * (V / 2 - 0.1)), box(0.1, 1, 0.1, wood, s * (V / 2 - 0.1), F + 0.5, k * 1.1);
    }
    box(W - 0.2, 3, W - 0.2, wall, 0, F + 1.6, 0);
    for (const s of [-1, 1])
      for (let k = -2; k <= 2; k++) box(0.2, 3.1, 0.2, wood, (k * W) / 4, F + 1.6, (s * W) / 2), box(0.2, 3.1, 0.2, wood, (s * W) / 2, F + 1.6, (k * W) / 4);
    for (const y of [0.35, 2.95]) box(W + 0.2, 0.22, W + 0.2, wood, 0, F + y, 0);
    // 湖の側の格子戸。夕方、奥にほのかな灯り
    const lit = L(0x8a7a62);
    lit.userData.live = true;
    lit.emissive.setHex(0xffc27a);
    lit.emissiveIntensity = 0;
    for (const s of [-1, 1]) box((W / 4) * 1.9, 2.2, 0.06, lit, 0, F + 1.65, s * (W / 2 + 0.01));
    for (let k = -7; k <= 7; k++) for (const s of [-1, 1]) box(0.05, 2.2, 0.05, wood, k * 0.21, F + 1.65, s * (W / 2 + 0.06));
    {
      // 宝形屋根：軒の隅がわずかに反る
      const N = 6,
        E = W / 2 + 1.9,
        H = 3.3,
        P = [],
        I = [];
      const at = (s, u) => [s * E * (1 - u), H * (0.62 * u + 0.38 * u * u) + 0.45 * s ** 4 * (1 - u) ** 2, E * (1 - u)];
      for (let q = 0; q < 4; q++)
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const n = P.length / 3;
            for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
              const [x, y, z] = at(((i + a) / N) * 2 - 1, (j + b) / N),
                c = [1, 0, -1, 0][q],
                s = [0, 1, 0, -1][q];
              P.push(x * c + z * s, F + 3.05 + y, z * c - x * s);
            }
            I.push(n, n + 1, n + 2, n, n + 2, n + 3);
          }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      grp.add(new THREE.Mesh(g, tile));
      box(E * 2 - 0.5, 0.14, E * 2 - 0.5, wood, 0, F + 3.1, 0);
      box(0.9, 0.5, 0.9, tile, 0, F + 3.05 + H, 0);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), tile);
      f.position.set(0, F + 3.6 + H, 0);
      f.scale.y = 1.35;
      grp.add(f);
    }
    // 棹：岩の上から、水の上へ。根もとは床下の岩に挟み、先へ少し細く、わずかに上を向く
    const z1 = T - 9.5,
      z0 = z1 + 14.5,
      sao = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 14.5, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), old);
    sao.position.set(0.4, 0, (z0 + z1) / 2);
    sao.rotation.x = 0.03;
    sao.position.y = Math.max(4.6, F - 1.1);
    grp.add(sao);
    for (const [z, h] of [[z0 - 0.8, 0.5], [z0 - 3.4, 0.5]]) box(1.5, 0.3, 0.3, wood, 0.4, sao.position.y + h, z), box(0.22, sao.position.y + 1, 0.22, wood, -0.25, sao.position.y / 2, z), box(0.22, sao.position.y + 1, 0.22, wood, 1.05, sao.position.y / 2, z);
    mergeStatic(grp);
    grp.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
    scene.add(grp);
    placeLog("伊崎の棹飛び堂", "land", [[hx, hy]]);
    // お堂を囲む岬の木（湖の側は空けておく）
    const tree = { broad: [], pine: [] };
    for (let i = 0; i < 90 && tree.broad.length < 12; i++) {
      const a = R() * Math.PI,
        d = 28 + R() * 34,
        x = hx + Math.cos(a) * d,
        y = hy + Math.sin(a) * d * 1.2 - 8;
      if (inLake(x, y) || distShore(x, y, 40) < 5) continue;
      (tree.pine.length < 3 && R() < 0.4 ? tree.pine : tree.broad).push([x, y, landY(x, y) - 0.2, 0.6 + R() * 0.3, R()]);
    }
    cardForest("broad", tree.broad, 10, 9, QUALITY.nearTrees[0], QUALITY.nearTrees[1] * 1.6, false);
    cardForest("pine", tree.pine, 10, 8, QUALITY.nearTrees[0], QUALITY.nearTrees[1] * 1.6, false);
    onFrame(134, (f) => {
      const d = Math.hypot(hx * S - camera.position.x, hy * S - camera.position.z),
        h = f.c.phase * 24;
      grp.visible = d < 1300;
      lit.emissiveIntensity = 0.55 * Math.min(1, Math.max(0, (0.16 - f.day) / 0.14)) * (h > 12 ? 1 - Math.min(1, Math.max(0, (h - 20) / 1.5)) : 0.4 * Math.max(0, 1 - Math.abs(h - 5.5)));
    });
  });
// ---------- 新旭の風車
if (LOOK.show.fusha)
  noRnd(() => {
    const L = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }),
      brick = L(0xa07a66),
      shingle = L(0x857866),
      white = L(0xe2ddd0),
      wood = L(0x6a5a49),
      sailM = L(0xe9e4d6, { side: THREE.DoubleSide }),
      grp = new THREE.Group(),
      rotors = [];
    // 八角の塔：下は煉瓦、上は木の板葺き。くびれのある裾すぼまり
    const ring = (r0, r1, h, y, m) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8, 1).translate(0, h / 2, 0), m);
      o.position.y = y;
      return o;
    };
    FUSHA.forEach(([x, y, k], n) => {
      const g = new THREE.Group(),
        box = (w, h, d, m, px, py, pz, to = g) => {
          const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
          o.position.set(px, py, pz);
          to.add(o);
          return o;
        };
      g.position.set(x * S, landY(x, y) - 0.3, y * S);
      g.scale.setScalar(k);
      g.rotation.y = n ? 0.5 : 0.18; // 羽根の面（+x）は湖の方へ
      g.add(ring(4.9, 4.4, 5.6, -1, n ? white : brick), ring(6, 6, 0.22, 4.7, wood), ring(4.1, 3.1, 5.4, 4.7, shingle), ring(3.1, 2.6, 3.6, 10.1, shingle));
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        box(0.12, 1.05, 0.12, wood, Math.cos(a) * 5.8, 5.4, Math.sin(a) * 5.8); // まわり縁の手すり
      }
      const rail = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.06, 4, 24).rotateX(Math.PI / 2), wood);
      rail.position.y = 5.95;
      g.add(rail);
      for (const a of [0.4, 1.7, 3.3, 4.9]) {
        const o = box(1, 1.5, 0.16, white, Math.cos(a) * 3.55, 7.6, -Math.sin(a) * 3.55);
        o.rotation.y = a + Math.PI / 2;
      }
      // 頭：前後に長い、舟を伏せた形の帽子
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, 1.5708), shingle);
      cap.scale.set(3.5, 2.7, 2.75);
      cap.position.y = 13.7;
      g.add(cap);
      box(1.6, 0.5, 0.5, wood, 3.6, 14.7, 0);
      // 羽根：格子の桟に、細い布
      const r = new THREE.Group();
      r.position.set(4.3, 14.7, 0);
      r.rotation.order = "ZYX"; // 傾けた軸のまわりに回す
      r.rotation.z = 0.1; // 軸は少し上を向く
      for (let q = 0; q < 4; q++) {
        const w = new THREE.Group();
        w.rotation.x = (q * Math.PI) / 2;
        box(0.24, 9.6, 0.24, wood, 0, 4.8, 0, w);
        for (let i = 0; i < 11; i++) box(0.08, 0.09, 1.75, wood, 0, 1.9 + i * 0.75, 0.78, w);
        for (const z of [0.85, 1.62]) box(0.08, 7.6, 0.08, wood, 0, 5.65, z, w);
        const c = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 7.4).rotateY(Math.PI / 2), sailM);
        c.position.set(0.05, 5.65, 0.46);
        w.add(c);
        r.add(w);
      }
      mergeStatic(r);
      rotors.push(r);
      const hold = new THREE.Group(); // 塔は束ね、羽根は回すので別に
      hold.position.copy(g.position);
      hold.scale.copy(g.scale);
      hold.rotation.copy(g.rotation);
      hold.add(r);
      grp.add(g, hold);
    });
    const spin = grp.children.filter((_, i) => i % 2);
    spin.forEach((h) => grp.remove(h));
    mergeStatic(grp);
    grp.add(...spin);
    grp.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
    scene.add(grp);
    placeLog("新旭の風車", "land", FUSHA);
    let v = 0;
    onFrame(134, (f) => {
      const d = Math.hypot(FUSHA[0][0] * S - camera.position.x, FUSHA[0][1] * S - camera.position.z);
      grp.visible = d < 1500;
      // 風が立つとゆっくり回り始め、凪ぐと、しばらく惰性で回ってから止まる
      v += (Math.min(0.75, Math.max(0, f.W.s - 1.2) * 0.12) - v) * Math.min(1, f.dt * 0.15);
      if (grp.visible && v > 0.002) rotors.forEach((r, i) => ((r.rotation.x += v * f.dt * (i ? 1.35 : 1)), (r.matrixWorldNeedsUpdate = true)));
    });
  });
