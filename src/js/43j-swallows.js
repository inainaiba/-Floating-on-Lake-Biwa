/* ---------- ツバメのねぐら入り（2026年12月） ----------
   7〜8月、子育てを終えたツバメは、湖岸の広いヨシ原に何千羽と集まって夜を過ごす（ヨシ原は鳥のねぐらでもある）。
   晴れた夕方、日の入りの少し前から、ヨシ原の上の空へ四方から小さな影が集まって渦を巻き、
   日が沈んでしばらくすると、ひと群れずつ降りて、ヨシの中へ消える。
   いちばん近いヨシ原（16-terrain-4-reeds-1-beds.js の REED_SITES）の上にだけ、暗い小さな点の群れとして見せる。
   一羽ずつの動きは毎回同じ（決まった種の乱数）。入切は LOOK.show.swallows・LOOK.months.swallows */
{
  const N = 420,
    RS = 34, // 渦の半径（作品の中の長さ）
    ARR0 = -0.05, // 日の入りのどれだけ前から集まりはじめるか（一日の割合）
    ARR1 = -0.012, // 最後の群れが着くころ
    IN = 0.008, // 遠くから渦に加わるまで
    DN0 = 0.003, // 降りはじめ（日の入りから）
    DN1 = 0.014, // 降り終わり
    DIVE = 0.0025, // 1羽がヨシに降りるまで
    HIDE = 40; // これより近い鳥は描かない（点が大きくなりすぎるため）
  const pos = new Float32Array(N * 3),
    col = new Float32Array(N * 3),
    g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  // 材質は 43f-fragments.js の暗い粒と同じ作り（シェーダーを共有して、初めて出るときに止まらない）
  const pts = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 0.9,
      map: G.dotTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.02,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    }),
  );
  pts.frustumCulled = false;
  pts.userData.noRefl = true;
  pts.visible = false;
  scene.add(pts);

  // 一羽ずつ：渦の中の位置・回る速さ・揺れ、着く時刻と来る方角、降りる時刻と降りる所
  // 渦はいくつかの流れに分かれて回る（流れごとに、回る速さ・半径・高さ・うねりが少しずつ違う）
  const R = rndFor("swallows"),
    FL = [],
    BD = [];
  for (let k = 0; k < 7; k++)
    FL.push({ a: R() * 6.283, w: (k === 6 ? -1 : 1) * (0.3 + 0.2 * R()), r: 0.45 + 0.55 * R(), h: R() * 2 - 1, wa: 3 + 6 * R(), wf: 0.3 + 0.5 * R(), ph: R() * 6.283 });
  for (let i = 0; i < N; i++) {
    const k = 0.85 + 0.25 * R();
    BD.push({
      f: FL[Math.floor(R() * FL.length)],
      a: (R() - 0.5) * 1.4, // 流れの中での前後
      r: (R() - 0.5) * 0.35,
      h: (R() - 0.5) * 0.5,
      wa: 2 + 6 * R(),
      wf: 0.4 + 0.8 * R(),
      ph: R() * 6.283,
      arr: ARR0 + (ARR1 - ARR0) * Math.sqrt(R()), // 後になるほど多く着く
      from: R() * 6.283,
      dn: DN0 + ((DN1 - DN0) * (R() + R() + R())) / 3, // 半ばに多く降りる
      lx: (R() - 0.5) * 30,
      lz: (R() - 0.5) * 30,
      c: [0.1 * k, 0.105 * k, 0.12 * k],
    });
  }
  // ねぐらの場所：ヨシ原ごとに、区域の中心にいちばん近いヨシの株（実寸）。初めて要るときに求める
  let roosts = null;
  function roostsOf() {
    if (roosts) return roosts;
    roosts = REED_SITES.map(([cx, cy]) => {
      let b = null,
        bd = 1e18;
      for (const [x, y] of reedPts) {
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d < bd) (bd = d), (b = [x, y]);
      }
      return b;
    }).filter(Boolean);
    return roosts;
  }
  // 日の入りの時刻（一日の割合）：04-clock.js の astro と同じ式
  const SS = [];
  for (let m = 0; m < 12; m++) {
    const doy = m * 30.44 + 15,
      dec = ((23.44 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + doy)) / 365),
      h0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(LAT_R) * Math.tan(dec))));
    SS.push((12 + (h0 * 12) / Math.PI) / 24);
  }
  const inSeason = (mo) => {
    const [a, b] = LOOK.months.swallows;
    return a <= b ? mo >= a && mo <= b : mo >= a || mo <= b;
  };
  const sm = (a, b, x) => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const S_ = { day: -1, at: null, nextChk: 0 };
  G.swallows = S_; // 確認用（?debug）

  onFrame(153, (f) => {
    const c = f.c,
      u = c.phase - SS[c.month],
      on = LOOK.show.swallows && !isFar && inSeason(c.month) && u > ARR0 && u < DN1 + DIVE && (f.wxNow.rain || 0) < 0.1 && !f.wxNow.storm && f.wxNow.wind < 1.6;
    if (!on) {
      pts.visible = false;
      S_.at = null;
      return;
    }
    // いちばん近いねぐら（2秒ごと。実寸5kmより遠ければ見せない）。群れの途中では場所を変えない
    // （日が替わったときと、遠く離れたとき（場面の切り替えなど）は選び直す）
    const dayN = Math.floor(c.t / DAY),
      cx = camera.position.x / S,
      cz = camera.position.z / S;
    if (S_.at && (dayN !== S_.day || Math.hypot(S_.at[0] - cx, S_.at[1] - cz) > 5500)) S_.at = null;
    if (!S_.at) {
      if (f.t < S_.nextChk && dayN === S_.day) return;
      S_.nextChk = f.t + 2;
      S_.day = dayN;
      let best = null,
        bd = 5000;
      for (const r of roostsOf()) {
        const d = Math.hypot(r[0] - cx, r[1] - cz);
        if (d < bd) (bd = d), (best = r);
      }
      S_.at = best;
      if (!best) {
        pts.visible = false;
        return;
      }
    }
    const t = f.t,
      ox = S_.at[0] * S + Math.sin(t * 0.05) * 6, // 群れの中心は、ゆっくり漂う
      oz = S_.at[1] * S + Math.cos(t * 0.04) * 6,
      wy = water.position.y,
      H = 26 - 12 * sm(-0.01, DN1, u), // 日が沈むにつれて低く
      rs = RS * (1 - 0.3 * sm(-0.015, 0.01, u)), // 渦は締まっていく
      camX = camera.position.x,
      camY = camera.position.y,
      camZ = camera.position.z;
    let n = 0;
    for (const b of BD) {
      if (u < b.arr || u > b.dn + DIVE) continue;
      const F = b.f,
        th = F.a + F.w * t + b.a,
        rr = rs * (F.r + b.r) + Math.sin(t * F.wf + F.ph) * F.wa + Math.sin(t * b.wf + b.ph) * b.wa * 0.3;
      let x = ox + Math.cos(th) * rr,
        z = oz + Math.sin(th) * rr,
        y = wy + H + (F.h + b.h) * 7 + Math.sin(t * 0.6 * F.wf + F.ph + b.a) * 3 + Math.sin(t * b.wf + b.ph) * 0.8;
      // 遠くから渦へ加わる
      const ia = sm(b.arr, b.arr + IN, u);
      if (ia < 1) {
        const fx = ox + Math.cos(b.from) * 160,
          fz = oz + Math.sin(b.from) * 160;
        x = fx + (x - fx) * ia;
        z = fz + (z - fz) * ia;
        y = wy + 30 + (y - wy - 30) * ia;
      }
      // 降りる：渦の位置から、くるりと回りながらヨシの中へ
      if (u > b.dn) {
        const d = sm(b.dn, b.dn + DIVE, u),
          lx = ox + b.lx,
          lz = oz + b.lz,
          sw = Math.sin(d * 9 + b.ph) * 6 * (1 - d);
        x += (lx - x) * d + sw;
        z += (lz - z) * d + Math.cos(d * 9 + b.ph) * 6 * (1 - d);
        y += (wy + 1.2 - y) * d * d;
      }
      if ((x - camX) ** 2 + (y - camY) ** 2 + (z - camZ) ** 2 < HIDE * HIDE) continue;
      pos[n * 3] = x;
      pos[n * 3 + 1] = y;
      pos[n * 3 + 2] = z;
      col[n * 3] = b.c[0];
      col[n * 3 + 1] = b.c[1];
      col[n * 3 + 2] = b.c[2];
      n++;
    }
    g.setDrawRange(0, n);
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    pts.visible = n > 0;
    S_.n = n;
  });
}
