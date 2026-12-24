/* ---------- 近江八幡の水郷（2026年12月）：西の湖のヨシ原と、町を通って西の湖へつながる八幡堀 ----------
   ・八幡堀：石垣の岸の堀。町の所（日牟禮八幡宮の前から東へ）は、北の岸に白壁の土蔵が並び、南の岸に柳。堀には屋形舟が舫われ、
     ところどころに水際へ下りる石段。西の端に石の橋（堀はこの先、田の間を西の湖へ続くが、作品では町の所だけ）
   ・西の湖：堀の先の岸に木の船着き場と屋形舟。ヨシ原の中の舟の通り道に、竹の杭が2列に並ぶ
   人は描かない（舟は舫われたまま）。水路の道具は 43p-outlets.js の canalBuild。家と木をどける範囲は 03b-meisho-sites.js の HACHIMAN。
   入切は LOOK.show.suigo */
if (LOOK.show.suigo) {
  const R = rndFor("suigo");
  const stoneM = new THREE.MeshLambertMaterial({ color: 0x8e887a }),
    wallM = new THREE.MeshLambertMaterial({ color: 0xe9e4d8 }), // 白壁
    boardM = new THREE.MeshLambertMaterial({ color: 0x3a302a }), // 焼杉の腰板
    roofM = new THREE.MeshLambertMaterial({ color: 0x4f5155 }), // 瓦
    woodM = new THREE.MeshLambertMaterial({ color: 0x6a5442 }),
    hullM = new THREE.MeshLambertMaterial({ color: 0x5c4a3a }),
    tomaM = new THREE.MeshLambertMaterial({ color: 0x9a8662 }), // 舟の苫屋根（ヨシ）
    bamM = new THREE.MeshLambertMaterial({ color: 0x9c8c5e }),
    barkM = new THREE.MeshLambertMaterial({ color: 0x4a4038 }),
    willowM = new THREE.MeshLambertMaterial({ color: 0x8aa65a, side: THREE.DoubleSide });
  const box = cbox;
  // 屋形舟：細長い木の舟に、低い苫屋根（柱4本）。組み立ての +x が舟の長さ
  function yakata(g, x, y, z, ry) {
    const s = new THREE.Group();
    s.position.set(x, y, z);
    s.rotation.y = ry;
    box(s, 7.5, 0.45, 1.7, hullM, 0, 0.05, 0);
    const bow = box(s, 1.6, 0.4, 1.2, hullM, 4.2, 0.22, 0);
    bow.rotation.z = 0.25;
    for (const [px, pz] of [[-2, -0.7], [-2, 0.7], [1.6, -0.7], [1.6, 0.7]]) box(s, 0.08, 1.2, 0.08, woodM, px, 0.85, pz);
    const rf = gable(4.2, 2, 0.45, tomaM);
    rf.position.set(-0.2, 1.45, 0);
    s.add(rf);
    g.add(s);
    return s;
  }
  // 柳：細い幹と、高い所から地面近くまで垂れる細い葉の帯（何本も、外へ少し開いて）
  function willow(g, x, y, z) {
    const s = new THREE.Group(),
      H = 4.2 + R() * 1.2;
    s.position.set(x, y, z);
    const tr = box(s, 0.28, H, 0.28, barkM, 0, H / 2, 0);
    tr.rotation.z = (R() - 0.5) * 0.25;
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 7, 5), willowM);
    c.position.set(0, H + 0.2, 0);
    c.scale.set(1.3, 0.7, 1.3);
    s.add(c);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * 6.28 + R() * 0.3,
        r = k % 2 ? 1.1 : 1.6,
        len = H * (0.55 + R() * 0.3),
        p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, len), willowM);
      p.position.set(Math.cos(a) * r, H + 0.3 - len / 2, Math.sin(a) * r);
      p.rotation.set(0, -a + Math.PI / 2, 0);
      p.rotateX(0.12); // 裾が少し外へ
      s.add(p);
    }
    g.add(s);
  }
  // 土蔵：白壁に黒い腰板、瓦の切妻。組み立ての +x を堀に沿わせ、+z を堀の方へ
  function kura(g, x, y, z, ry, w, d, h) {
    const s = new THREE.Group();
    s.position.set(x, y, z);
    s.rotation.y = ry;
    box(s, w, h, d, wallM, 0, h / 2, 0);
    box(s, w + 0.04, h * 0.38, d + 0.04, boardM, 0, h * 0.19, 0);
    const rf = gable(w + 0.6, d + 0.8, 1.6, roofM);
    rf.position.set(0, h, 0);
    s.add(rf);
    box(s, 0.9, 0.9, 0.1, boardM, w * 0.25, h * 0.68, d / 2 + 0.03); // 小窓（鉄の戸）
    g.add(s);
  }
  const g = new THREE.Group();
  // ---------- 八幡堀
  const HW = 4; // 堀の幅の半分（作品の長さ）
  const P = HACHIMAN.pts.map((p) => [...p]);
  const { C, wy, dirAt, at } = canalBuild(P, HW, g, stoneM, false);
  const town = C.length - 1; // 土蔵の並ぶ所（堀の全体）
  const side = (i, sg, o) => {
    const [x, y] = C[i],
      [dx, dy] = dirAt(i);
    return [x * S - dy * sg * o, y * S + dx * sg * o];
  };
  // 北の岸（sg=+1 が北になるよう、向きから決める）
  const north = dirAt(0)[0] > 0 ? -1 : 1;
  for (let i = 2; i < town - 1; i += 3) {
    if (R() < 0.18) continue; // ところどころ空き地
    const w = 5 + R() * 3,
      d = 4 + R() * 1.5,
      h = 4.4 + R() * 1.6,
      o = HW + 1.4 + d / 2,
      [x, z] = side(i, north, o),
      [dx, dy] = dirAt(i);
    kura(g, x, landY(x / S, z / S), z, -Math.atan2(dy, dx) + (north > 0 ? Math.PI : 0), w, d, h);
  }
  for (let i = 3; i < town; i += 6) {
    if (R() < 0.35) continue;
    const [x, z] = side(i, -north, HW + 2.2 + R() * 1.5);
    willow(g, x, landY(x / S, z / S), z);
  }
  // 水際へ下りる石段（南の岸）
  for (let i = 5; i < town; i += 11) {
    const s = at(i);
    for (let k = 0; k < 4; k++) box(s, 2.2, 0.3, 0.7, stoneM, 0, 0.2 + k * 0.3, -north * (HW - 2.35 + k * 0.65)); // 壁へ向かって上る
  }
  // 屋形舟（町の所の堀に2艘、岸に寄せて）
  for (const u of [0.3, 0.62]) {
    const i = Math.floor(town * u),
      [x, z] = side(i, -north, HW - 1.2),
      [dx, dy] = dirAt(i);
    yakata(g, x, wy[i] - 0.15, z, -Math.atan2(dy, dx));
  }
  // 西の端の石の橋
  {
    const s = at(3);
    box(s, 3.4, 0.45, 2 * HW + 4, stoneM, 0, 1.3, 0);
    for (const sg of [-1, 1]) box(s, 0.2, 0.6, 2 * HW + 4, stoneM, sg * 1.55, 1.8, 0);
  }
  placeLog("八幡堀", "land", [C[Math.floor(town / 2)]]);
  // ---------- 西の湖：八幡堀の東の先の岸に、木の船着き場と屋形舟。舟の通り道の竹の杭
  {
    // 堀の東の端から西の湖の真ん中へ向かって、水に入る所
    const e0 = P[P.length - 1],
      [cx, cy] = ll(136.112, 35.15),
      L0 = Math.hypot(cx - e0[0], cy - e0[1]),
      dx = (cx - e0[0]) / L0,
      dy = (cy - e0[1]) / L0;
    let t = 0;
    while (t < 3000 && !inInner(e0[0] + dx * t, e0[1] + dy * t)) t += 5;
    const ex = e0[0] + dx * (t - 6),
      ey = e0[1] + dy * (t - 6);
    // 船着き場：堀の口の脇、岸から水へ張り出す板の桟橋
    const px = ex * S,
      pz = ey * S,
      ry = -Math.atan2(dy, dx);
    const s = new THREE.Group();
    s.position.set(px, INNER_Y + 0.35, pz); // 内湖の水面（16-terrain-4-reeds-1-beds.js）の少し上
    s.rotation.y = ry;
    box(s, 14, 0.2, 2.4, woodM, 7, 0, 0); // 岸から沖へ
    for (let k = 1; k <= 13; k += 3) for (const sg of [-1, 1]) box(s, 0.18, 1.6, 0.18, woodM, k, -0.6, sg * 1.1);
    g.add(s);
    for (const [ox, oz] of [[6, 2.6], [11, -2.7]]) {
      const v = new THREE.Vector3(ox, 0, oz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      yakata(g, px + v.x, INNER_Y + 0.05, pz + v.z, ry + (R() - 0.5) * 0.08);
    }
    placeLog("西の湖の船着き場", "water", [[ex + dx * 40, ey + dy * 40]]);
    G.suigoPier = [ex, ey];
    // 舟の通り道：堀の口から湖の奥へ、緩く曲がる2列の竹の杭
    let x = ex + dx * 60,
      y = ey + dy * 60,
      a = Math.atan2(dy, dx) + (R() - 0.5) * 0.6;
    for (let k = 0; k < 26; k++) {
      a += (R() - 0.5) * 0.25;
      x += Math.cos(a) * 60;
      y += Math.sin(a) * 60;
      if (!inInner(x, y)) break;
      for (const sg of [-1, 1]) {
        const qx = x * S - Math.sin(a) * sg * 5,
          qz = y * S + Math.cos(a) * sg * 5,
          p = box(g, 0.09, 3.4 + R() * 0.8, 0.09, bamM, qx, INNER_Y + 0.6, qz);
        p.rotation.z = (R() - 0.5) * 0.12;
      }
    }
  }
  mergeStatic(g);
  g.traverse((o) => o.isMesh && ((o.castShadow = QUALITY.treeShadow), (o.receiveShadow = true)));
  scene.add(g);
  G.suigo = { c: C[Math.floor(town / 2)], pier: G.suigoPier }; // 確認用
  // 遠いときは描かない（建築から実寸4kmより遠い）
  const [mx, my] = C[Math.floor(C.length / 2)];
  onFrame(146, () => {
    g.visible = !isFar && Math.hypot(B.x - mx, B.y - my) < 4000;
  });
}
