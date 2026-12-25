/* ---------- 小舟の形：港の小舟（船外機・幌つき）と、田舟（木の平底舟） ---------- */
// 部品ごとの色は頂点に持ち、舟ごとの色を掛ける。形も材質もここの1つを、港（25-harbors.js）・釣り舟（42-ambience.js）・
// 田舟とシジミ漁の舟（45-boats.js）で使い回す。長さは m、y=0 が水面のあたり
const SMALL_BOAT = noRnd(() => {
  let parts = [];
  const put = (n, col) => {
      const c = [];
      for (let i = 0; i < n.attributes.position.count; i++) c.push(...col);
      n.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
      n.deleteAttribute("uv");
      parts.push(n);
    },
    paint = (g, col) => {
      g = g.index ? g.toNonIndexed() : g;
      g.computeVertexNormals();
      put(g, col);
    },
    // 2本の線 f(u)・g(u)（u は 0〜1）の間に張る板（左右）。長さの向きにはなめらかな面に見えるよう、法線を平均する
    strip = (NU, f, g, col) => {
      for (const m of [1, -1]) {
        const P = [],
          I = [];
        for (let i = 0; i <= NU; i++) for (const q of [f(i / NU), g(i / NU)]) P.push(q[0], q[1], q[2] * m);
        for (let i = 0; i < NU; i++) {
          const o = i * 2;
          m > 0 ? I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3) : I.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
        }
        const h = new THREE.BufferGeometry();
        h.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
        h.setIndex(I);
        h.computeVertexNormals();
        put(h.toNonIndexed(), col);
      }
    },
    join = () => {
      const g = new THREE.BufferGeometry();
      for (const k of ["position", "normal", "color"]) {
        const arrs = parts.map((q) => q.attributes[k].array),
          out = new Float32Array(arrs.reduce((n, q) => n + q.length, 0));
        let o = 0;
        for (const q of arrs) out.set(q, o), (o += q.length);
        g.setAttribute(k, new THREE.BufferAttribute(out, 3));
      }
      return g;
    },
    down = (q, d, k = 1) => [q[0], q[1] - d, q[2] * k],
    box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ---------- 港の小舟（舳先は +x）：船べり・腹の角・船底の3本の線を舳先へ寄せ、その間に板を張る。
  // 舳先は前へせり出して反り上がり、内側は一段低い床
  const full = (u, k) => (u < 0.5 ? 0.86 + 0.14 * Math.sin((u / 0.5) * 1.5708) : Math.max(0, 1 - ((u - 0.5) / 0.5) ** k) ** 0.62),
    rail = (u, sh = 0) => [-2.5 + 5.55 * u - sh * 1.5 * Math.max(0, u - 0.6), 0.4 + 0.5 * Math.max(0, u - 0.35) ** 2 * 2.2, Math.max(0, 0.9 * full(u, 2.3) - sh)],
    chine = (u) => [-2.5 + 5.2 * u, -0.1 + 0.32 * Math.max(0, u - 0.5) ** 2 * 2.4, 0.66 * full(u, 1.9)],
    keel = (u) => [-2.5 + 4.85 * u, -0.42 + 0.4 * Math.max(0, u - 0.72) ** 2 * 4, 0],
    deck = (u) => [rail(u, 0.12)[0], 0.12 + 0.3 * Math.max(0, u - 0.5) ** 2 * 2, rail(u, 0.12)[2]],
    WHITE = [1, 1, 1];
  strip(12, rail, (u) => down(rail(u), 0.1), [0.26, 0.36, 0.5]); // 船べりの線
  strip(12, (u) => down(rail(u), 0.1), chine, WHITE);
  strip(12, chine, keel, [0.42, 0.34, 0.3]);
  strip(12, (u) => rail(u, 0.1), rail, WHITE); // 船べりの上
  strip(12, deck, (u) => rail(u, 0.1), [0.62, 0.6, 0.56]); // 内側
  strip(12, (u) => down(deck(u), 0, 0), deck, [0.5, 0.43, 0.34]); // 床
  paint(box(0.08, 0.62, 1.52).translate(-2.48, 0.1, 0), [0.9, 0.9, 0.9]); // 船尾の板
  paint(box(0.9, 0.05, 1.1).translate(1.45, 0.46, 0), [0.72, 0.7, 0.66]); // 舳先の甲板
  paint(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 7).scale(1.25, 1, 0.9).translate(-2.72, 0.78, 0), [0.13, 0.14, 0.16]); // 船外機
  paint(box(0.16, 0.9, 0.12).translate(-2.7, 0.15, 0), [0.2, 0.21, 0.23]);
  paint(box(0.3, 0.06, 1.62).translate(0.1, 0.34, 0), [0.62, 0.52, 0.4]); // 座板
  const plain = join();
  // 幌：4本の細い柱と、かまぼこ形に張った布
  for (const x of [-2.1, -0.7]) for (const z of [-0.7, 0.7]) paint(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 4).translate(x, 0.9, z), [0.7, 0.7, 0.7]);
  paint(new THREE.CylinderGeometry(1.15, 1.15, 1.75, 9, 1, true, -0.72, 1.44).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(-1.4, 0.56, 0), [0.24, 0.38, 0.56]);
  const hood = join();

  // ---------- 田舟（舳先は −z）：細長い平底の木の舟。両端がゆるく反り、舳先は平らな板のまますぼまって持ち上がる
  parts = [];
  const zOf = (u) => 2.65 - 5.45 * u,
    wide = (u) => 0.57 * (0.8 + 0.2 * Math.sin(Math.min(1, u / 0.4) * 1.5708)) * (1 - 0.42 * Math.max(0, (u - 0.55) / 0.45) ** 1.8),
    top = (u, inn = 0) => [wide(u) - inn, 0.34 + 0.26 * Math.max(0, (u - 0.58) / 0.42) ** 2 + 0.05 * Math.max(0, (0.25 - u) / 0.25) ** 2, zOf(u) + 0],
    low = (u, inn = 0) => [wide(u) * 0.84 - inn, -0.06 + 0.34 * Math.max(0, (u - 0.62) / 0.38) ** 2 + 0.08 * Math.max(0, (0.12 - u) / 0.12) ** 2, zOf(u) + 0.22 * Math.max(0, (u - 0.7) / 0.3)],
    mid = (u) => top(u).map((v, i) => v * 0.45 + low(u)[i] * 0.55),
    flip = (f) => (u) => [f(u)[2], f(u)[1], -f(u)[0]], // strip は x が長さの向きなので、いったん横向きに組んで回す
    W1 = [0.47, 0.36, 0.25],
    W2 = [0.39, 0.3, 0.205],
    IN = [0.37, 0.285, 0.2];
  strip(14, flip(mid), flip(top), W1); // 側の板（上下2枚）
  strip(14, flip(low), flip(mid), W2);
  strip(14, flip((u) => [0, low(u)[1], low(u)[2]]), flip(low), IN); // 底
  strip(14, flip(top), flip((u) => top(u, 0.055)), [0.56, 0.45, 0.32]); // 船べりの上
  strip(14, flip((u) => top(u, 0.055)), flip((u) => [low(u, 0.045)[0], low(u)[1] + 0.17, low(u)[2]]), IN); // 内側
  strip(14, flip((u) => [low(u, 0.045)[0], low(u)[1] + 0.17, low(u)[2]]), flip((u) => [0, low(u)[1] + 0.17, low(u)[2]]), [0.42, 0.33, 0.235]); // 床
  for (const u of [0.004, 0.996]) strip(1, (v) => [zOf(u), top(u)[1] + 0.03, v * wide(u)], (v) => [low(u)[2], low(u)[1], v * wide(u) * 0.84], W1); // 艫と舳先の板
  for (const u of [0.24, 0.72]) paint(box(0.2, 0.045, wide(u) * 1.9).translate(zOf(u), top(u)[1] - 0.07, 0), W1); // 梁
  paint(new THREE.CylinderGeometry(0.022, 0.03, 4.4, 5).rotateZ(Math.PI / 2 - 0.045).rotateY(0.05).translate(0.1, 0.4, 0.26), [0.56, 0.52, 0.33]); // 竹の竿
  const wood = join().rotateY(-Math.PI / 2);

  // ---------- シジミ漁の道具：舟べりに渡した長い柄の鋤簾（じょれん）と、貝を入れる籠
  parts = [];
  paint(new THREE.CylinderGeometry(0.026, 0.03, 6.6, 5).rotateX(Math.PI / 2 - 0.03).rotateY(0.09).translate(0.3, 0.5, 0.5), [0.58, 0.53, 0.35]);
  paint(new THREE.CylinderGeometry(0.2, 0.3, 0.4, 8, 1, true).scale(1, 1, 0.6).rotateX(Math.PI / 2).translate(0.6, 0.42, 3.95), [0.3, 0.3, 0.3]);
  for (const [x, z] of [[-0.12, 0.7], [0.1, -0.35]]) {
    paint(new THREE.CylinderGeometry(0.27, 0.21, 0.26, 10, 1, true).translate(x, 0.18, z), [0.5, 0.42, 0.28]); // 籠
    paint(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 10).translate(x, 0.24, z), [0.12, 0.115, 0.1]); // シジミ
  }
  const jore = join();
  return { plain, hood, wood, jore, mat: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x101010, side: THREE.DoubleSide }) };
});
// 波に揺れる木の舟をまとめて描く：近くの舟だけを、置き場所の表に毎コマ書く。list は { position, rotation（YXZ）, ph, show }
function boatFleet(geo, n) {
  const I = noRnd(() => new THREE.InstancedMesh(geo, SMALL_BOAT.mat, Math.max(1, n))),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    ONE = new THREE.Vector3(1, 1, 1);
  I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  I.userData.noChunk = true;
  I.frustumCulled = false; // 近くの舟だけを数に入れるので、まとまりごとの判定はしない
  I.castShadow = QUALITY.treeShadow;
  I.receiveShadow = true;
  scene.add(I);
  return (list) => {
    const p = camera.position;
    let k = 0;
    for (const b of list) {
      if ((b.position.x - p.x) ** 2 + (b.position.z - p.z) ** 2 > 2.25e6) continue; // 1500 より遠くは1点に満たない
      I.setMatrixAt(k++, M.compose(b.position, Q.setFromEuler(b.rotation), ONE));
    }
    I.count = k;
    I.visible = k > 0;
    if (k) I.instanceMatrix.needsUpdate = true;
  };
}
