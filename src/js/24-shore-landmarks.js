// 防波堤
const brk = new THREE.InstancedMesh(
  new THREE.BoxGeometry(22, 1.6, 2.2),
  solidSkin(new THREE.MeshLambertMaterial({ color: 0xa3a096 }), { joint: 5.5 }),
  breaks.length,
);
{
  const M = new THREE.Matrix4();
  breaks.forEach((b, i) => {
    M.compose(
      new THREE.Vector3(b.x * S, 0.4, b.y * S),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -b.rot, 0)),
      new THREE.Vector3(1, 1, 1),
    );
    brk.setMatrixAt(i, M);
  });
}
scene.add(brk);

// 鉄道：道筋・高架・駅を作る railLine は 24a-rail-line.js
// 湖西線：高架。湖の上に出た点は西へ押す
G.kosei = railLine(RAIL.kosei, RAIL.tunnels, RAIL.stations, { lift: 9, minLift: 6, deck: 0.9, piers: true, west: true, color: 0xa9aaa5 }); // 電車・全体地図・確認（高架のつながりの検査）で使う
// 琵琶湖線：地面の上の低い盛土（桁を下へ厚くして地面に届かせる）
G.biwako = railLine(RAIL.biwako, RAIL.biwakoTunnels, RAIL.biwakoStations, { lift: 1.6, minLift: 1.2, deck: 2.6, piers: false, west: false, color: 0x8f8a80 });
// 岸の松並木と砂浜
{
  const tr = [],
    sand = [];
  const R = rnd(55);
  for (let i = 0; i < outer.length - 1; i++) {
    const a = outer[i],
      b = outer[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / L,
      ny = (b[0] - a[0]) / L;
    if (inLake(a[0] + nx * 60, a[1] + ny * 60)) {
      nx = -nx;
      ny = -ny;
    }
    for (let s = 0; s < L; s += 90) {
      const x = a[0] + ((b[0] - a[0]) * s) / L,
        y = a[1] + ((b[1] - a[1]) * s) / L;
      if (inReeds(x, y)) continue;
      if (R() < 0.5) sand.push([x + nx * 12, y + ny * 12, Math.atan2(b[1] - a[1], b[0] - a[0])]);
      if (R() < 0.35) {
        const q = 40 + R() * 30,
          px = x + nx * q,
          py = y + ny * q;
        if (!inLake(px, py) && !inRiver(px, py) && distShore(px, py) > 25) tr.push([px, py, 0.7 + R() * 0.6]);
      }
    }
  }
  placeLog("岸の松", "land", tr);
  cardForest(
    "pine",
    tr.map(([x, y, s], i) => [x, y, landY(x, y), s * 1.1, i * 0.71]),
    10,
    13,
    QUALITY.nearTrees[0],
    QUALITY.nearTrees[1],
    QUALITY.treeShadow,
  );
  const M = new THREE.Matrix4();
  const sandTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#cdbf9e";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2500; i++) {
      const v = 150 + Math.random() * 80;
      g.fillStyle = `rgb(${v},${(v * 0.93) | 0},${(v * 0.78) | 0})`;
      g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1);
    }
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "rgba(90,80,60,.45)");
    gr.addColorStop(0.35, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })(); // 波打ち際は濡れて暗い
  const Sd = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(11, 4.5).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: sandTex }),
    sand.length,
  );
  const stones = [];
  sand.forEach(([x, y, r], i) => {
    const steep =
      terrainAt(x + Math.cos(r + 1.57) * 400, y + Math.sin(r + 1.57) * 400) > 80 ||
      terrainAt(x - Math.cos(r + 1.57) * 400, y - Math.sin(r + 1.57) * 400) > 80;
    if (!steep && R() < 0.3)
      for (let k = 0; k < 3; k++) stones.push([x + (R() - 0.5) * 80, y + (R() - 0.5) * 20]);
    if (steep) {
      M.makeScale(0, 0, 0);
      Sd.setMatrixAt(i, M);
      for (let k = 0; k < 14; k++) stones.push([x + (R() - 0.5) * 100, y + (R() - 0.5) * 35]);
      return;
    }
    M.makeScale(0, 0, 0);
    Sd.setMatrixAt(i, M);
  });
  // （砂の板 Sd は、どれも大きさ0で置いていて見えないので、景色には足さない。作る所は、乱数の順番を変えないために残す）
  // カメラのすぐ前に来た石は描かない（目の前の石が、画面を横切る大きな黒い面に見えるため）
  const St = new THREE.InstancedMesh(stoneGeo(0.35), stoneMat(9), stones.length),
    cc = new THREE.Color(); // 西岸の山際は石浜
  stones.forEach(([x, y], i) => {
    const s = 0.4 + R() * 1.2;
    M.compose(
      new THREE.Vector3(x * S, inLake(x, y) ? 0 : groundM(x, y) * S * VEX + 0.05, y * S), // 浜の高さに据える（湖の中は水際に半分沈む）
      new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, 0)),
      new THREE.Vector3(s, s * 0.6, s),
    );
    St.setMatrixAt(i, M);
    St.setColorAt(i, stoneTone(cc, R()));
  });
  scene.add(St);
}
// 浮御堂（堅田）：湖に張り出した宝形造の小堂と橋
{
  const [x, y] = shoreSnap(...ll(135.9216, 35.1099)), // 堅田の岸の点（浮御堂の位置は地理院の注記から）
    g = new THREE.Group(),
    dk = new THREE.MeshLambertMaterial({ color: 0x5a5650 }),
    wd = new THREE.MeshLambertMaterial({ color: 0x7a5a3a });
  for (const [px, pz] of [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3), wd);
    p.position.set(px, 1, pz);
    g.add(p);
  }
  const fl = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.4, 6.5), wd);
  fl.position.y = 2.4;
  g.add(fl);
  const w = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.4, 4.5), wd);
  w.position.y = 3.8;
  g.add(w);
  const r = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3, 4).rotateY(Math.PI / 4), dk);
  r.position.y = 6.5;
  g.add(r);
  const br = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 14), wd);
  br.position.set(0, 2.2, 10);
  g.add(br);
  let ang = 0,
    bd = -1;
  for (let t = 0; t < 6.28; t += 0.3) {
    const d = depth(x + Math.cos(t) * 200, y + Math.sin(t) * 200);
    if (d > bd) {
      bd = d;
      ang = t;
    }
  }
  // 岸から沖へ、水の上に出てさらに30m（実寸）の所に建てる（橋で岸とつながる）
  let off = 30;
  while (off < 600 && !inLake(x + Math.cos(ang) * off, y + Math.sin(ang) * off)) off += 10;
  off += 30;
  g.position.set((x + Math.cos(ang) * off) * S, 0, (y + Math.sin(ang) * off) * S);
  placeLog("浮御堂", "water", [[x + Math.cos(ang) * off, y + Math.sin(ang) * off]]);
  G.ukimido = [x + Math.cos(ang) * off, y + Math.sin(ang) * off, ang]; // 確認用（実寸の位置と、沖への向き）
  g.rotation.y = -ang - Math.PI / 2;
  scene.add(g);
  // 夜の灯り：湖に向いた戸口から、ろうそくのような小さな暖かい光がもれる（人は描かない。灯りだけ）
  if (LOOK.show.ukimidoLight) {
    const OFF = new THREE.Color(0x2c2620),
      ON = new THREE.Color(1.0, 0.55, 0.24).multiplyScalar(0.85),
      dm = new THREE.MeshBasicMaterial({ color: OFF }),
      door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3).rotateY(Math.PI), dm);
    door.position.set(0, 3.3, -2.27);
    g.add(door);
    const hm = new THREE.SpriteMaterial({ map: G.dotTex, color: 0xffb070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
      halo = new THREE.Sprite(hm);
    halo.scale.setScalar(3.5);
    halo.position.set(0, 3.5, -2.6);
    g.add(halo);
    onFrame(140, (f) => {
      const nt = Math.max(0, Math.min(1, (0.16 - f.day) / 0.1)), // 日が暮れてから灯る
        fl = 1 + LOOK.flicker[0] * 2 * Math.sin(f.t * 1.7) + LOOK.flicker[1] * 3 * Math.sin(f.t * 9.3 + Math.sin(f.t * 3.1)); // ろうそくの小さな揺らぎ
      dm.color.lerpColors(OFF, ON, nt * fl);
      hm.opacity = 0.2 * nt * fl;
      halo.visible = nt > 0;
    });
  }
}

// 細長い桟橋（港から沖へ）と、集落に混じる大きめの建物（集合住宅・工場）
{
  const M = new THREE.Matrix4(),
    js = [];
  for (const p of PORT_SITES) {
    let a = 0,
      bd = -1;
    for (let k = 0; k < 6.28; k += 0.2) {
      const d = inLake(p[0] + Math.cos(k) * 80, p[1] + Math.sin(k) * 80) ? depth(p[0] + Math.cos(k) * 250, p[1] + Math.sin(k) * 250) : -1; // すぐ前が水で、沖が深い向き
      if (d > bd) {
        bd = d;
        a = k;
      }
    }
    // 長さ：先が水の上に収まる長さまで縮める（狭い入江で向こう岸に届かないように）
    let len = 40;
    while (len > 8 && !inLake(p[0] + (Math.cos(a) * len) / S, p[1] + (Math.sin(a) * len) / S)) len -= 4;
    js.push([p[0], p[1], a, len]);
    placeLog("桟橋の根元", "shore", [[p[0], p[1]]]);
    placeLog("桟橋の先", "water", [[p[0] + (Math.cos(a) * len) / S, p[1] + (Math.sin(a) * len) / S]]);
  }
  // 桟橋：板を横に並べた床（長さに合わせて板の模様を繰り返す）と、両側の杭、先の灯り。
  // 夜も真っ黒の帯にならないよう、少しだけ自らの明るさを持たせる
  // 薄い板の床を、下の2本の桁が受ける
  const pierG = noRnd(() => uniteGeo([new THREE.BoxGeometry(1, 0.13, 2.2).translate(0.5, 0.11, 0), new THREE.BoxGeometry(1, 0.24, 0.2).translate(0.5, -0.075, 0.78), new THREE.BoxGeometry(1, 0.24, 0.2).translate(0.5, -0.075, -0.78)])),
    J = new THREE.InstancedMesh(pierG, solidSkin(new THREE.MeshLambertMaterial({ color: 0xa2927a, emissive: 0x16130f }), { joint: 0.32, wood: true }), js.length);
  // 杭：両側に4mおき。水の中へ下ろす
  const posts = [];
  js.forEach(([x, y, a, len]) => {
    for (let s = 2; s < len; s += 4)
      for (const side of [-1, 1]) posts.push([x * S + Math.cos(a) * s - Math.sin(a) * side * 1.05, y * S + Math.sin(a) * s + Math.cos(a) * side * 1.05]);
  });
  const PI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 2.2, 6).translate(0, -0.25, 0), new THREE.MeshLambertMaterial({ color: 0x5a4c3c, emissive: 0x0e0b08 }), Math.max(1, posts.length));
  posts.forEach(([px, pz], i) => {
    M.makeTranslation(px, -0.2, pz); // 床の下から水の中へ
    PI.setMatrixAt(i, M);
  });
  PI.count = posts.length;
  scene.add(PI);
  // 先の灯り：夜に灯る小さな灯
  const lampM = new THREE.MeshBasicMaterial({ color: 0x3a3a36 }),
    LP = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), lampM, Math.max(1, js.length)),
    LPOLE = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 5).translate(0, 0.8, 0), new THREE.MeshLambertMaterial({ color: 0x6a6a66 }), Math.max(1, js.length));
  js.forEach(([x, y, a, len], i) => {
    const tx = x * S + Math.cos(a) * (len - 0.6),
      tz = y * S + Math.sin(a) * (len - 0.6);
    M.makeTranslation(tx, 1.07, tz);
    LPOLE.setMatrixAt(i, M);
    M.makeTranslation(tx, 2.75, tz);
    LP.setMatrixAt(i, M);
  });
  LP.count = LPOLE.count = js.length;
  scene.add(LP, LPOLE);
  const LAMP_DAY = new THREE.Color(0x3a3a36),
    LAMP_NIGHT = new THREE.Color(0xffe2b0).multiplyScalar(2.2);
  onFrame(125, (f) => lampM.color.lerpColors(LAMP_DAY, LAMP_NIGHT, Math.min(1, Math.max(0, (0.2 - f.day) / 0.1)))); // 桟橋の先の灯り
  js.forEach(([x, y, a, len], i) => {
    M.compose(
      new THREE.Vector3(x * S, 0.95, y * S),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)),
      new THREE.Vector3(len, 1, 1),
    );
    J.setMatrixAt(i, M);
  });
  scene.add(J);
  const big = houses.filter((h, i) => i % 41 === 0 && distShore(h.x, h.y) > 300),
    BG = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      new THREE.MeshLambertMaterial({
        color: 0xd8d4cc,
        map: cvTex(64, 64, (g, w, h) => {
          g.fillStyle = "#fff";
          g.fillRect(0, 0, w, h);
          g.fillStyle = "#5a6470";
          for (let y = 6; y < h; y += 14) for (let x = 4; x < w; x += 12) g.fillRect(x, y, 7, 6);
        }),
      }),
      big.length,
    ),
    c = new THREE.Color();
  {
    const BR = new THREE.InstancedMesh(roofHip, roofM, big.length);
    big.forEach((h, i) => {
      const tall = i % 3 === 0;
      M.compose(
        new THREE.Vector3(h.x * S + 6, 0.6 + h.ground * S * VEX + (tall ? 9 : 5), h.y * S + 6),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
        new THREE.Vector3(tall ? 16 : 18, tall ? 2.5 : 3, tall ? 7 : 11),
      );
      BR.setMatrixAt(i, M);
      BR.setColorAt(i, new THREE.Color(ROOF_COLS[i % 4]));
    });
    scene.add(BR);
  }
  big.forEach((h, i) => {
    const tall = i % 3 === 0;
    M.compose(
      new THREE.Vector3(h.x * S + 6, 0.6 + h.ground * S * VEX, h.y * S + 6),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(tall ? 16 : 18, tall ? 9 : 5, tall ? 7 : 11),
    );
    BG.setMatrixAt(i, M);
    BG.setColorAt(i, c.set(tall ? 0xc8c4ba : [0xb8bcc0, 0xcfc6b6, 0xbdb6a8][i % 3]));
  });
  scene.add(BG);
}


// 内湖のまわりの木（ヤナギとメタセコイア。秋に色づく）
const shoreTrees = [];
{
  const R = rnd(919);
  innerPolys.forEach((p) => {
    for (let i = 0; i < p.length - 1; i += 2) {
      const a = p[i];
      if (R() < 0.5) {
        const px = a[0] + (R() - 0.5) * 80,
          py = a[1] + (R() - 0.5) * 80;
        if (!inLake(px, py) && !inInner(px, py)) shoreTrees.push([px, py, R() < 0.5]);
      }
    }
  });
}
placeLog("内湖のまわりの木", "land", shoreTrees);
// 背の高い木と、低く広がった木。季節の色は山の木と同じ（49-frame-sky-light.js）
noRnd(() => {
  const at = (hi) => shoreTrees.map((p, i) => [p, i]).filter(([p]) => !!p[2] === hi).map(([[x, y], i]) => [x, y, landY(x, y) - 0.1, 0.82 + ((i * 7) % 9) * 0.045, i * 0.37]);
  cardForest("broad", at(true), 7.4, 6.5, QUALITY.nearTrees[0], QUALITY.nearTrees[1], false);
  cardForest("broad", at(false), 6, 8.5, QUALITY.nearTrees[0], QUALITY.nearTrees[1], false);
});
