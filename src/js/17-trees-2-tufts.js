/* ---------- 松葉の房 ----------
   近くで見る一本松（唐崎の松・オオワシの松）の、枝先の葉のかたまり。平たい玉の表面に、松葉の絵を貼った小さな板を散らす
   （多面体の玉のままだと、折り紙のように角ばって見える）。大きさは置く側で scale をかける（1 が半径） ---------- */
const TUFT_TEX = noRnd(() => {
  const N = 128,
    R = rnd(6161),
    c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  g.lineCap = "round";
  // 中心から、針のような葉を扇形に。奥の葉ほど暗い
  for (let i = 0; i < 150; i++) {
    const a = R() * 6.283,
      l = N * (0.24 + R() * 0.23),
      v = Math.round(105 + (i / 150) * 110 + R() * 35);
    g.strokeStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
    g.lineWidth = 1.3 + R() * 1.4;
    g.beginPath();
    g.moveTo(N / 2 + Math.cos(a) * 5, N / 2 + Math.sin(a) * 5);
    g.quadraticCurveTo(N / 2 + Math.cos(a + 0.12) * l * 0.6, N / 2 + Math.sin(a + 0.12) * l * 0.6, N / 2 + Math.cos(a) * l, N / 2 + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
});
const TUFT_MAT = { map: TUFT_TEX, alphaTest: 0.35, side: THREE.DoubleSide };
function tuftPad(seed, n = 70) {
  const R = rnd(seed),
    P = [],
    Nn = [],
    U = [],
    I = [],
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.4 + R() * 0.5,
      s = Math.sqrt(1 - y * y),
      r = 0.72 + R() * 0.26,
      c = [Math.cos(a) * s * r, y * r, Math.sin(a) * s * r],
      w = 0.3 + R() * 0.16;
    q.setFromEuler(e.set((R() - 0.5) * 2.4, R() * 6.283, (R() - 0.5) * 2.4));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, k]) => {
      v.set(u * w, k * w, 0).applyQuaternion(q);
      P.push(c[0] + v.x, c[1] + v.y, c[2] + v.z);
      Nn.push(Math.cos(a) * s, y * 0.8 + 0.25, Math.sin(a) * s); // 光は玉として受ける（板ごとにばらばらに光らないように）
      U.push(u * 0.5 + 0.5, k * 0.5 + 0.5);
    });
    const b = i * 4;
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.normalizeNormals();
  return g;
}
// 幹や枝：点の並び pts（Vector3）を通る、先へ細くなる筒。rad は根もとと先の太さ。木肌の縦のむらを頂点の色で付ける（明るさだけ。材質に vertexColors を）
function limbGeo(pts, rad, seed, seg = 14, side = 7) {
  const c = new THREE.CatmullRomCurve3(pts),
    g = new THREE.TubeGeometry(c, seg, 1, side),
    p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    R = rnd(seed),
    o = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, o);
    const t = i / seg,
      r = (rad[0] + (rad[1] - rad[0]) * t) * (1 + 0.45 * Math.exp(-t * seg * 0.9) * (rad[0] > 0.4 ? 1 : 0)); // 太い幹の根もとは張る
    for (let j = 0; j <= side; j++) {
      const k = i * (side + 1) + j,
        q = r * (0.9 + 0.2 * Math.abs(Math.sin(j * 2.3 + seed)));
      p.setXYZ(k, o.x + (p.getX(k) - o.x) * q, o.y + (p.getY(k) - o.y) * q, o.z + (p.getZ(k) - o.z) * q);
      col.fill(0.72 + R() * 0.4, k * 3, k * 3 + 3);
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
