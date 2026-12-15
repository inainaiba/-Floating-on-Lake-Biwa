/* ---------- 湖の出口（2026年12月）：琵琶湖の水が外へ出ていく所。近畿の水がめであることを、言葉にせず置いておく ----------
   ・瀬田川洗堰（あらいぜき）：湖から流れ出るただ一つの川、瀬田川の南郷。川をまたいで門柱が並び、水門の上を細い橋が渡る。
     門柱の上に水門を巻き上げる枠。夜は橋の灯りがいくつか
   ・琵琶湖疏水：大津の三保ヶ崎から、京都へ水を送る運河。石積みの岸の水路が山へ向かい、途中に大津閘門（石と煉瓦の門と木の扉）、
     山の際に第一トンネルの石の坑口（扁額の文字は描かない）。湖の口には水門
   作品の地形は高さを誇張してあるので、水路の水面は陸の川（26b-rivers.js）と同じく、地面の少し上に沿わせる。
   家と木をどける範囲は 03b-meisho-sites.js の SOSUI。入切は LOOK.show.outlets */
// 石積みの岸の水路（疏水・八幡堀で使う。43q-suigo.js からも）：実寸の点 P を結ぶ中心線に、幅 2*HW（作品の長さ）の水面と両岸の石積み。
// 作品の地形は高さを誇張してあるので、水面は地面をならした高さの少し上（rise のときは先へ向かって下がらない）
function cbox(g, w, h, d, m, x, y, z, ry = 0) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  g.add(o);
  return o;
}
function canalBuild(P, HW, g, stoneM, rise) {
  const box = cbox;
  // 水路の中心線を6mおきに
  const C = [];
  for (let k = 0; k < P.length - 1; k++) {
    const [x1, y1] = P[k],
      [x2, y2] = P[k + 1],
      L = Math.hypot(x2 - x1, y2 - y1),
      n = Math.ceil(L / 6);
    for (let i = k ? 1 : 0; i <= n; i++) C.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
  }
  // 水面の高さ：地面をならして、山へ向かって下がらないように
  const wet = C.map(([x, y]) => inLake(x, y)),
    gy = C.map(([x, y], i) => (wet[i] ? 0 : landY(x, y))), // 湖（内湖）の中は水面の高さ
    wy = gy.map((_, i) => {
      let s = 0,
        n = 0;
      for (let j = Math.max(0, i - 4); j <= Math.min(gy.length - 1, i + 4); j++) (s += gy[j]), n++;
      return s / n + 0.5;
    });
  for (let i = 1; i < wy.length; i++) wy[i] = Math.max(wy[i], wy[i - 1]);
  const dirAt = (i) => {
    const a = C[Math.max(0, i - 1)],
      b = C[Math.min(C.length - 1, i + 1)],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  };
  // 水面（帯）
  {
    const pos = [],
      idx = [];
    C.forEach(([x, y], i) => {
      const [dx, dy] = dirAt(i);
      pos.push(x * S - dy * HW, wy[i], y * S + dx * HW, x * S + dy * HW, wy[i], y * S - dx * HW);
      if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1); // 上を向く面
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, water.material);
    scene.add(m);
    G.innerMeshes.push(m); // 映り込みを描く間は隠す（26b-rivers.js と同じ）
  }
  // 両岸の石積み（水面の下から、地面より少し上まで）
  for (let i = 0; i < C.length - 1; i++) {
    const [x1, y1] = C[i],
      [x2, y2] = C[i + 1],
      L = Math.hypot(x2 - x1, y2 - y1) * S,
      [dx, dy] = dirAt(i),
      ry = -Math.atan2(y2 - y1, x2 - x1),
      bot = Math.min(wy[i], wy[i + 1], gy[i], gy[i + 1]) - 1.6,
      top = Math.max(wy[i], wy[i + 1], gy[i], gy[i + 1]) + 0.7;
    if (wet[i] && wet[i + 1]) continue; // 湖の中には岸を立てない
    for (const sg of [-1, 1])
      box(g, L + 0.06, top - bot, 0.9, stoneM, ((x1 + x2) / 2) * S - dy * sg * (HW + 0.45), (top + bot) / 2, ((y1 + y2) / 2) * S + dx * sg * (HW + 0.45), ry);
  }
  // 構えの置き場所：中心線の i 番目に、水路を横切る向きで
  const at = (i) => {
    const [x, y] = C[i],
      [dx, dy] = dirAt(i),
      s = new THREE.Group();
    s.position.set(x * S, wy[i], y * S);
    s.rotation.y = -Math.atan2(dy, dx); // 組み立ての +x を水路の流れ（山の方）へ
    g.add(s);
    return s;
  };
  return { C, gy, wy, dirAt, at };
}
if (LOOK.show.outlets) {
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x8c877c }), // 石積み
    brickM = new THREE.MeshLambertMaterial({ color: 0x8a5a44 }), // 煉瓦
    concM = new THREE.MeshLambertMaterial({ color: 0xa9a69e }), // コンクリート
    steelM = new THREE.MeshLambertMaterial({ color: 0x6f7b80 }), // 水門の鉄
    gateW = new THREE.MeshLambertMaterial({ color: 0x4a3c30 }), // 閘門の木の扉
    darkM = new THREE.MeshBasicMaterial({ color: 0x0a0a0a }), // トンネルの奥
    lampM = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const box = cbox;
  const lampsW = [];
  // ---------- 琵琶湖疏水
  {
    // 実寸の点：湖の中・湖の口・閘門・トンネルの坑口（湖の口から湖の方へ延ばして、水に入った所から始める）
    const P = [...SOSUI.pts];
    {
      const [a, b] = P,
        L = Math.hypot(a[0] - b[0], a[1] - b[1]),
        ux = (a[0] - b[0]) / L,
        uy = (a[1] - b[1]) / L;
      let t = 0;
      while (t < 300 && !inLake(a[0] + ux * t, a[1] + uy * t)) t += 5;
      P.unshift([a[0] + ux * (t + 12), a[1] + uy * (t + 12)]);
    }
    const HW = 5, // 水路の幅の半分（作品の長さ）
      g = new THREE.Group();
    const { C, wy, dirAt, at } = canalBuild(P, HW, g, stoneM, true);
    const iLock = C.findIndex(([x, y]) => Math.hypot(x - P[2][0], y - P[2][1]) < 4),
      iEnd = C.length - 1;
    // 湖の口の水門：石の門柱と、上を渡る桁、半ば上げた鉄の扉
    {
      const s = at(Math.max(1, C.findIndex(([x, y]) => !inLake(x, y))));
      for (const z of [-HW - 0.8, HW + 0.8]) box(s, 2.2, 6.5, 1.6, stoneM, 0, 1.4, z);
      box(s, 2.6, 0.7, 2 * HW + 3.6, concM, 0, 4.6, 0);
      box(s, 0.4, 2.2, 2 * HW, steelM, 0.3, 2.9, 0);
    }
    // 大津閘門：煉瓦と石の高い門の壁を2組（水位を上げ下げする間）、それぞれに観音開きの木の扉。脇に小さな石の橋
    if (iLock > 0) {
      for (const off of [-7, 7]) {
        const s = at(Math.max(0, Math.min(iEnd, iLock + Math.round(off / (6 * S)))));
        for (const z of [-HW - 1.1, HW + 1.1]) {
          box(s, 3, 4.6, 2.2, brickM, 0, 0.8, z);
          box(s, 3.3, 0.5, 2.5, stoneM, 0, 3.35, z); // 笠石
        }
        for (const sg of [-1, 1]) {
          const d = box(s, 0.35, 3.4, HW + 0.1, gateW, 0, 0.6, sg * (HW / 2));
          d.rotation.y = sg * 0.18; // 扉は少し開いている
        }
      }
      // 石の橋（閘門の手前）
      const b = at(Math.max(0, iLock - Math.round(16 / (6 * S))));
      box(b, 3.2, 0.5, 2 * HW + 4, stoneM, 0, 1.5, 0);
      for (const sg of [-1, 1]) box(b, 0.25, 0.7, 2 * HW + 4, stoneM, sg * 1.45, 2.05, 0); // 欄干
    }
    // 第一トンネルの坑口：山の際に立つ石の壁。真ん中に暗いアーチの口、上に扁額
    {
      const s = at(iEnd);
      // 壁の形は（横, 高さ）の面で作り、厚みを流れの向き（組み立ての +x）へ
      const r = HW - 0.4,
        face = new THREE.Shape();
      face.moveTo(-HW - 3.2, -1.2);
      face.lineTo(HW + 3.2, -1.2);
      face.lineTo(HW + 3.2, 9.5);
      face.lineTo(-HW - 3.2, 9.5);
      const hole = new THREE.Path();
      hole.moveTo(-r, -1.2);
      hole.lineTo(-r, 3.2);
      hole.absarc(0, 3.2, r, Math.PI, 0, true);
      hole.lineTo(r, -1.2);
      face.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(face, { depth: 2.4, bevelEnabled: false, curveSegments: 12 }).rotateY(Math.PI / 2);
      s.add(new THREE.Mesh(geo, stoneM));
      box(s, 0.2, 3.2 + r + 1.2, 2 * r + 0.2, darkM, 2.6, (3.2 + r - 1.2) / 2, 0); // 奥の暗がり
      box(s, 0.25, 1.3, 3.4, concM, -0.1, 3.2 + r + 1.3, 0); // 扁額
      box(s, 3, 0.6, 2 * HW + 7.6, stoneM, 1.2, 9.8, 0); // 上の笠石
      placeLog("琵琶湖疏水の坑口", "land", [C[iEnd]]);
    }
    placeLog("琵琶湖疏水", "land", [C[Math.floor(C.length / 2)]]);
    mergeStatic(g);
    g.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
    scene.add(g);
    G.sosui = { pts: C, wy }; // 確認用
  }
  // ---------- 瀬田川洗堰（南郷）
  {
    const [cx, cy] = SENZEKI, // 川の中ほど（実寸。data/rivers.json の瀬田川の水域）
      g = new THREE.Group(),
      W0 = -62, // 左岸（西）から右岸（東）まで（実寸m）
      W1 = 62,
      wy = landY(cx, cy) + 0.8; // 川の水面（26b-rivers.js と同じ）
    g.position.set(cx * S, wy, cy * S);
    placeLog("瀬田川洗堰の東の袂", "land", [[cx + W1 + 12, cy]]); // 堰は川の中なので、岸の袂で確かめる
    const N = 10, // 水門の数
      span = ((W1 - W0) * S) / N;
    for (let i = 0; i <= N; i++) {
      const x = W0 * S + i * span;
      box(g, 1.3, 7.6, 7, concM, x, 1.2, 0); // 門柱（流れの向きに長い）
      box(g, 0.5, 4.2, 0.5, steelM, x, 7.1, -1.2); // 巻き上げの枠の柱
    }
    for (let i = 0; i < N; i++) {
      const x = W0 * S + (i + 0.5) * span,
        open = i % 3 === 1 ? 1.3 : 0.4; // 少しだけ開けた門と、閉じた門
      box(g, span - 1.3, 3.2, 0.35, steelM, x, -0.5 + open, -1.2); // 水門の扉
      box(g, span - 1.3, 0.6, 1.2, steelM, x, 8.9, -1.2); // 巻き上げの枠の梁
      box(g, span - 0.8, 1.4, 1.6, concM, x, 9.8, -1.2); // 巻き上げの機械の箱
    }
    box(g, (W1 - W0) * S + 2, 0.55, 3.2, concM, ((W0 + W1) / 2) * S, 5.2, 2.3); // 水門の上を渡る橋
    for (const z of [0.8, 3.8]) box(g, (W1 - W0) * S + 2, 0.9, 0.12, steelM, ((W0 + W1) / 2) * S, 5.9, z); // 欄干
    for (let i = 0; i <= N; i += 2) lampsW.push(new THREE.Vector3(cx * S + W0 * S + i * span, wy + 7.2, cy * S + 3.9));
    for (let i = 0; i <= N; i += 2) box(g, 0.12, 1.8, 0.12, steelM, W0 * S + i * span, 6.4, 3.9), box(g, 0.35, 0.2, 0.35, lampM, W0 * S + i * span, 7.3, 3.9);
    mergeStatic(g);
    g.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
    scene.add(g);
    G.senzeki = g; // 確認用
  }
  // 夜の灯り（洗堰の橋）
  const gg = new THREE.BufferGeometry().setFromPoints(lampsW);
  gg.computeBoundingSphere();
  const glow = new THREE.Points(gg, new THREE.PointsMaterial({ size: 4, map: G.dotTex, color: 0xfff0d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  scene.add(glow);
  const ON = new THREE.Color(1, 0.95, 0.85);
  onFrame(145, (f) => {
    const nt = Math.max(0, Math.min(1, (0.2 - f.day) / 0.12));
    glow.material.opacity = 0.5 * nt;
    lampM.color.setRGB(0.1, 0.1, 0.1).lerp(ON, nt);
  });
}
