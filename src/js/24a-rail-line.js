/* ---------- 鉄道の道筋と形：湖西線の高架・琵琶湖線の盛土・トンネルの入口・駅（railLine）と、桁・橋脚・電車の形 ----------
   置くのは 24-shore-landmarks.js（G.kosei・G.biwako）、走らせるのは 24b-trains.js ---------- */
// 箱を集めて、頂点の色が付いた1つの形に。list：[x0, x1, y0, y1, z0, z1, 色]
function boxesGeo(list) {
  const P = [],
    N = [],
    C = [],
    c = new THREE.Color();
  for (const [x0, x1, y0, y1, z0, z1, hex] of list) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed();
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    c.set(hex);
    for (let i = 0; i < 36; i++) C.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  return g;
}
// 桁の1区切り（x は長さに合わせて伸ばすので、−0.5〜0.5。約30の長さで見て太さを決める）：床・道床・両側の低い壁・架線柱
function railDeckGeo(opt) {
  const x = (m) => m / 30,
    top = 0.25,
    pole = 0x7d8489,
    L = [
      [-0.5, 0.5, 0.45 - opt.deck, top, -2.2, 2.2, opt.color],
      [-0.5, 0.5, top, top + 0.12, -1.9, 1.9, 0x7b766e],
    ];
  if (opt.piers) for (const s of [-1, 1]) L.push([-0.5, 0.5, top, 1.15, s > 0 ? 2.05 : -2.2, s > 0 ? 2.2 : -2.05, 0xb4b4ae]);
  for (const s of [-1, 1]) L.push([x(-0.14), x(0.14), top - 0.6, 6.9, s * 2.34 - 0.13, s * 2.34 + 0.13, pole]);
  L.push([x(-0.1), x(0.1), 6.35, 6.62, -2.3, 2.3, pole]);
  for (const s of [-1, 1]) L.push([x(-0.08), x(0.08), 5.5, 6.4, s - 0.07, s + 0.07, pole]);
  return boxesGeo(L);
}
// 橋脚の1区切り（x −0.5〜0.5、y は頭が0・足もとが−1）
function railPierGeo() {
  const L = [];
  for (const x of [-1 / 3, 0, 1 / 3]) {
    for (const s of [-1, 1]) L.push([x - 0.015, x + 0.015, -1, 0, s * 1.4 - 0.4, s * 1.4 + 0.4, 0xaaaaa3]);
    L.push([x - 0.017, x + 0.017, -0.085, 0, -1.9, 1.9, 0xa2a29b]);
  }
  return boxesGeo(L);
}
// 電車の1両（湖西線・琵琶湖線の銀色の近郊形）：進む向きが +x、原点は車体のまん中。len 車体の長さ
// 1枚の絵に、側面（3つの扉・窓・茶と橙と青の帯）・前の顔・後ろの顔・屋根・床下をまとめる。夜は窓と前後の灯りだけの絵が光る
function trainCar(len) {
  const W = 1024,
    H = 256,
    box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
    px = W / len, // 1m が何画素か（側面）
    DOORS = [-6.6, 0, 6.6].map((x) => (x + len / 2) * px),
    WINS = [];
  for (const [a, b, n] of [[-8.9, -7.6, 1], [-5.5, -1.1, 3], [1.1, 5.5, 3], [7.6, 8.9, 1]])
    for (let i = 0; i < n; i++) WINS.push([(a + ((b - a) * i) / n + len / 2) * px + 2, ((b - a) / n) * px - 4]);
  const face = (g, x, lamp, night) => {
    // 顔（150×128 の升）：上は黒い窓、下は銀、両脇に灯り
    if (!night) {
      box(g, "#d3d2cb", x, 128, 150, 128);
      box(g, "#23282d", x + 12, 140, 126, 58);
      box(g, "#4a545c", x + 18, 146, 44, 44), box(g, "#4a545c", x + 88, 146, 44, 44);
      box(g, "#b9b8b1", x + 66, 140, 18, 100);
      box(g, "#7a4d33", x, 206, 150, 7), box(g, "#d08b45", x, 214, 150, 4), box(g, "#2d5c91", x, 220, 150, 8);
      box(g, "#8f9499", x, 240, 150, 16);
    }
    for (const k of [20, 110]) box(g, lamp, x + k, 229, 22, 9);
  };
  const day = cvTex(W, H, (g) => {
      box(g, "#77797a", 0, 0, W, H); // 屋根と床下のまわり
      const q = g.createLinearGradient(0, 0, 0, 128);
      q.addColorStop(0, "#dadbd8");
      q.addColorStop(0.5, "#c9cbc9");
      q.addColorStop(1, "#b4b6b5");
      box(g, q, 0, 0, W, 128);
      box(g, "#7a4d33", 0, 74, W, 8), box(g, "#e9e4d6", 0, 82, W, 3), box(g, "#d08b45", 0, 85, W, 6), box(g, "#2d5c91", 0, 93, W, 9);
      box(g, "#8d9191", 0, 0, W, 5), box(g, "#8f9393", 0, 122, W, 6);
      for (const [x, w] of WINS) {
        const v = g.createLinearGradient(0, 22, 0, 66);
        v.addColorStop(0, "#39434b");
        v.addColorStop(1, "#66747d");
        box(g, "#e4e5e2", x - 2, 20, w + 4, 48), box(g, v, x, 22, w, 44);
      }
      for (const x of DOORS) {
        box(g, "#c2c4c2", x - 35, 14, 70, 110);
        box(g, "#7d8182", x - 36, 14, 2, 110), box(g, "#7d8182", x + 34, 14, 2, 110), box(g, "#7d8182", x - 1, 14, 2, 110);
        for (const k of [-28, 6]) box(g, "#4b565e", x + k, 24, 22, 42);
      }
      face(g, 0, "#f4f1e6"), face(g, 150, "#8e2b22");
      box(g, "#8b8f90", 300, 128, W - 300, 64); // 屋根
      for (let x = 300; x < W; x += 24) box(g, "rgba(60,64,66,.25)", x, 128, 2, 64);
      box(g, "#3b3d3e", 300, 192, W - 300, 64); // 床下
      const R = rnd(223);
      for (let x = 310; x < W - 40; ) {
        const w = 24 + R() * 60;
        box(g, R() < 0.5 ? "#55585a" : "#2c2e2f", x, 200, w, 40);
        x += w + 8 + R() * 30;
      }
    }),
    night = cvTex(W, H, (g) => {
      box(g, "#000", 0, 0, W, H);
      for (const [x, w] of WINS) box(g, "#ffd7a0", x, 22, w, 44);
      for (const x of DOORS) for (const k of [-28, 6]) box(g, "#ffd7a0", x + k, 24, 22, 42);
      for (const x of [18, 88]) box(g, "#2a2117", x, 146, 44, 44);
      face(g, 0, "#fff6e0", true), face(g, 150, "#ff2a12", true);
    });
  const P = [],
    U = [],
    quad = (a, b, c, d, u0, v0, u1, v1) => {
      // a 左下・b 右下・c 右上・d 左上。絵の升は画素で
      for (const [p, u, v] of [[a, u0, v1], [b, u1, v1], [c, u1, v0], [a, u0, v1], [c, u1, v0], [d, u0, v0]]) P.push(...p), U.push(u / W, 1 - v / H);
    },
    X = len / 2,
    [y0, y1, y2] = [-1.0, 1.5, 1.86],
    [z1, z2] = [1.45, 1.05];
  for (const s of [1, -1]) {
    quad([-X * s, y0, z1 * s], [X * s, y0, z1 * s], [X * s, y1, z1 * s], [-X * s, y1, z1 * s], 0, 0, W, 127); // 側面
    quad([-X * s, y1, z1 * s], [X * s, y1, z1 * s], [X * s, y2, z2 * s], [-X * s, y2, z2 * s], 302, 130, W, 150); // 屋根の肩
    quad([-X * s, y0 - 0.62, 1.1 * s], [X * s, y0 - 0.62, 1.1 * s], [X * s, y0, 1.1 * s], [-X * s, y0, 1.1 * s], 302, 194, W, 254); // 床下
    // 顔：+x が前（白い灯り）、−x が後ろ（赤い灯り）
    const u = s > 0 ? 0 : 150;
    quad([X * s, y0 - 0.3, z1 * s], [X * s, y0 - 0.3, -z1 * s], [X * s, y1, -z1 * s], [X * s, y1, z1 * s], u, 144, u + 150, 255);
    quad([X * s, y1, z1 * s], [X * s, y1, -z1 * s], [X * s, y2, -z2 * s], [X * s, y2, z2 * s], u, 128, u + 150, 140);
  }
  quad([-X, y2, z2], [X, y2, z2], [X, y2, -z2], [-X, y2, -z2], 302, 130, W, 190);
  // 屋根の上の冷房の箱
  for (const x of [-4.6, 4.6]) {
    const [a, b, h, z] = [x - 2, x + 2, y2 + 0.36, 0.85];
    for (const s of [1, -1]) {
      quad([a * s + (s < 0 ? 0 : 0), y2, z * s], [b * s, y2, z * s], [b * s, h, z * s], [a * s, h, z * s], 310, 134, 380, 150);
    }
    quad([a, h, z], [b, h, z], [b, h, -z], [a, h, -z], 310, 130, 380, 186);
    quad([b, y2, z], [b, y2, -z], [b, h, -z], [b, h, z], 310, 134, 340, 150);
    quad([a, y2, -z], [a, y2, z], [a, h, z], [a, h, -z], 310, 134, 340, 150);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0 });
  m.userData.live = true;
  return [g, m];
}
// 鉄道：湖西線の高架（西岸の集落の背後を走る）と、対岸の琵琶湖線（地面の上の盛土）。トンネルの入口と駅も置く
// 道筋・トンネル・駅は地理院のベクトルタイルから（tools/rail.py → data/rail.json）
// opt.lift 地面からの桁の高さ／opt.minLift いちばん低い所／opt.piers 橋脚を立てるか／opt.west 湖の上に出た点を西へ押すか（東岸の線は近い陸へ）
// 道筋だけ（実寸の点 pts と、トンネルの中か tun）。家をどける（railAt）のにも使うので、1度決めたら覚えておく
function railPath(line, tunnels, west) {
  const memo = railPath.memo || (railPath.memo = new Map());
  if (memo.has(line)) return memo.get(line);
  const L = (line || []).map((p) => ll(...p));
  // 線路を約120mごとの点にする。湖岸線の簡略化で湖の上に出た点は、陸の側へ押して岸から少し内に置く
  // （点を捨てると、前後の点が湖を横切る長い桁でつながってしまう）
  const onLand = (x, y) => !inLake(x, y) && distShore(x, y) > 100;
  const toLand = (x, y) => {
    for (let d = 0; d <= 8000; d += 30) if (onLand(x - d, y)) return [x - d, y];
    return [x, y];
  };
  const nearLand = (x, y) => {
    for (let r = 0; r <= 1500; r += 30)
      for (let k = 0; k < (r ? 24 : 1); k++) {
        const q = (k / 24) * Math.PI * 2;
        if (onLand(x + Math.cos(q) * r, y + Math.sin(q) * r)) return [x + Math.cos(q) * r, y + Math.sin(q) * r];
      }
    return toLand(x, y);
  };
  const push = west ? toLand : (x, y) => (onLand(x, y) || !inLake(x, y) ? [x, y] : nearLand(x, y));
  let pts = [];
  for (let i = 0, s = 0; i < L.length - 1; i++) {
    const [a, b] = [L[i], L[i + 1]],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; s < len; s += 120) pts.push(push(a[0] + ((b[0] - a[0]) * s) / len, a[1] + ((b[1] - a[1]) * s) / len));
    s -= len; // 次の区間へ、120mの刻みを持ち越す
  }
  if (L.length) pts.push(push(...L[L.length - 1]));
  // 押した点どうしの桁が入江を横切るときは、間に点を足して岸に沿わせる（川を渡る所は湖ではないのでそのまま）
  for (let pass = 0; pass < 12; pass++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20);
      let wet = false;
      for (let k = 1; k < n && !wet; k++) wet = inLake(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
      if (wet) out.push(nearLand((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
      out.push(b);
    }
    pts = out;
  }
  // トンネル（地理院の鉄道の railState 100）：その線から50m以内の点
  const TN = (tunnels || []).map((l) => l.map((p) => ll(...p))),
    tun = pts.map(([x, y]) =>
      TN.some((l) =>
        l.some((a, k) => {
          if (!k) return false;
          const b = l[k - 1],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
          return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < 50;
        }),
      ),
    );
  const o = { pts, tun };
  memo.set(line, o);
  return o;
}
// (x, y) から r（実寸m）以内の線路（トンネルの中は除く）までの距離 d と、線路から (x, y) へ向かう向き nx, ny。無ければ null
function railAt(x, y, r) {
  const C = 500;
  let g = railAt.grid;
  if (!g) {
    g = railAt.grid = new Map();
    for (const [l, t, w] of [[RAIL.kosei, RAIL.tunnels, true], [RAIL.biwako, RAIL.biwakoTunnels, false]]) {
      const { pts, tun } = railPath(l, t, w);
      for (let i = 1; i < pts.length; i++) {
        if (tun[i] && tun[i - 1]) continue;
        const s = [...pts[i - 1], ...pts[i]];
        for (let u = Math.floor(Math.min(s[0], s[2]) / C) - 1; u <= Math.floor(Math.max(s[0], s[2]) / C) + 1; u++)
          for (let v = Math.floor(Math.min(s[1], s[3]) / C) - 1; v <= Math.floor(Math.max(s[1], s[3]) / C) + 1; v++) {
            const k = u * 65536 + v;
            g.has(k) ? g.get(k).push(s) : g.set(k, [s]);
          }
      }
    }
  }
  let best = null;
  for (const [ax, ay, bx, by] of g.get(Math.floor(x / C) * 65536 + Math.floor(y / C)) || []) {
    const dx = bx - ax,
      dy = by - ay,
      L = dx * dx + dy * dy || 1,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)),
      ex = x - ax - dx * t,
      ey = y - ay - dy * t,
      d = Math.hypot(ex, ey);
    if (d < r && (!best || d < best.d)) best = d > 1 ? { d, nx: ex / d, ny: ey / d } : { d, nx: -dy / Math.sqrt(L), ny: dx / Math.sqrt(L) };
  }
  return best;
}
function railLine(line, tunnels, stations, opt) {
  const { pts, tun } = railPath(line, tunnels, !!opt.west);
  // 高さ：地面の高さ＋lift。前後でならして、なめらかに上り下りする。
  // トンネルの前後3点は地面の近く（入口へ下りていく）、トンネルの中は地面の下（作品の地形は実際の山より低いので、高さを直線でつなぐと山から出てしまう）
  const gh = pts.map(([x, y]) => landY(x, y)),
    dT = pts.map((_, i) => {
      for (let k = 0; k <= 3; k++) if (tun[i - k] || tun[i + k]) return k;
      return 4;
    }),
    lift = dT.map((k) => (k >= 4 ? opt.lift : opt.minLift * 0.25 + ((opt.lift - opt.minLift * 0.25) * Math.max(0, k - 1)) / 3));
  const top = gh.map((_, i) => {
    let m = gh[i];
    if (dT[i] >= 4)
      for (let k = -3; k <= 3; k++) {
        const j = Math.min(gh.length - 1, Math.max(0, i + k));
        if (!tun[j]) m = Math.max(m, gh[j]);
      }
    return m + lift[i];
  });
  const ht = top.map((_, i) => {
    if (tun[i]) return gh[i] - 4;
    if (dT[i] < 4) {
      // トンネルの前後：隣の点との間の地面も見て、いちばん高い所に合わせる（点と点の間の盛り上がりに桁が埋まらないように）
      let m = gh[i];
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= pts.length || tun[j]) continue;
        for (const u of [0.25, 0.5]) m = Math.max(m, landY(pts[i][0] + (pts[j][0] - pts[i][0]) * u, pts[i][1] + (pts[j][1] - pts[i][1]) * u));
      }
      return m + lift[i];
    }
    let s = 0,
      n = 0;
    for (let k = -4; k <= 4; k++) {
      const j = Math.min(top.length - 1, Math.max(0, i + k));
      if (tun[j]) continue;
      s += top[j];
      n++;
    }
    return Math.max(s / n, gh[i] + opt.minLift);
  });
  // 本物の鉄道は、ほとんど平らに走る（坂は 2.5% まで）。トンネルとトンネルの間で、地面から minLift を保ったまま、張った糸のようにならす
  for (let pass = 0; pass < (opt.piers ? 60 : 4); pass++) {
    // （盛土の琵琶湖線は、谷で宙に浮かないよう、少しだけ）
    const h0 = ht.slice();
    for (let i = 1; i < ht.length - 1; i++) {
      if (tun[i] || dT[i] < 2) continue;
      let sum = 0,
        n = 0;
      for (let k = -3; k <= 3; k++) if (h0[i + k] !== undefined && !tun[i + k]) (sum += h0[i + k]), n++;
      ht[i] = Math.max(sum / n, gh[i] + opt.minLift);
    }
  }
  // 橋桁：隣り合う点どうしを、すき間なくつなぐ（向きと傾きを合わせる）
  const D = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, opt.deck, 4).translate(0, 0.45 - opt.deck / 2, 0),
      new THREE.MeshLambertMaterial({ color: opt.color }),
      Math.max(1, pts.length - 1),
    ),
    Pm = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.4, 1, 2.6).translate(0, 0.5, 0),
      new THREE.MeshLambertMaterial({ color: 0xb0b0aa }),
      Math.max(1, pts.length),
    );
  // 上の2つの形を、実物に近い形に替える（作り直しではなく差し替えるのは、このあと岸に置く松や石の並びを変えないため）
  noRnd(() => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    (D.geometry = railDeckGeo(opt)), (Pm.geometry = railPierGeo()), (D.material = Pm.material = m);
  });
  const M = new THREE.Matrix4(),
    A = new THREE.Vector3(),
    Bv = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    X = new THREE.Vector3(1, 0, 0);
  let nd = 0,
    np = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    if (tun[i] && tun[i + 1]) continue; // トンネルの中
    // トンネルの入口へは、外の点から入口（2点の中ほど）まで、外の点の高さで
    const o = tun[i + 1] ? i : i + 1,
      edge = tun[i] !== tun[i + 1];
    A.set(pts[i][0] * S, edge ? ht[o] : ht[i], pts[i][1] * S);
    Bv.set(pts[i + 1][0] * S, edge ? ht[o] : ht[i + 1], pts[i + 1][1] * S);
    if (edge) (o === i ? Bv : A).lerp(o === i ? A : Bv, 0.5);
    const len = A.distanceTo(Bv);
    if (len < 0.01) continue; // 湖を避けて寄せた点が重なった所（水の上を渡る所は、そのまま橋桁でつなぐ）
    Q.setFromUnitVectors(X, Bv.clone().sub(A).normalize());
    M.compose(A.clone().add(Bv).multiplyScalar(0.5), Q, new THREE.Vector3(len + 0.3, 1, 1));
    D.setMatrixAt(nd++, M);
  }
  // 橋脚：桁の1区切り（約30）ごとに、2本足の門を3つ（ラーメン高架橋）。足は地面からまっすぐ立ち、頭は桁の坂に沿う
  if (opt.piers)
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i],
        [bx, by] = pts[i + 1],
        len = Math.hypot(bx - ax, by - ay) * S;
      if (tun[i] || tun[i + 1] || len < 6 || inLake((ax + bx) / 2, (ay + by) / 2) || inLake(ax, ay) || inLake(bx, by)) continue;
      const ux = ((bx - ax) * S) / len,
        uz = ((by - ay) * S) / len,
        top = (ht[i] + ht[i + 1]) / 2 - 0.45;
      A.set(ux * len, ht[i + 1] - ht[i], uz * len);
      M.makeBasis(A, Bv.set(0, top - Math.min(gh[i], gh[i + 1]) + 2, 0), X.set(-uz, 0, ux));
      M.setPosition(((ax + bx) / 2) * S, top, ((ay + by) / 2) * S);
      Pm.setMatrixAt(np++, M);
    }
  D.count = nd;
  Pm.count = np;
  scene.add(D, Pm);
  // トンネルの入口（坑口）：線路が地面に入る所（外の点とトンネルの点の中ほど）に、コンクリートの門と暗い穴
  const portals = [];
  for (let i = 0; i < pts.length - 1; i++) {
    if (tun[i] === tun[i + 1]) continue;
    const [o, t] = tun[i] ? [i + 1, i] : [i, i + 1]; // o 外の点、t トンネルの点
    portals.push({
      x: (pts[o][0] + pts[t][0]) / 2,
      y: (pts[o][1] + pts[t][1]) / 2,
      h: ht[o],
      a: Math.atan2(pts[t][1] - pts[o][1], pts[t][0] - pts[o][0]),
    });
  }
  if (portals.length) {
    // 門：裾の広がった壁に、馬蹄形の口をくり抜く。口の奥は、すぐ暗がりになる（x が線路の向き、奥が +）
    const sh = new THREE.Shape([[-6.6, -3], [6.6, -3], [6.6, 1.2], [5, 6.6], [-5, 6.6], [-6.6, 1.2]].map(([a, b]) => new THREE.Vector2(a, b))),
      arch = [[-2.7, -1.2], ...Array.from({ length: 13 }, (_, k) => [-2.7 * Math.cos((k * Math.PI) / 12), 2.5 + 2.7 * Math.sin((k * Math.PI) / 12)]), [2.7, -1.2]];
    sh.holes.push(new THREE.Path(arch.map(([a, b]) => new THREE.Vector2(a, b))));
    const faceG = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 1 }).rotateY(Math.PI / 2).translate(-2.2, 0, 0),
      holeG = new THREE.ShapeGeometry(new THREE.Shape(arch.map(([a, b]) => new THREE.Vector2(a * 1.06, b * 1.04)))).rotateY(-Math.PI / 2),
      face = new THREE.InstancedMesh(faceG, solidSkin(new THREE.MeshLambertMaterial({ color: 0x8f918a }), { joint: 3.3 }), portals.length),
      hole = new THREE.InstancedMesh(holeG, new THREE.MeshBasicMaterial({ color: 0x0b0c0d, side: THREE.DoubleSide }), portals.length);
    face.userData.keep = true;
    portals.forEach((q, i) => {
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -q.a);
      M.compose(new THREE.Vector3(q.x * S, q.h, q.y * S), Q, new THREE.Vector3(1, 1, 1));
      face.setMatrixAt(i, M);
      hole.setMatrixAt(i, M);
    });
    scene.add(face, hole);
  }
  // 駅：線路のいちばん近い点の脇（湖と反対の側）に、ホームと小さな駅舎。夜はホームの灯りが並ぶ
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const st = [];
  for (const [lo, la, name] of stations || []) {
    const [sx, sy] = ll(lo, la);
    let bi = 0,
      bd = 1e18;
    pts.forEach(([x, y], i) => {
      const d = (x - sx) ** 2 + (y - sy) ** 2;
      if (d < bd) (bd = d), (bi = i);
    });
    if (tun[bi]) continue;
    const j = Math.min(pts.length - 1, bi + 1),
      i0 = j === bi ? bi - 1 : bi,
      a = Math.atan2(pts[j][1] - pts[i0][1], pts[j][0] - pts[i0][0]);
    let side = 1;
    const nx = -Math.sin(a),
      ny = Math.cos(a);
    if (inLake(pts[bi][0] + nx * 400, pts[bi][1] + ny * 400)) side = -1;
    st.push({ name, i: bi, s: cum[bi], x: pts[bi][0], y: pts[bi][1], h: ht[bi], a, nx: nx * side, ny: ny * side });
  }
  const PL = 140; // ホームの長さ（作品の中の長さ。電車8両が位置の上で並ぶ長さ）
  if (st.length) {
    const plat = new THREE.InstancedMesh(new THREE.BoxGeometry(PL, 1, 3.2), new THREE.MeshLambertMaterial({ color: 0xb9b6ad }), st.length),
      roof = new THREE.InstancedMesh(new THREE.BoxGeometry(PL * 0.45, 0.35, 3.6), new THREE.MeshLambertMaterial({ color: 0x5d6166 }), st.length),
      hall = new THREE.InstancedMesh(new THREE.BoxGeometry(16, 6, 9).translate(0, 3, 0), new THREE.MeshLambertMaterial({ color: 0xd9d5cb }), st.length),
      lampM = new THREE.MeshBasicMaterial({ color: 0x2a3036 }),
      lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.25, 0.5), lampM, st.length * 9);
    let nl = 0;
    st.forEach((q, i) => {
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -q.a);
      const px = q.x * S + q.nx * 4.2,
        pz = q.y * S + q.ny * 4.2;
      M.compose(new THREE.Vector3(px, q.h - 0.1, pz), Q, new THREE.Vector3(1, 1, 1));
      plat.setMatrixAt(i, M);
      M.compose(new THREE.Vector3(px, q.h + 3.6, pz), Q, new THREE.Vector3(1, 1, 1));
      roof.setMatrixAt(i, M);
      const hx = q.x * S + q.nx * 15,
        hz = q.y * S + q.ny * 15;
      M.compose(new THREE.Vector3(hx, landY(hx / S, hz / S) - 0.3, hz), Q, new THREE.Vector3(1, 1, 1));
      hall.setMatrixAt(i, M);
      for (let k = 0; k < 9; k++) {
        const t = (k / 8 - 0.5) * PL * 0.9;
        M.compose(new THREE.Vector3(px + Math.cos(q.a) * t, q.h + 3.3, pz + Math.sin(q.a) * t), Q, new THREE.Vector3(1, 1, 1));
        lamps.setMatrixAt(nl++, M);
      }
    });
    scene.add(joinInst([plat, roof, hall], noRnd(() => new THREE.MeshLambertMaterial({ color: 0xffffff }))), lamps);
    G.stationLamps = G.stationLamps || [];
    G.stationLamps.push(lampM);
  }
  return { pts, ht, gh, tun, cum, st };
}
