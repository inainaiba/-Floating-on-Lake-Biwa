// 水上建築 1〜5：三角の行灯舟・逆さ傘の舞台・葦簀の家・白い幕の環・八角の組子灯籠（道具は 18-buildings-0-common.js）
BUILDINGS.push(
  {
    name: "三角の行灯舟",
    line: "細い垂木をA形に並べた、三つ胴の学び舎",
    p: { draft: 0.5, wind: 1.0, align: 0.5, rock: 0.42, rudder: 0.7, mass: 0.6 },
    lamp: [0, 2.1, 0],
    glow: [4.6, 2.5, 3.2],
    ribs: 34,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        D = sticks(m.woodD);
      // 浮き：細長い胴を三つ並べて幅を広く取る
      for (const z of [-4.05, 0, 4.05]) hullX(g, m.body, 13, z ? 0.52 : 0.44, z, 0.02, 0.28);
      for (const x of steps(-5, 5, 1.25)) D.s([x, 0.55, -4.75], [x, 0.55, 4.75], 0.045);
      deckX(W, 5.6, 0.64, () => 4.5);
      // A形の骨組み：細い垂木を30cmおきに。棟で交わって、少し突き出す
      const B = 3.45,
        Y0 = 0.68,
        H = 5.0,
        zAt = (y) => B * (1 - (y - Y0) / (H - Y0));
      steps(-4.8, 4.8, 0.3).forEach((x, i) => {
        const big = i % 8 === 0;
        for (const s of [-1, 1]) W.s([x + s * 0.03, Y0, s * B], [x + s * 0.03, H + 0.42, s * zAt(H + 0.42)], big ? 0.042 : 0.02, big ? 0.03 : 0.014);
        if (big) for (const y of [2.55]) W.s([x, y, -zAt(y)], [x, y, zAt(y)], 0.022);
      });
      for (const s of [-1, 1]) for (const y of steps(1.0, H - 0.1, 0.42)) W.s([-5, y, s * (zAt(y) + 0.035)], [5, y, s * (zAt(y) + 0.035)], 0.011);
      W.s([-5.25, H - 0.04, 0], [5.25, H - 0.04, 0], 0.035);
      // 垂木の内側に張った和紙。裾と棟は開けて、床と空へ灯りをこぼす
      for (const s of [-1, 1])
        skin(g, m.paper, (u, v) => {
          const y = 1.0 + v * 3.45;
          return [-4.72 + u * 9.44, y, s * (zAt(y) - 0.07 - 0.05 * Math.sin(u * 32 * Math.PI) ** 2)];
        }, 128, 6, 7, 3);
      // 妻：細い縦格子。片側は真ん中を開けて出入り口に
      for (const sx of [-1, 1]) {
        const x = sx * 4.86;
        for (const z of steps(-3.2, 3.2, 0.2)) {
          const top = H - 0.05 - (Math.abs(z) / B) * (H - Y0),
            y0 = sx > 0 && Math.abs(z) < 0.75 ? 2.55 : 0.7;
          if (top > y0 + 0.1) W.s([x, y0, z], [x, top, z], 0.013);
        }
        W.s([x, 2.55, -zAt(2.55)], [x, 2.55, zAt(2.55)], 0.026);
        const xi = sx * 4.76,
          q = (y) => zAt(y) - 0.12;
        panel(g, m.paper, [[xi, 2.6, -q(2.6)], [xi, 2.6, q(2.6)], [xi, 4.45, q(4.45)], [xi, 4.45, -q(4.45)]]);
        for (const s of [-1, 1]) panel(g, m.paper, [[xi, 1.0, s * (sx > 0 ? 0.8 : 0)], [xi, 1.0, s * q(1.0)], [xi, 2.5, s * q(2.5)], [xi, 2.5, s * (sx > 0 ? 0.8 : 0)]]);
      }
      // 中：低い机の列（誰もいない学び舎）
      for (const x of [-2.6, -0.6, 1.4]) for (const z of [-1, 1]) {
        W.pl([x, 1.02, z - 0.45], [x, 1.02, z + 0.45], 0.42, 0.03);
        for (const e of [-0.4, 0.4]) W.s([x, 0.68, z + e], [x, 1.02, z + e], 0.018);
      }
      rail(W, [[5.4, -4.3], [2.7, -4.3], [0, -4.3], [-2.7, -4.3], [-5.4, -4.3], [-5.4, -2.1], [-5.4, 0], [-5.4, 2.1], [-5.4, 4.3], [-2.7, 4.3], [0, 4.3], [2.7, 4.3], [5.4, 4.3]], 0.66);
      andon(g, m, W, 5.15, 0.68, -3.7, 0.13, 0.42);
      andon(g, m, W, 5.15, 0.68, 3.7, 0.13, 0.42);
      g.add(W.mesh(), D.mesh());
      return g;
    },
  },
  {
    name: "逆さ傘の舞台",
    line: "雨を受ける逆さ傘の膜を、細い柱の輪で支える円い舞台",
    p: { draft: 0.5, wind: 1.0, align: 0, rock: 0.42, rudder: 0.6, mass: 0.5 },
    lamp: [0, 2.0, 0],
    glow: [4.4, 1.9, 4.4],
    ribs: 40,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        D = sticks(m.woodD);
      hullRing(g, m.body, 5.15, 0.5, 0.02);
      hullDisc(g, m.body, 2.2, -0.45, 0.45);
      for (const [c, s] of circ(1, 16)) D.s([c * 1.6, 0.52, s * 1.6], [c * 5.4, 0.52, s * 5.4], 0.05);
      const Rd = 5.55;
      deckX(W, Rd, 0.62, (x) => Math.sqrt(Math.max(0, Rd * Rd - x * x)));
      W.ring(Rd, 0.63, 0.03, 80);
      // 傘：幹の細い束が、そのまま40本の骨になって開く
      const n = 40,
        R1 = 4.95,
        yAt = (r) => 2.35 + 1.95 * (r / R1) ** 0.62;
      circ(1, n).forEach(([c, s], i) => {
        const pts = [[0.52, 0.64], [0.3, 1.5], [0.24, 2.2]].map(([r, y]) => [c * r, y, s * r]);
        for (const r of [0.45, 0.9, 1.5, 2.3, 3.2, 4.1, R1 + 0.22]) pts.push([c * r, yAt(r), s * r]);
        W.poly(i % 2 ? pts.slice(2) : pts, 0.02, 4, 0.012);
      });
      for (const r of [1.5, 2.6, 3.7]) W.ring(r, yAt(r) + 0.02, 0.009, 80);
      W.ring(R1, yAt(R1), 0.028, 80);
      // 膜：骨と骨の間でわずかにたるむ
      const dome = skin(g, m.paper, (u, v) => {
        const r = 0.34 + v * (R1 - 0.34),
          a = u * TAU;
        return [Math.cos(a) * r, yAt(r) + 0.03 - 0.055 * v * Math.sin(u * n * Math.PI) ** 2, Math.sin(a) * r];
      }, n * 4, 12, 9, 2);
      dome.userData.noShadow = false;
      // まわりの細い柱と、交わる引き綱（横に揺れないための筋交い）
      const Ps = circ(4.8, 20);
      Ps.forEach(([x, z], i) => {
        const [x2, z2] = Ps[(i + 1) % 20];
        W.s([x, 0.64, z], [x, yAt(4.8), z], 0.024);
        if (i % 5) for (const [a, b] of [[0.75, 3.9], [3.9, 0.75]]) W.s([x, a, z], [x2, b, z2], 0.005);
      });
      W.ring(4.8, 3.98, 0.012, 80);
      // 幹を包む行灯と、低い円いベンチ
      skin(g, m.glow, (u, v) => {
        const r = 0.62 - 0.16 * Math.sin(v * Math.PI);
        return [Math.cos(u * TAU) * r, 0.95 + v * 1.25, Math.sin(u * TAU) * r];
      }, 40, 8, 2, 1).userData.noShadow = true;
      for (const t of steps(0, 1, 0.125)) W.ring(0.64 - 0.16 * Math.sin(t * Math.PI), 0.95 + t * 1.25, 0.007, 32);
      for (const r of [2.35, 2.55, 2.75]) circ(r, 48).forEach(([x, z], i, a) => { const b = a[(i + 1) % 48]; if (i % 12 > 1) W.pl([x, 1.02, z], [b[0], 1.02, b[1]], 0.15, 0.03); });
      circ(2.55, 24).forEach(([x, z], i) => i % 6 > 0 && W.s([x, 0.64, z], [x, 1.02, z], 0.018));
      g.add(W.mesh(), D.mesh());
      return g;
    },
  },
  {
    name: "葦簀の家",
    line: "ヨシの束に浮かび、葦簀の屋根から灯りのもれる家",
    p: { draft: 0.3, wind: 0.9, align: 0.4, rock: 0.5, rudder: 0.9, mass: 0.35, reeds: true },
    lamp: [0, 2.1, 0],
    glow: [5.6, 2.2, 3.6],
    ribs: 26,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        K = sticks(m.reed, 160),
        D = sticks(m.woodD);
      for (const z of [-3.15, 0, 3.15]) reedHull(g, m, 13.6, z ? 0.6 : 0.52, z, 0.02, z ? 0.75 : 0.95);
      for (const x of steps(-5, 5, 1.25)) D.s([x, 0.64, -3.9], [x, 0.64, 3.9], 0.04);
      deckX(W, 5.8, 0.72, () => 3.75);
      // 細い柱と梁
      const zc = 2.95,
        yb = 2.55;
      for (const x of steps(-5, 5, 1.25)) {
        for (const s of [-1, 1]) W.s([x, 0.74, s * zc], [x, yb, s * zc], 0.03);
        W.s([x, yb, -zc], [x, yb, zc], 0.018);
        W.s([x, yb, 0], [x, 4.0, 0], 0.016);
      }
      for (const s of [-1, 1]) W.s([-5.9, yb + 0.03, s * zc], [5.9, yb + 0.03, s * zc], 0.026);
      // 葦簀の屋根：低くゆるい勾配。茎は流れの向きに並び、隙間から灯りがもれる
      const E0 = 4.15,
        yR = 4.15,
        yE = 2.12,
        X = 6.2,
        yz = (z) => yR - (yR - yE) * (Math.abs(z) / E0) ** 0.93;
      for (const s of [-1, 1]) {
        skin(g, m.sudare, (u, v) => {
          const z = s * (0.04 + u * (E0 - 0.04));
          return [-X + v * 2 * X, yz(z) + 0.04, z];
        }, 8, 2, 2.6, 9, 1.6);
        for (const x of steps(-6, 6, 0.4)) W.poly([[x, yz(0) - 0.03, 0], [x, yz(2) - 0.03, s * 2], [x, yz(E0) - 0.03, s * E0]], 0.014);
        for (const z of [0.9, 2.1, 3.3]) W.s([-X - 0.05, yz(z) + 0.075, s * z], [X + 0.05, yz(z) + 0.075, s * z], 0.013); // 押さえの竹
        // 軒先：切りそろえないヨシの穂先
        for (const x of steps(-X + 0.04, X - 0.04, 0.085)) {
          const r = Math.abs(Math.sin(x * 37.1 + s * 3));
          K.s([x, yE + 0.06, s * E0], [x + 0.03 * Math.sin(x * 91), yE - 0.05 - r * 0.13, s * (E0 + 0.12 + r * 0.16)], 0.007, 0.003);
        }
      }
      K.s([-X - 0.15, yR + 0.12, 0], [X + 0.15, yR + 0.12, 0], 0.12, 0.12, 8); // 棟のヨシの束
      for (const x of steps(-6, 6, 1)) D.s([x, yR + 0.27, -0.24], [x, yR + 0.27, 0.24], 0.018);
      // 簾：巻き上げる高さを少しずつ変える
      [[-5, 1.0], [-3.75, 1.0], [-2.5, 1.45], [1.25, 1.75], [2.5, 1.3], [3.75, 1.0]].forEach(([x, y0], i) => {
        for (const s of i % 3 ? [-1, 1] : [1]) {
          skin(g, m.sudare, (u, v) => [x + 0.06 + u * 1.13, y0 + v * (yb - y0), s * (zc + 0.05)], 2, 2, 1.1, (yb - y0) / 1.4, 0.9);
          K.s([x + 0.04, y0, s * (zc + 0.05)], [x + 1.21, y0, s * (zc + 0.05)], 0.05, 0.05, 6);
        }
      });
      // 中の行灯と、干したヨシの束
      for (const [x, r, h] of [[-3.2, 0.2, 0.6], [0.2, 0.3, 0.85], [3.4, 0.2, 0.6]]) andon(g, m, W, x, 0.8, 0.2, r, h);
      for (const [x, z] of [[5.1, -2.2], [5.35, -1.8], [-5.2, 2.1]]) for (let i = 0; i < 9; i++) K.s([x + Math.cos(i) * 0.12, 0.74, z + Math.sin(i) * 0.12], [x + Math.cos(i * 1.3) * 0.2, 2.35, z + Math.sin(i * 1.3) * 0.2 - 0.3], 0.016, 0.007);
      g.add(W.mesh(), K.mesh(), D.mesh());
      return g;
    },
  },
  {
    name: "白い幕の環",
    line: "輪の浮きに薄い幕をめぐらせ、真ん中の水面に月を吊る",
    p: { draft: 0.35, wind: 1.2, align: 0, rock: 0.38, rudder: 0.5, mass: 0.45 },
    lamp: [0, 2.0, 0],
    glow: [6.6, 2.2, 6.6],
    ribs: 36,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood);
      hullDisc(g, m.body, 6.55, -0.42, 0.44, { r0: 4.35 });
      circ(1, 150).forEach(([c, s]) => W.pl([c * 4.42, 0.49, s * 4.42], [c * 6.45, 0.49, s * 6.45], 0.17, 0.04));
      W.ring(4.4, 0.52, 0.03, 96);
      W.ring(6.5, 0.52, 0.03, 96);
      // 細い柱36本と、上の二重の輪
      const Rp = 5.95,
        yT = 3.55;
      circ(Rp, 36).forEach(([x, z]) => W.s([x, 0.5, z], [x, yT, z], 0.02, 0.015));
      W.ring(Rp, yT, 0.022, 108);
      W.ring(Rp, yT - 0.22, 0.009, 108);
      // 薄い幕：四か所を開け、ひだを寄せて吊る。裾は風にわずかに広がる
      for (let k = 0; k < 4; k++)
        skin(g, m.sheer, (u, v) => {
          const a = (k * TAU) / 4 + 0.16 + u * (TAU / 4 - 0.32),
            open = 1 - v,
            r = Rp - 0.1 + (0.055 + 0.05 * open) * Math.sin(u * 44 * Math.PI) + 0.16 * open * open * Math.sin(u * 5 + k * 1.7);
          return [Math.cos(a) * r, 0.72 + v * (yT - 0.26 - 0.72), Math.sin(a) * r];
        }, 220, 6, 9, 2, 0.25);
      // 車輪の輻のような細い綱で、真ん中の水の上に和紙の月を吊る
      circ(1, 36).forEach(([c, s]) => W.s([c * Rp, yT, s * Rp], [c * 0.75, yT - 0.42, s * 0.75], 0.005));
      W.ring(0.75, yT - 0.42, 0.016, 32);
      for (const [c, s] of circ(1, 3)) W.s([c * 0.75, yT - 0.42, s * 0.75], [c * 0.2, 2.72, s * 0.2], 0.005);
      chochin(g, m.glow, W, 0, 1.95, 0, 0.92, 0.82, 11);
      // 内の縁の低い手すりと、水辺の小さな灯り
      rail(W, circ(4.55, 24).concat([[4.55, 0]]), 0.5, 0.5, 0.012);
      for (const [x, z] of circ(6.2, 4, 0)) andon(g, m, W, x, 0.51, z, 0.1, 0.3);
      g.add(W.mesh());
      return g;
    },
  },
  {
    name: "八角の組子灯籠",
    line: "細い組子を八つの面にはめた、低い二重の灯籠",
    p: { draft: 0.5, wind: 1.0, align: 0.1, rock: 0.4, rudder: 0.5, mass: 0.7 },
    lamp: [0, 2.2, 0],
    glow: [4.4, 2.6, 4.4],
    ribs: 32,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        D = sticks(m.woodD);
      const oct = (R) => circ(R, 8, Math.PI / 8);
      hullDisc(g, m.body, 6.6, -0.45, 0.46, { seg: 8, a0: Math.PI / 8 });
      const ap = 6.35 * Math.cos(Math.PI / 8);
      deckX(W, ap, 0.52, (x) => Math.min(ap, ap * Math.SQRT2 - Math.abs(x)));
      oct(6.35).forEach((p, k, A) => W.s([p[0], 0.55, p[1]], [A[(k + 1) % 8][0], 0.55, A[(k + 1) % 8][1]], 0.04));
      // 組子の面：縦横の細い桟と、菱に渡した斜めの桟。内側に和紙
      const tier = (R, y0, y1, nv, door) => {
        const P = oct(R);
        P.forEach(([x, z], k) => {
          const [x2, z2] = P[(k + 1) % 8],
            at = (u, y, f = 1) => [(x + (x2 - x) * u) * f, y, (z + (z2 - z) * u) * f];
          W.s([x, y0, z], [x, y1, z], 0.034);
          for (const y of [y0 + 0.03, y1]) W.s(at(0, y), at(1, y), 0.024);
          if (door && k === 7) return;
          panel(g, m.paper, [at(0, y0, 0.985), at(1, y0, 0.985), at(1, y1, 0.985), at(0, y1, 0.985)]);
          for (let i = 1; i < nv; i++) W.s(at(i / nv, y0), at(i / nv, y1), 0.009);
          const nh = Math.round(((y1 - y0) / Math.hypot(x2 - x, z2 - z)) * nv);
          for (let j = 1; j < nh; j++) W.s(at(0, y0 + ((y1 - y0) * j) / nh), at(1, y0 + ((y1 - y0) * j) / nh), 0.009);
          // 菱：下三分の一と上の帯は空け、真ん中にだけ
          const a = Math.round(nh * 0.34),
            b = Math.round(nh * 0.78),
            h = (y1 - y0) / nh;
          for (let i = 0; i < nv; i++)
            for (let j = a; j < b; j++) (i + j) % 2 ? W.s(at(i / nv, y0 + j * h, 1.004), at((i + 1) / nv, y0 + (j + 1) * h, 1.004), 0.007) : W.s(at((i + 1) / nv, y0 + j * h, 1.004), at(i / nv, y0 + (j + 1) * h, 1.004), 0.007);
        });
      };
      // 屋根：薄い羽板を八角に重ねる。羽板の間から上へ灯りがもれる
      const roof = (R0, y0, R1, y1, n) => {
        for (let j = 0; j <= n; j++) {
          const t = j / n,
            P = oct(R0 + (R1 - R0) * t),
            y = y0 + (y1 - y0) * t ** 1.25;
          P.forEach(([x, z], k) => D.pl([x, y, z], [P[(k + 1) % 8][0], y, P[(k + 1) % 8][1]], 0.17, 0.022));
        }
        const A = oct(R0 + 0.12),
          B = oct(R1);
        A.forEach(([x, z], k) => {
          W.s([x, y0 - 0.03, z], [B[k][0], y1, B[k][1]], 0.022);
          const [x2, z2] = A[(k + 1) % 8],
            [u2, w2] = B[(k + 1) % 8];
          for (const t of [0.2, 0.4, 0.6, 0.8]) W.poly([0, 0.5, 1].map((q) => { const ax = x + (x2 - x) * t, az = z + (z2 - z) * t, bx = B[k][0] + (u2 - B[k][0]) * t, bz = B[k][1] + (w2 - B[k][1]) * t; return [ax + (bx - ax) * q, y0 + (y1 - y0) * q ** 1.25 - 0.03, az + (bz - az) * q]; }), 0.011);
        });
      };
      tier(4.1, 0.56, 2.75, 14, true);
      roof(5.35, 2.66, 2.55, 3.6, 13);
      tier(2.35, 3.62, 4.6, 8, false);
      roof(3.3, 4.55, 0.18, 5.55, 14);
      W.s([0, 5.4, 0], [0, 6.05, 0], 0.03, 0.008);
      // 出入り口の踏み板と、縁の手すり
      const O = oct(6.1);
      rail(W, [...Array(7)].flatMap((_, k) => [O[k], [(O[k][0] + O[k + 1][0]) / 2, (O[k][1] + O[k + 1][1]) / 2]]).concat([O[7]]), 0.54, 0.7);
      andon(g, m, W, 5.0, 0.54, -1.5, 0.13, 0.4);
      andon(g, m, W, 5.0, 0.54, 1.5, 0.13, 0.4);
      g.add(W.mesh(), D.mesh());
      return g;
    },
  },
);
