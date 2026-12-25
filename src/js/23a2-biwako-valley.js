/* ---------- びわ湖バレイ（比良山地の打見山・蓬莱山） ----------
   湖の西の空に、木のない草の尾根と、そこへ上る白いロープウェイが見える。冬は斜面だけが白い。
   草の斜面 VALLEY_PIC は、道や田と同じ真上からの絵に描く（23b-land-picture.js）。場所は 03b-meisho-sites.js の VALLEY（木もどける）。
   ロープウェイは昼（9〜17時）だけ、2台がすれ違いながらゆっくり上り下りする。風の強い日・雨の強い日は止まる ---------- */
// 斜面の帯：点を結ぶ帯（縁は絵を描くときに、雑音でほぐす）
const VALLEY_PIC = noRnd(() => {
  const P = [],
    A = [];
  if (LOOK.show.valley)
    for (const { w, pts } of VALLEY.slopes)
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[i + 1],
          L = Math.hypot(bx - ax, by - ay),
          ux = (bx - ax) / L,
          uy = (by - ay) / L,
          h = w * 1.5;
        // 両の端を半円に丸めるため、帯を h だけ延ばして、端からの距離（aS）を渡す：x 横の位置・y 縦の位置・z 長さ（どれも幅の半分を1として）
        const v = (s, t) => (P.push((ax + ux * t - uy * s) * S, (ay + uy * t + ux * s) * S, 0), A.push(s / w, t / w, L / w));
        v(-h, -h), v(h, -h), v(h, L + h), v(-h, -h), v(h, L + h), v(-h, L + h);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aS", new THREE.Float32BufferAttribute(A, 3));
  return g;
});
if (LOOK.show.valley)
  noRnd(() => {
    const SPEED = 2.6, // 1秒に進む長さ（作品の単位。実物の速さを景色の縮尺に合わせて、さらにゆっくり）
      REST = 26, // 駅で待つ秒数
      at = ([x, y]) => new THREE.Vector3(x * S, landY(x, y), y * S),
      A = at(VALLEY.low),
      B = at(VALLEY.top),
      D = Math.hypot(B.x - A.x, B.z - A.z),
      yaw = Math.atan2(B.x - A.x, B.z - A.z), // 駅の向き（ロープの向きに）
      lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }),
      white = lam(0xe6e6e1),
      wall = lam(0xb9b5a9), // 山麓駅：木立の中で浮かない、灰みの壁
      roof = lam(0x59615f),
      grey = lam(0x8f979b),
      wood = lam(0x9a7c5a),
      glass = lam(0x6f8794, { emissive: 0x141c20 }),
      g = new THREE.Group();
    const box = (o, w, h, d, m, x, y, z) => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), m);
      q.position.set(x, y, z);
      o.add(q);
      return q;
    };
    // 支柱：地面から立つ2本足の鉄塔（実物は3基）。ロープは、支柱の頭をゆるくたわんで結ぶ
    const TOWERS = [0.16, 0.5, 0.86],
      knots = [[0, A.y + 9], ...TOWERS.map((u) => {
        const x = A.x + (B.x - A.x) * u,
          z = A.z + (B.z - A.z) * u,
          y = landY(x / S, z / S),
          t = new THREE.Group(),
          h = 24;
        for (const s of [-1, 1])
          for (const k of [-1, 1]) {
            const leg = box(t, 0.55, h + 6, 0.55, grey, s * 2.6, -6, k * 2);
            leg.rotation.set(k * -0.05, 0, s * 0.045);
          }
        for (const q of [5, 12, 19]) box(t, 5.4 - q * 0.1, 0.35, 0.35, grey, 0, q, 1.4), box(t, 5.4 - q * 0.1, 0.35, 0.35, grey, 0, q, -1.4);
        box(t, 11, 0.7, 1.4, grey, 0, h - 0.4, 0);
        t.position.set(x, y, z);
        t.rotation.y = yaw;
        g.add(t);
        return [u, y + h];
      }), [1, B.y + 7]];
    const ropeY = (u) => {
      let i = 0;
      while (i < knots.length - 2 && u > knots[i + 1][0]) i++;
      const [a, ya] = knots[i],
        [b, yb] = knots[i + 1],
        t = (u - a) / (b - a);
      return ya + (yb - ya) * t - 4 * t * (1 - t) * (b - a) * D * 0.035;
    };
    // 山麓駅：灰みの壁の、切妻の館。山頂駅と展望の館（びわ湖テラス）：ガラスの棟と、湖へ張り出す木の床
    const site = (p, y) => {
      const o = new THREE.Group();
      o.position.set(p.x, y, p.z);
      o.rotation.y = yaw;
      g.add(o);
      return o;
    };
    {
      const o = site(A, A.y);
      const gable = (w, d, y, h, x, z) => {
        const q = new THREE.Mesh(new THREE.CylinderGeometry(0.577, 0.577, 1, 3, 1).rotateY(Math.PI).rotateX(-Math.PI / 2).translate(0, 0.289, 0).scale(w, h / 0.866, d), roof);
        q.position.set(x, y, z);
        o.add(q);
      };
      box(o, 13, 15, 20, wall, 0, -9, -6);
      gable(14.4, 21.4, 5.9, 3.4, 0, -6);
      box(o, 10, 4.2, 0.5, glass, 0, 0.8, 4);
      box(o, 18, 12, 9, wall, -5, -9, -20);
      gable(19.4, 10.4, 2.9, 2.6, -5, -20);
    }
    {
      const o = site(B, B.y);
      box(o, 16, 14, 18, white, 0, -7, 6);
      box(o, 17, 0.8, 19, grey, 0, 7, 6);
      box(o, 34, 10, 11, white, 24, -7, 4);
      box(o, 32, 3.2, 0.5, glass, 24, -1, -1.7);
      box(o, 35.4, 0.5, 13, wood, 24, 3, 3.4);
      box(o, 44, 9, 12, wood, 26, -11, -8); // 湖へ張り出す床
      box(o, 44, 0.8, 0.12, glass, 26, -2, -14);
    }
    mergeStatic(g);
    scene.add(g);
    // ロープ：行きと帰りの2本
    const P = [];
    const px = Math.cos(yaw) * 4.6,
      pz = -Math.sin(yaw) * 4.6;
    for (const s of [-1, 1])
      for (let i = 0; i < 48; i++) for (const u of [i / 48, (i + 1) / 48]) P.push(A.x + (B.x - A.x) * u + px * s, ropeY(u), A.z + (B.z - A.z) * u + pz * s);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    const rope = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x59636a, transparent: true, opacity: 0.35, depthWrite: false }));
    g.add(rope);
    // ゴンドラ：白い箱に、ぐるりと濃い窓の帯。上の腕でロープに吊る
    const c = new THREE.Group();
    box(c, 3.6, 1.3, 7.6, white, 0, -5.4, 0);
    box(c, 3.5, 1.4, 7.4, glass, 0, -4.1, 0);
    box(c, 3.6, 0.5, 7.6, white, 0, -2.7, 0);
    box(c, 0.3, 2.4, 0.5, grey, 0, -2.4, 0);
    box(c, 0.5, 0.4, 3.4, grey, 0, -0.2, 0);
    mergeStatic(c);
    const cars = c.children.filter((o) => o.isMesh).map((o) => {
      o.updateMatrix();
      const q = new THREE.InstancedMesh(o.geometry.applyMatrix4(o.matrix), o.material, 2);
      q.frustumCulled = false; // 毎コマ動く
      q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      g.add(q);
      return q;
    });
    placeLog("びわ湖バレイの駅", "land", [VALLEY.low, VALLEY.top]);
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      V = new THREE.Vector3(),
      ONE = new THREE.Vector3(1, 1, 1),
      ride = D / SPEED;
    let clock = 40,
      go = 1, // 動いている度合い（止まるときも、ゆっくり）
      was = -1;
    onFrame(135, (f) => {
      const cp = camera.position,
        d = Math.hypot((A.x + B.x) / 2 - cp.x, (A.z + B.z) / 2 - cp.z);
      g.visible = d < 2600;
      if (!g.visible) return;
      const w = f.wxNow,
        run = f.c.phase > 9 / 24 && f.c.phase < 17 / 24 && (w.rain || 0) < 0.7 && (w.storm || 0) < 0.3;
      go += ((run ? 1 : 0) - go) * Math.min(1, f.dt * 0.4);
      clock += f.dt * go;
      const n = Math.floor(clock / (ride + REST)),
        t = Math.min(1, (clock - n * (ride + REST)) / ride),
        s = t * t * (3 - 2 * t) * 0.35 + t * 0.65, // 駅のそばでゆっくり
        u = n % 2 ? 1 - s : s;
      if (Math.abs(u - was) < 1e-5) return;
      was = u;
      for (const [i, k] of [[0, u], [1, 1 - u]]) {
        const e = 0.012 + k * 0.976, // 駅の中へは入りきらない
          sd = i ? 1 : -1;
        V.set(A.x + (B.x - A.x) * e + px * sd, ropeY(e), A.z + (B.z - A.z) * e + pz * sd);
        M.compose(V, Q, ONE);
        for (const q of cars) q.setMatrixAt(i, M);
      }
      for (const q of cars) q.instanceMatrix.needsUpdate = true;
    });
  });
