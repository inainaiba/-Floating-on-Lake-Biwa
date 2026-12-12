/* ---------- 近江八景「矢橋の帰帆」：夕暮れ、帆を張った丸子船が、大津の打出の浜から矢橋へ帰っていく ----------
   「真帆ひきて 矢橋に帰る 舟は今 打出の浜を あとの追風」。人は描かない。帆と舟の影、暮れてから灯る小さな灯り、
   近くを通るときの帆柱のきしみだけ。
   3〜11月の晴れた夕方、日の入りの2時間ほど前に打出の浜の沖で帆を上げ、日が沈むころ矢橋の沖に着いて帆を下ろす。
   舟の数（1〜3艘）と出る間合いは共有時計の日から決まる（見る人みな同じ）。雨・嵐・強い風の日は出ない。
   読み込みの間は道筋の計算だけで、物は読み込みの後、手の空いたときに作る（読み込みの乱数の順番を変えないため。00-head.js） */
{
  const NMAX = 3,
    LEAD = 0.09, // 日の入りのどれだけ前に、最初の舟が出るか（一日の割合）
    SAIL = 0.085, // 渡りきるまで（一日の割合。速さの倍率で少し変わる）
    HOIST = 0.006, // 出る前に帆を上げる間
    LOWER = 0.008, // 着いて帆を下ろす間
    LAMP_OFF = 0.06, // 日の入りからこれだけたつと、舟の灯りを消す
    GONE = 0.07; // 日の入りからこれだけたつと、舟は見えなくなる（もう暗い）
  // 道筋：打出の浜の沖から、矢橋の岸の沖へ（実寸）。近江大橋より北を通り、ヨシ原にはかからない
  function lakeAt(lon, lat, off) {
    const [x0, y0] = ll(lon, lat);
    for (let r = 0; r < 3000; r += 30)
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2,
          x = x0 + Math.cos(a) * r,
          y = y0 + Math.sin(a) * r;
        if (inLake(x, y) && isleH(x, y) === null && !inReeds(x, y) && distShore(x, y, off + 1) >= off) return [x, y];
      }
    return [x0, y0];
  }
  const [sx0, sy0] = lakeAt(135.876, 35.009, 90),
    [ex0, ey0] = lakeAt(135.91, 35.003, 220), // 矢橋の岸の沖（水の中まで広がるヨシ原にかからない所）
    LEN = Math.hypot(ex0 - sx0, ey0 - sy0),
    ux = (ex0 - sx0) / LEN,
    uy = (ey0 - sy0) / LEN,
    px = -uy,
    py = ux; // 横の向き（正は南、近江大橋の側）
  // 道筋の点（s：0 出る所 → 1 着く所。side：途中のふくらみ、実寸m）
  const at = (s, side) => {
    const o = side * Math.sin(Math.PI * s);
    return [sx0 + ux * LEN * s + px * o, sy0 + uy * LEN * s + py * o];
  };
  // ふくらみの幅：湖の上だけを通る範囲（北へは大きく、南の近江大橋の側へは少し）
  const okSide = (side) => {
    for (let s = 0; s <= 1; s += 0.02) {
      const [x, y] = at(s, side);
      if (!inLake(x, y) || isleH(x, y) !== null || inReeds(x, y)) return false;
    }
    return true;
  };
  let SMIN = 0,
    SMAX = 0;
  for (const v of [-400, -300, -200, -100])
    if (okSide(v)) {
      SMIN = v;
      break;
    }
  for (const v of [60, 30])
    if (okSide(v)) {
      SMAX = v;
      break;
    }
  G.kihan = { start: [sx0, sy0], end: [ex0, ey0], len: LEN, side: [SMIN, SMAX] }; // 確認用
  // 日の入りの時刻（一日の割合）：作品の月の中日、琵琶湖の緯度で（04-clock.js の astro と同じ式）
  const SS = [];
  for (let m = 0; m < 12; m++) {
    const doy = m * 30.44 + 15,
      dec = ((23.44 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + doy)) / 365),
      h0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(LAT_R) * Math.tan(dec))));
    SS.push((12 + (h0 * 12) / Math.PI) / 24);
  }
  const inSeason = (mo) => {
    const [a, b] = LOOK.months.kihan;
    return a <= b ? mo >= a && mo <= b : mo >= a || mo <= b;
  };
  // その日の舟：数、出る間合い、道筋のふくらみ、速さ、帆の色あい（日で決まる）
  let planDay = -1,
    plan = [];
  function planOf(day) {
    if (day === planDay) return plan;
    const R = rndFor("kihan:" + day),
      n = 1 + Math.floor(R() * NMAX);
    plan = [];
    let off = 0;
    for (let k = 0; k < n; k++) {
      plan.push({
        off,
        sp: 0.9 + R() * 0.2,
        side: SMIN * (0.4 + 0.6 * R()), // 膳所の岸から離れて、沖寄りを通る
        brace: (0.4 + R() * 0.2) * (R() < 0.5 ? -1 : 1), // 帆桁を回す角度（風を斜め後ろから受ける）
        tone: 0.88 + R() * 0.12, // 帆の布の古び具合
        ph: R() * 6.28,
        creak: 7 + R() * 8, // 帆柱がきしむ間合い（秒）
      });
      off += 0.008 + R() * 0.01;
    }
    planDay = day;
    return plan;
  }

  // ---- 形：丸子船（長さ約17m・幅約3.2m）。平たい底、ふくらんだ舷（おもぎ）、高く反り上がる舳先、角ばった艫、艫の小さな屋形 ----
  const MAST_X = 1.3,
    YARD_UP = 12.9, // 帆を上げたときの帆桁の高さ
    YARD_DN = 2.3, // 帆を下ろしたときの帆桁の高さ
    YAW_Y = new THREE.Vector3(0, 1, 0);
  // 部品を1つの形にまとめる（[形, 色] の並び。色は頂点の色として持たせる）
  function joinGeo(parts) {
    let n = 0;
    const gs = parts.map(([g, c]) => {
      const h = g.index ? g.toNonIndexed() : g;
      if (!h.attributes.normal) h.computeVertexNormals();
      n += h.attributes.position.count;
      return [h, c];
    });
    const P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      C = new Float32Array(n * 3);
    let o = 0;
    for (const [h, c] of gs) {
      P.set(h.attributes.position.array, o * 3);
      N.set(h.attributes.normal.array, o * 3);
      for (let i = 0; i < h.attributes.position.count; i++) C.set(c, (o + i) * 3);
      o += h.attributes.position.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    g.setAttribute("color", new THREE.BufferAttribute(C, 3));
    return g;
  }
  function boatGeo() {
    const NS = 14,
      rings = [];
    for (let i = 0; i <= NS; i++) {
      const s = i / NS,
        x = -8.4 + s * 16.8,
        b = Math.max(0, (s - 0.6) / 0.4), // 舳先へ向かう割合
        st = Math.max(0, (0.12 - s) / 0.12), // 艫へ向かう割合
        w = 1.7 * (1 - 0.86 * Math.pow(b, 1.6)) * (1 - 0.14 * st),
        yb = -0.55 + 1.5 * b * b,
        yt = 1.15 + 1.9 * Math.pow(b, 2.2) + 0.35 * st,
        ym = yb + 0.45 * (yt - yb);
      rings.push([
        [x, yb, -0.68 * w],
        [x, ym, -w],
        [x, yt, -0.9 * w],
        [x, yt, 0.9 * w],
        [x, ym, w],
        [x, yb, 0.68 * w],
      ]);
    }
    // 環の a 番と b 番の点を結ぶ帯
    const strip = (a, b) => {
      const p = [];
      for (let i = 0; i < NS; i++) {
        const A = rings[i][a],
          B = rings[i + 1][a],
          C = rings[i + 1][b],
          D = rings[i][b];
        p.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      return g;
    };
    // 艫と舳先のふた
    const cap = (i) => {
      const r = rings[i],
        p = [];
      for (let k = 1; k < 5; k++) p.push(...r[0], ...r[k], ...r[k + 1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      return g;
    };
    const dark = [0.17, 0.13, 0.1],
      side = [0.34, 0.27, 0.2],
      deck = [0.45, 0.37, 0.27],
      spar = [0.33, 0.26, 0.19];
    return joinGeo([
      [strip(0, 1), dark], // 舷の下（水に近く、黒ずむ）
      [strip(4, 5), dark],
      [strip(1, 2), side], // 舷（おもぎ）
      [strip(3, 4), side],
      [strip(2, 3), deck], // 甲板
      [strip(5, 0), dark], // 底
      [cap(0), dark],
      [cap(NS), dark],
      // 帆柱
      [new THREE.CylinderGeometry(0.11, 0.17, 13.2, 6).translate(MAST_X, 1.1 + 6.6, 0), spar],
      // 艫の屋形（低い箱に、ゆるい切妻の屋根）
      [new THREE.BoxGeometry(2.6, 1.0, 2.4).translate(-6.3, 1.9, 0), [0.3, 0.24, 0.18]],
      [new THREE.CylinderGeometry(1.45, 1.45, 2.9, 3, 1, false, -Math.PI / 6, Math.PI / 3).rotateZ(Math.PI / 2).scale(1, 0.32, 1).translate(-6.3, 1.95, 0), [0.24, 0.2, 0.16]],
      // 舵
      [new THREE.BoxGeometry(1.3, 2.3, 0.14).translate(-9.0, 0.1, 0), dark],
    ]);
  }
  // 帆：木綿の布を縦に継いだ大きな四角い帆（幅9.5m・高さ9m）。上は帆桁、追い風で前へふくらむ
  function sailGeo() {
    const g = new THREE.PlaneGeometry(9.5, 9, 8, 6).rotateY(Math.PI / 2).translate(0, -4.5, 0),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i),
        z = P.getZ(i),
        bu = Math.sin((Math.PI * (z + 4.75)) / 9.5),
        bv = Math.sin((Math.PI * -y) / 9);
      P.setX(i, 1.1 * bu * (0.25 + 0.75 * bv));
    }
    g.computeVertexNormals();
    return g;
  }
  const sailTex = () =>
    cvTex(128, 128, (g, w, h) => {
      g.fillStyle = "#e9e1cf";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        // 継いだ布（反）ごとに、わずかに色が違う
        g.fillStyle = `rgba(${i % 2 ? "120,100,70" : "255,250,235"},${0.05 + 0.04 * Math.random()})`;
        g.fillRect((i * w) / 8, 0, w / 8, h);
        g.fillStyle = "rgba(90,78,60,.5)"; // 継ぎ目
        g.fillRect((i * w) / 8, 0, 2, h);
      }
      g.fillStyle = "rgba(90,78,60,.18)"; // 横に渡した綱
      for (const v of [0.3, 0.55, 0.8]) g.fillRect(0, v * h, w, 1);
      const gr = g.createLinearGradient(0, 0, 0, h); // 裾ほど古びて黒ずむ
      gr.addColorStop(0, "rgba(80,66,48,0)");
      gr.addColorStop(1, "rgba(80,66,48,.22)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });

  let K = null; // 読み込みの後に作る
  function build() {
    const hullM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      sailM = new THREE.MeshLambertMaterial({ map: sailTex(), side: THREE.DoubleSide }),
      sunV = { value: new THREE.Vector3() },
      glowC = { value: new THREE.Color() };
    // 日を背にした帆は、布を透る光でほのかに明るく（夕日の向こうに帆影が浮かぶ）
    sailM.onBeforeCompile = (sh) => {
      sh.uniforms.uSunV = sunV;
      sh.uniforms.uGlowC = glowC;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uSunV,uGlowC;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{float bl=max(dot(-normalize(vViewPosition),uSunV),0.);totalEmissiveRadiance+=diffuseColor.rgb*uGlowC*(.45+.55*bl*bl);}");
    };
    sailM.customProgramCacheKey = () => "kihanSail";
    const yardG = joinGeo([[new THREE.CylinderGeometry(0.1, 0.1, 10.2, 5).rotateX(Math.PI / 2), [0.33, 0.26, 0.19]]]);
    const inst = (g, m) => {
      const I = new THREE.InstancedMesh(g, m, NMAX);
      I.frustumCulled = false; // 数が少なく、毎コマ動くので
      I.count = 0;
      I.visible = false;
      scene.add(I);
      return I;
    };
    const hull = inst(boatGeo(), hullM),
      yard = inst(yardG, hullM),
      sail = inst(sailGeo(), sailM);
    for (let i = 0; i < NMAX; i++) sail.setColorAt(i, new THREE.Color(1, 1, 1)); // 色の置き場を先に作る（描き方を先に用意するため）
    // 艫の灯り：暮れてから、小さな暖かい点
    const lp = new Float32Array(NMAX * 3),
      lc = new THREE.BufferAttribute(new Float32Array(NMAX * 3), 3),
      lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
    lg.setAttribute("color", lc);
    const lamp = new THREE.Points(lg, new THREE.PointsMaterial({ size: 2.2, map: G.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    lamp.frustumCulled = false;
    lamp.visible = false;
    scene.add(lamp);
    K = { hull, yard, sail, lamp, lp, lc, sunV, glowC, Mb: new THREE.Matrix4(), Mt: new THREE.Matrix4(), Ms: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(0, 0, 0, "YXZ"), V: new THREE.Vector3(), Sc: new THREE.Vector3(1, 1, 1), C: new THREE.Color(), lastCreak: [] };
    G.kihan.K = K; // 確認用
  }
  // 帆柱と綱のきしみ：短い音の粒を、間をゆらしながら並べた音（最初に鳴らすときに作る）。近くを通るときだけ、小さく
  let CRK = null;
  function creak(x, z, d) {
    if (!SND.ctx || !SND.on || d > 260) return;
    const ac = SND.ctx;
    if (!CRK) {
      const sr = ac.sampleRate,
        n = Math.floor(sr * 0.9),
        b = ac.createBuffer(1, n, sr),
        a = b.getChannelData(0);
      for (let t = 0.05 * sr; t < n - 0.05 * sr; ) {
        const u = t / n,
          env = Math.pow(Math.sin(Math.PI * u), 1.5),
          f0 = 650 + 400 * Math.random(),
          amp = env * (0.6 + 0.4 * Math.random());
        for (let i = 0; i < 0.004 * sr; i++) a[Math.floor(t) + i] += amp * Math.exp(-i / (0.0012 * sr)) * Math.sin((2 * Math.PI * f0 * i) / sr);
        t += sr / (22 + 30 * u + 6 * Math.random());
      }
      CRK = b;
    }
    const now = ac.currentTime + 0.02,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain(),
      pn = ac.createStereoPanner();
    s.buffer = CRK;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = "bandpass";
    f.frequency.value = 800;
    f.Q.value = 0.9;
    g.gain.value = 0.05 * Math.exp(-d / 90);
    pn.pan.value = panV(x, z) * 0.7;
    s.connect(f).connect(g).connect(pn).connect(SND.master);
    s.start(now);
    s.stop(now + 1.2);
  }
  // 読み込みの後、手の空いたときに作っておく（初めて出る夕方に止まらないように。53-frame.js）
  LATE.push(() => {
    if (!LOOK.show.kihan) return [];
    if (!K) build();
    return [K.hull, K.yard, K.sail, K.lamp];
  });
  const ease = (u) => u * u * (3 - 2 * u);
  // 進んだ割合：出るときと着くときはゆっくり。着いてから帆を下ろすあいだも、少し惰性で進む
  const pathS = (U, lw) => {
    const k = 1 / (1 + 0.325 * lw);
    if (U <= 1) return k * (U + (ease(U) - U) * 0.35);
    const q = (U - 1) / lw;
    return k * (1 + 0.65 * lw * (q - (q * q) / 2));
  };
  onFrame(152, (f) => {
    const c = f.c,
      ss = SS[c.month],
      on = LOOK.show.kihan && inSeason(c.month) && c.phase > ss - LEAD - HOIST && c.phase < ss + GONE && f.wxNow.rain < 0.15 && !f.wxNow.storm && f.wxNow.wind < 1.6;
    if (on && !K) build();
    if (!K) return;
    const { hull, yard, sail, lamp, lp, lc, Mb, Mt, Ms, Q, E, V, Sc } = K;
    let n = 0;
    if (on) {
      const sec = c.t,
        P = planOf(Math.floor(c.t / DAY)),
        lampOn = Math.min(1, Math.max(0, (c.phase - ss + 0.004) / 0.012)) * Math.min(1, Math.max(0, (ss + LAMP_OFF - c.phase) / 0.003));
      for (let k = 0; k < P.length; k++) {
        const p = P[k],
          t0 = ss - LEAD + p.off,
          dur = SAIL / p.sp,
          lw = LOWER / dur,
          U = (c.phase - t0) / dur; // 0 より前：帆を上げる、0〜1：渡る、1〜1+lw：帆を下ろす、それより後：着いて泊まる
        if (c.phase < t0 - HOIST) continue;
        const Uc = Math.max(0, Math.min(1 + lw, U)),
          s = Math.min(1, pathS(Uc, lw)),
          [x, y] = at(s, p.side),
          o = p.side * Math.PI * Math.cos(Math.PI * s),
          hd = Math.atan2(-(uy * LEN + py * o), ux * LEN + px * o),
          hoist = U < 0 ? ease(Math.min(1, (c.phase - t0 + HOIST) / HOIST)) : U <= 1 ? 1 : 1 - ease(Math.min(1, (U - 1) / lw)),
          moving = U > 0 && U < 1 + lw;
        // ゆるい揺れ（横揺れ・縦揺れ・上下）
        E.set(0.025 * Math.sin(sec * 0.9 + p.ph), hd, 0.012 * Math.sin(sec * 1.3 + p.ph * 2));
        V.set(x * S, water.position.y + 0.06 * Math.sin(sec * 1.1 + p.ph), y * S);
        Mb.compose(V, Q.setFromEuler(E), Sc.set(1, 1, 1));
        hull.setMatrixAt(n, Mb);
        const yy = YARD_DN + (YARD_UP - YARD_DN) * hoist;
        // 帆桁と帆は帆柱を軸に少し回して張る（真後ろからの風でも、横から見て帆が細い線にならない）
        Mt.makeTranslation(MAST_X, yy, 0);
        Ms.multiplyMatrices(Mb, Mt).multiply(Mt.makeRotationAxis(YAW_Y, p.brace * hoist)).multiply(Mt.makeTranslation(0.3, 0, 0));
        yard.setMatrixAt(n, Ms);
        Ms.multiply(Mt.makeScale(1, Math.max(0.03, hoist), 1));
        sail.setMatrixAt(n, Ms);
        sail.setColorAt(n, K.C.setRGB(p.tone, p.tone * 0.98, p.tone * 0.94)); // 帆の布の古び具合
        // 艫の灯り
        V.set(-7.6, 2.7, 0).applyMatrix4(Mb);
        lp.set([V.x, V.y, V.z], n * 3);
        const fl = lampOn * (0.85 + 0.15 * Math.sin(sec * 7 + p.ph * 5));
        lc.setXYZ(n, fl, fl * 0.62, fl * 0.32);
        // 航跡と、帆柱のきしみ
        if (moving && Math.random() < f.dt * 5) {
          const sx = V.x,
            sz = V.z,
            nx = -Math.sin(hd),
            nz = -Math.cos(hd);
          for (const sg of [-1, 1]) wakeP[wakeI++ % WAKE_N] = { x: sx + nx * sg * 1.2, z: sz + nz * sg * 1.2, vx: nx * sg * 0.8, vz: nz * sg * 0.8, born: f.t, big: false };
        }
        const ci = Math.floor((sec + p.ph * 3) / p.creak);
        if (moving && K.lastCreak[k] !== ci) {
          K.lastCreak[k] = ci;
          V.set(x * S, water.position.y + 6, y * S);
          creak(V.x, V.z, camera.position.distanceTo(V));
        }
        n++;
      }
    }
    hull.count = yard.count = sail.count = n;
    hull.visible = yard.visible = sail.visible = lamp.visible = n > 0;
    if (!n) return;
    // 帆を透る光：日が低いほど暖かく強く、日が沈んでしばらくは残照で
    const sd = skyU.uSunD.value,
      low = Math.max(0, Math.min(1, (0.3 - sd.y) / 0.25)) * Math.max(0, Math.min(1, (sd.y + 0.12) / 0.1));
    K.sunV.value.copy(sd).transformDirection(camera.matrixWorldInverse);
    K.glowC.value.setRGB(0.1 + 0.6 * low, 0.085 + 0.36 * low, 0.07 + 0.16 * low);
    uploadTo(hull.instanceMatrix, n * 16);
    uploadTo(yard.instanceMatrix, n * 16);
    uploadTo(sail.instanceMatrix, n * 16);
    uploadTo(sail.instanceColor, n * 3);
    lamp.geometry.setDrawRange(0, n);
    lamp.geometry.attributes.position.needsUpdate = true;
    lc.needsUpdate = true;
  });
}
