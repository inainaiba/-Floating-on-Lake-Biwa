/* ---------- 寺と神社の置き場所（tools/sacred.py → data/sacred.json。地理院の地図記号の、実際の位置と建物の向き） ----------
   1つ8バイト（x/2, y/2, 幅, 奥行き, 向き×40, 種類）。家並みの中の大きな本堂の屋根と、田の中の鎮守の森を描くのは 21e-temples.js。
   ここでは、使える所だけを選び（湖・川・内湖・名所の上は除く）、まわりの家と木をどける範囲を決める */
let sacredL = null; // 初めに聞かれたときに決める（湖岸線や川の形ができてから）
const sacredG = new Map(); // 升（250m）→ その升に境内がかかる寺社
function sacredSites() {
  if (sacredL) return sacredL;
  sacredL = [];
  const D = DATA.sacred;
  if (!LOOK.show.temples || !D) return sacredL;
  const B = Uint8Array.from(atob(D.b), (ch) => ch.charCodeAt(0)),
    dv = new DataView(B.buffer),
    cl = (v, a, b) => Math.min(b, Math.max(a, v)),
    out = [];
  for (let o = 0; o < D.n * 8; o += 8) {
    const x = dv.getInt16(o, true) * 2,
      y = dv.getInt16(o + 2, true) * 2,
      shrine = B[o + 7] === 1;
    let rot = dv.getInt8(o + 6) / 40; // 建物の長い辺の向き。正面はその90°先（南寄り）
    // 神社の建物は拝殿と本殿がつながって奥に長いことが多いので、南に近い側を正面とみなす
    if (shrine && Math.abs(rot) > Math.PI / 4) rot -= (Math.sign(rot) * Math.PI) / 2;
    // 本堂の大きさ：地図の形は軒先まで（庫裏とつながっていることも多い）ので、壁の大きさはその8割弱、本堂らしい釣り合いまで
    const w = shrine ? 5.6 : cl(B[o + 4] * 0.74, 9, 18),
      d = shrine ? 4.4 : cl(B[o + 5] * 0.78, w * 0.72, w * 0.95),
      s = { x, y, rot, w, d, shrine, c: Math.cos(rot), s: Math.sin(rot) };
    // 境内：建物の座標で、左右 ±a、奥 -b から手前 f まで（作品の中の長さ）
    s.a = shrine ? 11 : w / 2 + 4.5;
    s.b = shrine ? 13 : d / 2 + 3.5;
    s.f = shrine ? 14 : d / 2 + 8.5;
    const at = (u, v) => [x + (u * s.c - v * s.s) / S, y + (u * s.s + v * s.c) / S];
    s.at = at;
    if (inLake(x, y) || inInner(x, y) || meishoClear(x, y) || distShore(x, y, 200) * S < s.a) continue;
    if ([[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]].some(([u, v]) => inRiver(...at(u * s.a, v > 0 ? s.f : v < 0 ? -s.b : 0)))) continue;
    out.push(s);
    const R = Math.hypot(s.a, s.f) / S + 30;
    for (let i = Math.floor((x - R) / 250); i <= Math.floor((x + R) / 250); i++)
      for (let j = Math.floor((y - R) / 250); j <= Math.floor((y + R) / 250); j++) {
        const k = i * 65536 + j;
        if (!sacredG.has(k)) sacredG.set(k, []);
        sacredG.get(k).push(s);
      }
  }
  return (sacredL = out);
}
// 寺社の上か（木や家を置かない）。more：境内の外側へ、さらに空ける幅（作品の中の長さ。家は 5 ほど）。省くと建物のまわりだけ
function sacredClear(x, y, more) {
  if (!sacredL) sacredSites();
  const l = sacredG.get(Math.floor(x / 250) * 65536 + Math.floor(y / 250));
  if (l)
    for (const s of l) {
      const dx = (x - s.x) * S,
        dy = (y - s.y) * S,
        u = Math.abs(dx * s.c + dy * s.s),
        v = -dx * s.s + dy * s.c;
      if (more === undefined ? u < s.w / 2 + 3.5 && v > -s.d / 2 - 3.5 && v < (s.shrine ? 9 : s.f) : u < s.a + more && v > -s.b - more && v < s.f + more) return true;
    }
  return false;
}
