/* ---------- 木：立体の木の姿絵 ----------
   読み込みのときに、枝と葉を立体に組んだ木（5種類×2本）を、まわりの8方向から1度だけ描いて1枚の絵（姿絵）にまとめる。
   景色の中の木は、いつもこちらを向く板1枚。見る向きに近い2方向の姿絵を混ぜて使うので、回り込むと姿が少しずつ変わる。
   姿絵には色でなく「面の向き・暗がり・抜け」を入れ、山や家と同じ光（13b-lite.js）と季節の色を、描くときに当てる。
   遠くでは1本ずつ低く縮んで、山肌の樹冠の絵（16-terrain-1b-relief.js）につながる */
const TREE_KIND = {
  // row 絵の段・w, h 組むときの幅と高さ（m）・base 葉の色（山肌の森 16-terrain-1-colors.js と同じ調子）・wood 幹の色
  broad: { row: 0, w: 11, h: 10, base: [0.165, 0.235, 0.078], wood: [0.12, 0.1, 0.08] },
  pine: { row: 1, w: 11.5, h: 10, base: [0.083, 0.113, 0.054], wood: [0.15, 0.108, 0.082] },
  cedar: { row: 2, w: 7, h: 12, base: [0.055, 0.082, 0.042], wood: [0.13, 0.085, 0.062] },
  bamboo: { row: 3, w: 8.5, h: 14, base: [0.17, 0.235, 0.085], wood: [0.24, 0.29, 0.13] },
  willow: { row: 4, w: 10, h: 10, base: [0.2, 0.26, 0.085], wood: [0.15, 0.13, 0.1] },
};
const SAKURA = [0.6, 0.4, 0.45]; // 桜の花の色（光を受ける前の色）
const TREE_VIEWS = 8,
  TREE_ROWS = Object.keys(TREE_KIND).length * 2,
  TREE_PX = { high: 256, mid: 192, low: 128 }[QUAL] || 192, // 1つの姿絵の大きさ（点）
  TREE_U = { tTree: { value: null }, uSn: { value: 0 }, uCS: { value: new THREE.Vector2() } }; // uCS 雲の影（流れる時刻・濃さ）・ 姿絵・枝に積もる雪（49-frame-sky-light.js）
// 立体の木を組む。葉（房）と枝の点を [x, y, z, 大きさ, 向き x, y, z, 明るさ, 種類（0 葉・1 枝）, 番号] で並べる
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
        A.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * bow, a[2] + (b[2] - a[2]) * t, w, 0, 0, 0, 0.75 + R() * 0.25, 1, 0]);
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
    const o = [r2(0.35), 5.5 + R() * 0.4, r2(0.35)],
      rx = 3.35 + R() * 0.5, // 樹冠の横と縦の半径
      ry = 3.5 - R() * 0.5,
      th = 1.9 + R() * 0.6,
      ph = R() * 6.28,
      lean = (a) => 1 + 0.13 * Math.sin(a * 2 + ph) + 0.08 * Math.sin(a * 3 + ph * 2.3); // 上から見た形も、丸くそろえない
    wood([0, -0.1, 0], [o[0] * 0.6, th, o[2] * 0.6], 0.27, 0.18);
    for (let i = 0; i < 30; i++) {
      const y = 1 - 1.5 * ((i + R()) / 30) ** 0.9, // てっぺんから、樹冠の少し下まで
        a = i * 2.4 + r2(1.1),
        q = (0.62 + R() * 0.38) * lean(a),
        s = Math.sqrt(1 - Math.min(0.99, y * y)),
        c = [o[0] + Math.cos(a) * s * rx * q, o[1] + y * ry * (0.7 + R() * 0.3), o[2] + Math.sin(a) * s * rx * q],
        r = (0.5 + R() * R() * 1.35) * (y < -0.1 ? 0.85 : 1);
      if (i % 3 === 0) wood([o[0] * 0.6, th - 0.2 + R() * 0.6, o[2] * 0.6], c, 0.1, 0.035, 0.3);
      puff(c, r, 0.62 + R() * 0.25, Math.round(r * r * 135) + 20, 0.19, o, 4.3, 0.12, 0.6);
      for (let k = 0; k < 4; k++) {
        // 縁の小さな房：輪郭をほぐす
        const u = 0.22 + R() * 0.38,
          w = 1.04 + R() * 0.24;
        puff([o[0] + (c[0] - o[0]) * w + r2(1.1), o[1] + (c[1] - o[1]) * w + r2(0.9), o[2] + (c[2] - o[2]) * w + r2(1.1)], u, 0.8, Math.round(u * u * 105) + 8, 0.17, o, 4.5, 0.12, 0.6);
      }
    }
    for (let k = 0; k < 8; k++) puff([o[0] + r2(1.6), o[1] + r2(1.4), o[2] + r2(1.6)], 1.25, 0.85, 80, 0.24, o, 4.6, 0, 0.6); // 内側のかげ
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
    const cloud = (c, r) => {
      const n = 3 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) {
        const s = r * (0.45 + R() * 0.45);
        puff([c[0] + r2(r * 0.75), c[1] + r2(r * 0.2), c[2] + r2(r * 0.75)], s, 0.42 + R() * 0.16, Math.round(s * s * 190) + 26, 0.22, [c[0], c[1] - 1.5, c[2]], 1.9, 0.3);
      }
    };
    for (let i = 0; i < 13; i++) {
      const t = 0.36 + 0.64 * Math.sqrt(R()), // 上のほうほど多く
        f = t * 7,
        a = T[Math.min(6, Math.floor(f))],
        b = T[Math.min(7, Math.floor(f) + 1)],
        k = f - Math.floor(f),
        o = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * k),
        an = i * 2.4 + r2(0.6),
        L = (0.8 + R() * 3.1) * (1.25 - t * 0.55),
        e = [o[0] + Math.cos(an) * L, o[1] + 0.1 + R() * 0.7 - L * 0.06, o[2] + Math.sin(an) * L];
      wood(o, e, 0.08, 0.03, 0.15 + R() * 0.2);
      cloud(e, 0.75 + R() * 0.95);
      if (L > 2.2) cloud([o[0] + (e[0] - o[0]) * 0.55 + r2(0.3), e[1] + 0.15 + R() * 0.3, o[2] + (e[2] - o[2]) * 0.55 + r2(0.3)], 0.6 + R() * 0.5);
    }
    cloud([p[0], p[1] + 0.2, p[2]], 1.5);
  } else if (kind === "cedar") {
    // 杉：まっすぐな幹に、細長い樹冠。枝先は長さも高さも不ぞいで、少し垂れる。下のほうは幹が見える
    wood([0, -0.1, 0], [r2(0.1), 11.5, r2(0.1)], 0.22, 0.03);
    const lump = Array.from({ length: 9 }, () => [R() * 6.28, R() * 9, 0.4 + R() * 1]); // 樹冠の出っ張り（向き・高さ・太さ）
    for (let y = 1.9 + R() * 0.8; y < 11.7; y += 0.1 + R() * 0.09) {
      const t = (y - 1.9) / 9.9,
        r0 = 1.85 * Math.min(1, 0.4 + t * 3) * (1 - t) ** 0.58 + 0.12,
        a = R() * 6.283,
        n = Math.round(3 + r0 * 4);
      for (let k = 0; k < n; k++) {
        const b = a + (k * 6.283) / n + r2(0.5),
          bump = lump.reduce((q, [u, h, w]) => q + 0.34 * Math.exp(-(((y - 1.9 - h) / w) ** 2)) * Math.max(0, Math.cos(b - u)), 0),
          rk = r0 * (0.42 + R() * 0.7 + bump),
          dr = 0.16 + R() * 0.26, // 枝の垂れ
          m = Math.max(3, Math.round(rk * 7));
        for (let j = 0; j < m; j++) {
          const q = 0.25 + (0.75 * (j + R())) / m,
            x = Math.cos(b) * rk * q,
            z = Math.sin(b) * rk * q,
            nn = [Math.cos(b) * 0.7 + r2(0.45), 0.5 + r2(0.4), Math.sin(b) * 0.7 + r2(0.45)],
            nl = Math.hypot(...nn);
          A.push([x + r2(0.1), y - q * q * rk * dr + r2(0.12), z + r2(0.1), 0.2 * (0.7 + R() * 0.65), nn[0] / nl, nn[1] / nl, nn[2] / nl, (0.38 + 0.62 * q) * (0.8 + 0.2 * t) * (0.84 + R() * 0.3), 0, R()]);
        }
      }
    }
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
    for (let i = 0; i < 20; i++) {
      const x = r2(2.6),
        z = r2(2.1),
        a = Math.atan2(z, x) + r2(0.9),
        h = 8 + R() * 5.3,
        ln = 0.9 + R() * 1.5,
        at = (t) => [x + Math.cos(a) * ln * t ** 2.6, h * t - (t > 0.8 ? (t - 0.8) ** 2 * 11 : 0), z + Math.sin(a) * ln * t ** 2.6];
      for (let k = 0; k < 9; k++) wood(at(k / 9), at((k + 1) / 9), 0.055, 0.045);
      for (let t = 0.14 + R() * 0.26; t < 1.03; t += 0.052) {
        const c = at(t),
          s = (0.45 + 0.45 * Math.sin(Math.min(1, t) * 2.9)) * (0.75 + R() * 0.5),
          b = R() * 6.28;
        puff([c[0] + Math.cos(b) * s * 0.6, c[1] + r2(0.3), c[2] + Math.sin(b) * s * 0.6], s, 0.75, Math.round(s * s * 55) + 9, 0.23, [0, 6.8, 0], 4.2, 0.1, 0.65);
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
// 姿絵を描く：縦に5種類×2本、横に8方向。1列ずつ、なめらかな縁で小さな画面に描いてから写す
function bakeTrees() {
  const P = TREE_PX,
    W = P * TREE_VIEWS,
    H = P * TREE_ROWS,
    a0 = [],
    a1 = [],
    a2 = [],
    kinds = Object.keys(TREE_KIND);
  kinds.forEach((kind, k) => {
    for (let v = 0; v < 2; v++) {
      const K = TREE_KIND[kind],
        row = K.row * 2 + v;
      for (const q of growTree(kind, 5100 + k * 97 + v * 31)) {
        a0.push(q[0], q[1], q[2], q[3]);
        a1.push(q[4], q[5], q[6], q[7]);
        a2.push(row, q[8] ? -1 : k, q[9], 0);
      }
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("a0", new THREE.InstancedBufferAttribute(new Float32Array(a0), 4));
  g.setAttribute("a1", new THREE.InstancedBufferAttribute(new Float32Array(a1), 4));
  g.setAttribute("a2", new THREE.InstancedBufferAttribute(new Float32Array(a2), 4));
  g.instanceCount = a0.length / 4;
  const wh = kinds.map((k) => `vec2(${glf(TREE_KIND[k].w)},${glf(TREE_KIND[k].h)})`).join(","),
    uA = { value: 0 },
    m = new THREE.ShaderMaterial({
      uniforms: { uA },
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 a0,a1,a2;uniform float uA;varying vec2 vP;varying vec3 vN;varying vec3 vS;varying float vY;
void main(){vec2 WH[5]=vec2[5](${wh});float s=sin(uA),c=cos(uA);vec2 wh=WH[int(a2.x*.5)];
vec3 p=vec3(a0.x*c-a0.z*s,a0.y,a0.x*s+a0.z*c);vN=vec3(a1.x*c-a1.z*s,a1.y,a1.x*s+a1.z*c);
float r=a2.z*6.283;vec2 q=position.xy;vP=q;q=a2.y<0.?q:mat2(cos(r),sin(r),-sin(r),cos(r))*q;
if(a2.y>.5&&a2.y<2.5)vP=position.xy; // 松と杉は、葉の向きをそろえる（下の絵で）
p.xy+=(a2.y>.5&&a2.y<2.5?position.xy:q)*a0.w;vS=vec3(a1.w,a2.y,a2.z);vY=p.y/wh.y;
gl_Position=vec4(p.x/wh.x*2.,(a2.x+p.y/wh.y)/${TREE_ROWS}.*2.-1.,-p.z*.05,1.);}`,
      fragmentShader: `varying vec2 vP;varying vec3 vN;varying vec3 vS;varying float vY;
float lf(vec2 p,vec2 d,float l,float w){float t=clamp(dot(p,d)/l,0.,1.);float b=w*sin(3.1416*min(t*.92+.06,1.));return step(length(p-d*l*t),b);}
void main(){if(vY<.004||vY>.99)discard; // 隣の段へはみ出さない
vec3 n=vN;float b=vS.x,a=0.; // 葉の形のどれかに当たったら、残りは調べない
if(vS.y<-.5){float r=length(vP*vec2(1.,1.));if(r>1.)discard;n=normalize(vec3(vP.x,.15,sqrt(max(0.,1.-r*r))));gl_FragColor=vec4(n.xy*.5+.5,.04+.17*b,1.);return;}
if(vS.y<.5){for(int i=0;i<6&&a<.5;i++){float t=float(i)*1.047+vS.z*3.;a+=lf(vP,vec2(cos(t),sin(t)),.62+.36*fract(vS.z*7.+float(i)*.37),.2);}}
else if(vS.y<1.5){for(int i=0;i<9&&a<.5;i++){float t=.25+float(i)*.33+vS.z*.3;a+=lf(vP+vec2(0.,.35),vec2(cos(t),sin(t)),.75+.5*fract(vS.z*5.+float(i)*.43),.075);}}
else if(vS.y<2.5){vec2 p=vP;float sg=sign(vN.x+.001);for(int i=0;i<6&&a<.5;i++){float t=-1.57+sg*(.95-float(i)*.33)+vS.z*.5-.25;a+=lf(p-vec2(-sg*.25,.45),vec2(cos(t),sin(t)),.85+.4*fract(vS.z*5.+float(i)*.43),.12);}}
else{for(int i=0;i<7&&a<.5;i++){float t=-1.57+(float(i)-3.)*.42+vS.z;a+=lf(vP-vec2(0.,.4),vec2(cos(t),sin(t)),.9+.4*fract(vS.z*5.+float(i)*.43),.085);}}
if(a<.5)discard;
n.z=max(n.z,.05);n=normalize(n);gl_FragColor=vec4(n.xy*.5+.5,.3+.7*clamp(b*(.9+.2*fract(vS.z*13.)),0.,1.),1.);}`,
    }),
    sc = new THREE.Scene(),
    mesh = new THREE.Mesh(g, m),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1),
    col = new THREE.WebGLRenderTarget(P, H, { samples: 4, generateMipmaps: false }),
    atl = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter }),
    cp = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: col.texture } },
        depthTest: false,
        depthWrite: false,
        vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: "uniform sampler2D t;void main(){gl_FragColor=texelFetch(t,ivec2(mod(gl_FragCoord.xy,vec2(textureSize(t,0)))),0);}",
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
  renderer.setClearColor(0, 0);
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
  TREE_U.tTree.value = atl.texture;
  G.treeAtlas = { atl, renderer }; // 確認用（?debug）
}
noRnd(bakeTrees);
