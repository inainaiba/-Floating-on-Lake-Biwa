/* ---------- 湖の漁の気配（2026年12月）：琵琶湖には60種をこえる固有の生き物がいる。魚の姿は描かず、漁の道具と水面の輪だけで見せる ----------
   ・小鮎の簗（やな）：安曇川の河口の少し上（4〜10月）。竹の簀を川を斜めにふさぐように並べ、上る小鮎を真ん中の簀の台へ導く。岸に小さな簗小屋
   ・四手網（よつであみ）：川の河口の岸に、竹を十字に曲げて四隅で網を張り、長い竿で水に沈めては上げる。脇に高床の小屋。
     夜は小屋の軒に灯りが一つ。網はときどきゆっくり上がり、しずくの輪が落ちる（引き上げる人は描かない）
   ・ビワマス：秋（10〜11月）の夕方、河口の沖に、ときどき魚の跳ねた輪が一つ広がる（産卵に川を上る前）
   入切は LOOK.show.fishing、簗の出る月は LOOK.months.yana */
if (LOOK.show.fishing) {
  const R = rndFor("fishing");
  const bam = new THREE.MeshLambertMaterial({ color: 0x9c8c5e }), // 竹
    wet = new THREE.MeshLambertMaterial({ color: 0x51473a }), // 水に浸かる杭
    wood = new THREE.MeshLambertMaterial({ color: 0x6b5644 }),
    roofM = new THREE.MeshLambertMaterial({ color: 0x5b534c }), // トタン
    lampM = new THREE.MeshBasicMaterial({ color: 0x000000 }),
    LAMP_ON = new THREE.Color(1, 0.66, 0.36);
  // 網：細い格子の模様（すき間は抜く）
  const netTx = cvTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(60,58,52,.9)";
    for (let i = 0; i < w; i += 8) g.fillRect(i, 0, 1, h), g.fillRect(0, i, w, 1);
  });
  netTx.wrapS = netTx.wrapT = THREE.RepeatWrapping;
  netTx.repeat.set(5, 5);
  const netM = new THREE.MeshLambertMaterial({ map: netTx, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const up = new THREE.Vector3(0, 1, 0),
    v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function rod(g, a, b, r, m) {
    const d = b.clone().sub(a),
      o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 5, 1, true), m);
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(up, d.normalize());
    g.add(o);
    return o;
  }
  function box(g, w, h, d, m, x, y, z) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  }
  // 小さな小屋（板壁とトタンの切妻）。灯りの位置（組み立ての座標）を返す
  function hut(g, x, y, z, w, d, h) {
    box(g, w, h, d, wood, x, y + h / 2, z);
    const rf = gable(d + 0.3, w + 0.4, 0.7, roofM);
    rf.position.set(x, y + h, z);
    rf.rotation.y = Math.PI / 2;
    g.add(rf);
    box(g, 0.75, 0.55, 0.05, lampM, x + w * 0.18, y + h * 0.55, z + d / 2 + 0.02); // 湖の側の小窓（夜は灯りがもれる）
    return v3(x + w * 0.18, y + h * 0.55, z + d / 2 + 0.35);
  }
  // 湖（または川）の向き：まわりの水の多い方
  function waterDir(x, y, isW) {
    let best = 0,
      bs = -1;
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * 6.2832;
      let s = 0;
      for (const r of [12, 25, 45, 80]) if (isW(x + Math.cos(a) * r, y + Math.sin(a) * r)) s += 1;
      if (s > bs) (bs = s), (best = a);
    }
    return best;
  }
  const lamps = [], // [world Vector3]
    sites = [];
  // ---------- 小鮎の簗：安曇川（南の流れ）の河口から約200m上。川の流れに直角に、竹の簀を2列、川上へ向かって細くなる形に
  const yana = new THREE.Group();
  {
    const [cx, cy] = [-335, -7490], // 川の中ほど（実寸。data/rivers.json の安曇川の水域）
      ua = Math.atan2(-75, -185), // 川上の向き
      wy = landY(cx, cy) + 0.8; // 川の水面（26b-rivers.js と同じ）
    yana.position.set(cx * S, wy, cy * S);
    yana.rotation.y = Math.atan2(Math.cos(ua), Math.sin(ua)); // 組み立ての +z を川上へ
    const half = 11.5; // 川幅の半分（作品の長さ。両岸に少しかかる）
    // 簀：両岸から真ん中の台へ、斜めに並ぶ竹（川下から見て「ハ」の字）
    for (const sg of [-1, 1])
      for (let i = 0; i <= 44; i++) {
        const u = i / 44,
          x = sg * (half - u * (half - 1.1)),
          z = -6 + u * 6;
        rod(yana, v3(x, -0.9, z), v3(x, 1 + 0.15 * Math.sin(i * 1.7), z + 0.35), 0.05, i % 4 ? bam : wet);
      }
    // 簀を支える横木と杭
    for (const sg of [-1, 1]) {
      for (const hy of [0.3, 0.85]) rod(yana, v3(sg * half, hy, -6), v3(sg * 1.1, hy, 0), 0.06, wood);
      for (let i = 0; i <= 6; i++) {
        const u = i / 6;
        rod(yana, v3(sg * (half - u * (half - 1.1)), -1, -6 + u * 6), v3(sg * (half - u * (half - 1.1)), 1.5, -6 + u * 6), 0.09, wet);
      }
    }
    // 真ん中の簀の台（上った小鮎が乗る、水面から少し上がった竹の床）
    {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 3.2), bam);
      deck.position.set(0, 0.25, 1.4);
      deck.rotation.x = -0.12;
      yana.add(deck);
      for (const [x, z] of [[-1.2, 0], [1.2, 0], [-1.2, 2.9], [1.2, 2.9]]) rod(yana, v3(x, -1, z), v3(x, 0.6, z), 0.07, wet);
    }
    {
      // 簗は川の中なので、確かめる点は岸の簗小屋に。小屋は岸の地面の高さに建てる
      yana.updateMatrixWorld(true);
      const p = new THREE.Vector3(-half - 3.2, 0, 0.5).applyMatrix4(yana.matrixWorld);
      lamps.push(hut(yana, -half - 3.2, landY(p.x / S, p.z / S) - wy - 0.1, 0.5, 2.6, 2.2, 2.1)); // 岸の簗小屋（左岸）
      placeLog("小鮎の簗の小屋", "land", [[p.x / S, p.z / S]]);
    }
    mergeStatic(yana);
    yana.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
    scene.add(yana);
  }
  // ---------- 四手網：川の河口の岸（湖の河口の点から、近いものを除いて）
  const nets = [];
  // ヨシの生えている所（40m升）。18-buildings-3-build.js の inReeds は広め（舟の通れる所の判定）なので、ここでは細かく
  const reedCell = new Set(reedPts.map(([x, y]) => Math.floor(x / 40) + "," + Math.floor(y / 40))),
    reedy = (x, y) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (reedCell.has(Math.floor(x / 40) + a + "," + (Math.floor(y / 40) + b))) return true;
      return false;
    };
  {
    const picked = [];
    LAKE.mouths.forEach(([x, y], i) => {
      if (i === 0 || picked.length >= 6) return; // 0 は瀬田川（湖の出口）
      if (picked.some(([a, b]) => Math.hypot(a - x, b - y) < 900)) return;
      picked.push([x, y]);
    });
    for (const [mx, my] of picked) {
      const a = waterDir(mx, my, inMain),
        ux = Math.cos(a),
        uy = Math.sin(a),
        s0 = R() < 0.5 ? -1 : 1;
      // 河口の脇へずらす（川の流れを網でふさがない）。ヨシ原の中は避ける
      let px = 0,
        py = 0,
        ok = false;
      for (const off of [40, 80, 140, 220, 320])
        for (const side of [s0, -s0]) {
          if (ok) break;
          const qx = mx - uy * side * off,
            qy = my + ux * side * off;
          // 岸の際を探す（湖の向きに沿って、陸から水へ変わる所）
          let t = -80;
          while (t < 80 && !inMain(qx + ux * t, qy + uy * t)) t += 4;
          px = qx + ux * (t + 2);
          py = qy + uy * (t + 2);
          ok = t < 80 && inMain(px + ux * 25, py + uy * 25) && !reedy(px, py) && !reedy(px + ux * 25, py + uy * 25);
        }
      if (!ok) continue;
      const g = new THREE.Group();
      g.position.set(px * S, 0, py * S);
      g.rotation.y = Math.atan2(ux, uy); // 組み立ての +z を沖へ
      placeLog("四手網", "water", [[px + ux * 20, py + uy * 20]]);
      // 高床の小屋：岸の際に4本の足で
      for (const [x, z] of [[-1.3, -0.8], [1.3, -0.8], [-1.3, 1.6], [1.3, 1.6]]) rod(g, v3(x, -1.6, z), v3(x, 1.2, z), 0.09, wet);
      box(g, 3.2, 0.12, 3, wood, 0, 1.2, 0.4);
      const lp = hut(g, 0, 1.26, 0.2, 2.4, 2.2, 1.9);
      lamps.push(lp);
      // 支点の柱と、網を吊る長い竿（竿と網は一緒に動く）
      rod(g, v3(0.3, -1.4, 2.6), v3(0.3, 2.6, 2.6), 0.1, wet);
      const arm = new THREE.Group();
      arm.position.set(0.3, 2.5, 2.6);
      rod(arm, v3(0, 0, -2.2), v3(0, 0.2, 8.5), 0.07, bam);
      // 網：竿の先から吊った十字の竹（四隅が下へ曲がる）と、四隅に張った網
      const hub = v3(0, 0.3, 8.5),
        H = 3.1;
      for (const [dx, dz] of [[Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2]]) {
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const u = k / 4 - 1;
          pts.push(v3(hub.x + dx * u * H, hub.y - 2 * u * u, hub.z + dz * u * H));
        }
        arm.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.05, 4), bam));
      }
      rod(arm, hub, hub.clone().add(v3(0, 0.6, 0)), 0.03, wood);
      // 網：四隅は十字の端の下、真ん中が少したるむ
      const ng = new THREE.PlaneGeometry(H * Math.SQRT2, H * Math.SQRT2, 6, 6).rotateX(-Math.PI / 2);
      {
        const p = ng.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const x = p.getX(k),
            z = p.getZ(k),
            r = Math.hypot(x, z) / H;
          p.setY(k, -2 - 0.8 * Math.max(0, 1 - r * r));
        }
        ng.computeVertexNormals();
      }
      const net = new THREE.Mesh(ng, netM);
      net.position.set(hub.x, hub.y, hub.z);
      arm.add(net);
      g.add(arm);
      mergeStatic(arm); // 竿と網は1つずつにまとめてから、小屋とは別に動かす
      arm.traverse((o) => o.isMesh && (o.userData.keep = true));
      mergeStatic(g);
      g.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
      scene.add(g);
      // 網の先（作品の座標）：しずくの輪を落とす所
      const tip = v3(0.3, 2.5, 2.6 + 8.5).applyAxisAngle(up, g.rotation.y);
      nets.push({ g, arm, x: px * S + tip.x, z: py * S + tip.z, ph: R() * 200, lp });
      sites.push([px, py]);
    }
  }
  G.fishing = { yana, nets: nets.map((n) => [n.x / S, n.z / S]) }; // 確認用
  // 灯り：簗小屋と四手網の小屋の軒（夜だけ）
  const lampW = [yana, ...nets.map((n) => n.g)].map((g, i) => {
    g.updateMatrixWorld(true);
    return lamps[i].clone().applyMatrix4(g.matrixWorld);
  });
  const gg = new THREE.BufferGeometry().setFromPoints(lampW),
    lampC = new THREE.BufferAttribute(new Float32Array(lampW.length * 3).fill(1), 3);
  gg.setAttribute("color", lampC);
  gg.computeBoundingSphere();
  const glow = new THREE.Points(
    gg,
    new THREE.PointsMaterial({ size: 3.6, map: G.dotTex, color: 0xffa860, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
  );
  scene.add(glow);
  G.fishing.glow = glow;
  // 秋のビワマス：跳ねる河口（四手網の河口と、安曇川）
  const MOUTHS = LAKE.mouths.filter((_, i) => i > 0);
  let nextSalmon = 0;
  const yanaIn = (mo) => {
    const [a, b] = LOOK.months.yana;
    return mo >= a && mo <= b;
  };
  onFrame(143, (f) => {
    const mo = f.c.month,
      h = f.c.phase * 24,
      nt = Math.max(0, Math.min(1, (0.2 - f.day) / 0.12)),
      rain = Math.min(1, f.wxNow.rain || 0);
    // 遠い物は描かない（実寸2.5kmより遠いと、小さすぎて見えない。描く回数を増やさないため）
    const nearB = (x, z) => !isFar && Math.hypot(x / S - B.x, z / S - B.y) < 2500;
    yana.visible = yanaIn(mo) && nearB(yana.position.x, yana.position.z);
    for (const n of nets) n.g.visible = nearB(n.g.position.x, n.g.position.z);
    if (lampC.array[0] !== +yanaIn(mo)) {
      lampC.array.fill(+yanaIn(mo), 0, 3); // 簗小屋の灯りは簗のある月だけ
      lampC.needsUpdate = true;
    }
    // 灯り：日が暮れると灯る。雨の夜は弱く。簗小屋は簗のある月だけ
    lampM.color.setRGB(0.07, 0.06, 0.05).lerp(LAMP_ON, nt);
    glow.material.opacity = 0.5 * nt * (1 - 0.4 * rain);
    // 四手網：ゆっくり沈めておき、ときどき上げる（上げて少し止め、また沈める。網ごとに時刻をずらす）
    for (const n of nets) {
      const P = 150,
        u = (((f.t + n.ph) % P) + P) % P,
        lift = u < 20 ? 0 : u < 34 ? (u - 20) / 14 : u < 50 ? 1 : u < 62 ? 1 - (u - 50) / 12 : 0,
        e = lift * lift * (3 - 2 * lift);
      n.arm.rotation.x = 0.2 - 0.5 * e; // 0.2：網が水の中、-0.3：網が上がる
      // 上がりきったあと、網からしずくが落ちる
      if (!isFar && lift === 1 && G.dropRing && Math.random() < f.dt * 1.5 && Math.hypot(n.x / S - B.x, n.z / S - B.y) < 1500)
        G.dropRing(n.x + (Math.random() - 0.5) * 3, n.z + (Math.random() - 0.5) * 3);
    }
    // ビワマス：10〜11月の夕方（15〜19時）、建築から2.5km以内の河口の沖に、ときどき跳ねた輪
    if (isFar || !G.fishRing || (mo !== 9 && mo !== 10) || h < 15 || h > 19 || f.t < nextSalmon) return;
    nextSalmon = f.t + 8 + Math.random() * 22;
    const m = MOUTHS.filter(([x, y]) => Math.hypot(x - B.x, y - B.y) < 2500);
    if (!m.length) return;
    const [x, y] = m[Math.floor(Math.random() * m.length)],
      a = Math.random() * 6.28,
      d = 40 + Math.random() * 160,
      rx = x + Math.cos(a) * d,
      ry = y + Math.sin(a) * d;
    if (!inMain(rx, ry)) return;
    G.fishRing(rx * S, ry * S);
    // 水を打つ短い音（遠いほど小さく）
    if (SND.ctx && SND.on) {
      const dd = Math.hypot(rx - B.x, ry - B.y);
      nburst(900, 140, 0.35, Math.min(0.02, 6 / (dd + 200)) * LOOK.voiceVol, panV(rx * S, ry * S), 0.6, 0.4);
    }
  });
}
