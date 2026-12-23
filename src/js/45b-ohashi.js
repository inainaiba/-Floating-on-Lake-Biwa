/* ---------- 琵琶湖大橋（2026年11月）：北湖と南湖の境。位置は地理院のデータ（data/lake.json の bridges）
   ・作品では横の距離を1/4に縮め（01-settings.js の S）、建物は実物大で描くので、橋の長さ（約1.4km）は約350mになるが、高さは実物のまま。
     西寄りがいちばん高く（桁の下 TOP）、そこから両岸の奥へ、同じ傾きでゆるやかに下る。岸で急に落とさず、陸の上もしばらくは
     高架（橋脚）で渡り、地面に近づいてから草の盛り土に乗る
   ・船の道の上では、操作する建物・水上建築・遊覧船がくぐれる高さにする。橋脚は、船の道や水上建築の漂う道が
     橋をまたぐ所を避けて立てる。操作する建物は橋脚に当たる（48-frame-move.js が G.piers を見る）
   ・夜は橋の灯りと、行き交う車の灯り（白い前照灯・赤い尾灯）が点になって流れる。人の姿は出さない */
// 近江大橋（2026年12月）：南湖の南、大津（膳所）と草津（矢橋）を結ぶ低い橋。同じ作りで、桁の下を低めに、高い所を中ほどに長く
// opt：nm 地理院の線の名前・TOP 高い所の桁の下・FLAT 高い所の始まりと終わり（湖の上の区間の割合）・WIDTH 幅・NC 車の灯りの数・label 確認用の名前
function buildBridge(opt) {
  const segs = LAKE.bridges.filter((b) => b.name.includes(opt.nm)).map((b) => b.pts);
  if (segs.length) {
    // 橋の中心線：線の端のうち、いちばん西といちばん東を結ぶ（上り・下りの2本の真ん中）
    const ends = segs.flatMap((p) => [p[0], p[p.length - 1]]).sort((a, b) => a[0] - b[0]),
      mid = (k) => [(ends[k][0] + ends[k + (k ? -1 : 1)][0]) / 2, (ends[k][1] + ends[k + (k ? -1 : 1)][1]) / 2],
      A = mid(0), // 西のたもと（堅田）
      Bq = mid(ends.length - 1), // 東のたもと（守山）
      LEN = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]),
      dx = (Bq[0] - A[0]) / LEN,
      dy = (Bq[1] - A[1]) / LEN,
      px = -dy,
      py = dx;
    const TOP = opt.TOP, // 高い所の桁の下（水面から。実物大。琵琶湖大橋の実物は約26m）
      WIDTH = opt.WIDTH, // 上り・下りを合わせた幅
      TH = 1.8, // 桁の厚み
      N = 140;
    // 湖の上にある区間（t：西のたもと 0 〜 東のたもと 1）
    let t0 = 1,
      t1 = 0;
    for (let i = 0; i <= 400; i++) {
      const t = i / 400;
      if (inLake(A[0] + dx * LEN * t, A[1] + dy * LEN * t)) (t0 = Math.min(t0, t)), (t1 = Math.max(t1, t));
    }
    const RAMP = 650 / LEN, // 岸から陸のたもとまで（実寸m。作品の中で約160）。この上には家や木を置かない（03b-meisho-sites.js の ohashiClear）
      p0 = t0 + (t1 - t0) * opt.FLAT[0],
      p1 = t0 + (t1 - t0) * opt.FLAT[1], // 高い所の始まりと終わり
      groundAt = (t) => landY(A[0] + dx * LEN * t, A[1] + dy * LEN * t), // t は 0〜1 の外（線を延ばした陸の上）でもよい
      gA = groundAt(t0 - RAMP) + 0.6,
      gB = groundAt(t1 + RAMP) + 0.6,
      smin = (a, b, k) => {
        // 小さいほうを取り、つなぎ目は丸く
        const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (b - a)) / k));
        return b + (a - b) * h - k * h * (1 - h);
      },
      deckY = (t) => {
        // 桁の上の高さ（作品の y）：両岸の奥のたもとから、まっすぐな坂（約5°）で高い所へ。つなぎ目はなだらかに丸める
        const top = water.position.y + TOP + TH,
          up = (g, a, b) => g + ((top - g) * (t - a)) / (b - a);
        return Math.max(groundAt(t) + 0.5, smin(smin(top, up(gA, t0 - RAMP, p0), 9), up(gB, t1 + RAMP, p1), 9));
      };
    // 地理院の線は岸のすぐ先で終わるので、陸へ延ばして、たもとの坂を陸の上に収める
    const tA = t0 - RAMP,
      tB = t1 + RAMP;
    // 中心線に沿った帯（左右 o0〜o1、上下 y0〜y1 は桁の上からの高さ）を形にする
    //   skirt を渡すと、下の縁は地面の少し下になり、その分だけ左右へ広がる（草の盛り土。skirt は高さ1に対する広がり）
    const ribbon = (o0, o1, y0, y1, ta = tA, tb = tB, skirt = 0, n = N) => {
      const P = [],
        I = [];
      for (let i = 0; i <= n; i++) {
        const t = ta + ((tb - ta) * i) / n,
          cx = A[0] + dx * LEN * t,
          cy = A[1] + dy * LEN * t,
          h = deckY(t),
          lo = skirt ? Math.min(h + y1 - 0.1, groundAt(t) - 0.5) : h + y0,
          w = skirt * (h + y1 - lo);
        for (const [o, y] of [
          [o0, h + y1],
          [o1, h + y1],
          [o1 + w, lo],
          [o0 - w, lo],
        ])
          P.push((cx + (px * o) / S) * S, y, (cy + (py * o) / S) * S);
      }
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          const a = i * 4 + k,
            b = i * 4 + ((k + 1) % 4),
            c = a + 4,
            d = b + 4;
          I.push(a, c, b, b, c, d);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    };
    const grp = new THREE.Group(),
      skin = (color, joint) => solidSkin(new THREE.MeshLambertMaterial({ color }), { joint, axis: [dx, dy] }),
      concrete = skin(0xc4c1b7, 13),
      under = skin(0x8d8b85, 13),
      asphalt = new THREE.MeshLambertMaterial({ color: 0x74736d });
    // 桁：薄い床版が左右に張り出し、その下に2本の太い桁（張り出しの陰で、横から見て細く見える）
    grp.add(new THREE.Mesh(ribbon(-WIDTH / 2, WIDTH / 2, -0.45, 0), concrete));
    grp.add(new THREE.Mesh(ribbon(-WIDTH / 2 + 0.4, WIDTH / 2 - 0.4, 0, 0.04), asphalt));
    for (const s of [-1, 1]) {
      grp.add(new THREE.Mesh(ribbon(s * WIDTH * 0.24 - WIDTH * 0.14, s * WIDTH * 0.24 + WIDTH * 0.14, -TH, -0.45), under));
      grp.add(new THREE.Mesh(ribbon(s * (WIDTH / 2 - 0.13) - 0.13, s * (WIDTH / 2 - 0.13) + 0.13, -0.2, 0.95), concrete)); // 欄干
    }
    grp.add(new THREE.Mesh(ribbon(-0.5, 0.5, 0, 0.45), concrete)); // 上り・下りを分ける中央の縁石
    // 陸の上：桁の下に人の背の倍ほどのすき間があるうちは高架、それより低くなったら草の盛り土に乗る
    const GAP = 3.4,
      foot = (a, b) => {
        // a（岸）から b（たもと）へ。盛り土の始まり
        for (let i = 0; i <= 60; i++) {
          const t = a + ((b - a) * i) / 60;
          if (deckY(t) - TH - groundAt(t) < GAP) return t;
        }
        return b;
      },
      fA = foot(t0, tA),
      fB = foot(t1, tB),
      grass = fitGround(new THREE.MeshLambertMaterial({ color: 0x7d8856 }));
    for (const [ta, tb, f] of [
      [tA, fA, fA],
      [fB, tB, fB],
    ]) {
      grp.add(new THREE.Mesh(ribbon(-WIDTH / 2 + 0.2, WIDTH / 2 - 0.2, 0, -0.3, ta, tb, 1.35, 20), grass));
      // 橋台：盛り土の頭を受けるコンクリートの壁
      const h = deckY(f) - 0.4 - groundAt(f) + 1,
        w = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, WIDTH - 0.6), under);
      w.position.set((A[0] + dx * LEN * f) * S, groundAt(f) - 1 + h / 2, (A[1] + dy * LEN * f) * S);
      w.rotation.y = -Math.atan2(dy, dx);
      grp.add(w);
    }
    // たもとから、いちばん近い陸の道（20-villages-layout.js の streets）まで、地面に沿った取り付けの道
    {
      const roadP = [];
      for (const t of [tA, tB]) {
        const ex = A[0] + dx * LEN * t,
          ey = A[1] + dy * LEN * t;
        let best = null,
          bd = 900;
        for (const st of streets)
          for (const q of st.p) {
            const d = Math.hypot(q[0] - ex, q[1] - ey);
            if (d < bd) (bd = d), (best = q);
          }
        if (!best || bd < 15) continue;
        const L = bd,
          ux = (best[0] - ex) / L,
          uy = (best[1] - ey) / L,
          hw = ((WIDTH / 2) * 0.8) / S, // 道の半分の幅（実寸m）
          n = Math.max(1, Math.ceil(L / 30));
        for (let k = 0; k < n; k++) {
          const a = k / n,
            b = (k + 1) / n,
            P1 = [ex + ux * L * a, ey + uy * L * a],
            P2 = [ex + ux * L * b, ey + uy * L * b];
          if (inLake(...P1) || inLake(...P2)) continue;
          const q = [
            [P1[0] - uy * hw, P1[1] + ux * hw],
            [P2[0] - uy * hw, P2[1] + ux * hw],
            [P2[0] + uy * hw, P2[1] - ux * hw],
            [P1[0] + uy * hw, P1[1] - ux * hw],
          ];
          for (const j of [0, 1, 2, 0, 2, 3]) roadP.push(q[j][0] * S, landY(q[j][0], q[j][1]) + 0.1, q[j][1] * S);
        }
      }
      if (roadP.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(roadP, 3));
        g.computeVertexNormals();
        grp.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x6f6d66, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })));
      }
    }
    // 橋脚：船の道・水上建築の漂う道が橋をまたぐ所は空ける
    const cross = [];
    const addCross = (pts) => {
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1],
          [bx, by] = pts[i],
          ex = bx - ax,
          ey = by - ay,
          den = ex * dy - ey * dx;
        if (Math.abs(den) < 1e-9) continue;
        const qx = A[0] - ax,
          qy = A[1] - ay,
          u = (qx * dy - qy * dx) / den, // 道の上の位置
          t = (qx * ey - qy * ex) / den / LEN; // 橋の上の位置
        if (u >= 0 && u <= 1 && t >= 0 && t <= 1) cross.push(t);
      }
    };
    for (const r of typeof ROUTES !== "undefined" ? ROUTES : []) addCross(r.pts || []);
    for (const H of Object.values(G.halls || {})) for (const L of H.legs || []) addCross(L.pts);
    const piers = [],
      SP = 210, // 橋脚の間隔（実寸m。作品の中で約52）
      AV = 90 / LEN; // 道から空ける幅（片側、実寸m）
    const pierG = new THREE.CylinderGeometry(1.1, 1.3, 1, 10);
    pierG.translate(0, 0.5, 0);
    // 1組の橋脚：2本の柱と、頭をつなぐ梁
    const pier = (s, bot) => {
      const cx = A[0] + dx * LEN * s,
        cy = A[1] + dy * LEN * s,
        top = deckY(s) - TH;
      for (const o of [-WIDTH * 0.28, WIDTH * 0.28]) {
        const m = new THREE.Mesh(pierG, under);
        m.position.set((cx + (px * o) / S) * S, bot, (cy + (py * o) / S) * S);
        m.scale.y = top - bot;
        grp.add(m);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(WIDTH * 0.75, 1.2, 2.4), under);
      cap.position.set(cx * S, top - 0.6, cy * S);
      cap.rotation.y = -Math.atan2(py, px);
      grp.add(cap);
    };
    for (let s = (t0 * LEN + SP / 2) / LEN; s < t1 - 30 / LEN; s += SP / LEN) {
      if (cross.some((c) => Math.abs(c - s) < AV)) continue;
      const cx = A[0] + dx * LEN * s,
        cy = A[1] + dy * LEN * s;
      if (!inLake(cx, cy)) continue;
      if (reedPts.some(([a, b]) => Math.hypot(a - cx, b - cy) < 30)) continue; // ヨシ原の中には立てない（桁はヨシの上を渡る）
      piers.push([cx, cy]);
      pier(s, water.position.y - 3);
    }
    // 陸の高架の橋脚（道の上は空ける）
    for (const [a, b] of [
      [t0, fA],
      [t1, fB],
    ])
      for (let d = 60; d < Math.abs(b - a) * LEN - 30; d += 130) {
        const s = a + (Math.sign(b - a) * d) / LEN,
          x = A[0] + dx * LEN * s,
          y = A[1] + dy * LEN * s;
        if (inLake(x, y) || inReeds(x, y)) continue;
        pier(s, groundAt(s) - 1.5);
      }
    scene.add(grp);
    mergeStatic(grp);
    HIT_PTS.push(...piers); // 48-frame-move.js：操作する建物は橋脚に当たる（下の G.piers）
    placeLog(opt.label + "の橋脚", "water", piers);

    // 夜の灯り：橋の街灯（両側に一定の間隔）と、行き交う車の灯り
    const lamps = [],
      poleG = new THREE.BoxGeometry(0.14, 7, 0.14).translate(0, 3.5, 0),
      poles = new THREE.InstancedMesh(poleG, new THREE.MeshLambertMaterial({ color: 0x9a9c9a }), 2 * Math.ceil(((tB - tA) * LEN) / 45) + 2),
      PM = new THREE.Matrix4();
    poles.count = 0;
    for (let s = tA + 0.01; s < tB; s += 45 / LEN)
      for (const o of [-WIDTH / 2 + 0.4, WIDTH / 2 - 0.4]) {
        const cx = A[0] + dx * LEN * s,
          cy = A[1] + dy * LEN * s;
        lamps.push((cx + (px * o) / S) * S, deckY(s) + 7, (cy + (py * o) / S) * S);
        poles.setMatrixAt(poles.count++, PM.makeTranslation(lamps.at(-3), lamps.at(-2) - 7, lamps.at(-1)));
      }
    scene.add(poles);
    const NC = opt.NC, // 車の灯りの数（上りと下りの合計）
      cars = Array.from({ length: NC }, (_, i) => ({ dir: i % 2 ? 1 : -1, u: Math.random(), v: 0.75 + Math.random() * 0.5, lane: Math.random() < 0.5 ? 0 : 1 })),
      LP = new Float32Array(lamps),
      CP = new Float32Array(NC * 3),
      CC = new Float32Array(NC * 3);
    const mkPts = (pos, col, size) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const p = new THREE.Points(
        g,
        new THREE.PointsMaterial({ size, map: G.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: true }),
      );
      p.frustumCulled = false;
      scene.add(p);
      return p;
    };
    const LC = new Float32Array(lamps.length);
    for (let i = 0; i < LC.length; i += 3) LC.set([1, 0.82, 0.55], i);
    const lampP = mkPts(LP, LC, 2.2),
      carP = mkPts(CP, CC, 1.3);
    for (let i = 0; i < NC; i++) CC.set(cars[i].dir > 0 ? [1, 0.95, 0.85] : [0.95, 0.18, 0.12], i * 3);
    carP.geometry.attributes.color.needsUpdate = true;
    const span = (tB - tA) * LEN * S;
    onFrame(133, (f) => {
      const night = Math.min(1, Math.max(0, (0.25 - f.day) / 0.15));
      lampP.visible = carP.visible = night > 0.01 && !isFar;
      if (!lampP.visible) return;
      lampP.material.opacity = night * 0.9;
      carP.material.opacity = night * 0.85;
      const late = (() => {
        const h = f.c.phase * 24;
        return h < 5 || h > 23 ? 0.35 : 1; // 夜更けは車が少ない
      })();
      for (let i = 0; i < NC; i++) {
        const c = cars[i];
        c.u = (c.u + (c.dir * f.dt * c.v * 14) / span + 1) % 1; // 約50km/h（作品の縮尺で）
        const t = tA + (tB - tA) * c.u,
          o = c.dir * (WIDTH / 4 + (c.lane ? 2 : -2)),
          cx = A[0] + dx * LEN * t,
          cy = A[1] + dy * LEN * t,
          on = i / NC < late;
        CP.set([(cx + (px * o) / S) * S, on ? deckY(t) + 0.8 : -999, (cy + (py * o) / S) * S], i * 3);
      }
      carP.geometry.attributes.position.needsUpdate = true;
    });
    return {
      grp,
      piers,
      A,
      B: Bq,
      deckY,
      cross, // 確認用：船の道が橋をまたぐ所
      t0,
      t1,
      reedD: (x, y) => Math.round(Math.min(...reedPts.map(([a, b]) => Math.hypot(a - x, b - y)))), // 確認用：いちばん近いヨシまで（実寸m）
      // 確認用：橋に沿って、湖か・桁の下の高さ・地面・近くのヨシ・近くの道
      probe: (n = 80) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const t = tA + ((tB - tA) * i) / n,
            x = A[0] + dx * LEN * t,
            y = A[1] + dy * LEN * t;
          let rd = 1e9,
            sd = 1e9;
          for (const [a, b] of reedPts) rd = Math.min(rd, Math.hypot(a - x, b - y));
          for (const st of streets) for (const [a, b] of st.p) sd = Math.min(sd, Math.hypot(a - x, b - y));
          return [t, inLake(x, y) ? 1 : 0, +(deckY(t) - water.position.y).toFixed(1), +(landY(x, y) - water.position.y).toFixed(1), Math.round(rd), Math.round(sd)];
        }),
    };
  }
}
skipRnd(678); // 前の作りが使っていた乱数の分（あとの部品の配置を変えない）
G.ohashi = noRnd(() => buildBridge({ nm: "琵琶湖大橋", TOP: 26, FLAT: [0.22, 0.42], WIDTH: 20, NC: 36, label: "琵琶湖大橋" }));
if (LOOK.show.omiOhashi) G.omiOhashi = noRnd(() => buildBridge({ nm: "近江大橋", TOP: 19, FLAT: [0.13, 0.82], WIDTH: 18, NC: 26, label: "近江大橋" }));
G.piers = HIT_PTS; // 橋脚と沖の白石（43t-meisho2.js）。48-frame-move.js：操作する建物は当たる
