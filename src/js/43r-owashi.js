/* ---------- 山本山のオオワシ（2026年12月） ----------
   湖北の山本山には、同じ1羽のオオワシが20年あまり、毎冬シベリアから戻ってくる。
   冬（12〜2月）、山本山の頂の近く、湖の側の松の梢に大きな鳥が1羽とまっている。
   一日に一度、昼前に枝を離れ、湖の上を大きくゆっくり一回りして、また同じ枝へ戻る（時刻は共有時計で決まる。見る人みな同じ）。
   白い肩と尾、黄色い嘴。見えやすいよう実物の約3倍の大きさ。入切は LOOK.show.owashi */
if (LOOK.show.owashi) {
  const VIS = 3;
  // 止まる松：山本山の湖側のふもと、岸の際（03b-meisho-sites.js の OWASHI。まわりの木はどけてある）
  const TOP = [10921, -25399], // 山本山の頂（実寸）
    [PX, PY] = OWASHI,
    gy = landY(PX, PY);
  const brown = new THREE.MeshLambertMaterial({ color: 0x3a2c22 }),
    white = new THREE.MeshLambertMaterial({ color: 0xece8de }),
    yellow = new THREE.MeshLambertMaterial({ color: 0xe0a830 }),
    pineB = new THREE.MeshLambertMaterial({ color: 0x5a4a3c, emissive: 0x16110c }),
    pineL = new THREE.MeshLambertMaterial({ color: 0x45633b, emissive: 0x131c10 });
  // 松：幹と、平たい葉の固まり。梢の横に張り出した枝にワシがとまる
  const pine = new THREE.Group();
  pine.position.set(PX * S, gy - 0.5, PY * S);
  {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.75, 22, 6), pineB);
    tr.position.y = 11; // まわりの森から梢が抜け出る高い松
    tr.rotation.z = 0.05;
    pine.add(tr);
    // 葉の固まり：枝先ごとに平たい固まりを、高さと向きをずらして（段々に重ねない）
    for (let k = 0; k < 9; k++) {
      const y = 16 + k * 0.75,
        r = 2.3 - k * 0.15,
        a = k * 2.4,
        p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), pineL);
      p.position.set(Math.cos(a) * (1.4 - k * 0.1), y, Math.sin(a) * (1.4 - k * 0.1));
      p.scale.set(r, r * 0.62, r * 0.85);
      p.rotation.y = a;
      pine.add(p);
    }
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 5, 5), pineB);
    br.rotation.z = Math.PI / 2 - 0.15;
    br.position.set(-2.4, 19, 0); // 湖の側（西）へ張り出す枯れ枝
    pine.add(br);
  }
  mergeStatic(pine);
  scene.add(pine);
  const PERCH = new THREE.Vector3(PX * S - 4.2, gy - 0.5 + 19.4, PY * S);
  placeLog("山本山のオオワシの松", "land", [[PX, PY]]);
  // とまっている姿（実寸m）：立った胴、白い肩、白いくさび形の尾、黄色い太い嘴
  const perched = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), brown);
    body.scale.set(1, 1.7, 0.95);
    body.position.y = 0.42;
    perched.add(body);
    for (const sg of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), white);
      sh.position.set(-0.02, 0.62, sg * 0.24);
      sh.scale.set(1.4, 0.8, 0.6);
      perched.add(sh);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 5), brown);
    head.position.set(0.06, 0.88, 0);
    perched.add(head);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), yellow);
    bk.rotation.z = -Math.PI / 2 - 0.4;
    bk.position.set(0.22, 0.84, 0);
    perched.add(bk);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 4), white);
    tail.position.set(-0.12, 0.05, 0);
    tail.rotation.z = 0.25;
    perched.add(tail);
  }
  // 飛ぶ姿：横に長い板の翼（先が少し上に反る）、白い肩の帯、白い尾。+x が前
  const flying = new THREE.Group(),
    wings = [];
  {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), brown);
    body.scale.set(1.9, 0.8, 0.8);
    flying.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 5), brown);
    head.position.set(0.55, 0.04, 0);
    flying.add(head);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), yellow);
    bk.rotation.z = -Math.PI / 2;
    bk.position.set(0.76, 0.02, 0);
    flying.add(bk);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 4), white);
    tail.rotation.z = Math.PI / 2;
    tail.scale.set(1, 1, 0.35);
    tail.position.set(-0.75, 0, 0);
    flying.add(tail);
    for (const sg of [-1, 1]) {
      const w = new THREE.Group();
      const in_ = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 1.15).translate(0, 0, sg * 0.58), brown);
      w.add(in_);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.7).translate(0.2, 0.01, sg * 0.45), white); // 白い肩
      w.add(band);
      const out = new THREE.Group();
      out.position.z = sg * 1.15;
      out.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.95).translate(-0.04, 0, sg * 0.47), brown));
      w.add(out);
      w.userData = { sg, out };
      flying.add(w);
      wings.push(w);
    }
  }
  for (const g of [perched, flying]) {
    g.scale.setScalar(VIS);
    g.traverse((o) => o.isMesh && (o.castShadow = true));
    scene.add(g);
  }
  // 湖の上の回る道：松から西の湖の上へ。中心と半径（作品の長さ）
  const C = new THREE.Vector3((TOP[0] - 2300) * S, 0, PY * S),
    RAD = 140,
    ALT = 38;
  const T0 = 0.4, // 飛び立つ時刻（一日の割合）
    T1 = 0.47; // 戻る時刻
  // u（0〜1）の位置：0〜0.22 湖へ下りて、0.22〜0.82 大きく一回り、0.82〜1 松へ戻る
  const a0 = Math.PI; // 回り始めは中心の東（松の側）
  const ring = (a) => new THREE.Vector3(C.x + Math.cos(a) * RAD, ALT, C.z - Math.sin(a) * RAD);
  const ease = (x) => x * x * (3 - 2 * x);
  const st = ring(a0 - Math.PI);
  function pos(u, out) {
    // 円の入口は中心の東（a = 0 の向きが東になるよう、ring は a0-π から回る）
    if (u < 0.22) {
      const k = ease(u / 0.22);
      out.lerpVectors(PERCH, st, k);
      out.y += Math.sin(Math.PI * k) * 8; // 枝を離れて、少し持ち上がってから
      return out;
    }
    if (u < 0.82) return out.copy(ring(a0 - Math.PI + ((u - 0.22) / 0.6) * Math.PI * 2));
    const k = ease((u - 0.82) / 0.18);
    out.lerpVectors(st, PERCH, k);
    out.y += Math.sin(Math.PI * k) * 10;
    return out;
  }
  const P = new THREE.Vector3(),
    P2 = new THREE.Vector3(),
    inWinter = (mo) => mo === 11 || mo === 0 || mo === 1;
  G.owashi = { perch: [PX, PY], P: PERCH, bird: perched, fly: (u) => (G.owashiU = u) }; // 確認用（?debug で u を決めて飛ばせる）
  onFrame(147, (f) => {
    const w = inWinter(f.c.month) && !isFar;
    pine.visible = !isFar;
    if (!w) {
      perched.visible = flying.visible = false;
      return;
    }
    const ph = f.c.phase,
      u = G.owashiU != null ? G.owashiU : ph > T0 && ph < T1 ? (ph - T0) / (T1 - T0) : -1;
    if (u < 0) {
      perched.visible = true;
      flying.visible = false;
      perched.position.copy(PERCH);
      perched.rotation.y = Math.PI; // 湖（西）を向いて
      perched.rotation.z = 0;
      return;
    }
    perched.visible = false;
    flying.visible = true;
    pos(u, P);
    pos(Math.min(1, u + 0.002), P2);
    if (P2.distanceToSquared(P) < 1e-6) pos(Math.max(0, u - 0.002), P2), P2.sub(P).negate().add(P);
    flying.position.copy(P);
    const dx = P2.x - P.x,
      dz = P2.z - P.z,
      dy = P2.y - P.y;
    flying.rotation.set(0, 0, 0);
    flying.rotation.order = "YZX";
    flying.rotation.y = -Math.atan2(dz, dx);
    flying.rotation.z = Math.atan2(dy, Math.hypot(dx, dz));
    const onRing = u > 0.22 && u < 0.82;
    flying.rotation.x = onRing ? 0.28 : 0; // 回るあいだは内へ傾く
    // 羽ばたき：飛び立ちと戻りだけ、ゆっくり数回。回るあいだは翼を広げて滑る
    const flap = onRing ? 0.04 * Math.sin(f.t * 0.8) : 0.45 * Math.sin(f.t * 4.2);
    for (const wg of wings) {
      const sg = wg.userData.sg;
      wg.rotation.x = sg * (0.08 + flap);
      wg.userData.out.rotation.x = sg * (0.12 + flap * 0.6); // 翼の先が少し上へ
    }
  });
}
