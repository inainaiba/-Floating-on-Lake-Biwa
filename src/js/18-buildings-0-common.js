/* ---------- 自分が乗る水上建築（10種類）の道具 ----------
   どれも「広くて低い浮き・軽くて細い骨組み・内から灯る和紙やヨシ」の3つで組む。水に浮いて安定するかは tools/float.mjs が計算で確かめる
   （浮きの寸法は g.userData.floats、部材の重さは各メッシュの userData.kg・ky に入れておく）。寸法は m、水面は y=0、進む向きは x ---------- */
const TAU = Math.PI * 2;
const boatTx = (draw, w = 128, h = 128) =>
  noRnd(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h, Math.random);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });
// 木目（色は材質の色で決めるので、ここは白っぽい濃淡だけ）・和紙の繊維・ヨシの簾（すだれ）とその隙間・ヨシの束の肌
const BOAT_TX = {
  grain: boatTx((g, w, h, R) => {
    g.fillStyle = "#f2ece2";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${R() < 0.6 ? "120,86,52" : "255,250,240"},${0.05 + R() * 0.1})`;
      g.fillRect(R() * w, R() * h, 12 + R() * 70, 1);
    }
  }),
  washi: boatTx((g, w, h, R) => {
    g.fillStyle = "#f6f1e6";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 190; i++) {
      const x = R() * w,
        y = R() * h,
        a = R() * TAU,
        l = 5 + R() * 16;
      g.strokeStyle = `rgba(${R() < 0.5 ? "255,255,250" : "188,170,138"},${0.12 + R() * 0.2})`;
      g.lineWidth = 0.6 + R() * 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.6 + R() * 5, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }),
};
{
  // 簾：u がヨシの長さの向き、v が並ぶ向き（1枚に24本＝実寸で約1.4m）。lit は夜に光る所（隙間ははっきり、茎はほのかに）
  const N = 24,
    H = 256,
    stem = noRnd(() => Array.from({ length: N }, () => [Math.random(), Math.random()]));
  const paint = (lit) => (g, w, h) => {
    const p = h / N;
    g.fillStyle = lit ? "#fff" : "#6d5a3a";
    g.fillRect(0, 0, w, h);
    stem.forEach(([a, b], i) => {
      const v = lit ? 0.2 + a * 0.16 : 0.78 + a * 0.26,
        y = i * p + b * 1.2;
      g.fillStyle = lit ? `rgb(${255 * v},${215 * v},${150 * v})` : `rgb(${Math.min(255, 214 * v)},${186 * v},${132 * v})`;
      g.fillRect(0, y, w, p * (0.74 + a * 0.12));
      g.fillStyle = lit ? "rgba(0,0,0,.25)" : "rgba(255,240,205,.35)";
      g.fillRect(0, y + p * 0.12, w, 1.6);
      g.fillStyle = "rgba(60,44,24,.5)"; // 節
      g.fillRect(((a * 7 + b * 3) % 1) * w, y, 2, p * 0.8);
    });
    for (const x of [0.1, 0.6]) {
      g.fillStyle = lit ? "rgba(0,0,0,.55)" : "rgba(70,56,38,.75)"; // 編み糸
      g.fillRect(x * w, 0, 2, h);
    }
  };
  BOAT_TX.sudare = boatTx(paint(false), 128, H);
  BOAT_TX.sudareLit = boatTx(paint(true), 128, H);
  BOAT_TX.bundle = boatTx((g, w, h, R) => {
    g.fillStyle = "#cbb27c";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(${(120 + R() * 90) | 0},${(98 + R() * 70) | 0},${(52 + R() * 40) | 0},.55)`;
      g.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = "rgba(90,66,36,.35)";
      g.fillRect(R() * w, R() * h, 2, 2);
    }
  });
}
// ---- 細い部材 ----
// 遠くで1画素より細くなる部材は、描くときに芯（aT は芯からのずれ）から広げて1画素ほどに保つ。近くでは細いまま、遠くでもちらつかない
const thinU = { value: 0.001 }; // 距離1のときの、部材の半径の下限（49-frame-sky-light.js が画面の細かさから決める）
function thinMat(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPx = thinU;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aT;uniform float uPx;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n{float d_=length((modelViewMatrix*vec4(position,1.)).xyz);transformed+=aT*(max(1.,uPx*d_/(length(aT)*length(modelMatrix[0].xyz)+1e-6))-1.);}",
      );
  };
  m.customProgramCacheKey = () => "boatThin";
  return m;
}
// 部材の束：棒・板・輪を1つの形にまとめる（s 棒、pl 板、poly 折れ線、ring 輪、mesh で仕上げ）。rho は重さ（kg/m3）
const sticks = (mat, rho = 420) => {
  const P = [],
    N = [],
    T = [],
    U = [],
    D = new THREE.Vector3(),
    u = new THREE.Vector3(),
    v = new THREE.Vector3(),
    A = new THREE.Vector3(),
    B = new THREE.Vector3();
  let kg = 0,
    ky = 0;
  // 断面 sec（[横, 縦, 面の向き] の並び）を a から b へ押し出す
  const prism = (a, b, sec, k2, area) => {
    A.set(...a);
    B.set(...b);
    D.subVectors(B, A);
    const L = D.length();
    if (L < 1e-4) return;
    D.divideScalar(L);
    u.set(0, 1, 0);
    if (Math.abs(D.y) > 0.92) u.set(1, 0, 0);
    v.crossVectors(D, u).normalize(); // 横
    u.crossVectors(v, D).normalize(); // 縦
    const at = (p, q, end) => {
        const f = end ? k2 : 1,
          t = [(v.x * p + u.x * q) * f, (v.y * p + u.y * q) * f, (v.z * p + u.z * q) * f],
          o = end ? B : A;
        P.push(o.x + t[0], o.y + t[1], o.z + t[2]);
        T.push(...t);
        U.push(end ? L * 0.35 : 0, (p + q) * 0.8 + a[0] * 0.37 + a[2] * 0.61);
      },
      nn = (p, q) => {
        const l = Math.hypot(p, q) || 1;
        N.push((v.x * p + u.x * q) / l, (v.y * p + u.y * q) / l, (v.z * p + u.z * q) / l);
      };
    for (let i = 0; i < sec.length; i++) {
      const [p, q] = sec[i],
        [p2, q2] = sec[(i + 1) % sec.length],
        flat = sec.length === 4,
        fx = (q2 - q) * 1,
        fy = -(p2 - p);
      for (const [x, y, e] of [[p, q, 0], [p2, q2, 0], [p2, q2, 1], [p, q, 0], [p2, q2, 1], [p, q, 1]]) {
        at(x, y, e);
        flat ? nn(-fx, -fy) : nn(x, y);
      }
    }
    const w = area * L * rho * ((1 + k2 * k2) / 2);
    kg += w;
    ky += (w * (a[1] + b[1])) / 2;
  };
  const SEC = {};
  const me = {
    s(a, b, r, r2 = r, k = 4) {
      const c = (SEC[k] ||= Array.from({ length: k }, (_, i) => [Math.cos(((i + 0.5) / k) * TAU), Math.sin(((i + 0.5) / k) * TAU)]));
      prism(a, b, c.map(([p, q]) => [p * r, q * r]), r2 / r, 2.4 * r * r);
    },
    pl(a, b, w, h) {
      prism(a, b, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 1, w * h);
    },
    poly(pts, r, k = 4, r2 = r) {
      const n = pts.length - 1;
      for (let i = 0; i < n; i++) me.s(pts[i], pts[i + 1], r + ((r2 - r) * i) / n, r + ((r2 - r) * (i + 1)) / n, k);
    },
    ring(R, y, r, seg = 72, x = 0, z = 0, k = 4) {
      me.poly(Array.from({ length: seg + 1 }, (_, i) => [x + Math.cos((i / seg) * TAU) * R, y, z + Math.sin((i / seg) * TAU) * R]), r, k);
    },
    mesh() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute("aT", new THREE.Float32BufferAttribute(T, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      const o = new THREE.Mesh(g, mat);
      Object.assign(o.userData, { keep: true, noShadow: true, kg, ky }); // aT を持つので、ほかの形とは束ねない（mergeStatic）
      return o;
    },
  };
  return me;
};
const circ = (R, n, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + (i / n) * TAU) * R, Math.sin(a0 + (i / n) * TAU) * R]);
const steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);
// 面：fn(u, v) → [x, y, z]（u・v は 0〜1）。su・sv は模様の繰り返し。kgm は1m2の重さ
const skin = (g, mat, fn, nu, nv, su = 1, sv = 1, kgm = 0.4) => {
  const P = [],
    U = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      P.push(...fn(i / nu, j / nv));
      U.push((i / nu) * su, (j / nv) * sv);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + nu + 1;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const q = new THREE.BufferGeometry();
  q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  q.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  q.setIndex(I);
  q.computeVertexNormals();
  const o = new THREE.Mesh(q, mat);
  o.userData.kgm = kgm;
  g.add(o);
  return o;
};
// 平らな多角形の紙（点を扇に結ぶ）
const panel = (g, mat, pts, kgm = 0.4) => {
  const P = [],
    U = [],
    wide = (k) => Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k])),
    h = wide(0) > wide(2) ? 0 : 2;
  for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) P.push(...p), U.push(p[h] * 0.5, p[1] * 0.5);
  const q = new THREE.BufferGeometry();
  q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  q.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  q.computeVertexNormals();
  const o = new THREE.Mesh(q, mat);
  o.userData.kgm = kgm;
  g.add(o);
  return o;
};
// ---- 浮き（形と、浮力の計算に使う寸法を一緒に） ----
const floatsOf = (g) => (g.userData.floats ||= []);
// 舟形の胴：長さ L・太さ R。両端は細くなって反る。axis "x"（既定）か "z"
const hullX = (g, mat, L, R, z, y = 0, lift = 0.25, o = {}) => {
  const f = { k: "x", L, R, z, y, lift, x: o.x || 0 },
    seg = 40;
  floatsOf(g).push(f);
  return skin(
    g,
    mat,
    (u, v) => {
      const e = Math.abs(2 * u - 1),
        r = R * Math.sqrt(Math.max(0.004, 1 - e ** (o.pow || 5))),
        a = -v * TAU;
      return [f.x + (u - 0.5) * L, y + lift * e ** 4 + Math.sin(a) * r, z + Math.cos(a) * r];
    },
    seg,
    o.seg || 14,
    L / 3,
    o.sv || 2,
    0,
  );
};
// 円い浮き：外径 R・内径 r0（0 なら円盤）、底 y0・上 y1。角を丸めた断面を回す
const hullDisc = (g, mat, R, y0, y1, o = {}) => {
  const r0 = o.r0 || 0,
    x = o.x || 0,
    z = o.z || 0,
    c = Math.min(0.22, (y1 - y0) * 0.4),
    sec = [
      [r0 || 0.01, y0],
      [R - c * 1.8, y0],
      [R - c * 0.6, y0 + c * 0.5],
      [R, y0 + c * 1.5],
      [R, y1 - c * 0.7],
      [R - c * 0.5, y1],
      [r0 || 0.01, y1],
      [r0 || 0.01, y0],
    ];
  floatsOf(g).push({ k: "d", x, z, R, r0, y0, y1 });
  const q = new THREE.LatheGeometry(sec.map(([a, b]) => new THREE.Vector2(a, b)), o.seg || 72, o.a0 || 0);
  const m = new THREE.Mesh(o.seg && o.seg <= 12 ? q.toNonIndexed() : q, mat);
  if (o.seg && o.seg <= 12) m.geometry.computeVertexNormals();
  m.position.set(x, 0, z);
  g.add(m);
  return m;
};
// 丸い筒の輪の浮き
const hullRing = (g, mat, R, r, y) => {
  floatsOf(g).push({ k: "r", R, r, y });
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 96).rotateX(Math.PI / 2), mat);
  m.position.y = y;
  g.add(m);
  return m;
};
// 床：細い板を x の向きに並べ、縁の形 zAt(x) に合わせて切る（板と板の間は、水のきらめきが見えるすき間）
const deckX = (W, hx, y, zAt, step = 0.24) => {
  for (const x of steps(-hx + step / 2, hx - step / 2, step)) {
    const e = step * 0.4,
      z = Math.min(zAt(x - e), zAt(x + e)); // 斜めや円い縁からはみ出さない
    if (z > 0.1) W.pl([x, y, -z], [x, y, z], step * 0.8, 0.045);
  }
};
// 円い床（中心 x・z、半径 R）
const deckY = (W, cx, cz, R, y, step = 0.24) => {
  for (const x of steps(-R + step / 2, R - step / 2, step)) {
    const z = Math.sqrt(Math.max(0, R * R - (Math.abs(x) + step * 0.4) ** 2));
    W.pl([cx + x, y, cz - z], [cx + x, y, cz + z], step * 0.8, 0.045);
  }
};
// 手すり：細い柱と、たるんだ細い縄。pts は柱の足もと [x, z] の並び
const rail = (W, pts, y, h = 0.75, r = 0.016) => {
  pts.forEach(([x, z], i) => {
    W.s([x, y, z], [x, y + h, z], r);
    const n = pts[i + 1];
    if (!n) return;
    for (const f of [0.97, 0.55]) W.poly([0, 0.25, 0.5, 0.75, 1].map((t) => [x + (n[0] - x) * t, y + h * f - 0.16 * t * (1 - t) * h * 1.6, z + (n[1] - z) * t]), r * 0.45);
  });
};
// 小さな行灯：和紙の筒と、細い輪
const andon = (g, m, W, x, y, z, r, h) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 14, 1, true), m.glow);
  c.position.set(x, y + h / 2, z);
  c.userData.noShadow = true;
  g.add(c);
  for (const t of [0, 0.33, 0.66, 1]) W.ring(r * 1.02, y + h * t, 0.008, 14, x, z);
};
// 提灯：横に張った細い竹ひごの輪が見える、丸い和紙の玉
const chochin = (g, mat, W, x, y, z, rx, ry, n = 9) => {
  const rad = (t) => rx * Math.sqrt(Math.max(0.03, 1 - t * t)) * (1 + 0.012 * Math.cos(t * n * Math.PI));
  const o = skin(g, mat, (u, v) => {
    const t = -0.96 + 1.92 * v,
      a = u * TAU;
    return [x + Math.cos(a) * rad(t), y + t * ry, z + Math.sin(a) * rad(t)];
  }, 32, n * 3, 4, 2);
  o.userData.noShadow = true;
  for (let i = 0; i <= n; i++) {
    const t = -0.96 + (1.92 * i) / n;
    W.ring(rad(t) + 0.004, y + t * ry, i % n ? 0.006 : 0.022, 32, x, z);
  }
};

// ---- ほかの部品（漁・浜の道具）も使う、ふつうの棒と切妻 ----
function gable(L, W, H, m) {
  const s = new THREE.Shape([
    new THREE.Vector2(-W / 2, 0),
    new THREE.Vector2(W / 2, 0),
    new THREE.Vector2(0, H),
  ]);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false })
    .translate(0, 0, -L / 2)
    .rotateY(Math.PI / 2);
  return new THREE.Mesh(g, m);
}
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
};
const rod = (a, b, r, m) => {
  const A = new THREE.Vector3(...a),
    Bv = new THREE.Vector3(...b),
    L = A.distanceTo(Bv),
    o = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(r, 0.045), Math.max(r, 0.045), L, 6), m);
  o.position.copy(A).add(Bv).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
  return o;
};
// 季節で替わる飾り（庵の軒の風鈴・干し柿など）：作るときに months（0〜11 の月）を付けて登録し、毎コマ、いまの月だけ見せる
let HOUSE_SEASON = [];
const seasonal = (o, months) => {
  o.traverse((c) => c.isMesh && (c.userData.keep = true));
  o.userData.keep = true;
  HOUSE_SEASON.push([o, months]);
  return o;
};
onFrame(131, (f) => {
  for (const [o, ms] of HOUSE_SEASON) o.visible = ms.includes(f.c.month);
});
// 水上建築の一覧（18-buildings-1・-2 が足していく。順番が番号になる）
//   p：漂い方。draft 喫水（流れに乗る）・wind 風の受け方・align 向きを揃える速さ・rock 揺れやすさ・rudder 舵・mass 重さ・reeds ヨシ帯に入れる
//   lamp：灯りの位置／glow：灯りが和紙に届く広がり [x, y, z]／ribs：灯りの骨が水面に落とす影の筋の数
const BUILDINGS = [];
let glassMats = []; // 夜に灯る材質（組み立てのたびに入れ直す。明るさは材質の userData.nk。49-frame-sky-light.js が変える）
