/* ---------- 近江八景「石山の秋月」：秋の月の明るい夜、湖の南の端に月見の舟が一艘浮かぶ（2026年12月） ----------
   石山寺は瀬田川の谷の奥にあって、湖からは見えない。そのかわり、石山寺のある南の奥、瀬田川の口の手前に、
   軒に提灯を下げた小さな屋形舟が一艘、錨を下ろして月を待つ。人は描かない（障子の明かりと提灯だけ）。
   舟は風に舳先を向けてゆっくり向きを変え、波に小さく揺れる。
   9〜10月の、月が半分より満ちた晴れた夜の、日が沈んでから夜更け（23時半ごろ）まで。
   月の位置と満ち欠けは 04-clock.js の astro、夜空の月と水面の月の道は 13-sky-0-colors.js・14-water-*.js。
   入切は LOOK.show.ishiyama・LOOK.months.ishiyama。舟は初めて出る夜に作る（読み込みを重くしないため） */
{
  // 錨を下ろす所：瀬田川の口の手前の湖の上（水深1m以上、岸から120m以上、ヨシ原にかからない）。
  // 矢橋の帰帆（43i-kihan.js）の道筋（打出の浜→矢橋）より南
  const [AX, AY] = (() => {
    const [x0, y0] = ll(135.902, 34.998);
    for (let r = 0; r < 2500; r += 30)
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2,
          x = x0 + Math.cos(a) * r,
          y = y0 + Math.sin(a) * r;
        if (inLake(x, y) && isleH(x, y) === null && !inReeds(x, y) && depth(x, y) >= 1 && distShore(x, y, 121) >= 120) return [x, y];
      }
    return [x0, y0];
  })();
  placeLog("石山の秋月の月見舟", "water", [[AX, AY]]);
  let B_ = null; // 初めて出るときに作る { g, glow, col, lampM, paperM, k, yaw, n }
  G.ishiyama = { at: [AX, AY], boat: () => B_ }; // 確認用（?debug のとき外から見える）
  const LAMP = new THREE.Color(0xffb070).multiplyScalar(1.5), // 提灯の灯り（少し1より明るくして、にじませる）
    PAPER = new THREE.Color(0xffc77a).multiplyScalar(0.45); // 障子の明かり（ほのか）
  function build() {
    const g = new THREE.Group(),
      M = (c) => new THREE.MeshLambertMaterial({ color: c }),
      wood = M(0x3a2c20),
      dark = M(0x1e1813),
      roofM = M(0x2a241e),
      lampM = new THREE.MeshBasicMaterial({ color: 0x000000 }),
      paperM = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
    const box = (w, h, d, m, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
    // 舟（長さ約8m）：船体と、反り上がった舳先（+x）
    box(7, 0.7, 2.1, wood, -0.4, 0.15, 0);
    box(1.6, 0.6, 1.5, wood, 3.6, 0.32, 0).rotation.z = 0.28;
    box(7.2, 0.1, 2.2, dark, -0.4, 0.52, 0); // 舷の縁
    // 屋形：四隅の柱、障子（両側と艫側。中から明かりがもれる）、低い屋根
    for (const [x, z] of [
      [-2.9, -0.95],
      [-2.9, 0.95],
      [1.3, -0.95],
      [1.3, 0.95],
    ])
      box(0.12, 1.6, 0.12, dark, x, 1.35, z);
    for (const z of [-0.95, 0.95]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 0.9), paperM);
      p.position.set(-0.8, 1.05, z);
      g.add(p);
    }
    {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), paperM);
      p.rotation.y = Math.PI / 2;
      p.position.set(-2.9, 1.05, 0);
      g.add(p);
    }
    box(5.0, 0.14, 2.5, roofM, -0.8, 2.2, 0);
    box(4.6, 0.18, 0.18, roofM, -0.8, 2.34, 0); // 棟
    // 提灯：軒の両側に4つずつ
    const lamps = [];
    for (let i = 0; i < 4; i++)
      for (const z of [-1.3, 1.3]) {
        const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), lampM);
        o.scale.y = 1.35;
        o.position.set(-2.5 + i * 1.15, 1.85, z);
        g.add(o);
        lamps.push(o.position);
      }
    // 遠くからも見えるように、提灯の位置に小さな光の点（画面の画素の大きさ）を重ねる
    const pos = new Float32Array(lamps.length * 3),
      col = new THREE.BufferAttribute(new Float32Array(lamps.length * 3), 3),
      gg = new THREE.BufferGeometry();
    lamps.forEach((p, i) => pos.set([p.x, p.y, p.z], i * 3));
    gg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    gg.setAttribute("color", col);
    const glow = new THREE.Points(gg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: G.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    glow.frustumCulled = false;
    g.add(glow);
    g.visible = false;
    scene.add(g);
    B_ = { g, glow, col, lampM, paperM, k: 0, yaw: 0, n: lamps.length };
  }
  const inSeason = (mo) => {
    const [a, b] = LOOK.months.ishiyama;
    return mo >= a && mo <= b;
  };
  onFrame(142, (f) => {
    const c = f.c,
      h = c.phase * 24,
      full = 1 - Math.abs(skyU.uMp.value - 0.5) * 2, // 月の満ち具合（満月 1、新月 0）
      want =
        LOOK.show.ishiyama && !isFar && inSeason(c.month) && full > 0.5 && (f.wxNow.rain || 0) < 0.2 && f.wxNow.gray < 0.6 && !f.wxNow.storm
          ? Math.min(1, Math.max(0, (0.12 - f.day) / 0.08)) * (h > 12 ? 1 : Math.max(0, 1 - (h + 0.5) / 0.5)) // 夜更け（23時半〜0時）に去る
          : 0;
    if (want > 0 && !B_) {
      build();
      B_.k = want; // 初めて出るときは、もう灯っている（夜に湖へ出たとき、舟はもうそこにいる）
    }
    if (!B_) return;
    B_.k += (want - B_.k) * Math.min(1, f.dt * 0.5); // ゆっくり現れ、ゆっくり消える
    const on = B_.k > 0.01;
    B_.g.visible = on;
    if (!on) return;
    const k = B_.k,
      t = f.t;
    // 錨を下ろした舟：舳先を風上へ向け、ゆっくり向きを変える。波に小さく揺れる
    const wy = Math.atan2(-f.W.y, -f.W.x) + 0.35 * Math.sin(t * 0.045) + 0.15 * Math.sin(t * 0.11 + 1.3);
    B_.yaw += (wy - B_.yaw) * Math.min(1, f.dt * 0.05);
    B_.g.position.set(AX * S + Math.sin(t * 0.03) * 1.5, 0.05 * Math.sin(t * 0.9) - 0.15, AY * S + Math.cos(t * 0.025) * 1.5);
    B_.g.rotation.set(0.025 * Math.sin(t * 0.7 + 0.5), -B_.yaw, 0.02 * Math.sin(t * 0.55));
    // 灯り：提灯はろうそくのように揺らぎ、障子はほのかに
    const fl = 1 + 0.06 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 7.9 + Math.sin(t * 2.3));
    B_.lampM.color.copy(LAMP).multiplyScalar(k * fl);
    B_.paperM.color.copy(PAPER).multiplyScalar(k * (0.95 + 0.05 * fl));
    B_.glow.material.opacity = 0.7 * k;
    const a = B_.col.array;
    for (let i = 0; i < B_.n; i++) {
      const v = 1 + 0.08 * Math.sin(t * 1.1 + i * 1.7) + 0.06 * Math.sin(t * 6.3 + i * 2.9);
      a[i * 3] = v;
      a[i * 3 + 1] = 0.7 * v;
      a[i * 3 + 2] = 0.38 * v;
    }
    B_.col.needsUpdate = true;
  });
}
