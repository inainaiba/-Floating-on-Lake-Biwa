/* ---------- 淡水真珠の棚（赤野井湾） ----------
   琵琶湖だけにすむイケチョウガイで育てる、びわ湖真珠の棚。浅い水に杭を打ち、竹を渡して、貝の籠を水の中へ吊るす。
   水の上に見えるのは、低い杭と竹の列、まわりの囲いだけ。棚のそばに、杭の上の小さな番小屋と、つないだ木の舟。
   場所と向きは 03b-meisho-sites.js の PEARLS（航空写真に写る囲い） ---------- */
if (LOOK.show.pearls) {
  const root = new THREE.Group(),
    R = rndFor("pearls"),
    r2 = (a) => (R() - 0.5) * 2 * a,
    mat = (c) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.14) }),
    bamboo = [0x8a8068, 0x9a8f74, 0x7b7460, 0x857c6a].map(mat),
    wet = mat(0x5a5345),
    pole = new THREE.CylinderGeometry(0.045, 0.06, 1, 6, 1, true).translate(0, 0.5, 0),
    ball = new THREE.SphereGeometry(0.17, 10, 6),
    floats = [mat(0xb9bcb6), mat(0x7d8a8e), mat(0xb0a58a)],
    up = new THREE.Vector3(0, 1, 0),
    // a から b へ渡す丸い棒（太さは k 倍）
    rod = (a, b, m, k = 1) => {
      const o = new THREE.Mesh(pole, m),
        d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        L = d.length();
      o.position.set(...a);
      o.quaternion.setFromUnitVectors(up, d.divideScalar(L));
      o.scale.set(k, L, k);
      return o;
    },
    any = () => bamboo[Math.floor(R() * bamboo.length)];
  let hut = null;
  noRnd(() => {
    for (const [x, y, deg, W, D] of PEARLS) {
      const g = new THREE.Group(),
        a = (deg * Math.PI) / 180,
        dp = 1.6,
        // 杭：水の下から h の高さまで。水際は濡れて暗い
        stake = (u, v, h, k = 1) => {
          const e = [u + r2(0.1), h, v + r2(0.1)];
          g.add(rod([u, -dp, v], [u + (e[0] - u) * 0.72, h * 0.3, v + (e[2] - v) * 0.72], wet, k * 1.06), rod([u + (e[0] - u) * 0.72, h * 0.3, v + (e[2] - v) * 0.72], e, any(), k));
          return e;
        };
      // まわりの囲い：細い竹と、網の上の縄
      const N = [Math.round(W / 2.1), Math.round(D / 2.1)],
        ringP = [];
      for (let i = 0; i < N[0]; i++) ringP.push([(i / N[0] - 0.5) * W, -D / 2]);
      for (let i = 0; i < N[1]; i++) ringP.push([W / 2, (i / N[1] - 0.5) * D]);
      for (let i = 0; i < N[0]; i++) ringP.push([(0.5 - i / N[0]) * W, D / 2]);
      for (let i = 0; i < N[1]; i++) ringP.push([-W / 2, (0.5 - i / N[1]) * D]);
      const tops = ringP.map(([u, v]) => stake(u, v, 1 + R() * 0.7, 0.8));
      tops.forEach((p, i) => {
        const q = tops[(i + 1) % tops.length];
        g.add(rod([p[0], 0.42, p[2]], [q[0], 0.42 + r2(0.05), q[2]], wet, 0.3));
      });
      // 棚：2つのまとまりに、竹を渡した列。ところどころ欠けていて、浮き玉が下がる
      const rows = Math.floor((D - 5) / 2.9);
      for (const s of [-1, 1])
        for (let j = 0; j < rows; j++) {
          if (R() < 0.08) continue;
          const v = ((j + 0.5) / rows - 0.5) * (D - 4),
            u0 = s * 1.5,
            u1 = s * (W / 2 - 1.6 - R() * 0.8),
            n = Math.max(3, Math.round(Math.abs(u1 - u0) / 2.3)),
            y0 = 0.2 + R() * 0.1;
          for (let i = 0; i <= n; i++) stake(u0 + ((u1 - u0) * i) / n, v, 0.45 + R() * 0.4, 0.9);
          g.add(rod([u0, y0, v + 0.07], [u1, y0 + r2(0.05), v + 0.07], any(), 0.85));
          for (let i = 0; i < n; i++)
            if (R() < 0.34) {
              const b = new THREE.Mesh(ball, floats[Math.floor(R() * 3)]);
              b.position.set(u0 + ((u1 - u0) * (i + 0.5)) / n, 0.03, v - 0.12);
              g.add(b);
            }
        }
      g.position.set(x * S, 0, y * S);
      g.rotation.y = -a;
      root.add(g);
      placeLog("真珠の棚", "water", [[x, y]]);
      if (!hut) hut = { g, W, D, x, y, a };
    }
    // 番小屋：杭の上の板張りの小屋。片流れのトタン屋根と、舟をつける小さな床
    {
      const { g, W } = hut,
        q = new THREE.Group(),
        box = (w, h, d, m, x, y, z) => {
          const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
          o.position.set(x, y + h / 2, z);
          q.add(o);
          return o;
        },
        board = mat(0xa79d8a),
        dark = mat(0x6c675d);
      for (const u of [-1.7, 0, 1.7]) for (const v of [-1.3, 1.3]) q.add(rod([u, -1.6, v], [u, 0.95, v], wet, 1.6));
      box(5, 0.12, 3.4, mat(0x9a917f), 0.5, 0.95, 0);
      box(3.4, 1.9, 2.4, board, 0, 1.07, 0);
      for (let i = 0; i < 9; i++) box(0.03, 1.86, 2.44, dark, -1.6 + i * 0.4, 1.08, 0);
      box(0.9, 1.6, 0.05, dark, 0.8, 1.1, 1.23);
      box(0.8, 0.55, 0.05, mat(0x6d7f86), -0.8, 1.85, 1.23);
      const rf = box(4, 0.08, 3.1, mat(0x7f8b8f), 0, 3.02, 0);
      rf.rotation.x = 0.13;
      q.position.set(-W / 2 - 4.2, 0, 2);
      q.rotation.y = 1.2;
      g.add(q);
    }
    mergeStatic(root);
    scene.add(root);
  });
  // つないだ木の舟：番小屋の床のそばで、波にゆっくり揺れる
  const boat = noRnd(() => new THREE.Mesh(SMALL_BOAT.wood, SMALL_BOAT.mat)),
    c = Math.cos(hut.a),
    s = Math.sin(hut.a),
    u = -hut.W / 2 - 8,
    v = 4.5;
  boat.position.set(hut.x * S + u * c - v * s, 0, hut.y * S + u * s + v * c);
  boat.rotation.order = "YXZ";
  boat.castShadow = true;
  scene.add(boat);
  onFrame(101, (f) => {
    const p = boat.position,
      d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
    root.visible = d < 900;
    if (!(boat.visible = d < 420)) return;
    p.y = waveH(p.x, p.z, f.t) + 0.03;
    boat.rotation.set(0.02 * Math.sin(f.t * 0.7), -hut.a + 0.5 + 0.05 * Math.sin(f.t * 0.19), 0.03 * Math.sin(f.t * 0.93 + 1));
  });
}
