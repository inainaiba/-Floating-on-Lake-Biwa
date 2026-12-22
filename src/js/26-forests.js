// 遠くの木は1本ずつ見せず、森の面（地形の色）に溶かす：距離に応じて縮めて消す
function treeFade(m, near, far) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvec4 tw=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float td=length(cameraPosition.xz-tw.xz);transformed*=1.-smoothstep(" +
        near.toFixed(1) +
        "," +
        far.toFixed(1) +
        ",td);",
    );
  };
  return m;
}
// 山すその森（スギ・ヒノキの植林と広葉樹）
{
  const R = rnd(4242),
    pts = [];
  for (let n = 0; n < (MOBILE ? 80000 : 200000) && pts.length < (MOBILE ? 16000 : 40000); n++) {
    const sg = Math.floor(R() * (outer.length - 1)),
      a_ = outer[sg],
      b_ = outer[sg + 1],
      u_ = R(),
      bx = a_[0] + (b_[0] - a_[0]) * u_,
      by = a_[1] + (b_[1] - a_[1]) * u_,
      ang = R() * 6.283,
      rr = 250 + Math.pow(R(), 1.6) * 3500,
      x = bx + Math.cos(ang) * rr,
      y = by + Math.sin(ang) * rr;
    if (inLake(x, y)) continue;
    const h = terrainAt(x, y);
    if (h > 1100) continue;
    if (distShore(x, y, 260) < 250) continue; // 上限を付けて、遠い所で全部の岸線を調べないように（読み込みを速く）
    if (h < 40 && R() < 0.75) continue;
    if (
      innerPolys.some((p) => {
        const q = p[0];
        return (
          Math.hypot(q[0] - x, q[1] - y) < 2500 &&
          (inPoly(x, y, p) || p.some((v) => Math.hypot(v[0] - x, v[1] - y) < 250))
        );
      })
    )
      continue;
    if (houseNear(x, y, 90, true)) continue;
    // 地図記号：近く（250m以内）が田や畑なら木を立てない。木の種類は、いちばん近い森の記号（1.5km以内）で決める
    let kind = null;
    if (luPts.length) {
      if (h < 60 && luNearest(x, y, 250, [0, 1])) continue;
      const f = luNearest(x, y, 1500, [2, 3, 4]);
      if (f) kind = f[0] === 3 ? "cedar" : f[0] === 4 ? "bamboo" : "broad";
    }
    pts.push([x, y, h, R(), kind]);
  }
  // 奥琵琶湖の入り江の森：大浦・菅浦・海津・塩津のあたりは、山が湖のすぐそばまで迫り、斜面は木に覆われている。
  // 上の森は岸から250m以上離れた所にまばらなので、ここでは岸から2kmまでの斜面に密に足す（同じ木の束で描き、描画の回数を増やさない）。
  // 田と畑（地図記号）と家のまわり、川の上には立てない。乱数は別の種から（上の森の並びを変えない）
  {
    const R2 = rndFor("oku-forest"),
      [x0, y0] = ll(136.03, 35.565),
      [x1, y1] = ll(136.25, 35.44),
      CAP = MOBILE ? 4000 : 12000;
    for (let n = 0, got = 0; n < CAP * 6 && got < CAP; n++) {
      const x = x0 + (x1 - x0) * R2(),
        y = y0 + (y1 - y0) * R2();
      if (inLake(x, y) || inRiver(x, y) || inInner(x, y)) continue;
      const h = terrainAt(x, y);
      if (h < 14 || h > 700) continue; // 平らな田の谷には立てない。斜面から上
      if (distShore(x, y, 2000) >= 2000) continue;
      if (houseNear(x, y, 70, true)) continue;
      let kind = R2() < 0.4 ? "cedar" : "broad";
      if (luPts.length) {
        if (h < 60 && luNearest(x, y, 200, [0, 1])) continue;
        const f = luNearest(x, y, 1500, [2, 3, 4]);
        if (f) kind = f[0] === 3 ? "cedar" : f[0] === 4 ? "bamboo" : "broad";
      }
      pts.push([x, y, h, R2(), kind]);
      got++;
    }
  }
  // 山が湖に迫るほかの岸（白鬚の山・長命寺と奥島山・山本山）：上の森だけでは木がまばらで、裸の斜面に木が点々と立って見える。
  // 山の高さと木の種類の決め方は奥琵琶湖と同じ。乱数は別の種から
  {
    const R3 = rndFor("shore-hill-forest");
    for (const [lo0, la0, lo1, la1, cap] of [
      [135.985, 35.31, 136.035, 35.245, 3200],
      [136.04, 35.2, 136.125, 35.145, 4200],
      [136.18, 35.475, 136.215, 35.435, 900],
    ]) {
      const [x0, y0] = ll(lo0, la0),
        [x1, y1] = ll(lo1, la1),
        CAP = MOBILE ? cap / 3 : cap;
      for (let n = 0, got = 0; n < CAP * 6 && got < CAP; n++) {
        const x = x0 + (x1 - x0) * R3(),
          y = y0 + (y1 - y0) * R3(),
          h = terrainAt(x, y);
        if (h < 14 || h > 500 || inLake(x, y) || inRiver(x, y) || inInner(x, y)) continue;
        if (distShore(x, y, 1500) >= 1500 || houseNear(x, y, 70, true)) continue;
        let kind = R3() < 0.35 ? "cedar" : "broad";
        if (luPts.length) {
          if (h < 60 && luNearest(x, y, 200, [0, 1])) continue;
          const f = luNearest(x, y, 1500, [2, 3, 4]);
          if (f && R3() < 0.7) kind = f[0] === 3 ? "cedar" : f[0] === 4 ? "bamboo" : "broad";
        }
        pts.push([x, y, h, R3(), kind]);
        got++;
      }
    }
  }
  for (const kd of ["cedar", "broad", "bamboo"]) {
    const sel = pts
      .filter((p) => (p[4] || (p[3] < 0.45 ? "cedar" : "broad")) === kd)
      .map(([x, y, h, r]) => [x, y, landY(x, y) - 0.2, (1.1 + r * 1.6) * (kd === "cedar" ? 1.2 : 1), r * 20]);
    cardForest(
      kd,
      sel,
      kd === "cedar" ? 12 : 10,
      kd === "cedar" ? 7 : 11,
      QUALITY.nearTrees[0], // 山の森も近くの木と同じ距離で消す（遠くの山肌は地形の色で森に見せる）
      QUALITY.nearTrees[1],
      false,
    );
  }
}
