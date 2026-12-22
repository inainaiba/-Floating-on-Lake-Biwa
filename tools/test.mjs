// 速いテスト（node）：計算だけの部分を、画面を描かずに確かめる。tools/test.py から呼ぶ
//  ・点が多角形の中かの判定（05-lake.js の inPoly）：速い索引を使った答えが、全部の辺を調べた答えと同じか
//  ・岸までの距離（07-depth.js の distShore）と、いちばん近い地図記号（20-villages-layout.js の luNearest）：全部を調べた答えと同じか
import fs from "fs";
const src = fs.readFileSync(new URL("../src/js/05-lake.js", import.meta.url), "utf8");
const a = src.indexOf("const POLY_IDX"),
  b = src.indexOf("\n}\n", src.indexOf("function inPoly")) + 3;
const inPoly = new Function(src.slice(a, b) + "return inPoly;")();
const brute = (x, y, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const p = poly[i],
      q = poly[j];
    if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c;
  }
  return c;
};
// 乱数は種から（毎回同じテスト）
let s = 12345;
const R = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const lake = JSON.parse(fs.readFileSync(new URL("../data/lake.json", import.meta.url)));
const polys = [lake.outer, ...lake.islands];
// 星形やぎざぎざの多角形も（頂点と同じ高さの点・水平な辺を含む）
for (let k = 0; k < 20; k++) {
  const n = 24 + Math.floor(R() * 200),
    p = [];
  for (let i = 0; i < n; i++) {
    const a_ = (i / n) * 6.283,
      r = 100 + R() * 900;
    p.push([Math.round(Math.cos(a_) * r), Math.round(Math.sin(a_) * r)]);
    if (R() < 0.2) p.push([p[p.length - 1][0] + 50, p[p.length - 1][1]]);
  }
  polys.push(p);
}
let n = 0,
  bad = 0;
for (const p of polys) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of p) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
  for (let k = 0; k < 3000; k++) {
    const x = x0 - 30 + R() * (x1 - x0 + 60),
      y = R() < 0.2 ? p[k % p.length][1] : y0 - 30 + R() * (y1 - y0 + 60);
    n++;
    if (inPoly(x, y, p) !== brute(x, y, p)) bad++;
  }
}
if (bad) {
  console.log(`多角形の判定：${n} 点のうち ${bad} 点で答えが違います`);
  process.exit(1);
}
console.log(`多角形の判定：${n} 点とも同じ`);
// 岸までの距離
{
  const seg = [];
  for (const p of [lake.outer, ...lake.islands]) for (let i = 0; i < p.length - 1; i++) seg.push(p[i], p[i + 1]);
  const src7 = fs.readFileSync(new URL("../src/js/07-depth.js", import.meta.url), "utf8"),
    a7 = src7.indexOf("const SEG_CELL"),
    b7 = src7.indexOf("\n}\n", src7.indexOf("function distShoreAll")) + 3,
    [distShore, distShoreAll] = new Function("segs", src7.slice(a7, b7) + "return [distShore, distShoreAll];")(seg);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of seg) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
  let n7 = 0,
    bad7 = 0;
  for (let k = 0; k < 6000; k++) {
    const m = k % 3 ? 3000 : 26000,
      x = x0 - m + R() * (x1 - x0 + 2 * m),
      y = y0 - m + R() * (y1 - y0 + 2 * m),
      d = distShoreAll(x, y);
    n7 += 3;
    if (distShore(x, y) !== d) bad7++;
    // 上限つき：上限より近ければ同じ値、遠ければ上限以上
    for (const cap of [60, 3000]) {
      const q = distShore(x, y, cap);
      if (d < cap ? q !== d : q < cap) bad7++;
    }
  }
  if (bad7) {
    console.log(`岸までの距離：${n7} 回のうち ${bad7} 回で答えが違います`);
    process.exit(1);
  }
  console.log(`岸までの距離：${n7} 回とも同じ`);
}
// いちばん近い地図記号
{
  const LU = JSON.parse(fs.readFileSync(new URL("../data/landuse.json", import.meta.url))),
    src20 = fs.readFileSync(new URL("../src/js/20-villages-layout.js", import.meta.url), "utf8"),
    a20 = src20.indexOf("const luPts = []"),
    b20 = src20.indexOf("\n}\n", src20.indexOf("function luNearest")) + 3,
    [luNearest, pts] = new Function("LANDUSE", src20.slice(a20, b20) + "return [luNearest, luPts];")(LU);
  let bad20 = 0;
  const n20 = 1500;
  for (let k = 0; k < n20; k++) {
    const c = pts[Math.floor(R() * pts.length)],
      x = c[1] + Math.round((R() - 0.5) * 300) * 10,
      y = c[2] + Math.round((R() - 0.5) * 300) * 10,
      r = [150, 700, 2500][k % 3],
      kinds = [[0, 1], [2, 3, 4], [3], [0, 1, 2, 3, 4]][k % 4];
    let best = null,
      bd = r * r;
    for (const p of pts) {
      if (!kinds.includes(p[0])) continue;
      const d = (p[1] - x) ** 2 + (p[2] - y) ** 2;
      if (d < bd || (d === bd && best && (p[0] - best[0] || p[1] - best[1] || p[2] - best[2]) < 0)) (bd = d), (best = p);
    }
    const q = luNearest(x, y, r, kinds);
    if (q !== best && !(q && best && q.join() === best.join())) bad20++;
  }
  if (bad20) {
    console.log(`いちばん近い地図記号：${n20} 回のうち ${bad20} 回で答えが違います`);
    process.exit(1);
  }
  console.log(`いちばん近い地図記号：${n20} 回とも同じ`);
}
