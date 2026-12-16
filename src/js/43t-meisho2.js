/* ---------- 湖の名所 その2（2026年12月）：沖の白石・第1なぎさ公園の花畑・膳所城跡 ----------
   ・沖の白石：北湖のまん中、水深80mほどの所から突き出た4つの岩。上は鳥の糞で白く、カワウが羽を休める（翼を広げて乾かすものも）。
     乗っている建物は岩に当たる（HIT_PTS → G.piers）
   ・第1なぎさ公園（守山）：湖岸の花畑。1〜2月は早咲きの菜の花（雪の比良を背に、岸が黄色に染まる）、7月はひまわり
   ・膳所城跡：湖に突き出た「湖城」の本丸跡。水際から立ち上がる石垣と、桜（4月は花、夏は緑、秋は紅葉、冬は枝だけ）
   位置は 03b-meisho-sites.js（SHIRAISHI・NAGISA・ZEZE）。入切は LOOK.show.shiraishi・nagisa・zeze。人の姿は出さない */
// 岸の点から、湖の方への向き（いちばん深くなる向き）
function lakeward(x, y, r = 120) {
  let ang = 0,
    bd = -1e9;
  for (let t = 0; t < 6.28; t += 0.15) {
    const qx = x + Math.cos(t) * r,
      qy = y + Math.sin(t) * r,
      d = inLake(qx, qy) ? depth(qx, qy) : -1;
    if (d > bd) (bd = d), (ang = t);
  }
  return ang;
}
// 確認用：名所の岸の点と湖の向き（撮影の位置を決める）
const M2DBG = {};
G.meisho2 = M2DBG;
// ---------- 沖の白石
if (LOOK.show.shiraishi) {
  const R = rndFor("shiraishi"),
    [cx, cy] = SHIRAISHI,
    // 4つの岩：中心からのずれ（実寸m）・水面からの高さ・太さ（作品の長さ）
    ROCKS = [
      [0, 0, 19, 6.5],
      [38, -22, 13, 4.8],
      [-44, 18, 10, 4.2],
      [74, -34, 5, 3],
    ],
    base = new THREE.Color(0x9a958b),
    white = new THREE.Color(0xe9e6dc),
    wet = new THREE.Color(0x3d3c37),
    tc = new THREE.Color();
  const grp = new THREE.Group(),
    mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const [ox, oy, h, r] of ROCKS) {
    // 丸みのある花崗岩の塊（球を揺らす。角の立った多面体だと、尖った黒い円錐に見えた）
    const g = new THREE.SphereGeometry(1, 20, 14),
      p = g.attributes.position,
      o = [R() * 9, R() * 9, R() * 9];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.16 * Math.sin(x * 2.3 + o[0]) * Math.sin(y * 2.9 + o[1]) * Math.sin(z * 2.1 + o[2]) + 0.06 * Math.sin(x * 6.1 + o[1]) * Math.sin(z * 5.3 + o[2]);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    const col = new Float32Array(p.count * 3),
      bot = -8; // 水の下まで
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      // 上へ細くすぼまる、縦長の岩（下は水の下へ広がる）
      const yy = p.getY(i),
        u = Math.min(1, Math.max(0, (yy + 1) / 2)),
        w = r * (1.1 - 0.45 * Math.pow(u, 1.6));
      p.setXYZ(i, p.getX(i) * w, bot + u * (h - bot), p.getZ(i) * w);
      // 色：上ほど鳥の糞で白く、垂れた筋が下へ。水際は濡れて暗い
      const top = Math.min(1, Math.max(0, (u - 0.55) / 0.35)),
        drip = Math.max(0, Math.sin(p.getX(i) * 3.1 + p.getZ(i) * 2.3) * Math.sin(p.getX(i) * 1.3 - p.getZ(i) * 4.1)) * Math.min(1, Math.max(0, (u - 0.3) / 0.3)),
        up = Math.max(0, n.getY(i));
      tc.copy(base).lerp(white, Math.min(0.92, top * (0.55 + 0.45 * up) + drip * 0.45));
      const wy = bot + u * (h - bot);
      if (wy < 1.2) tc.lerp(wet, Math.min(1, (1.2 - wy) / 1.2) * 0.8);
      tc.multiplyScalar(0.9 + R() * 0.15);
      col.set([tc.r, tc.g, tc.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set((cx + ox) * S, 0, (cy + oy) * S);
    m.rotation.y = R() * 6.28;
    grp.add(m);
    for (let k = 0; k < 3; k++) HIT_PTS.push([cx + ox + (R() - 0.5) * 10, cy + oy + (R() - 0.5) * 10]);
  }
  // カワウ：岩の上に立つ黒い姿。いくつかは翼を広げて乾かす
  const cormG = (() => {
    const parts = [
      new THREE.CylinderGeometry(0.16, 0.22, 0.75, 6).translate(0, 0.38, 0), // 胴
      new THREE.CylinderGeometry(0.05, 0.07, 0.35, 5).translate(0, 0.9, 0.04), // 首
      new THREE.SphereGeometry(0.08, 6, 4).translate(0, 1.08, 0.08), // 頭
    ];
    const g = new THREE.BufferGeometry(),
      pos = [],
      idx = [];
    let o = 0;
    for (const q of parts) {
      const nq = q.index ? q : q;
      pos.push(...nq.attributes.position.array);
      idx.push(...nq.index.array.map((v) => v + o));
      o += nq.attributes.position.count;
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  const wingG = new THREE.PlaneGeometry(1.5, 0.42).translate(0, 0.62, 0);
  const NB = 11,
    birdM = new THREE.MeshLambertMaterial({ color: 0x1b1d1c }),
    birds = new THREE.InstancedMesh(cormG, birdM, NB),
    wings = new THREE.InstancedMesh(wingG, new THREE.MeshLambertMaterial({ color: 0x1b1d1c, side: THREE.DoubleSide }), NB);
  {
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      V = new THREE.Vector3(),
      one = new THREE.Vector3(1, 1, 1),
      zero = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < NB; i++) {
      const [ox, oy, h, r] = ROCKS[i % 3],
        a = R() * 6.28,
        rr = r * (0.1 + R() * 0.3);
      V.set((cx + ox) * S + Math.cos(a) * rr, h - 0.6 - R() * 0.8, (cy + oy) * S + Math.sin(a) * rr);
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28);
      M.compose(V, Q, one);
      birds.setMatrixAt(i, M);
      M.compose(V, Q, R() < 0.35 ? one : zero); // 翼を広げているもの
      wings.setMatrixAt(i, M);
    }
  }
  grp.add(birds, wings);
  scene.add(grp);
  placeLog("沖の白石", "water", [[cx, cy]]);
}
// ---------- 第1なぎさ公園の花畑
if (LOOK.show.nagisa) {
  const R = rndFor("nagisa"),
    [sx, sy] = NAGISA.at(),
    ang = lakeward(sx, sy),
    lx = Math.cos(ang), // 湖の方
    ly = Math.sin(ang),
    tx = -ly, // 岸に沿う向き
    ty = lx,
    pts = [];
  M2DBG.nagisa = [sx, sy, ang];
  for (let a = -380; a <= 380; a += 9)
    for (let b = 22; b <= 95; b += 9) {
      const x = sx + tx * a - lx * b + (R() - 0.5) * 7,
        y = sy + ty * a - ly * b + (R() - 0.5) * 7;
      // 花畑の端はまばらに（四角い畑に見えないよう）
      const edge = Math.min(1, (380 - Math.abs(a)) / 90, (95 - b) / 25 + 0.3);
      if (R() > edge || inLake(x, y) || inRiver(x, y) || distShore(x, y, 30) < 18) continue;
      pts.push([x, y]);
    }
  placeLog("第1なぎさ公園の花畑", "land", pts);
  // 花の板：下は緑の茎と葉、上に花（菜の花は黄色の小さな粒の房、ひまわりは茶色の芯の黄色い花）
  const flowerTex = (sun) =>
    cvTex(128, 64, (g, w, h) => {
      const r2 = rnd(sun ? 71 : 72);
      for (let i = 0; i < (sun ? 18 : 60); i++) {
        const x = 4 + r2() * 120,
          top = sun ? 10 + r2() * 14 : 14 + r2() * 26;
        g.strokeStyle = sun ? "#4f6b2e" : "#6f8f3a";
        g.lineWidth = sun ? 2.4 : 1.4;
        g.beginPath();
        g.moveTo(x, h);
        g.lineTo(x + (r2() - 0.5) * 6, top);
        g.stroke();
        if (sun) {
          g.fillStyle = "#e9b416";
          g.beginPath();
          g.arc(x, top, 6, 0, 7);
          g.fill();
          g.fillStyle = "#5a3a1a";
          g.beginPath();
          g.arc(x, top, 2.6, 0, 7);
          g.fill();
        } else
          for (let k = 0; k < 7; k++) {
            g.fillStyle = r2() < 0.5 ? "#f2d531" : "#e6c628";
            g.beginPath();
            g.arc(x + (r2() - 0.5) * 9, top + r2() * 8, 1.8 + r2() * 1.6, 0, 7);
            g.fill();
          }
      }
    });
  const mk = (sun) => {
    const pl = new THREE.PlaneGeometry(2.6, 1, 1, 1).translate(0, 0.5, 0),
      g = new THREE.BufferGeometry(),
      parts = [pl, pl.clone().rotateY(Math.PI / 2)];
    g.setAttribute("position", new THREE.Float32BufferAttribute(parts.flatMap((q) => [...q.attributes.position.array]), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(parts.flatMap((q) => [...q.attributes.uv.array]), 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(parts.flatMap(() => [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    g.setIndex(parts.flatMap((q, k) => [...q.index.array].map((v) => v + k * 4)));
    const m = new THREE.InstancedMesh(
        g,
        new THREE.MeshLambertMaterial({ map: flowerTex(sun), alphaTest: 0.4, side: THREE.DoubleSide }),
        Math.max(1, pts.length),
      ),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      V = new THREE.Vector3(),
      Sc = new THREE.Vector3(),
      ax = new THREE.Vector3(0, 1, 0);
    pts.forEach(([x, y], i) => {
      const s = 0.85 + R() * 0.3;
      M.compose(V.set(x * S, landY(x, y) - 0.05, y * S), Q.setFromAxisAngle(ax, R() * 3.14), Sc.set(s, (sun ? 1.7 : 0.95) * s, s));
      m.setMatrixAt(i, M);
    });
    m.visible = false;
    scene.add(m);
    return m;
  };
  const nano = mk(false),
    sunf = mk(true);
  onFrame(134, (f) => {
    const mo = f.c.month;
    nano.visible = (mo === 0 || mo === 1) && !isFar;
    sunf.visible = mo === 6 && !isFar;
  });
}
// ---------- 膳所城跡：水際の石垣と桜
if (LOOK.show.zeze) {
  const R = rndFor("zeze"),
    [zx, zy] = ZEZE.at(),
    zang = (M2DBG.zeze = [...ZEZE.at(), lakeward(...ZEZE.at())])[2],
    // 石垣の面：大小の石を積んだ絵（打込接ぎ風の、横に長い石）
    stoneTex = cvTex(256, 128, (g, w, h) => {
      const r2 = rnd(73);
      g.fillStyle = "#8d887c";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; ) {
        const rh = 9 + r2() * 9;
        for (let x = -r2() * 20; x < w; ) {
          const rw = 14 + r2() * 26,
            v = 120 + r2() * 50;
          g.fillStyle = `rgb(${v},${v - 4},${v - 14})`;
          g.fillRect(x + 1, y + 1, rw - 2, rh - 2);
          x += rw;
        }
        y += rh;
      }
      g.fillStyle = "rgba(40,45,30,.35)"; // 下の方の苔と水の染み
      g.fillRect(0, h * 0.8, w, h * 0.2);
    }),
    wallM = new THREE.MeshLambertMaterial({ map: stoneTex }),
    capM = new THREE.MeshLambertMaterial({ color: 0x9c978a }),
    grp = new THREE.Group(),
    wallPts = [];
  stoneTex.wrapS = THREE.RepeatWrapping;
  // 湖岸の線に沿って、前後 130m の石垣。面は湖側へ少し出し、上へ向かって陸側へ反る
  for (let i = 0; i < outer.length - 1; i++) {
    const a = outer[i],
      b = outer[i + 1],
      mx = (a[0] + b[0]) / 2,
      my = (a[1] + b[1]) / 2;
    if (Math.hypot(mx - zx, my - zy) > 130) continue;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1) continue;
    for (let s = 0; s < L; s += 16) {
      const l = Math.min(16, L - s),
        u = (s + l / 2) / L,
        px = a[0] + (b[0] - a[0]) * u,
        py = a[1] + (b[1] - a[1]) * u;
      let nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      if (!inLake(px + nx * 15, py + ny * 15)) (nx = -nx), (ny = -ny);
      const top = Math.max(landY(px - nx * 6, py - ny * 6) + 1.4, water.position.y + 3.4),
        bot = water.position.y - 1.5,
        H = top - bot,
        w = new THREE.Mesh(new THREE.BoxGeometry(l * S + 0.4, H, 1.6), wallM);
      w.position.set((px + nx * 3) * S, bot + H / 2, (py + ny * 3) * S);
      w.rotation.order = "YXZ";
      w.rotation.y = Math.atan2(nx, ny);
      w.rotation.x = -0.2; // 反り（上が陸側へ）
      grp.add(w);
      const c = new THREE.Mesh(new THREE.BoxGeometry(l * S + 0.4, 0.4, 2.2), capM);
      c.position.set((px - nx * 0.5) * S, top + 0.1, (py - ny * 0.5) * S);
      c.rotation.y = w.rotation.y;
      grp.add(c);
      wallPts.push([px, py]);
    }
  }
  // 桜：石垣の内側に
  const sak = [];
  for (let k = 0; k < 40 && sak.length < 14; k++) {
    const a = R() * 6.28,
      r = 25 + R() * 100,
      x = zx + Math.cos(a) * r,
      y = zy + Math.sin(a) * r;
    if (inLake(x, y) || distShore(x, y, 40) < 12 || sak.some(([p, q]) => Math.hypot(p - x, q - y) < 22)) continue;
    sak.push([x, y]);
  }
  const NL = 4,
    crown = new THREE.InstancedMesh(lumpy(1, R, 2, 0.3), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), Math.max(1, sak.length * NL)),
    trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.26, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x3e3430 }), Math.max(1, sak.length * 3));
  {
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      V = new THREE.Vector3(),
      Sc = new THREE.Vector3(),
      E = new THREE.Euler();
    sak.forEach(([x, y], i) => {
      const gy = landY(x, y),
        H = 3.6 + R() * 1.6;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * 6.28 + R();
        Q.setFromEuler(E.set(k ? Math.cos(a) * 0.6 : 0, 0, k ? Math.sin(a) * 0.6 : 0));
        M.compose(V.set(x * S, k ? gy + H * 0.35 : gy, y * S), Q, Sc.set(1, k ? H * 0.55 : H * 0.85, 1));
        trunk.setMatrixAt(i * 3 + k, M);
      }
      for (let k = 0; k < NL; k++) {
        const a = (k / NL) * 6.28 + R(),
          rr = 1.6 + R() * 0.8;
        M.compose(V.set(x * S + Math.cos(a) * 1.6, gy + H * (0.8 + R() * 0.25), y * S + Math.sin(a) * 1.6), Q.identity(), Sc.set(rr * 1.3, rr * 0.8, rr * 1.3));
        crown.setMatrixAt(i * NL + k, M);
      }
    });
  }
  grp.add(trunk, crown);
  mergeStatic(grp);
  grp.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
  scene.add(grp);
  placeLog("膳所城跡の石垣", "shore", wallPts);
  placeLog("膳所城跡の桜", "land", sak);
  // 季節の色：4月は花、5〜9月は緑、10〜11月は紅葉、12〜3月は枝だけ
  const SAK_COL = [null, null, null, 0xf6dbe2, 0x7d9a55, 0x6f8d4a, 0x6a8746, 0x6f8a48, 0x7a8a4a, 0xc0703c, 0xa8603a, null];
  onFrame(134, (f) => {
    const c = SAK_COL[f.c.month];
    crown.visible = c !== null;
    if (c !== null) crown.material.color.setHex(c);
  });
}
