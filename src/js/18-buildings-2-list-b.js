// 水上建築 6〜10：三つの泡・鼓の見晴らし・伏せ籠・庵・ヨシ舟の家（道具は 18-buildings-0-common.js）
// ヨシの束の胴：両端を細く絞って反らせ、一定の間隔で縄をかける
function reedHull(g, m, L, R, z, y, lift) {
  hullX(g, m.bundle, L, R, z, y, lift, { pow: 3, sv: 3 });
  const K = sticks(m.rope, 100);
  for (const x of steps(-L / 2 + 0.7, L / 2 - 0.7, 0.72)) {
    const e = Math.abs((2 * x) / L),
      r = R * Math.sqrt(Math.max(0.004, 1 - e ** 3)) + 0.012,
      yc = y + lift * e ** 4;
    K.poly(Array.from({ length: 13 }, (_, i) => [x, yc + Math.sin((i / 12) * TAU) * r, z + Math.cos((i / 12) * TAU) * r]), 0.016);
  }
  g.add(K.mesh());
}
BUILDINGS.push(
  {
    name: "三つの泡",
    line: "睡蓮の葉のような三つの浮きに、和紙の泡を伏せる",
    p: { draft: 0.5, wind: 0.9, align: 0.1, rock: 0.42, rudder: 0.5, mass: 0.6 },
    lamp: [-0.1, 1.5, 0],
    glow: [6.5, 2.1, 6.5],
    ribs: 24,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        D = sticks(m.woodD),
        L = [[-0.2, -2.75, 3.55, 0], [-3.1, 3.0, 2.75, 1.1], [3.1, 2.75, 2.45, 2.3]];
      for (const [x, z, R, tw] of L) {
        hullDisc(g, m.body, R, -0.42, 0.42, { x, z });
        deckY(W, x, z, R - 0.12, 0.47);
        W.ring(R - 0.06, 0.5, 0.026, 64, x, z);
        // 泡：低い半球の和紙に、右回りと左回りの細い骨を編む。裾を少し浮かせて、床に灯りをこぼす
        const r = R * 0.8,
          h = r * 0.82,
          y0 = 0.82,
          n = Math.round(9 + R * 4),
          rad = (t) => r * Math.cos(t * Math.PI * 0.5) ** 0.92,
          yy = (t) => y0 + h * Math.sin(t * Math.PI * 0.5);
        const s = skin(g, m.paper, (u, v) => {
          const t = v * 0.985,
            a = u * TAU,
            k = 1 - 0.012 * Math.abs(Math.sin(u * n * Math.PI + tw));
          return [x + Math.cos(a) * rad(t) * k * 0.985, yy(t), z + Math.sin(a) * rad(t) * k * 0.985];
        }, 72, 16, 6, 2);
        s.userData.noShadow = false;
        for (const dir of [-1, 1])
          for (let k = 0; k < n; k++)
            W.poly(Array.from({ length: 15 }, (_, i) => {
              const t = (i / 14) * 0.955,
                a = (k / n) * TAU + tw + dir * t * 1.25;
              return [x + Math.cos(a) * rad(t), yy(t), z + Math.sin(a) * rad(t)];
            }), 0.014, 4, 0.009);
        for (const t of [0, 0.22, 0.46, 0.72, 0.955]) W.ring(rad(t), yy(t), t ? 0.009 : 0.026, 48, x, z);
        circ(r, 10, tw).forEach(([a, b]) => W.s([x + a, 0.48, z + b], [x + a, y0, z + b], 0.02));
      }
      // 三つをつなぐ、細い渡し
      for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
        const [ax, az, ar] = L[i],
          [bx, bz, br] = L[j],
          d = Math.hypot(bx - ax, bz - az),
          ux = (bx - ax) / d,
          uz = (bz - az) / d;
        for (const t of steps(ar - 0.35, d - br + 0.35, 0.22)) W.pl([ax + ux * t - uz * 0.5, 0.52, az + uz * t + ux * 0.5], [ax + ux * t + uz * 0.5, 0.52, az + uz * t - ux * 0.5], 0.17, 0.035);
        for (const e of [-0.42, 0.42]) D.s([ax + ux * (ar - 0.5) - uz * e, 0.42, az + uz * (ar - 0.5) + ux * e], [ax + ux * (d - br + 0.5) - uz * e, 0.42, az + uz * (d - br + 0.5) + ux * e], 0.06);
      }
      // 子の泡：細い綱でつないだ、小さな灯りの浮き
      for (const [x, z, r, ax, az] of [[4.7, -2.4, 0.42, 2.9, -2.6], [-5.0, -1.2, 0.34, -3.2, -1.2], [0.1, 5.4, 0.38, -0.7, 4.0]]) {
        hullDisc(g, m.body, r * 1.35, -0.14, 0.12, { x, z, seg: 24 });
        chochin(g, m.glow, W, x, 0.2 + r * 0.8, z, r, r * 0.86, 6);
        W.poly([[ax, 0.45, az], [(ax + x) / 2, 0.06, (az + z) / 2], [x, 0.12, z]], 0.007);
      }
      g.add(W.mesh(), D.mesh());
      return g;
    },
  },
  {
    name: "鼓の見晴らし",
    line: "まっすぐな細い棒をねじって組んだ、鼓形の低い見晴らし",
    p: { draft: 0.6, wind: 0.8, align: 0.1, rock: 0.35, rudder: 0.6, mass: 0.8 },
    lamp: [0, 2.4, 0],
    glow: [3.4, 2.6, 3.4],
    ribs: 30,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        D = sticks(m.woodD);
      // 四隅の大きな浮きで踏ん張る、12m角の台
      for (const x of [-4.55, 4.55]) for (const z of [-4.55, 4.55]) hullDisc(g, m.body, 1.5, -0.62, 0.42, { x, z, seg: 40 });
      hullDisc(g, m.body, 1.9, -0.62, 0.42, { seg: 48 });
      for (const s of [-1, 1]) for (const e of [4.05, 5.05]) {
        D.s([-5.7, 0.5, s * e], [5.7, 0.5, s * e], 0.07);
        D.s([s * e, 0.42, -5.7], [s * e, 0.42, 5.7], 0.07);
      }
      for (const x of steps(-5, 5, 1.25)) D.s([x, 0.56, -5.6], [x, 0.56, 5.6], 0.03);
      deckX(W, 5.75, 0.64, () => 5.75);
      // 鼓：上下の輪の間に、まっすぐな棒を右と左にねじって渡す（一葉双曲面。細い棒だけで立つ）
      const n = 30,
        y0 = 0.68,
        y1 = 5.7,
        R0 = 3.35,
        R1 = 2.45,
        tw = 1.55;
      for (const dir of [-1, 1])
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU,
            b = a + dir * tw;
          W.s([Math.cos(a) * R0, y0, Math.sin(a) * R0], [Math.cos(b) * R1, y1, Math.sin(b) * R1], 0.021, 0.016);
        }
      const rad = (t) => Math.hypot(R0 * (1 - t) + R1 * t * Math.cos(tw), R1 * t * Math.sin(tw));
      for (const t of [0, 0.14, 0.3, 0.46, 0.62, 0.78, 1]) W.ring(rad(t), y0 + (y1 - y0) * t, t === 0 || t === 1 ? 0.032 : 0.011, 64);
      // 中の和紙の鼓（灯り）と、上の見晴らしの床
      skin(g, m.paper, (u, v) => {
        const t = 0.05 + v * 0.68,
          a = u * TAU,
          r = rad(t) - 0.2 - 0.02 * Math.sin(u * 60 * Math.PI) ** 2;
        return [Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r];
      }, 120, 14, 6, 3).userData.noShadow = false;
      const yf = y0 + (y1 - y0) * 0.79;
      deckY(W, 0, 0, rad(0.79) - 0.05, yf);
      circ(1, 12).forEach(([c, s]) => W.s([0, yf - 0.06, 0], [c * rad(0.79), yf - 0.06, s * rad(0.79)], 0.016));
      // 外を巻いて上がる、細い段
      const N = 26;
      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N,
          a = -0.5 + t * 3.3,
          y = 0.75 + t * (yf - 0.75),
          r = rad(Math.max(0, (y - y0) / (y1 - y0))) + 0.06;
        W.pl([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * (r + 0.72), y, Math.sin(a) * (r + 0.72)], 0.24, 0.028);
        W.s([Math.cos(a) * (r + 0.72), y, Math.sin(a) * (r + 0.72)], [Math.cos(a) * (r + 0.72), y + 0.78, Math.sin(a) * (r + 0.72)], 0.009);
      }
      for (const [dy, r] of [[0.78, 0.012], [-0.02, 0.02]])
        W.poly(Array.from({ length: 40 }, (_, i) => {
          const t = i / 39,
            a = -0.5 + t * 3.3,
            y = 0.75 + t * (yf - 0.75),
            q = rad(Math.max(0, (y - y0) / (y1 - y0))) + 0.78;
          return [Math.cos(a) * q, y + dy, Math.sin(a) * q];
        }), r);
      const E = 5.55;
      rail(W, [[E, -1.4], [E, -E], [1.85, -E], [-1.85, -E], [-E, -E], [-E, -1.85], [-E, 1.85], [-E, E], [-1.85, E], [1.85, E], [E, E], [E, 1.4]], 0.66);
      for (const x of [-E + 0.3, E - 0.3]) for (const z of [-E + 0.3, E - 0.3]) andon(g, m, W, x, 0.66, z, 0.14, 0.42);
      g.add(W.mesh(), D.mesh());
      return g;
    },
  },
  {
    name: "伏せ籠",
    line: "竹ひごで編んだ籠を伏せ、大きな提灯を抱く",
    p: { draft: 0.3, wind: 0.8, align: 0.1, rock: 0.5, rudder: 0.8, mass: 0.35 },
    lamp: [0, 2.3, 0],
    glow: [1.9, 1.3, 1.9],
    ribs: 40,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        B = sticks(m.bamboo, 600),
        K = sticks(m.rope, 100);
      // 竹を束ねた輪の浮きと、真ん中の浮き
      hullRing(g, m.body, 5.1, 0.46, 0.02);
      hullDisc(g, m.body, 2.6, -0.42, 0.42);
      for (let i = 0; i < 7; i++) B.ring(5.1 + 0.4 * Math.cos((i / 6) * Math.PI), 0.1 + 0.42 * Math.sin((i / 6) * Math.PI), 0.05, 96, 0, 0, 5);
      circ(1, 28).forEach(([c, s]) => K.poly(Array.from({ length: 8 }, (_, i) => [c * (5.1 + 0.48 * Math.cos((i / 7) * Math.PI)), 0.1 + 0.5 * Math.sin((i / 7) * Math.PI), s * (5.1 + 0.48 * Math.cos((i / 7) * Math.PI))]), 0.02));
      deckY(W, 0, 0, 4.85, 0.56);
      // 籠：低くふくらんだ形。右回りと左回りのひごが交わって、四つ目の編み目になる
      const H = 3.95,
        y0 = 0.6,
        n = 38,
        rad = (t) => 4.35 * Math.cos(t * 1.42) ** 0.78 + 0.22 * Math.exp(-t * 14),
        yy = (t) => y0 + H * Math.sin(t * 1.42) ** 0.95;
      for (const dir of [-1, 1])
        for (let k = 0; k < n; k++)
          B.poly(Array.from({ length: 21 }, (_, i) => {
            const t = i / 20,
              a = (k / n) * TAU + dir * t * 1.7,
              r = rad(t) + dir * 0.012;
            return [Math.cos(a) * r, yy(t), Math.sin(a) * r];
          }), 0.017, 4, 0.01);
      for (const t of [0.0, 0.07, 0.2, 0.34, 0.48, 0.62, 0.78, 1]) B.ring(rad(t), yy(t), t === 0 || t === 1 ? 0.045 : 0.011, 72);
      // 抱かれた大きな提灯と、吊り綱
      chochin(g, m.paper, W, 0, 2.3, 0, 1.55, 1.2, 15);
      for (const [c, s] of circ(1, 3)) K.s([c * rad(1), yy(1), s * rad(1)], [c * 0.35, 3.46, s * 0.35], 0.007);
      // 円座と、水鉢
      for (const [x, z] of circ(2.9, 5, 0.4)) {
        for (const r of [0.12, 0.24, 0.36]) K.ring(r, 0.63, 0.045, 20, x, z);
      }
      for (const [x, z] of circ(4.95, 6, 0.2)) andon(g, m, W, x, 0.6, z, 0.09, 0.26);
      g.add(W.mesh(), B.mesh(), K.mesh());
      return g;
    },
  },
  {
    name: "庵",
    line: "丸太の筏に載る、障子の庵",
    p: { draft: 0.4, wind: 0.8, align: 0.4, rock: 0.45, rudder: 0.7, mass: 0.45 },
    lamp: [-0.9, 1.7, 0],
    glow: [3.4, 1.7, 2.9],
    ribs: 28,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        D = sticks(m.woodD),
        K = sticks(m.rope, 100);
      // 筏：長さのそろわない丸太を並べる
      steps(-4.2, 4.2, 0.6).forEach((z, i) => hullX(g, m.body, 12.6 + 0.7 * Math.sin(i * 2.3), 0.31, z, 0.12, 0, { pow: 60, seg: 10, x: 0.25 * Math.sin(i * 1.7) }));
      for (const x of [-4.8, -1.6, 1.6, 4.8]) {
        D.s([x, 0.47, -4.6], [x, 0.47, 4.6], 0.06);
        for (const z of steps(-4.2, 4.2, 0.6)) K.poly(Array.from({ length: 9 }, (_, i) => [x + 0.1, 0.12 + Math.sin((i / 8) * TAU) * 0.33, z + Math.cos((i / 8) * TAU) * 0.33]), 0.014);
      }
      deckX(W, 5.3, 0.58, () => 3.9);
      // 柱・敷居・鴨居
      const cx = -0.9,
        w = 2.75,
        d = 2.2,
        y0 = 0.86,
        y1 = 2.95;
      for (const x of [-w, -w / 3, w / 3, w]) for (const s of [-1, 1]) W.s([cx + x, 0.6, s * d], [cx + x, y1 + 0.12, s * d], 0.036);
      for (const x of [-w, w]) W.s([cx + x, 0.6, 0], [cx + x, y1 + 0.12, 0], 0.036);
      for (const y of [y0 - 0.04, y1]) for (const s of [-1, 1]) {
        W.s([cx - w, y, s * d], [cx + w, y, s * d], 0.03);
        W.s([cx + s * w, y, -d], [cx + s * w, y, d], 0.03);
      }
      // 障子：細い組子と、内から灯る和紙。縁側の側（+x）は両脇へ引いて、真ん中を開ける
      const shoji = (a, b, n) => {
        const at = (u, y, o = 0) => [a[0] + (b[0] - a[0]) * u + o * (a[0] === b[0] ? Math.sign(a[0] - cx) : 0), y, a[1] + (b[1] - a[1]) * u + o * (a[1] === b[1] ? Math.sign(a[1]) : 0)];
        panel(g, m.paper, [at(0, y0), at(1, y0), at(1, y1), at(0, y1)]);
        for (let i = 0; i <= n; i++) W.s(at(i / n, y0, 0.02), at(i / n, y1, 0.02), i % 5 ? 0.007 : 0.016);
        for (let j = 1; j < 9; j++) W.s(at(0, y0 + ((y1 - y0) * j) / 9, 0.022), at(1, y0 + ((y1 - y0) * j) / 9, 0.022), 0.007);
      };
      for (const s of [-1, 1]) {
        shoji([cx - w, s * d], [cx + w, s * d], 25);
        shoji([cx + w, s * 0.8], [cx + w, s * (d - 0.02)], 5);
      }
      shoji([cx - w, -d], [cx - w, d], 20);
      // 屋根：ゆるい勾配の薄い杉皮。軒を深く出し、細い垂木を見せる。棟の下は開けて、灯りを逃がす
      const yR = 4.35,
        yE = 2.86,
        zE = 3.35,
        yz = (z) => yR - ((yR - yE) * Math.abs(z)) / zE;
      for (const s of [-1, 1]) {
        skin(g, m.roof, (u, v) => {
          const z = s * (0.12 + v * (zE - 0.12));
          return [cx - 3.75 + u * 7.5, yz(z) + 0.05, z];
        }, 2, 2, 4, 2, 4);
        for (const x of steps(cx - 3.7, cx + 3.7, 0.25)) W.s([x, yz(0), 0], [x, yz(zE + 0.08), s * (zE + 0.08)], 0.015);
        for (const z of [zE, 2.6, 1.7, 0.8]) W.s([cx - 3.8, yz(z) + 0.075, s * z], [cx + 3.8, yz(z) + 0.075, s * z], 0.012);
      }
      W.s([cx - 3.95, yR + 0.07, 0], [cx + 3.95, yR + 0.07, 0], 0.045, 0.045, 6);
      for (const sx of [-1, 1]) {
        const x = cx + sx * (w - 0.01);
        panel(g, m.paper, [[x, y1 + 0.05, -d], [x, y1 + 0.05, d], [x, yz(1.0), 1.0], [x, yz(0) - 0.12, 0], [x, yz(1.0), -1.0]]);
        for (const z of steps(-2, 2, 0.25)) W.s([x + sx * 0.02, y1, z], [x + sx * 0.02, yz(z) - 0.05, z], 0.008);
      }
      // 中：畳と、文机・座布団・一輪挿し・小さな行灯（人の姿はなく、さっきまで誰かがいたような）
      {
        const M = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r }),
          dk = M(0x5a3e2a, 0.8);
        g.add(box(w * 2 - 0.1, 0.06, d * 2 - 0.1, M(0xc8c48e), cx, 0.72, 0));
        g.add(box(0.55, 0.05, 1.2, dk, cx + 1.2, 1.08, 0));
        for (const z of [-0.5, 0.5]) g.add(box(0.45, 0.34, 0.05, dk, cx + 1.2, 0.9, z));
        g.add(box(0.7, 0.09, 0.7, M(0x6a4a5e), cx + 0.4, 0.8, 0.05));
        g.add(box(0.34, 0.02, 0.48, M(0xefe9da), cx + 1.15, 1.12, 0.05)); // 開いた帳面
        const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 10), M(0x3e4a52, 0.4));
        vase.position.set(cx + 1.3, 1.2, -0.42);
        g.add(vase);
        W.s([cx + 1.3, 1.3, -0.42], [cx + 1.27, 1.6, -0.4], 0.006);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), M(0xb8283a));
        fl.position.set(cx + 1.27, 1.62, -0.4);
        g.add(fl);
        andon(g, m, W, cx - 1.7, 0.76, 1.3, 0.15, 0.5);
      }
      // 縁側の下駄、軒の季節の飾り（夏は風鈴、秋は干し柿、冬は干し大根）
      {
        const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o }),
          gm = S(0x8a6a48),
          hana = S(0x8a2a2a),
          ye = yz(3.0);
        for (const dz of [-0.13, 0.13]) {
          g.add(box(0.3, 0.05, 0.12, gm, 2.6, 0.65, 0.35 + dz));
          g.add(box(0.02, 0.015, 0.13, hana, 2.55, 0.69, 0.35 + dz));
        }
        const hang = (months, fn) => {
          const q = new THREE.Group(),
            T = sticks(m.woodD);
          fn(q, T);
          q.add(T.mesh());
          g.add(seasonal(q, months));
        };
        hang([5, 6, 7], (q, T) => {
          T.s([0, 0, 0], [0, -0.38, 0], 0.004);
          const gl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6, 0, TAU, 0, Math.PI * 0.6), S(0xcfe4ea, { transparent: true, opacity: 0.65 }));
          gl.position.y = -0.24;
          q.add(gl, box(0.07, 0.3, 0.008, S(0x5b7fa4), 0, -0.52, 0));
          q.position.set(1.6, ye, -3.0);
        });
        hang([8, 9, 10], (q, T) => {
          const km = S(0xc8682a);
          for (let k = 0; k < 4; k++) {
            T.s([-2.4 + k * 0.5, ye, -3.0], [-2.4 + k * 0.5, ye - 0.95, -3.0], 0.004);
            for (let j = 0; j < 5; j++) {
              const o = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), km);
              o.position.set(-2.4 + k * 0.5, ye - 0.2 - j * 0.16, -3.0);
              q.add(o);
            }
          }
        });
        hang([11, 0, 1], (q, T) => {
          const dm = S(0xeeeae0);
          T.s([-2.9, ye - 0.15, -3.0], [0.7, ye - 0.15, -3.0], 0.012);
          for (let k = 0; k < 9; k++) {
            const o = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 0.62, 6), dm);
            o.position.set(-2.7 + k * 0.4, ye - 0.5, -3.0);
            o.rotation.z = k % 2 ? 0.08 : -0.06;
            q.add(o);
          }
        });
      }
      // 縁側から水へ下りる、細い段と舫い杭
      for (const [x, y] of [[5.55, 0.46], [5.85, 0.32]]) W.pl([x, y, -0.8], [x, y, 0.8], 0.26, 0.035);
      for (const z of [-3.7, 3.7]) W.s([5.1, 0.5, z], [5.1, 1.35, z], 0.045, 0.04, 6);
      andon(g, m, W, 4.7, 0.6, -3.3, 0.13, 0.42);
      g.add(W.mesh(), D.mesh(), K.mesh());
      return g;
    },
  },
  {
    name: "ヨシ舟の家",
    line: "ヨシの舟を二つ並べ、細いアーチの庵を渡す",
    p: { draft: 0.35, wind: 0.8, align: 0.5, rock: 0.48, rudder: 0.85, mass: 0.35, reeds: true },
    lamp: [-0.3, 1.9, 0],
    glow: [3.6, 1.8, 2.7],
    ribs: 22,
    make(m) {
      const g = new THREE.Group(),
        W = sticks(m.wood),
        K = sticks(m.reed, 160),
        R = sticks(m.rope, 100),
        D = sticks(m.woodD);
      // 二つのヨシ舟：細い束を三本ずつ寄せて一艘に。舳と艫が反り上がる
      for (const s of [-1, 1]) {
        reedHull(g, m, 13.4, 0.72, s * 2.75, 0.0, 1.9);
        for (const e of [-0.62, 0.62]) reedHull(g, m, 11.4, 0.36, s * 2.75 + e, 0.38, 1.15);
      }
      for (const x of steps(-4, 4, 0.8)) D.s([x, 0.78, -3.7], [x, 0.78, 3.7], 0.045);
      deckX(W, 4.4, 0.86, () => 3.35);
      // アーチ：細いヨシの束を曲げて、30cmおきに。二本に一本は交わって網目になる
      const a = 2.35,
        h = 2.45,
        yb = 0.9,
        X0 = -3.3,
        X1 = 2.7,
        arc = (x, t, k = 1) => [x, yb + Math.sin(t) ** 0.85 * h * k, Math.cos(t) * a * k];
      for (const x of steps(X0, X1, 0.5)) K.poly(Array.from({ length: 19 }, (_, i) => arc(x, (i / 18) * Math.PI)), 0.034, 5);
      for (const dir of [-1, 1])
        for (const x of steps(X0 - 2, X1 + 2, 0.5)) {
          const pts = [];
          for (let i = 0; i <= 24; i++) {
            const t = (i / 24) * Math.PI,
              xx = x + dir * (i / 24 - 0.5) * 3.2;
            if (xx >= X0 && xx <= X1) pts.push(arc(xx, t, 1.012));
          }
          if (pts.length > 1) K.poly(pts, 0.011);
        }
      for (const t of steps(0.12, 3.03, 0.194)) K.s(arc(X0 - 0.05, t, 1.02), arc(X1 + 0.05, t, 1.02), 0.012);
      // 覆い：編んだヨシ。茎の隙間から灯りがもれる
      skin(g, m.sudare, (u, v) => arc(X0 + 0.05 + u * (X1 - X0 - 0.1), 0.05 + v * (Math.PI - 0.1), 0.975), 4, 26, 4, 4, 1.2);
      // 奥は和紙で閉じ、前は開いて、灯りが甲板へこぼれる
      panel(g, m.paper, Array.from({ length: 19 }, (_, i) => arc(X0 + 0.12, (i / 18) * Math.PI, 0.96)));
      for (const z of steps(-2, 2, 0.25)) K.s([X0 + 0.08, yb, z], [X0 + 0.08, yb + h * 0.96 * Math.sqrt(Math.max(0, 1 - (z / (a * 0.96)) ** 2)) ** 0.85, z], 0.01);
      chochin(g, m.glow, W, 0.6, 2.35, 0, 0.42, 0.36, 8);
      W.s([0.6, 2.7, 0], [0.6, yb + h, 0], 0.006);
      andon(g, m, W, -1.8, 0.9, 0.9, 0.2, 0.55);
      // 舳の灯り（二艘の先に一つずつ）と、干したヨシの束、編み籠
      for (const s of [-1, 1]) {
        W.poly([[5.0, 0.95, s * 2.75], [5.4, 2.1, s * 2.75], [5.75, 2.35, s * 2.75]], 0.016);
        W.s([5.75, 2.35, s * 2.75], [5.75, 2.2, s * 2.75], 0.005);
        chochin(g, m.glow, W, 5.75, 2.02, s * 2.75, 0.17, 0.19, 5);
      }
      for (const [x, z] of [[3.6, -2.7], [3.85, -2.3]]) for (let i = 0; i < 12; i++) K.s([x + Math.cos(i) * 0.1, 0.9, z + Math.sin(i) * 0.1], [x - 0.5 + Math.cos(i * 1.3) * 0.2, 2.4, z + Math.sin(i * 1.3) * 0.2], 0.015, 0.006);
      for (const y of steps(0, 0.4, 0.08)) R.ring(0.3 + y * 0.25, 0.9 + y, 0.016, 20, 3.6, 2.3);
      rail(W, [[4.2, -3.2], [2.1, -3.2], [0, -3.2], [-2.1, -3.2], [-4.2, -3.2], [-4.2, 0], [-4.2, 3.2], [-2.1, 3.2], [0, 3.2], [2.1, 3.2], [4.2, 3.2]], 0.88, 0.6);
      g.add(W.mesh(), K.mesh(), R.mesh(), D.mesh());
      return g;
    },
  },
);
