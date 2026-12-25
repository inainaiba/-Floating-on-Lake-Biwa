/* ---------- 陸の川と池：地理院のベクトルタイルの水域（tools/rivers.py → data/rivers.json） ----------
   水の板を地面の上に張ると、岸の近くで浜より高い所に浮いて見えたので、真上から見た地面の絵（23b-land-picture.js）に「水」として描く。
   水は、水を張った田と同じ印（青）を半分ほど混ぜた色。地形の材質（16-terrain-1-colors.js の wtr_）が、混ぜた分だけ空を映す。
   縁には、河原の砂利と草の帯を重ねて、岸となじませる。内湖と重なるものは 06-inner-lakes.js で除いてある */
const RIVER_PIC = noRnd(() => {
  const P = [],
    IX = [],
    bp = [],
    bs = [],
    HW = 17 * S; // 河原の帯の幅の半分
  for (const rings of RIVERS) {
    const V = rings.map((r) => r.map(([x, y]) => new THREE.Vector2(x * S, y * S))),
      base = P.length / 3,
      closed = (r) => (r.length > 1 && r[0].equals(r[r.length - 1]) ? r.slice(0, -1) : r),
      R = V.map(closed);
    for (const r of R) for (const v of r) P.push(v.x, v.y, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(R[0], R.slice(1))) IX.push(base + t[0], base + t[1], base + t[2]);
    R.forEach((r, n) => {
      // 水の側（外周は内側、中州は外側）の帯は細く：細い川で、両岸の河原が水を覆い隠さないように
      const inL = THREE.ShapeUtils.area(r) > 0 === (n === 0),
        kL = inL ? 0.22 : 1,
        kR = inL ? 1 : 0.22;
      r.forEach((a, i) => {
        const b = r[(i + 1) % r.length],
          L = a.distanceTo(b) || 1,
          ex = ((b.x - a.x) / L) * HW * 0.4,
          ey = ((b.y - a.y) / L) * HW * 0.4,
          nx = (-(b.y - a.y) / L) * HW,
          ny = ((b.x - a.x) / L) * HW,
          o = inL ? -1 : 1; // 水の外の側
        // 河口：地図の川は湖の線で切れているが、描かれている浜はその沖まで続くので、川を湖の中までのばす
        if (n === 0 && inLake(((a.x + b.x) / 2 + nx * o * 2.2) / S, ((a.y + b.y) / 2 + ny * o * 2.2) / S)) {
          const m = P.length / 3,
            [ax, ay, bx, by] = [a.x + nx * o * 8 - ex, a.y + ny * o * 8 - ey, b.x + nx * o * 8 + ex, b.y + ny * o * 8 + ey];
          P.push(a.x, a.y, 0, b.x, b.y, 0, bx, by, 0, ax, ay, 0);
          IX.push(m, m + 1, m + 2, m, m + 2, m + 3);
          return;
        }
        for (const [q, k, s] of [[a, -1, 1], [b, 1, 1], [b, 1, -1], [a, -1, 1], [b, 1, -1], [a, -1, -1]]) {
          const u = s > 0 ? kL : -kR;
          bp.push(q.x + ex * k + nx * u, q.y + ey * k + ny * u, 0);
          bs.push(s);
        }
      });
    });
  }
  const water = new THREE.BufferGeometry(),
    bank = new THREE.BufferGeometry();
  water.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  water.setIndex(IX);
  bank.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
  bank.setAttribute("aSide", new THREE.Float32BufferAttribute(bs, 1));
  return { water, bank };
});
const riverY = (x, y) => landY(x, y) - 0.5; // 川の水面の高さ（地面とほぼ同じ）。簗・橋・堰を置くとき
G.riverCount = RIVERS.length;
