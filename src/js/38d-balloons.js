/* ---------- 琵琶湖横断の熱気球（11月の朝）：西岸の近江舞子の浜から、西風に乗って東岸の能登川の方へ渡る ----------
   （2011年11月の大会では、朝6時半ごろ近江舞子・白浜の湖岸から上がり、対岸の能登川方面を目指した）
   人は描かない。気球とかご、ときどき灯るバーナーの小さな火と、近くを通るときの音だけ。
   飛ぶ時刻と道筋は共有時計の日から決まる（見る人みな同じ）。雨や強い風の朝は飛ばない。
   読み込みの間は場所の計算だけで、物は最初に飛ぶ朝に作る（読み込みの乱数の順番を変えないため。00-head.js） */
{
  const N = 12,
    P0 = 0.285, // 最初の一機が上がる時刻（一日の割合。夜が明けてすぐ）
    STEP = 0.007, // 一機ごとの間
    FLY = 0.25, // 湖を渡りきるまで（一日の割合。共有時計で約5分半）
    PREP = 0.012, // 上がる前に、浜でふくらむ間
    PACK = 0.01; // 降りてから、しぼむ間
  // 上がる浜と降りる田（実寸の座標）。浜は水際から少し陸へ
  const [lx0, ly0] = shoreSnap(...ll(135.957, 35.263)),
    [tx0, ty0] = ll(136.168, 35.172), // 能登川の西、湖岸から少し陸に入った田
    dx = tx0 - lx0,
    dy = ty0 - ly0,
    LEN = Math.hypot(dx, dy),
    ux = dx / LEN,
    uy = dy / LEN, // 進む向き（ほぼ東南東）
    px = -uy,
    py = ux; // 横の向き
  const PAL = [0xc8564a, 0xe2a248, 0x5a86b8, 0x6f9a6a, 0xe6ddc8, 0x8d6aa0, 0x34506e, 0xd88c96, 0xd6c25a, 0x4f8f92, 0xb5643a, 0x7c8fb0].map((c) => new THREE.Color(c));
  // 一機ごとの色・高さ・道筋の横のずれ（日と順番で決まる）
  function plan(day, k) {
    const R = rndFor("balloon:" + day + ":" + k);
    return {
      col: PAL[Math.floor(R() * PAL.length)],
      side0: (R() - 0.5) * 160, // 浜で並ぶ位置（実寸）
      side1: (R() - 0.5) * 3600, // 渡るうちに広がる横のずれ（実寸）
      alt: 110 + R() * 150, // 渡る高さ（作品の中）
      sp: 0.85 + R() * 0.3, // 速さの倍率
      ph: R() * 6.28,
      burn: 9 + R() * 7, // バーナーを焚く間隔（秒）
    };
  }
  G.balloons = { launch: [lx0, ly0], target: [tx0, ty0] }; // 確認用
  let B_ = null; // 最初に飛ぶ朝に作る
  function build() {
    // 球皮：上は丸く、下は口へすぼまる。16枚の布（ゴア）を、明るい色と少し暗い色で交互に。口は暗く
    const prof = [];
    for (let i = 0; i <= 22; i++) {
      const s = i / 22;
      let r, y;
      if (s < 0.55) {
        const v = s / 0.55; // 口から胴の太い所まで
        r = 2.0 + 6.4 * Math.pow(Math.sin((v * Math.PI) / 2), 1.25);
        y = 1.6 + 11.4 * v;
      } else {
        const a = ((s - 0.55) / 0.45) * (Math.PI / 2); // 胴から頂上まで（球）
        r = 8.4 * Math.cos(a);
        y = 13 + 8.2 * Math.sin(a);
      }
      prof.push(new THREE.Vector2(Math.max(r, 0.001), y));
    }
    const env = new THREE.LatheGeometry(prof, 32).toNonIndexed(),
      P = env.attributes.position,
      col = new Float32Array(P.count * 3);
    for (let t = 0; t < P.count; t += 3) {
      let cx = 0,
        cz = 0,
        cy = 0;
      for (let j = 0; j < 3; j++) (cx += P.getX(t + j)), (cy += P.getY(t + j)), (cz += P.getZ(t + j));
      const gore = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (2 * Math.PI)) * 16) % 16,
        v = cy / 3 < 3.2 ? 0.35 : cy / 3 > 19.6 ? 0.9 : gore % 2 ? 1 : 0.74; // 口・頂上・交互の布
      for (let j = 0; j < 3; j++) col.set([v, v, v], (t + j) * 3);
    }
    env.setAttribute("color", new THREE.BufferAttribute(col, 3));
    env.computeVertexNormals();
    // 布は薄く、朝の光を少し通す：色の分だけ、ほんの少し自ら明るく（低い光でも色が沈みきらない）
    const envM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      emU = { value: 0 };
    envM.onBeforeCompile = (sh) => {
      sh.uniforms.uEm = emU;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uEm;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*uEm;");
    };
    envM.customProgramCacheKey = () => "balloon";
    const envI = new THREE.InstancedMesh(env, envM, N),
      bskI = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.1, 1.4).translate(0, -2.6, 0), new THREE.MeshLambertMaterial({ color: 0x5a4632 }), N);
    for (const I of [envI, bskI]) {
      I.frustumCulled = false; // 数が少なく、毎コマ動くので
      I.count = 0;
      scene.add(I);
    }
    // バーナーの火：口の下に、小さな暖かい光
    const gp = new Float32Array(N * 3),
      gc = new THREE.BufferAttribute(new Float32Array(N * 3), 3),
      gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.BufferAttribute(gp, 3));
    gg.setAttribute("color", gc);
    const glow = new THREE.Points(gg, new THREE.PointsMaterial({ size: 5, map: G.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.frustumCulled = false;
    scene.add(glow);
    B_ = { emU, envI, bskI, glow, gp, gc, M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), V: new THREE.Vector3(), Sc: new THREE.Vector3(), lastBurn: new Array(N).fill(-1) };
  }
  // バーナーの音：低いごうという音（ブラウンノイズを狭く通す）。近くを通るときだけ、小さく
  function roar(x, z, d) {
    if (!SND.ctx || !SND.on || d > 1600) return;
    const ac = SND.ctx,
      now = ac.currentTime + 0.02,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain(),
      pn = ac.createStereoPanner(),
      vol = 0.05 * Math.exp(-d / 450);
    s.buffer = SND.brown;
    f.type = "bandpass";
    f.frequency.value = 220;
    f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.25);
    g.gain.setTargetAtTime(0.0001, now + 2.2, 0.35);
    pn.pan.value = panV(x, z) * 0.7;
    s.connect(f).connect(g).connect(pn).connect(SND.master);
    s.start(now, Math.random() * 2);
    s.stop(now + 4);
  }
  // 読み込みの後、手の空いたときに作っておく（初めて飛ぶ朝に止まらないように。53-frame.js）
  LATE.push(() => {
    if (!LOOK.show.balloons) return [];
    if (!B_) build();
    return [B_.envI, B_.bskI, B_.glow];
  });
  const ease = (u) => u * u * (3 - 2 * u);
  onFrame(151, (f) => {
    const c = f.c,
      on = LOOK.show.balloons && c.month === LOOK.months.balloons && c.phase > P0 - PREP && c.phase < P0 + (N - 1) * STEP + FLY / 0.85 + PACK && f.wxNow.rain < 0.15 && !f.wxNow.storm && f.wxNow.wind < 1.6;
    if (on && !B_) build();
    if (!B_) return;
    const { envI, bskI, glow, gp, gc, M, Q, E, V, Sc } = B_;
    let n = 0;
    if (on) {
      const day = Math.floor(c.t / DAY),
        sec = c.t;
      for (let k = 0; k < N; k++) {
        const p = plan(day, k),
          t0 = P0 + k * STEP,
          dur = FLY / p.sp,
          u = (c.phase - t0) / dur; // 0：浜を離れる、1：田に降りる
        if (u < -PREP / dur || u > 1 + PACK / dur) continue;
        const uu = Math.min(1, Math.max(0, u)),
          along = LEN * uu,
          side = p.side0 + (p.side1 - p.side0) * ease(uu) + Math.sin(uu * 9 + p.ph) * 140 * Math.sin(uu * Math.PI),
          x = lx0 + ux * along + px * side,
          y = ly0 + uy * along + py * side,
          gy = Math.max(water.position.y, inLake(x, y) ? water.position.y : landY(x, y)),
          // 高さ：上がりはすっと、降りるのはゆっくり。渡るあいだはバーナーの間合いで少し上下する
          up = Math.min(1, uu / 0.08),
          down = Math.min(1, (1 - uu) / 0.14),
          h = gy + 2.6 + (p.alt + Math.sin(sec * 0.05 + p.ph) * 12) * Math.min(ease(up), ease(Math.max(0, down))),
          // ふくらむ／しぼむ：浜では寝た形から立ち上がり、降りたあとは横に倒れながらしぼむ
          inf = u < 0 ? 1 + u / (PREP / dur) : u > 1 ? 1 - (u - 1) / (PACK / dur) : 1,
          sw = 0.04 * Math.sin(sec * 0.3 + p.ph); // ゆるい揺れ
        V.set(x * S, h, y * S);
        Q.setFromEuler(E.set(sw + (u > 1 ? (1 - inf) * 1.2 : 0), p.ph, -sw * 0.6));
        Sc.set(0.55 + 0.45 * inf, Math.max(0.05, inf), 0.55 + 0.45 * inf);
        envI.setMatrixAt(n, M.compose(V, Q, Sc));
        envI.setColorAt(n, p.col);
        Sc.setScalar(1);
        bskI.setMatrixAt(n, M.compose(V, Q, Sc));
        // バーナー：間合いごとに2秒ほど焚く（空にいるときだけ）
        const bt = (sec + p.ph * 3) % p.burn,
          burning = u > 0 && u < 1 && bt < 2,
          fl = burning ? 0.75 + 0.25 * Math.sin(sec * 23 + k) : 0;
        gp.set([x * S, h + 0.6 * inf, y * S], n * 3);
        gc.setXYZ(n, fl, fl * 0.62, fl * 0.3);
        if (burning && B_.lastBurn[k] !== Math.floor((sec + p.ph * 3) / p.burn)) {
          B_.lastBurn[k] = Math.floor((sec + p.ph * 3) / p.burn);
          roar(V.x, V.z, camera.position.distanceTo(V));
        }
        n++;
      }
    }
    envI.count = bskI.count = n;
    envI.visible = bskI.visible = glow.visible = n > 0;
    if (!n) return;
    B_.emU.value = 0.1 + 0.12 * Math.min(1, f.day * 2); // 明るくなるほど、透ける光も少し増す
    uploadTo(envI.instanceMatrix, n * 16);
    uploadTo(envI.instanceColor, n * 3);
    uploadTo(bskI.instanceMatrix, n * 16);
    glow.geometry.setDrawRange(0, n);
    glow.geometry.attributes.position.needsUpdate = true;
    gc.needsUpdate = true;
  });
}
