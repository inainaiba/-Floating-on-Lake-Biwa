/* ---------- 木：立体の木の姿絵 ----------
   読み込みのときに、枝と葉を立体に組んだ木（6種類×2本）を、まわりの8方向から1度だけ描いて1枚の絵（姿絵）にまとめる。
   景色の中の木は、いつもこちらを向く板1枚。見る向きに近い2方向の姿絵を混ぜて使うので、回り込むと姿が少しずつ変わる。
   姿絵には色でなく「面の向き・暗がり・抜け」を入れ、山や家と同じ光（13b-lite.js）と季節の色を、描くときに当てる。
   遠くでは1本ずつ低く縮んで、山肌の樹冠の絵（16-terrain-1b-relief.js）につながる */
const TREE_KIND = {
  // row 絵の段・w, h 組むときの幅と高さ（m）・base 葉の色（山肌の森 16-terrain-1-colors.js と同じ調子）・wood 幹の色
  broad: { row: 0, w: 11, h: 10, base: [0.165, 0.235, 0.078], wood: [0.12, 0.1, 0.08] },
  pine: { row: 1, w: 11.5, h: 10, base: [0.1, 0.134, 0.062], wood: [0.15, 0.108, 0.082] },
  cedar: { row: 2, w: 7, h: 12, base: [0.072, 0.104, 0.052], wood: [0.13, 0.085, 0.062] },
  bamboo: { row: 3, w: 8.5, h: 14, base: [0.138, 0.196, 0.08], wood: [0.105, 0.125, 0.06] },
  willow: { row: 4, w: 10, h: 10, base: [0.2, 0.26, 0.085], wood: [0.15, 0.13, 0.1] },
  bare: { row: 5, w: 11, h: 10, base: [0.165, 0.235, 0.078], wood: [0.12, 0.1, 0.08] }, // 葉を落とした広葉樹（冬の broad と、竹生島の枯れ木 → TREE_BARE）
};
// 冬に葉を落としている広葉樹の割合（山の森。月ごと）。残りは常緑の木（タブ・シイ・カシ）で、冬も深い緑。1本で立つ木は、冬はみな葉を落とす
const TREE_BARE = [0.78, 0.78, 0.74, 0, 0, 0, 0, 0, 0, 0, 0, 0.72];
const SAKURA = [0.6, 0.4, 0.45]; // 桜の花の色（光を受ける前の色）
const TREE_VIEWS = 8,
  TREE_ROWS = Object.keys(TREE_KIND).length * 2,
  TREE_PX = { high: 256, mid: 192, low: 128 }[QUAL] || 192, // 1つの姿絵の大きさ（点）
  BARE_PX = TREE_PX * 2, // 葉を落とした木を近くで見るときの、細かい絵
  TREE_U = { tTree: { value: null }, tBare: { value: null }, tLeaf: { value: null }, uBn: { value: 0 }, uSn: { value: 0 }, uCS: { value: new THREE.Vector2() } }; // uCS 雲の影（流れる時刻・濃さ）・ tTree 姿絵・tBare 冬木の細かい絵（枝の濃さだけ。uBn 1 で用意済み）・枝に積もる雪（49-frame-sky-light.js）
// 立体の木を組む。葉（房）と枝の点を [x, y, z, 大きさ, 向き x, y, z, 明るさ, 種類（0 葉・1 枝）, 番号] で並べる。
// 竹の稈は、番号を1にして、葉と同じ緑の仲間で塗る（枝の暗い色だと、葉との境目が黒い点線に見える）
function growTree(kind, seed) {
  const R = rnd(seed),
    K = TREE_KIND[kind],
    A = [],
    r2 = (a) => (R() - 0.5) * 2 * a,
    wood = (a, b, w0, w1, bow = 0) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        n = Math.max(2, Math.ceil(L / (Math.min(w0, w1) * 0.9 + 0.02)));
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          w = w0 + (w1 - w0) * t;
        A.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * bow, a[2] + (b[2] - a[2]) * t, w, 0, 0, 0, 0.75 + R() * 0.25, 1, kind === "bamboo" ? 1 : 0]);
      }
    },
    // 葉の房：中心 c・半径 r（横）と f（縦の比）。o は樹冠の中心：外を向く葉ほど明るい
    puff = (c, r, f, n, size, o, or, lift = 0, foot = 1) => {
      const tone = 0.86 + R() * 0.26;
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283,
          y = 1 - 2 * R(),
          q = R() ** 0.38 * (R() < 0.13 ? 1.1 + R() * 0.32 : 1), // ところどころ、はみ出した葉で縁をほぐす
          s = Math.sqrt(1 - y * y),
          d = [Math.cos(a) * s, y, Math.sin(a) * s],
          p = [c[0] + d[0] * r * q, c[1] + d[1] * r * f * q, c[2] + d[2] * r * q],
          e = [p[0] - o[0], p[1] - o[1], p[2] - o[2]],
          el = Math.hypot(...e) || 1,
          nn = [0, 1, 2].map((k) => d[k] * 0.36 + (e[k] / el) * 0.9 + r2(0.4) + (k === 1 ? lift : 0)),
          nl = Math.hypot(...nn) || 1,
          deep = Math.min(1, (0.35 + 0.65 * Math.min(1, q)) * (0.45 + 0.55 * Math.min(1, el / or))), // 房の奥・樹冠の奥ほど暗い
          sky = (0.76 + 0.24 * d[1]) * (foot + (1 - foot) * Math.min(1, Math.max(0, 0.5 + (0.5 * e[1]) / or))); // 房の下側と、樹冠の裾は暗い
        A.push([...p, size * (0.75 + R() * 0.5), nn[0] / nl, nn[1] / nl, nn[2] / nl, Math.min(1, deep * sky * tone * (0.88 + R() * 0.24)), 0, R()]);
      }
    };
  if (kind === "broad") {
    // 幹から大枝が開き、いびつな丸い樹冠の表に、大小の葉の房が重なる。葉は細かく（大きいと、切り紙を貼ったように硬く見える）
    // 大枝ごとに小さな樹冠があり、それが寄り合って1本の木になる（1つの丸い玉にすると、作り物に見える）
    const o = [r2(0.35), 4.95 + R() * 0.4, r2(0.35)],
      th = 1.5 + R() * 0.5,
      nb = 11 + Math.floor(R() * 3),
      ph = R() * 6.28;
    wood([0, -0.1, 0], [o[0] * 0.6, th + 1.8, o[2] * 0.6], 0.27, 0.13);
    for (let i = 0; i < nb; i++) {
      const top = i === 0 ? 1 : 0,
        a = ph + i * 2.4 + r2(0.5),
        up = top ? 0.8 : 0.8 - (1.5 * i) / nb + r2(0.2), // 上の枝から、下の枝へ
        q = top ? 0.12 : (0.6 + R() * 0.36) * Math.sqrt(1 - Math.min(0.9, up * up * 0.75)),
        b = [o[0] + Math.cos(a) * q * 3.5, o[1] + up * (2.6 + R() * 0.8), o[2] + Math.sin(a) * q * 3.5],
        rb = (0.85 + R() * 0.75) * (up < -0.3 ? 0.85 : 1);
      wood([o[0] * 0.6, th - 0.2 + Math.max(0, up + 0.5) * 1.3 + R() * 0.4, o[2] * 0.6], b, 0.1, 0.03, 0.25);
      for (let k = 0; k < 6; k++) {
        const y = 1 - 1.55 * ((k + R()) / 6),
          e = k * 2.4 + r2(0.8),
          s = Math.sqrt(1 - Math.min(0.99, y * y)),
          c = [b[0] + Math.cos(e) * s * rb * 0.85, b[1] + y * rb * 0.72, b[2] + Math.sin(e) * s * rb * 0.85],
          r = 0.38 + R() * 0.42;
        puff(c, r, 0.62 + R() * 0.3, Math.round(r * r * 125) + 14, 0.165, o, 3.9, 0.12, 0.55);
        for (let m = 0; m < 3; m++) {
          // 縁の小さな房：輪郭をほぐし、間に空を透かせる
          const u = 0.14 + R() * 0.32,
            w = 1.05 + R() * 0.55;
          puff([b[0] + (c[0] - b[0]) * w + r2(0.5), b[1] + (c[1] - b[1]) * w + r2(0.4), b[2] + (c[2] - b[2]) * w + r2(0.5)], u, 0.8, Math.round(u * u * 90) + 6, 0.145, o, 4.2, 0.12, 0.55);
        }
      }
      puff([b[0] * 0.92 + o[0] * 0.08, b[1] - rb * 0.2, b[2] * 0.92 + o[2] * 0.08], rb * 0.72, 0.8, 42, 0.23, o, 4.4, 0, 0.55); // 内側のかげ
    }
    for (let k = 0; k < 4; k++) puff([o[0] + r2(1), o[1] + r2(0.8), o[2] + r2(1)], 1, 0.85, 40, 0.25, o, 4.6, 0, 0.6);
  } else if (kind === "pine") {
    // 曲がった幹から、長さも高さもまちまちの枝が出て、先に平たい葉の雲。上のほうは重なって、ひとつの大きな傘のように
    let p = [r2(0.3), -0.1, r2(0.3)],
      la = R() * 6.28;
    const T = [p],
      bend = la + 2 + R() * 2.2; // 途中で、傾く向きが変わる（浜の風に吹かれて育った、くねる幹）
    for (let i = 0; i < 7; i++) {
      const d = (0.3 + R() * 0.6) * (i > 4 ? 0.7 : 1);
      la += r2(0.7) + (i === 3 ? bend - la : 0);
      const q = [p[0] + Math.cos(la) * d, p[1] + 1 + R() * 0.35, p[2] + Math.sin(la) * d],
        m = [(p[0] + q[0]) / 2 + r2(0.12), (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + r2(0.12)],
        w = 0.25 - i * 0.027;
      wood(p, m, w + (i ? 0 : 0.09), w - 0.013); // 根もとは張り、上ほど細い
      wood(m, q, w - 0.013, w - 0.027);
      T.push((p = q));
    }
    // 葉の雲：小さな葉の束を、平たく、高さをずらして寄せ集める（大きな丸い塊にすると、皿や茸のように見える）
    const cloud = (c, r) => {
      const n = 6 + Math.floor(R() * 4);
      for (let k = 0; k < n; k++) {
        const s = r * (0.22 + R() * R() * 0.42),
          a = R() * 6.283,
          d = r * Math.sqrt(R()) * 1.02;
        puff([c[0] + Math.cos(a) * d, c[1] + r2(r * 0.17) - d * d * 0.13, c[2] + Math.sin(a) * d], s, 0.46 + R() * 0.24, Math.round(s * s * 160) + 15, 0.19, [c[0], c[1] - 1.3, c[2]], 1.8, 0.3);
      }
    };
    for (let i = 0; i < 17; i++) {
      const t = 0.36 + 0.64 * Math.sqrt(R()), // 上のほうほど多く
        f = t * 7,
        a = T[Math.min(6, Math.floor(f))],
        b = T[Math.min(7, Math.floor(f) + 1)],
        k = f - Math.floor(f),
        o = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * k),
        an = i * 2.4 + r2(0.6),
        L = (0.7 + R() * 3.2) * (1.25 - t * 0.5),
        e = [o[0] + Math.cos(an) * L, o[1] + 0.1 + R() * 0.8 - L * 0.06, o[2] + Math.sin(an) * L];
      wood(o, e, 0.08, 0.025, 0.15 + R() * 0.2);
      cloud(e, 0.65 + R() * 0.8);
      if (L > 2) cloud([o[0] + (e[0] - o[0]) * 0.55 + r2(0.3), e[1] + 0.15 + R() * 0.35, o[2] + (e[2] - o[2]) * 0.55 + r2(0.3)], 0.5 + R() * 0.5);
    }
    cloud([p[0], p[1] + 0.2, p[2]], 1.1);
    cloud([p[0] + r2(0.8), p[1] - 0.3, p[2] + r2(0.8)], 1);
  } else if (kind === "cedar") {
    // 杉：まっすぐな幹に、細長い樹冠。枝先は長さも高さも不ぞいで、少し垂れる。下のほうは幹が見える
    wood([0, -0.1, 0], [r2(0.1), 11.5, r2(0.1)], 0.22, 0.03);
    const lump = Array.from({ length: 11 }, () => [R() * 6.28, R() * 9, 0.35 + R() * 0.8]); // 樹冠の出っ張り（向き・高さ・太さ）
    for (let y = 1.9 + R() * 0.8; y < 11.8; y += 0.13 + R() * 0.13) {
      const t = (y - 1.9) / 9.9,
        r0 = 2.05 * Math.min(1, 0.45 + t * 3) * (1 - t) ** 0.6 + 0.12,
        a = R() * 6.283,
        n = Math.round(2.6 + r0 * 3.4);
      for (let k = 0; k < n; k++) {
        const b = a + (k * 6.283) / n + r2(0.6),
          bump = lump.reduce((q, [u, h, w]) => q + 0.5 * Math.exp(-(((y - 1.9 - h) / w) ** 2)) * Math.max(0, Math.cos(b - u)), 0),
          rk = r0 * (0.42 + R() * 0.66 + bump * 0.9),
          dr = 0.12 + R() * 0.3, // 枝の垂れ
          m = Math.max(3, Math.round(rk * 6.5)),
          tone = 0.82 + R() * 0.3;
        for (let j = 0; j < m; j++) {
          // 枝先は葉を細かく、まばらに（輪郭を毛羽立たせる）
          const q = 0.22 + (0.78 * (j + R())) / m,
            x = Math.cos(b) * rk * q,
            z = Math.sin(b) * rk * q,
            nn = [Math.cos(b) * 0.7 + r2(0.45), 0.5 + r2(0.4), Math.sin(b) * 0.7 + r2(0.45)],
            nl = Math.hypot(...nn);
          A.push([x + r2(0.12), y - q * q * rk * dr + r2(0.14), z + r2(0.12), (0.235 - 0.08 * q) * (0.7 + R() * 0.65), nn[0] / nl, nn[1] / nl, nn[2] / nl, (0.34 + 0.66 * q) * (0.78 + 0.22 * t) * tone * (0.88 + R() * 0.24), 0, R()]);
        }
      }
    }
  } else if (kind === "bare") {
    // 葉を落とした木：幹から分かれた枝が、分かれるたびに細くなって斜め上へ伸び、先は細かな小枝の煙るような広がりになる
    const o = [0, 4.6, 0],
      grow = (p, d, L, w, lv) => {
        const e = [0, 1, 2].map((k) => p[k] + d[k] * L),
          dir = (sp) => {
            const v = [d[0] + r2(sp), d[1] + r2(sp) * 0.7 + 0.2, d[2] + r2(sp)],
              l = Math.hypot(...v);
            return v.map((q) => q / l);
          };
        wood(p, e, w, w * 0.66, lv > 1 ? r2(0.12) : 0);
        if (lv < 3) {
          // 小枝：枝の先と途中から、外へ向かって扇のように
          for (let k = 0; k < (lv ? 2 : 3); k++) {
            const t = 0.35 + 0.65 * R(),
              q = dir(0.75),
              c = [0, 1, 2].map((j) => p[j] + (e[j] - p[j]) * t + q[j] * 0.3),
              far = Math.min(1, Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) / 4);
            A.push([...c, 0.34 + R() * 0.3, ...q, (0.2 + 0.4 * far) * (0.75 + R() * 0.25), 0, R()]);
          }
        }
        if (!lv) return;
        const n = lv > 3 ? 5 : 2 + Math.floor(R() * 1.6);
        for (let i = 0; i < n; i++) {
          const v = dir(lv > 3 ? 0.95 : 0.8);
          grow(e, v, L * (0.66 + R() * 0.24), w * (n > 2 ? 0.56 : 0.64), lv - 1);
        }
      };
    grow([0, -0.1, 0], [r2(0.06), 1, r2(0.06)], 2.3 + R() * 0.5, 0.24, 5);
  } else if (kind === "willow") {
    // ヤナギ：低い所で分かれた枝が弓なりに広がり、枝先から細い枝が何本も、水面へ向かって垂れる
    const n = 9 + Math.floor(R() * 3),
      a0 = R() * 6.28,
      th = 1.7 + R() * 0.5,
      o = [0, 6, 0];
    wood([0, -0.1, 0], [r2(0.4), th, r2(0.4)], 0.36, 0.26);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2.4 + r2(0.3),
        L = 1.2 + R() * 2.5,
        top = 9.1 - L * 0.55 - R() * 1.1,
        at = (t) => [Math.cos(a) * L * t ** 1.4, th + (top - th) * Math.sin(Math.min(1, t * 1.12) * 1.5708), Math.sin(a) * L * t ** 1.4];
      for (let k = 0; k < 6; k++) wood(at(k / 6), at((k + 1) / 6), 0.13 - k * 0.018, 0.115 - k * 0.018);
      for (let k = 0; k < 13; k++) {
        const t = 0.45 + 0.6 * R(),
          c = at(t),
          x = c[0] + r2(0.75),
          z = c[2] + r2(0.75),
          len = Math.min(c[1] - 0.9, 2 + R() * 4),
          b = Math.atan2(z, x),
          out = 0.25 + R() * 0.55,
          m = Math.round(len * 7);
        for (let j = 0; j < m; j++) {
          // 垂れ枝：はじめは外へふくらみ、まっすぐ下へ。先ほど細い
          const q = (j + R()) / m,
            w = out * Math.sin(Math.min(1, q * 2.2) * 1.5708),
            nn = [Math.cos(b) * 0.8 + r2(0.4), 0.35 + r2(0.35), Math.sin(b) * 0.8 + r2(0.4)],
            nl = Math.hypot(...nn),
            far = Math.min(1, Math.hypot(x, z) / 2.8);
          A.push([x + Math.cos(b) * w + r2(0.1), c[1] + 0.25 - q * len, z + Math.sin(b) * w + r2(0.1), 0.2 * (1.1 - q * 0.45) * (0.8 + R() * 0.4), nn[0] / nl, nn[1] / nl, nn[2] / nl, (0.4 + 0.6 * far) * (0.72 + 0.28 * (1 - q)) * (0.84 + R() * 0.3), 0, R()]);
        }
      }
      puff(at(0.95), 0.8 + R() * 0.4, 0.6, 90, 0.2, o, 4.2, 0.2, 0.7);
    }
  } else {
    // 竹：何本もの細い稈（かん）が伸びて先がしなり、枝先から細かい葉が羽のように垂れる
    for (let i = 0; i < 23; i++) {
      const x = r2(2.5),
        z = r2(1.9),
        a = Math.atan2(z, x) + r2(1),
        ed = Math.min(1, Math.hypot(x / 2.5, z / 1.9)) ** 2, // 藪の外側ほど、低く、外へしなる（上がそろうと、櫛の歯のように見える）
        h = (10.1 + R() * 2.1) * (1 - 0.36 * ed), // 背の差は小さく：1〜2本だけ高いと、角が生えたように見える
        ln = (0.9 + R() * 1.7) * (0.8 + 0.6 * ed),
        tone = 0.84 + R() * 0.28,
        at = (t) => [x + Math.cos(a) * ln * t ** 2.6, h * t - (t > 0.78 ? (t - 0.78) ** 2 * 13 : 0), z + Math.sin(a) * ln * t ** 2.6];
      for (let k = 0; k < 9; k++) wood(at(k / 9), at((k + 1) / 9), 0.05, 0.035);
      // 藪の外側の竹は、裾まで葉が下りる（幹ばかりが見えると、遠くで葉だけが宙に浮いて見える）
      for (let t = (ed > 0.4 ? 0.05 : 0.2) + R() * 0.2; t < 1.05; t += 0.036 + R() * 0.018) {
        // 節ごとに、細い枝が横へ出て、葉が先へ向かって垂れる
        const c = at(Math.min(1, t)),
          b = R() * 6.28,
          L = (0.5 + 0.95 * Math.sin(Math.min(1, t) * 2.6)) * (0.6 + R() * 0.7),
          m = 6 + Math.round(L * 14);
        for (let j = 0; j < m; j++) {
          const q = 0.15 + (0.85 * (j + R())) / m,
            p = [c[0] + Math.cos(b) * L * q + r2(0.2), c[1] + 0.22 * Math.sin(q * 2.6) - q * q * L * 0.42 + r2(0.17), c[2] + Math.sin(b) * L * q + r2(0.2)],
            e = [p[0], (p[1] - 6.8) * 0.5, p[2]],
            el = Math.hypot(...e) || 1,
            nn = [(e[0] / el) * 0.75 + r2(0.45), (e[1] / el) * 0.6 + 0.4 + r2(0.4), (e[2] / el) * 0.75 + r2(0.45)],
            nl = Math.hypot(...nn);
          A.push([...p, 0.2 * (1.08 - q * 0.35) * (0.75 + R() * 0.5), nn[0] / nl, nn[1] / nl, nn[2] / nl, Math.min(1, (0.34 + 0.66 * Math.min(1, el / 3.4)) * (0.5 + 0.5 * Math.min(1, p[1] / 9.5)) * tone * (0.86 + R() * 0.28)), 0, R()]);
        }
      }
    }
  }
  // 枠（w×h）からはみ出さないように、少しだけ縮める
  let mx = 0,
    my = 0;
  for (const q of A) {
    mx = Math.max(mx, Math.hypot(q[0], q[2]) + q[3]);
    my = Math.max(my, q[1] + q[3]);
  }
  const sx = Math.min(1, (K.w * 0.475) / mx),
    sy = Math.min(1, (K.h * 0.975) / my);
  for (const q of A) (q[0] *= sx), (q[2] *= sx), (q[1] *= sy);
  return A;
}
// 姿絵を描く：縦に6種類×2本、横に8方向。1列ずつ、なめらかな縁で小さな画面に描いてから写す。
// P 1つの大きさ（点）・only 1つの種類だけを、枝の濃さだけの軽い絵にする（冬木の細かい絵）
function bakeTrees(P = TREE_PX, only = "") {
  const kinds = Object.keys(TREE_KIND),
    R0 = only ? TREE_KIND[only].row * 2 : 0, // この絵の、いちばん下の段
    ROWS = only ? 2 : TREE_ROWS,
    W = P * TREE_VIEWS,
    H = P * ROWS,
    a0 = [],
    a1 = [],
    a2 = [];
  kinds.forEach((kind, k) => {
    if (only && kind !== only) return;
    for (let v = 0; v < 2; v++) {
      const K = TREE_KIND[kind],
        row = K.row * 2 + v;
      const T = growTree(kind, 5100 + k * 97 + v * 31).map((q) => [q[0] * q[0] + q[2] * q[2], q]);
      T.sort((a, b) => b[0] - a[0]); // 外の葉から描く（内の葉は隠れて、塗らずに済む）
      for (const [, q] of T) {
        if (only && !q[8] && q[9] > 0.2) continue; // 細かい絵では、小枝を5分の1にして、1本ずつの線を見せる（多いと、近くで砂目に見える）
        a0.push(q[0], q[1], q[2], q[3]);
        a1.push(q[4], q[5], q[6], q[7]);
        a2.push(row, q[8] ? -1 : k, q[9], 0);
      }
    }
  });
  // 葉の点は絵に入れておき、1枚の葉（三角2つ）を頂点の番号から組む。小さな板を何万も「1枚ずつ」描かせるより、ずっと軽い
  const N = a0.length / 4,
    TW = 1024,
    TH = Math.ceil(N / TW),
    pack = (a) => {
      const d = new Float32Array(TW * TH * 4);
      d.set(a);
      const t = new THREE.DataTexture(d, TW, TH, THREE.RGBAFormat, THREE.FloatType);
      t.needsUpdate = true;
      return t;
    },
    T3 = [a0, a1, a2].map(pack),
    g = new THREE.BufferGeometry();
  g.setDrawRange(0, N * 6);
  const wh = kinds.map((k) => `vec2(${glf(TREE_KIND[k].w)},${glf(TREE_KIND[k].h)})`).join(","),
    uA = { value: 0 },
    m = new THREE.ShaderMaterial({
      uniforms: { uA, t0: { value: T3[0] }, t1: { value: T3[1] }, t2: { value: T3[2] } },
      side: THREE.DoubleSide,
      // 抜けは4つの点の網で覆う割合にする。覆った点には 0 を書く（地は 1。写すときに裏返すと、覆った割合になる）
      alphaToCoverage: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.ZeroFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.ZeroFactor,
      vertexShader: `uniform highp sampler2D t0,t1,t2;uniform float uA;varying vec2 vP;varying vec3 vN;varying vec3 vS;varying float vY;varying float vW;
void main(){int id=gl_VertexID/6,cr=gl_VertexID-id*6;ivec2 at=ivec2(id%${TW},id/${TW});vec4 a0=texelFetch(t0,at,0),a1=texelFetch(t1,at,0),a2=texelFetch(t2,at,0);
vec2 corner=vec2(cr==0||cr==3||cr==5?-1.:1.,cr<2||cr==3?-1.:1.);vec2 WH[${kinds.length}]=vec2[${kinds.length}](${wh});float s=sin(uA),c=cos(uA);vec2 wh=WH[int(a2.x*.5)];
vec3 p=vec3(a0.x*c-a0.z*s,a0.y,a0.x*s+a0.z*c);vN=vec3(a1.x*c-a1.z*s,a1.y,a1.x*s+a1.z*c);
float r=a2.z*6.283;vec2 q=corner;vP=q;q=a2.y<0.?q:mat2(cos(r),sin(r),-sin(r),cos(r))*q;
if(a2.y>.5&&a2.y<2.5)vP=corner; // 松と杉は、葉の向きをそろえる（下の絵で）
if(a2.y>4.5){r=atan(vN.y,vN.x)-1.5708;q=mat2(cos(r),sin(r),-sin(r),cos(r))*corner;} // 小枝は、伸びる向きに
p.xy+=(a2.y>.5&&a2.y<2.5?corner:q)*a0.w;vS=vec3(a1.w,a2.y,a2.z);vY=p.y/wh.y;vW=wh.x/(${glf(P)}*a0.w);
gl_Position=vec4(p.x/wh.x*2.,(a2.x-${R0}.+p.y/wh.y)/${ROWS}.*2.-1.,-p.z*.05,1.);}`,
      // 葉の形は、扇や星の並びのうち、いちばん近い向きの1枚だけを調べる。縁は画素の大きさ（vW）でなめらかに抜く
      fragmentShader: `varying vec2 vP;varying vec3 vN;varying vec3 vS;varying float vY;varying float vW;
float lf(vec2 p,float t,float l,float w){vec2 d=vec2(cos(t),sin(t));float k=clamp(dot(p,d)/l,0.,1.);return w*sin(3.1416*min(k*.92+.06,1.))-length(p-d*l*k);}
float fan(vec2 p,float n,float st,float t0){return clamp(floor((atan(p.y,p.x)-t0)/st+.5),0.,n-1.);} // 扇に並ぶ n 枚の葉のうち、p に近いもの
void main(){if(vY<.004||vY>.99)discard; // 隣の段へはみ出さない
vec3 n=vN;float z=vS.z,a;
if(vS.y<-.5){float r=length(vP);n=normalize(vec3(vP.x,.15,sqrt(max(0.,1.-r*r))));gl_FragColor=vec4(n.xy*.5+.5,mix(.04+.17*vS.x,.42+.3*vS.x,vS.z),clamp((1.-r)/vW+.5,0.,1.));return;}
if(vS.y>4.5){vec2 p=vP+vec2(0.,.95);float i=fan(p,5.,.24,1.09+z*.02);a=lf(p,1.09+i*.24+(fract(z*9.+i*.37)-.5)*.16,1.15+.75*fract(z*5.+i*.43),${only ? ".022" : ".018"});a=clamp(a/vW+.5,0.,1.)*(.7+.3*fract(z*31.));if(a<.1)discard;n.z=max(n.z,.05);n=normalize(n);gl_FragColor=vec4(n.xy*.5+.5,.3+.7*clamp(vS.x,0.,1.),a);return;}
else if(vS.y<.5||vS.y>3.5){float st=1.0472,i=floor((atan(vP.y,vP.x)-z*3.)/st+.5);a=lf(vP,i*st+z*3.,.62+.36*fract(z*7.+mod(i,6.)*.37),.2);}
else if(vS.y<1.5){vec2 p=vP+vec2(0.,.35);float t0=.25+z*.3,i=fan(p,9.,.33,t0);a=lf(p,t0+i*.33,.75+.5*fract(z*5.+i*.43),.075);}
else if(vS.y<2.5){float sg=sign(vN.x+.001),t0=-1.57+sg*.95+z*.5-.25-(sg>0.?1.65:0.);vec2 p=vP-vec2(-sg*.25,.45);float i=fan(p,6.,.33,t0);a=lf(p,t0+i*.33,.85+.4*fract(z*5.+i*.43),.12);}
else{vec2 p=vP-vec2(0.,.4);float t0=-2.83+z,i=fan(p,7.,.42,t0);a=lf(p,t0+i*.42,.9+.4*fract(z*5.+i*.43),.085);}
a=clamp(a/vW+.5,0.,1.);if(a<.1)discard;
n.z=max(n.z,.05);n=normalize(n);gl_FragColor=vec4(n.xy*.5+.5,.3+.7*clamp(vS.x*(.9+.2*fract(z*13.)),0.,1.),a);}`,
    }),
    sc = new THREE.Scene(),
    mesh = new THREE.Mesh(g, m),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1),
    col = new THREE.WebGLRenderTarget(P, H, { samples: 4, generateMipmaps: false }),
    atl = new THREE.WebGLRenderTarget(W, H, { ...(only && { format: THREE.RedFormat }), depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter }),
    cp = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: col.texture } },
        depthTest: false,
        depthWrite: false,
        vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: "uniform sampler2D t;void main(){vec4 c=texelFetch(t,ivec2(mod(gl_FragCoord.xy,vec2(textureSize(t,0)))),0);gl_FragColor=" + (only ? "vec4(1.-c.a)" : "vec4(c.rgb,1.-c.a)") + ";}",
      }),
    ),
    sc2 = new THREE.Scene(),
    old = renderer.getRenderTarget(),
    cc = renderer.getClearColor(new THREE.Color()),
    ca = renderer.getClearAlpha(),
    ac = renderer.autoClear;
  mesh.frustumCulled = cp.frustumCulled = false;
  sc.add(mesh);
  sc2.add(cp);
  renderer.setClearColor(0, 1);
  for (let v = 0; v < TREE_VIEWS; v++) {
    uA.value = (v / TREE_VIEWS) * Math.PI * 2;
    renderer.autoClear = true;
    renderer.setRenderTarget(col);
    renderer.render(sc, cam);
    renderer.autoClear = false;
    atl.viewport.set(v * P, 0, P, H);
    atl.scissor.set(v * P, 0, P, H);
    atl.scissorTest = true;
    atl.texture.generateMipmaps = v === TREE_VIEWS - 1; // 縮めた絵は最後に1度だけ作る
    renderer.setRenderTarget(atl);
    renderer.render(sc2, cam);
  }
  renderer.autoClear = ac;
  renderer.setRenderTarget(old);
  renderer.setClearColor(cc, ca);
  col.dispose();
  for (const q of [mesh, cp]) q.geometry.dispose(), q.material.dispose();
  return atl;
}
noRnd(() => {
  const atl = bakeTrees();
  TREE_U.tTree.value = TREE_U.tBare.value = atl.texture;
  G.treeAtlas = { atl, renderer }; // 確認用（?debug）
});
// 葉のこまかな絵：姿絵は1本の木を192点ほどで描いてあり、近くでは引き伸ばされて、葉がにじんだ塊に見える。近くの木だけ、
// 1枚ずつの葉の明暗とすき間を、この絵で重ねる（17-trees-1-cards.js の LEAF_FRAG）。くり返しの継ぎ目が出ないよう、縁の葉は反対側にも描く
TREE_U.tLeaf.value = noRnd(() => {
  const N = 256,
    R = rnd(4021),
    c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = c.height = N;
  g.fillStyle = "#2a2a2a";
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 620; i++) {
    const x = R() * N,
      y = R() * N,
      a = R() * 6.283,
      l = 9 + R() * 6,
      w = l * (0.3 + R() * 0.16),
      v = Math.round(70 + 185 * (0.25 + 0.75 * (i / 620)) * (0.62 + 0.38 * R())); // 奥の葉ほど暗く
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        if (Math.abs(x + ox - N / 2) > N / 2 + 16 || Math.abs(y + oy - N / 2) > N / 2 + 16) continue;
        g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x + ox, y + oy);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath();
        g.moveTo(-l, 0);
        g.quadraticCurveTo(-l * 0.1, -w * 1.7, l, 0);
        g.quadraticCurveTo(-l * 0.1, w * 1.7, -l, 0);
        g.fill();
        g.fillStyle = "rgba(0,0,0,.14)"; // 葉の半分は、わずかに暗い（主脈で折れた面）
        g.beginPath();
        g.moveTo(-l, 0);
        g.quadraticCurveTo(-l * 0.1, w * 1.7, l, 0);
        g.fill();
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  return t;
});
// 葉を落とした木の枝は細く、ふつうの大きさの絵では、近くで升目に見える。濃さだけの細かい絵を、冬はすぐに（49-frame-sky-light.js）、
// ほかの季節は開いた後の手のすいたときに用意する（竹生島の枯れ木が使う）
const bakeBare = () => {
  if (TREE_U.uBn.value) return;
  TREE_U.uBn.value = 1;
  TREE_U.tBare.value = noRnd(() => bakeTrees(BARE_PX, "bare")).texture;
};
LATE.push(bakeBare);
