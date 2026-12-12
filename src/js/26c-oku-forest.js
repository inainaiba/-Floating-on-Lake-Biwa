/* ---------- 奥琵琶湖の入り江の森：大浦・菅浦・海津・塩津のあたりは、山が湖のすぐそばまで迫り、斜面は木に覆われている。
   山すその森（26-forests.js）は岸から250m以上離れた所にまばらに立つので、ここでは岸から2kmまでの斜面に密に足す。
   田と畑（地図記号）と家のまわり、川の上には立てない ---------- */
{
  const R = rndFor("oku-forest"),
    [x0, y0] = ll(136.03, 35.565),
    [x1, y1] = ll(136.25, 35.44),
    pts = [],
    CAP = MOBILE ? 4000 : 12000;
  for (let n = 0; n < CAP * 6 && pts.length < CAP; n++) {
    const x = x0 + (x1 - x0) * R(),
      y = y0 + (y1 - y0) * R();
    if (inLake(x, y) || inRiver(x, y) || inInner(x, y)) continue;
    const h = terrainAt(x, y);
    if (h < 14 || h > 700) continue; // 平らな田の谷には立てない。斜面から上
    if (distShore(x, y, 2000) >= 2000) continue;
    if (houseNear(x, y, 70, true)) continue;
    let kind = R() < 0.4 ? "cedar" : "broad";
    if (luPts.length) {
      if (h < 60 && luNearest(x, y, 200, [0, 1])) continue;
      const f = luNearest(x, y, 1500, [2, 3, 4]);
      if (f) kind = f[0] === 3 ? "cedar" : f[0] === 4 ? "bamboo" : "broad";
    }
    pts.push([x, y, h, R(), kind]);
  }
  for (const kd of ["cedar", "broad", "bamboo"]) {
    const sel = pts.filter((p) => p[4] === kd).map(([x, y, h, r]) => [x, y, h * S * VEX + 0.4, (1.1 + r * 1.4) * (kd === "cedar" ? 1.2 : 1), r * 20]);
    if (sel.length) cardForest(kd, sel, kd === "cedar" ? 12 : 10, kd === "cedar" ? 7 : 11, QUALITY.nearTrees[0] * 1.5, QUALITY.nearTrees[1] * 1.5, false); // 入り江の向こう岸の山まで森に見えるよう、少し遠くまで
  }
}
