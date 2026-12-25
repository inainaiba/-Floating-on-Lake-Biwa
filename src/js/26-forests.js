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
// 草や花の絵を貼った十字の板：板の表と裏で明るさが変わらないよう、光は空から受ける（three.js は裏側の向きを逆さにするので、裏から見ると真っ黒になっていた）。
// 絵の抜けた所は黒なので、縮むと葉まで黒ずむ。濃さで割って、葉の色に戻す
function leafCard(m) {
  const base = m.onBeforeCompile,
    key = m.hasOwnProperty("customProgramCacheKey") ? m.customProgramCacheKey() : String(base);
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb/=max(diffuseColor.a,.25);")
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);");
  };
  m.customProgramCacheKey = () => key + "|leaf";
  return softEdge(m);
}
// 山すその森（スギ・ヒノキの植林と広葉樹）
{
  const R = rnd(4242),
    // 内湖の中か、輪郭の点から250m以内か（四角で先に外す）
    nearInner = (x, y) => innerPolys.some((p, i) => x > INNER_BOX[i * 4] - 250 && y > INNER_BOX[i * 4 + 1] - 250 && x < INNER_BOX[i * 4 + 2] + 250 && y < INNER_BOX[i * 4 + 3] + 250 && (inPoly(x, y, p) || p.some((v) => Math.hypot(v[0] - x, v[1] - y) < 250))),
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
    if (h < 60 && nearInner(x, y)) continue; // 内湖のまわりは低い（どの内湖も湖面とほぼ同じ高さ）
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
  // 山が湖に迫るほかの岸（白鬚の山・長命寺と奥島山・山本山・近江舞子の裏の比良の山すそ）：上の森だけでは木がまばらで、裸の斜面に木が点々と立って見える。
  // 山の高さと木の種類の決め方は奥琵琶湖と同じ。乱数は別の種から
  {
    const R3 = rndFor("shore-hill-forest");
    // 経度・緯度の北西と南東の角、木立の数、岸からの限り（m）、山腹の家から空ける幅（m）、木を立て始める高さ（m）
    for (const [lo0, la0, lo1, la1, cap, off = 1500, near = 70, low = 14] of [
      [135.985, 35.31, 136.035, 35.245, 3200],
      [136.04, 35.2, 136.125, 35.145, 4200],
      [136.18, 35.475, 136.215, 35.435, 900],
      [135.9, 35.285, 135.985, 35.165, 7000, 2700, 36], // 山腹に別荘が点々とある：家のすぐそばまで木立
      // 岸に近い小さな山や丘（地図記号はどれも森）
      [136.045, 35.213, 136.112, 35.18, 1500, 1600, 40, 4], // 伊崎山：岬の先まで、水際から森
      [135.838, 35.048, 135.874, 34.995, 2600, 2400, 40], // 大津の長等山・宇佐山：街のすぐ裏の森
      [136.012, 35.412, 136.036, 35.36, 1500, 2200], // 今津の饗庭野の縁
      [135.862, 35.112, 135.925, 35.055, 1500, 2200, 36], // 坂本・雄琴の丘
      [135.9, 35.17, 135.925, 35.128, 700, 1700, 36], // 和邇・真野の丘
      [136.182, 35.25, 136.21, 35.222, 1200, 3000], // 彦根の荒神山
      [136.256, 35.315, 136.285, 35.278, 1000, 2600], // 米原の磯山・彦根の佐和山
    ]) {
      const [x0, y0] = ll(lo0, la0),
        [x1, y1] = ll(lo1, la1),
        CAP = MOBILE ? cap / 3 : cap;
      for (let n = 0, got = 0; n < CAP * 6 && got < CAP; n++) {
        const x = x0 + (x1 - x0) * R3(),
          y = y0 + (y1 - y0) * R3(),
          h = terrainAt(x, y);
        if (h < low || h > 500 || inLake(x, y) || inRiver(x, y) || inInner(x, y)) continue;
        if (distShore(x, y, off) >= off || houseNear(x, y, h > 50 ? near : 70, true)) continue;
        let kind = R3() < 0.35 ? "cedar" : "broad";
        if (luPts.length) {
          if (h < 60 && luNearest(x, y, 200, [0, 1])) continue;
          const f = luNearest(x, y, 1500, [2, 3, 4]);
          if (f && R3() < 0.7) kind = f[0] === 3 ? "cedar" : f[0] === 4 ? "bamboo" : "broad";
        }
        // 水際まで森の岬は、低めの広葉樹を主に（大きな杉が立つと、岬が小さく見える）
        if (low < 14) pts.push([x, y, h, R3(), kind === "cedar" && R3() < 0.8 ? "broad" : kind, 0.5 + 0.2 * R3()]);
        else pts.push([x, y, h, R3(), kind]);
        got++;
      }
    }
  }
  // 森の裾：上の森は標高14m以上で家から70m以上離れているので、集落の裏に木のない帯が残る。
  // 山が湖に迫る岸だけ、低い木や竹やぶで、家並みと森のあいだをつなぐ（道・線路・田・家のそばは空ける）
  {
    const R4 = rndFor("foot-thicket"),
      way = new Set(), // 道と線路の通る升（25m）
      G25 = (x, y) => Math.floor(x / 25) * 65536 + Math.floor(y / 25),
      mark = (p, wide) => {
        for (let i = 1; i < p.length; i++) {
          const [ax, ay] = p[i - 1],
            [bx, by] = p[i],
            n = Math.ceil(Math.hypot(bx - ax, by - ay) / 12) || 1;
          for (let k = 0; k <= n; k++) {
            const x = ax + ((bx - ax) * k) / n,
              y = ay + ((by - ay) * k) / n;
            for (let u = -wide; u <= wide; u++) for (let v = -wide; v <= wide; v++) way.add(G25(x + u * 25, y + v * 25));
          }
        }
      };
    const SITES = [
      [136.03, 35.565, 136.25, 35.44, 3600], // 奥琵琶湖
      [135.985, 35.31, 136.035, 35.245, 900], // 白鬚の山
      [136.04, 35.2, 136.125, 35.145, 1200], // 長命寺と奥島山
      [136.18, 35.475, 136.215, 35.435, 400], // 山本山
    ].map(([lo0, la0, lo1, la1, cap]) => [...ll(lo0, la0), ...ll(lo1, la1), cap]);
    for (const { p } of streets) if (SITES.some(([x0, y0, x1, y1]) => p[0][0] > x0 && p[0][0] < x1 && (p[0][1] - y0) * (p[0][1] - y1) < 0)) mark(p, 0);
    for (const l of [RAIL.kosei, RAIL.biwako]) mark(l.map((q) => ll(q[0], q[1])), 1);
    for (const [x0, y0, x1, y1, cap] of SITES) {
      const CAP = MOBILE ? cap * 0.7 : cap;
      for (let n = 0, got = 0; n < CAP * 26 && got < CAP; n++) {
        const x = x0 + (x1 - x0) * R4(),
          y = y0 + (y1 - y0) * R4(),
          h = terrainAt(x, y);
        if (h < 3 || h > 90 || way.has(G25(x, y))) continue;
        if (Math.max(terrainAt(x + 130, y), terrainAt(x - 130, y), terrainAt(x, y + 130), terrainAt(x, y - 130)) < h + 9) continue; // すぐ裏が山の所だけ
        if (h >= 14 && !houseNear(x, y, 70, true) && !(h < 60 && luPts.length && luNearest(x, y, 200, [0, 1]))) continue; // 上の森の受け持ち
        if (houseNear(x, y, 30, true) || inLake(x, y) || inRiver(x, y) || inInner(x, y)) continue;
        if (luPts.length && luNearest(x, y, 80, [0, 1])) continue;
        const ds = distShore(x, y, 1000);
        if (ds < 45 || ds >= 1000) continue;
        const k = R4();
        pts.push([x, y, h, R4(), k < 0.2 ? "cedar" : k < 0.38 ? "bamboo" : "broad", 0.42 + R4() * 0.3]);
        got++;
      }
    }
  }
  // まわり（600m四方）の木立の数：少ない所ほど早めに消す。遠くの山に大きな木がぽつぽつ立つと、つくり物に見えるため
  const dens = new Map(),
    G2 = (x, y) => Math.floor(x / 200) * 4096 + Math.floor(y / 200);
  for (const [x, y] of pts) dens.set(G2(x, y), (dens.get(G2(x, y)) || 0) + 1);
  const sparse = (x, y) => {
    let n = 0;
    for (let u = -200; u <= 200; u += 200) for (let v = -200; v <= 200; v += 200) n += dens.get(G2(x + u, y + v)) || 0;
    const t = Math.min(1, Math.max(0, (n / (MOBILE ? 20 : 45) - 0.55) / 0.45));
    return 0.35 + 0.65 * t * t * (3 - 2 * t);
  };
  for (const kd of ["cedar", "broad", "bamboo"]) {
    const sel = pts
      .filter((p) => (p[4] || (p[3] < 0.45 ? "cedar" : "broad")) === kd)
      .map(([x, y, h, r, , low = 1]) => [x, y, landY(x, y) - 0.2, (1.1 + r * 1.6) * (kd === "cedar" ? 1.2 : 1) * low, r * 20, sparse(x, y)]);
    cardForest(
      kd,
      sel,
      kd === "cedar" ? 12 : 10,
      kd === "cedar" ? 7 : 11,
      QUALITY.nearTrees[0], // 山の森も近くの木と同じ距離で減らし、残した木を少し大きくして grove.far まで描く。その先は山肌の樹冠の絵
      QUALITY.nearTrees[1],
      false,
      undefined,
      QUALITY.grove,
    );
  }
}
