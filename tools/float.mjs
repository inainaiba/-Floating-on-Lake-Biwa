// 水上建築10種類が、本当に水に浮いて安定するかの計算（node tools/float.mjs。tools/test.py からも呼ぶ）
//  1. 描いてある喫水（水面 y=0）で押しのける水の重さが、部材・乗る人（8人）の重さより大きいか。余りは浮きの底に入れる重し（水や石）とみなす
//  2. 傾けたときに起き上がる力：メタセンター高さ GM（浮きの広がりから決まる中心と重心の差）が十分にあるか
//  3. 8人が片側に寄ったとき・15m/s の風を真横から受けたときの傾き
//  4. 浮きの水面より上の余り（予備の浮力）と、高さ÷幅
//  浮きの寸法は g.userData.floats、部材の重さは userData.kg・kgm（18-buildings-0-common.js）
import fs from "fs";
import * as THREE from "three";
const gctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => gctx }), createElementNS: () => ({ style: {} }) };
const src = ["0-common", "1-list-a", "2-list-b"].map((n) => fs.readFileSync(new URL(`../src/js/18-buildings-${n}.js`, import.meta.url), "utf8")).join("\n");
const BUILDINGS = new Function("THREE", "noRnd", "onFrame", "G", src + ";return BUILDINGS;")(THREE, (f) => f(), () => {}, {});
const mats = new Proxy({}, { get: (t, k) => (t[k] ||= new THREE.MeshStandardMaterial()) });
const RHO = 1000,
  FLOAT_KG = 110, // 浮きそのものの重さ kg/m³（乾いたヨシの束・中空の木の胴）
  d = 0.08; // 升の大きさ m
let bad = 0;
BUILDINGS.forEach((B, i) => {
  const g = B.make(mats),
    box = new THREE.Box3().setFromObject(g),
    size = box.getSize(new THREE.Vector3());
  // 重さと重心
  let M = 0,
    My = 0;
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.kg) return (M += o.userData.kg), (My += o.userData.ky);
    const p = o.geometry.attributes.position,
      ix = o.geometry.index,
      n = ix ? ix.count : p.count,
      kgm = o.userData.kgm ?? 1.5;
    for (let k = 0; k < n; k += 3) {
      v.forEach((q, j) => q.fromBufferAttribute(p, ix ? ix.getX(k + j) : k + j).applyMatrix4(o.matrixWorld));
      const y = (v[0].y + v[1].y + v[2].y) / 3,
        a = v[1].sub(v[0]).cross(v[2].sub(v[0])).length() / 2;
      M += a * kgm;
      My += a * kgm * y;
    }
  });
  // 浮き：真上から見た升ごとに、底と上の高さ
  const col = new Map();
  let bot = 0;
  for (const f of g.userData.floats) {
    const cx = f.x || 0,
      cz = f.z || 0,
      ex = f.k === "x" ? f.L / 2 : f.k === "r" ? f.R + f.r : f.R,
      ez = f.k === "x" ? f.R : ex;
    for (let x = cx - ex + d / 2; x < cx + ex; x += d)
      for (let z = cz - ez + d / 2; z < cz + ez; z += d) {
        let y0, y1;
        const r = Math.hypot(x - cx, z - cz);
        if (f.k === "d") {
          if (r > f.R || r < f.r0) continue;
          (y0 = f.y0), (y1 = f.y1);
        } else if (f.k === "r") {
          const q = f.r ** 2 - (r - f.R) ** 2;
          if (q <= 0) continue;
          (y0 = f.y - Math.sqrt(q)), (y1 = f.y + Math.sqrt(q));
        } else {
          const e = Math.abs((2 * (x - cx)) / f.L),
            q = f.R ** 2 * Math.max(0, 1 - e ** 5) - (z - cz) ** 2;
          if (q <= 0) continue;
          const y = f.y + f.lift * e ** 4;
          (y0 = y - Math.sqrt(q)), (y1 = y + Math.sqrt(q));
        }
        const k = Math.round(x / d) + "," + Math.round(z / d),
          c = col.get(k);
        bot = Math.min(bot, y0);
        col.set(k, c ? [x, z, Math.min(c[2], y0), Math.max(c[3], y1)] : [x, z, y0, y1]);
      }
  }
  let W = 0, Wy = 0;
  for (const [, , y0, y1] of col.values()) (W += (y1 - y0) * d * d * FLOAT_KG), (Wy += ((y1 - y0) * d * d * FLOAT_KG * (y0 + y1)) / 2);
  M += W; // 浮きそのものの重さ
  My += Wy;
  let V = 0, Vb = 0, Vup = 0, A = 0, Ix = 0, Iz = 0;
  for (const [x, z, y0, y1] of col.values()) {
    const lo = Math.min(0, y0),
      hi = Math.min(0, y1),
      a = d * d;
    V += (hi - lo) * a;
    Vb += ((hi - lo) * a * (hi + lo)) / 2;
    Vup += Math.max(0, y1 - Math.max(0, y0)) * a;
    if (y0 < 0 && y1 > 0) (A += a), (Ix += z * z * a), (Iz += x * x * a);
  }
  const people = 8 * 65,
    ship = V * RHO,
    dead = M + people,
    ballast = ship - dead, // 重し
    KG = (My + people * 1.7 + Math.max(0, ballast) * (bot + 0.12)) / ship,
    KB = Vb / V,
    GM = KB + Math.min(Ix, Iz) / V - KG,
    half = Math.min(size.x, size.z) / 2,
    crowd = (Math.atan((people * half * 0.75) / (ship * GM)) * 180) / Math.PI,
    side = Math.max(size.x, size.z) * box.max.y * 0.62,
    wind = (Math.atan((0.6 * 15 * 15 * 1.1 * side * (box.max.y * 0.45)) / (ship * 9.8 * GM)) * 180) / Math.PI,
    hb = box.max.y / Math.min(size.x, size.z);
  const ng = [];
  if (ballast < 0) ng.push("重すぎて、描いた喫水より沈む");
  if (GM < 1.5) ng.push("起き上がる力が足りない");
  if (crowd > 5) ng.push("人が寄ると傾く");
  if (wind > 5) ng.push("風で傾く");
  if (Vup / V < 0.5) ng.push("浮きの余りが少ない");
  if (hb > 0.6) ng.push("幅の割に背が高い");
  if (ng.length) bad++;
  console.log(
    `${String(i + 1).padStart(2, "0")} ${B.name}：重さ ${(dead / 1000).toFixed(1)}t・浮力 ${(ship / 1000).toFixed(1)}t・GM ${GM.toFixed(1)}m・8人が片側に ${crowd.toFixed(1)}°・風15m/s ${wind.toFixed(1)}°・余り ${(Vup / V).toFixed(1)}倍・高さ÷幅 ${hb.toFixed(2)}${ng.length ? "  ← " + ng.join("、") : ""}`,
  );
});
if (bad) {
  console.log(`水上建築：${bad} 種類が安定しません`);
  process.exit(1);
}
console.log(`水上建築：${BUILDINGS.length} 種類とも、浮いて安定する`);
