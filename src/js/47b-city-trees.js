/* ---------- 大きな建物のまわりの木 ----------
   大津・草津の街のビルや、ほかの岸の学校・ホテル・病院（03e-city-sites.js）の足もとに、敷地の植え込みと並木を置く。
   コンクリートの箱がむき出しで岸に並ぶ硬さをやわらげる。木の姿は、ほかの森と同じ（17-trees-1-cards.js） ---------- */
noRnd(() => {
  const h = (x, y, k) => bHash(x + k * 17, y - k * 29),
    pts = [];
  for (const [x, y, w, d, , rot, ty, , , upper] of cityList()) {
    const ds = distShore(x, y, 800);
    if (upper || ty === "prince" || ds > 700) continue;
    const c = Math.cos(rot),
      s = Math.sin(rot),
      hu = w / 2 + 4.5,
      hv = d / 2 + 4.5,
      side = [[-hu, -hv, 1, 0, 2 * hu], [hu, -hv, 0, 1, 2 * hv], [hu, hv, -1, 0, 2 * hu], [-hu, hv, 0, -1, 2 * hv]];
    side.forEach(([u0, v0, du, dv, len], q) => {
      // 湖に向いた側には必ず並木を。ほかの側は、木の無いところ（入口や駐車場）もある
      const um = u0 + (du * len) / 2,
        vm = v0 + (dv * len) / 2,
        front = distShore(x + (um * c - vm * s) / S, y + (um * s + vm * c) / S, 800) < ds;
      if (!front && h(x, y, q) < 0.3) return;
      for (let t = 2 + h(x, y, q + 5) * 4, k = 0; t < len - 1; t += (front ? 4.5 : 7) + h(x, y, q * 9 + k) * 5, k++) {
        const e = h(x + t, y, q),
          u = u0 + du * t + dv * e * 3,
          v = v0 + dv * t - du * e * 3,
          px = x + (u * c - v * s) / S,
          py = y + (u * s + v * c) / S;
        if (e < 0.1 || inLake(px, py) || inRiver(px, py) || distShore(px, py, 60) < 18 || cityClear(px, py, 0.7)) continue;
        pts.push([px, py, landY(px, py) - 0.2, 0.55 + 0.42 * h(px, py, 3), h(px, py, 4)]);
      }
    });
  }
  cardForest("broad", pts, 8.5, 7.5, QUALITY.nearTrees[0], QUALITY.nearTrees[1] * 1.5, false);
  placeLog("大きな建物のまわりの木", "land", pts);
  G.cityTrees = pts;
});
