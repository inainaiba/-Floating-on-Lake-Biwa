/* ---------- 大きな船を組む道具（ミシガン 19b・うみのこ 19c） ----------
   窓・手すり・飾りは、船ごとに1枚の絵（SHIP の絵）にまとめて描き、形はその絵を貼った板で組む。
   船全体が1つの形・1つの材質になるので、細かくしても描く回数は増えない。
   夜は、同じ並びで窓だけを灯した絵（lit）に切り替える。長さはすべて m、+x が舳先、y が水面からの高さ */
// 絵の部品 defs：[名前, 幅m, 高さm, 1mの点数, 描く関数(g, 夜か, 幅, 高さ)]。描く関数の中の長さも m（左上が原点）
function shipAtlas(defs, W = 1024) {
  const PAD = 6,
    R = {};
  let x = PAD,
    y = PAD,
    row = 0;
  for (const [name, w, h, k] of defs) {
    const pw = Math.ceil(w * k),
      ph = Math.ceil(h * k);
    if (x + pw + PAD > W) (x = PAD), (y += row + PAD * 2), (row = 0);
    R[name] = { x, y, pw, ph, w, h };
    x += pw + PAD * 2;
    row = Math.max(row, ph);
  }
  const H = y + row + PAD;
  const paint = (lit) =>
    cvTex(W, H, (g) => {
      for (const [name, w, h, k, draw] of defs) {
        const r = R[name];
        // まず少し大きく描いて余白を埋め（遠くで縮めたとき、隣の部品の色がにじまないように）、その上に正しい大きさで描く
        for (const e of [PAD, 0]) {
          const X = r.x - e,
            Y = r.y - e,
            pw = r.pw + e * 2,
            ph = r.ph + e * 2;
          g.save();
          g.beginPath();
          g.rect(X, Y, pw, ph);
          g.clip();
          g.clearRect(X, Y, pw, ph);
          g.fillStyle = lit ? "rgba(0,0,0,.012)" : "rgba(255,255,255,.012)"; // 透ける所にも色を入れておく（縁が黒ずまないように）
          g.fillRect(X, Y, pw, ph);
          g.translate(X, Y);
          g.scale(pw / w, ph / h);
          draw(g, lit, w, h);
          g.restore();
        }
      }
    });
  for (const k in R) {
    const r = R[k];
    r.uv = [(r.x + 0.5) / W, 1 - (r.y + r.ph - 0.5) / H, (r.x + r.pw - 0.5) / W, 1 - (r.y + 0.5) / H];
  }
  return { R, map: paint(false), lit: paint(true) };
}
// 単色の部品（柱・煙突・甲板など）の見本。夜の色は無ければ黒（光らない）
const shipFlat = (name, day, lit) => [
  name,
  0.4,
  0.4,
  40,
  (g, l, w, h) => {
    g.fillStyle = l ? lit || "#000" : day;
    g.fillRect(0, 0, w, h);
  },
];
// ひさしの下の陰：上ほど暗く（昼だけ。吹きさらしの通路の奥が沈んで見えるように）
const shipShade = (g, l, w, h, k) => {
  if (l) return;
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, `rgba(38,52,68,${k})`);
  q.addColorStop(1, `rgba(38,52,68,${k * 0.35})`);
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
};
// 四角を並べて描く（窓・柱など）：list = [x, y, 幅, 高さ]
const shipRects = (g, color, list) => {
  g.fillStyle = color;
  for (const [x, y, w, h] of list) g.fillRect(x, y, w, h);
};
function shipKit(atlas) {
  const P = [],
    U = [],
    N = [],
    R = atlas.R;
  const va = new THREE.Vector3(),
    vb = new THREE.Vector3(),
    vn = new THREE.Vector3();
  const vert = (p, u, v, n) => (P.push(p[0], p[1], p[2]), U.push(u, v), N.push(n.x, n.y, n.z));
  // 板：a 左下・b 右下・c 右上・d 左上（外から見て）。f0〜f1 は、絵の横のどこからどこまでを使うか
  const quad = (a, b, c, d, name, f0 = 0, f1 = 1) => {
    const [u0, v0, u1, v1] = R[name].uv,
      ua = u0 + (u1 - u0) * f0,
      ub = u0 + (u1 - u0) * f1;
    va.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    vb.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]);
    vn.crossVectors(va, vb).normalize();
    vert(a, ua, v0, vn), vert(b, ub, v0, vn), vert(c, ub, v1, vn);
    vert(a, ua, v0, vn), vert(c, ub, v1, vn), vert(d, ua, v1, vn);
  };
  const box = (x0, x1, y0, y1, z0, z1, name) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], name);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], name);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], name);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], name);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], name);
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], name);
  };
  const tube = (a, b, r0, r1, name, n = 6) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
      s = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(),
      t = new THREE.Vector3().crossVectors(d, s);
    const at = (c, r, k) => {
      const q = (k / n) * Math.PI * 2,
        x = Math.cos(q) * r,
        y = Math.sin(q) * r;
      return [c[0] + s.x * x + t.x * y, c[1] + s.y * x + t.y * y, c[2] + s.z * x + t.z * y];
    };
    for (let k = 0; k < n; k++) quad(at(a, r0, k), at(a, r0, k + 1), at(b, r1, k + 1), at(b, r1, k), name);
  };
  // 甲板の輪郭：船尾の右舷から舳先を回って左舷へ。前は丸く（奥行き rf、e が小さいほど角ばる）
  const plan = (x0, x1, hw, rf, e = 1, n = 14) => {
    const out = [[x0, hw]];
    for (let i = 0; i <= n; i++) {
      const q = Math.PI / 2 - (Math.PI * i) / n,
        s = Math.sin(q);
      out.push([x1 - rf + rf * Math.pow(Math.max(0, Math.cos(q)), e), hw * Math.sign(s) * Math.pow(Math.abs(s), e)]);
    }
    out.push([x0, -hw]);
    return out;
  };
  // 輪郭に沿って立てた帯：絵を、その幅ごとにくり返す。y0・y1 は高さか、x から高さを返す関数。top は上の縁の輪郭（傾いた壁）
  const strip = (path, y0, y1, name, { closed = false, top = path, tile = R[name].w, from = 0 } = {}) => {
    const Y = (f, p) => (typeof f === "function" ? f(p[0]) : f);
    let s = from;
    const n = path.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const a = path[i],
        b = path[(i + 1) % path.length],
        at = top[i],
        bt = top[(i + 1) % path.length],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-4) continue;
      let u = 0;
      while (u < L - 1e-4) {
        const k = Math.floor(s / tile + 1e-6),
          e = Math.min(L, u + ((k + 1) * tile - s)),
          m = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f],
          p0 = m(a, b, u / L),
          p1 = m(a, b, e / L),
          q0 = m(at, bt, u / L),
          q1 = m(at, bt, e / L);
        quad([p0[0], Y(y0, p0), p0[1]], [p1[0], Y(y0, p1), p1[1]], [q1[0], Y(y1, q1), q1[1]], [q0[0], Y(y1, q0), q0[1]], name, s / tile - k, Math.min(1, (s + e - u) / tile - k));
        s += e - u;
        u = e;
      }
    }
  };
  // 甲板：輪郭を埋めた板と、縁の厚み
  const slab = (path, y, th, top, edge = top) => {
    const cx = (path[0][0] + path[1][0]) / 2;
    for (let i = 0; i < path.length; i++) {
      const a = path[i],
        b = path[(i + 1) % path.length];
      quad([cx, y, 0], [a[0], y, a[1]], [b[0], y, b[1]], [cx, y, 0], top);
      if (th) quad([b[0], y - th, b[1]], [a[0], y - th, a[1]], [cx, y - th, 0], [cx, y - th, 0], top);
    }
    if (th) strip(path, y - th, y, edge, { closed: true });
  };
  // 船体：x ごとの、甲板の幅 wd・水際の幅 ww・甲板の高さ sheer から面を張る。舳先は、xw から前が水際で xe まで引っこむ。絵は横が船の長さ、縦が高さ（yb〜yt）
  const hull = ({ x0, x1, xw, xe, wd, ww, sheer, yb, yt, name, deck, n = 26 }) => {
    const at = (x, y, side, off = 0) => {
      const f = Math.max(0, Math.min(1, y / sheer(x))),
        w = ww(x) + (wd(x) - ww(x)) * f;
      return [x > xw ? xw + (x - xw) * (1 - (1 - f) * ((x1 - xe) / (x1 - xw))) : x, y, side * (w + off)];
    };
    const [u0, v0, u1, v1] = R[name].uv,
      uvOf = (p) => [u0 + ((u1 - u0) * (p[0] - x0)) / (x1 - x0), v0 + ((v1 - v0) * (Math.max(yb, Math.min(yt, p[1])) - yb)) / (yt - yb)];
    const face = (a, b, c, d) => {
      va.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      vb.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]);
      vn.crossVectors(va, vb).normalize();
      for (const p of [a, b, c, a, c, d]) vert(p, ...uvOf(p), vn);
    };
    const xs = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * (1 - Math.pow(1 - i / n, 1.6)));
    for (let i = 0; i < n; i++) {
      const a = xs[i],
        b = xs[i + 1];
      for (const s of [1, -1])
        for (const [f0, f1] of [[-1, 0], [0, 0.5], [0.5, 1]]) {
          const y = (x, f) => (f < 0 ? yb : sheer(x) * f),
            q = [at(a, y(a, f0), s), at(b, y(b, f0), s), at(b, y(b, f1), s), at(a, y(a, f1), s)];
          s > 0 ? face(...q) : face(q[1], q[0], q[3], q[2]);
        }
      quad(at(a, sheer(a), 1), at(b, sheer(b), 1), at(b, sheer(b), -1), at(a, sheer(a), -1), deck);
    }
    quad(at(x0, yb, -1), at(x0, yb, 1), at(x0, sheer(x0), 1), at(x0, sheer(x0), -1), name, 0, 0.004);
    return at;
  };
  // 船体の曲面に沿わせて貼る文字（at は hull の返す関数、side 1 右舷・-1 左舷。どちらからも読める向き）
  const onHull = (at, side, x0, x1, y0, y1, name, n = 8) => {
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 2; k++) {
        const X = (f) => (side > 0 ? x0 + (x1 - x0) * f : x1 + (x0 - x1) * f),
          Y = (f) => y0 + (y1 - y0) * f,
          a = i / n,
          b = (i + 1) / n,
          [u0, v0, u1, v1] = R[name].uv,
          p = [[a, k / 2], [b, k / 2], [b, (k + 1) / 2], [a, (k + 1) / 2]];
        const q = p.map(([f, h]) => at(X(f), Y(h), side, 0.05));
        va.set(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]);
        vb.set(q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]);
        vn.crossVectors(va, vb).normalize();
        for (const m of [0, 1, 2, 0, 2, 3]) vert(q[m], u0 + (u1 - u0) * p[m][0], v0 + (v1 - v0) * p[m][1], vn);
      }
  };
  // できあがり：1つの形と1つの材質。昼は自分の絵をほんの少し光らせて日陰の黒つぶれを防ぎ、夜は窓の灯りの絵に替える
  const done = (g, night) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(geo, g.skin || (g.skin = new THREE.MeshLambertMaterial({ map: atlas.map, emissive: 0xffffff, emissiveMap: atlas.map, emissiveIntensity: 0.16, alphaTest: 0.36, side: THREE.DoubleSide })));
    m.castShadow = m.receiveShadow = true;
    g.setNight = (on) => {
      g.skin.emissiveMap = on ? atlas.lit : atlas.map;
      g.skin.emissiveIntensity = on ? night : 0.16;
    };
    return m;
  };
  return { quad, box, tube, plan, strip, slab, hull, onHull, done };
}
// 日の丸・旗：絵の中に描く（幅 w・高さ h の布）
const shipFlagJ = (g, l, w, h) => {
  g.fillStyle = l ? "#0c0b0a" : "#f6f5f1";
  g.fillRect(0, 0, w, h);
  g.fillStyle = l ? "#100302" : "#c8312e";
  g.beginPath();
  g.arc(w / 2, h / 2, h * 0.3, 0, 7);
  g.fill();
};
// 救命浮環（赤と白の輪）
const shipBuoy = (g, l, w) => {
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = l ? "#140805" : i % 2 ? "#f4efe8" : "#d8432c";
    g.lineWidth = w * 0.22;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.36, (i * Math.PI) / 4, ((i + 1.05) * Math.PI) / 4);
    g.stroke();
  }
};
