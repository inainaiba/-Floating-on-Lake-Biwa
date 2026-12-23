/* ---------- 竹生島の港：南の岸のコンクリートの岸壁、宝厳寺へ上る石段と朱の手すり、石の鳥居、
   岸から沖へ出る浮き桟橋と、右手の短い突堤、岸壁の脇の小さな土産物屋。防波堤の囲いはない（25-harbors.js で除く） ---------- */
G.chikubuPort = (() => {
  const site = PORT_SITES[1];
  if (!site) return null;
  const R = rndFor("chikubu-port");
  // 沖の向き：250m先がいちばん深い向き（港の囲いと同じ決め方）
  let a = 0,
    bd = -1;
  for (let k = 0; k < 6.28; k += 0.1) {
    const d = depth(site[0] + Math.cos(k) * 250, site[1] + Math.sin(k) * 250);
    if (d > bd) (bd = d), (a = k);
  }
  const ux = Math.cos(a),
    uz = Math.sin(a), // 沖へ
    tx = -uz,
    tz = ux, // 岸に沿う
    ry = Math.atan2(ux, uz), // 箱の奥行き（z）を沖へ向ける回り
    px = site[0] * S,
    pz = site[1] * S;
  const g = new THREE.Group();
  scene.add(g);
  const concM = solidSkin(new THREE.MeshStandardMaterial({ color: 0xa4a29a, roughness: 0.95 }), { joint: 6, axis: [tx, tz] }),
    stepM = new THREE.MeshStandardMaterial({ color: 0x8e8a80, roughness: 1 }),
    darkM = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.8 }),
    floatM = new THREE.MeshStandardMaterial({ color: 0xc4c0b6, roughness: 0.8 }),
    redM = new THREE.MeshStandardMaterial({ color: 0xc23a22, roughness: 0.7 }),
    stoneM = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 0.95 }),
    wallM = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.9 }),
    woodM = new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: 1 }),
    roofM = new THREE.MeshStandardMaterial({ color: 0x4e5258, roughness: 0.7, map: G.roofTex || null });
  // 岸からの距離 o（沖が正）と岸沿いの位置 s で置く
  const at = (o, s) => [px + ux * o + tx * s, pz + uz * o + tz * s];
  const add = (geo, m, o, s, y, rot = ry) => {
    const [x, z] = at(o, s),
      me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z);
    me.rotation.y = rot;
    me.castShadow = me.receiveShadow = QUALITY.treeShadow;
    g.add(me);
    return me;
  };
  // 岸壁：岸に沿って長いコンクリートの箱（天端は水面から1.3）。前の縁に係船柱
  add(new THREE.BoxGeometry(56, 4.4, 9), concM, 1.5, -4, -0.9);
  for (let s = -28; s <= 20; s += 8) add(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 8), darkM, 5.6, s, 1.6);
  // 岸壁の左に続く低い護岸
  add(new THREE.BoxGeometry(40, 3, 3), concM, 0.5, -52, -0.6);
  // 石段：岸壁の奥から山へ。両脇に朱の手すり
  const SW = 9;
  for (let i = 0; i < 9; i++) {
    const top = 1.3 + (i + 1) * 0.9,
      o = -3.6 - i * 1.4;
    add(new THREE.BoxGeometry(SW, top + 1, 1.4), stepM, o, 0, top / 2 - 0.5);
    for (const k of [-1, 1]) add(new THREE.BoxGeometry(0.12, 1, 0.12), redM, o, (k * SW) / 2, top + 0.5);
    for (const k of [-1, 1]) add(new THREE.BoxGeometry(0.1, 0.1, 1.45), redM, o, (k * SW) / 2, top + 1);
  }
  // 石段の下の石の鳥居
  {
    const H = 4.2,
      Wd = 4.2;
    for (const k of [-1, 1]) add(new THREE.CylinderGeometry(0.22, 0.26, H, 8), stoneM, -2.2, (k * Wd) / 2, 1.3 + H / 2);
    add(new THREE.BoxGeometry(Wd + 2, 0.3, 0.5), stoneM, -2.2, 0, 1.3 + H + 0.15);
    add(new THREE.BoxGeometry(Wd + 0.8, 0.25, 0.3), stoneM, -2.2, 0, 1.3 + H - 0.8);
  }
  // 浮き桟橋：岸壁から渡り板で沖へ。下に黒い浮き
  add(new THREE.BoxGeometry(2.2, 0.2, 4), woodM, 7.5, 8, 1.0);
  add(new THREE.BoxGeometry(5, 0.6, 22), floatM, 20.5, 8, 0.45);
  add(new THREE.BoxGeometry(4.6, 0.8, 21), darkM, 20.5, 8, -0.15);
  for (let o = 12; o <= 30; o += 6) for (const k of [-1, 1]) add(new THREE.CylinderGeometry(0.15, 0.15, 1.2, 6), darkM, o, 8 + k * 2.4, 1.2);
  // 右手の短い突堤
  add(new THREE.BoxGeometry(6, 3.2, 14), concM, 12, 26, -0.4);
  placeLog("竹生島の岸壁", "shore", [[site[0], site[1]]]);
  placeLog("竹生島の浮き桟橋", "water", [[(px + ux * 31 + tx * 8) / S, (pz + uz * 31 + tz * 8) / S]]);
  // 岸壁の左の土産物屋：白い壁に瓦屋根、軒先の庇
  for (const [s, w] of [
    [-16, 8],
    [-26, 7],
  ]) {
    const d = 5.5,
      h = 3.4 + R() * 0.6;
    add(new THREE.BoxGeometry(w, h + 2, d), wallM, -3, s, 0.3 + h / 2);
    add(new THREE.BoxGeometry(w, 0.12, 1.4), roofM, 0.2, s, 1.3 + 2.6);
    const r = gable(w + 0.8, d + 1, 1.6, roofM);
    const [x, z] = at(-3, s);
    r.position.set(x, 1.3 + h, z);
    r.rotation.y = ry;
    g.add(r);
  }
  mergeStatic(g);
  return { g, a };
})();
