/* ---------- 遠近の入れ替え：遠くて見えない物を、はじめから描かない ----------
   カメラが約30m 動いたとき（か、1秒ごと。船などの動く物のため）だけ見直す。隠す距離には、その分のゆとりを足す */
const FAR_ST = { x: 1e9, z: 1e9, t: 0, n: 0 };
const FAR_STEP = 8;
// 置いた物の大きさの倍率：8個ほどを見て、いちばん大きいもの
function instScale(o) {
  const M = new THREE.Matrix4(),
    n = Math.min(o.count, 8);
  let m = 0;
  for (let i = 0; i < n; i++) {
    o.getMatrixAt(Math.floor((i * o.count) / n), M);
    m = Math.max(m, M.getMaxScaleOnAxis());
  }
  return m;
}
function updateFar(now) {
  const cp = camera.position;
  townU.uTCam.value.set(cp.x, cp.z); // 町の家の近い形と遠い形の切り替え（1軒ずつ。描き方の中で）
  if ((cp.x - FAR_ST.x) ** 2 + (cp.z - FAR_ST.z) ** 2 < FAR_STEP ** 2 && now - FAR_ST.t < 1000 && now >= FAR_ST.t && FAR_ST.n === G.chunks.length) return;
  (FAR_ST.x = cp.x), (FAR_ST.z = cp.z), (FAR_ST.t = now), (FAR_ST.n = G.chunks.length);
  G.inland.update(cp); // 内陸の家並み（21d-inland.js）
  if (G.sacred) G.sacred.update(cp); // 寺と神社（21e-temples.js）
  // 木が薄れて消える距離（cardForest の far）より遠い森の区画
  for (const I of G.forest || []) {
    const w = chunkCenter(I),
      r = I.userData.far + I.boundingSphere.radius + FAR_STEP;
    I.visible = !I.userData.off && (w.x - cp.x) ** 2 + (w.z - cp.z) ** 2 < r * r; // off：季節で見せない木（海津大崎の桜）
  }
  // 小さな物の区画（石・柵・生け垣・小物など）は、画面で約1.5点より小さくなる距離から先は描かない（見た目は変わらない）。
  // 距離は、区画の中の物ひとつの大きさ（形の大きさ × 置いた大きさ）の約650倍。家のような大きな物は遠くまで描く
  if (!G.lodC) {
    G.lodC = [];
    for (const c of G.chunks) {
      if ((G.forest || []).includes(c) || !c.isInstancedMesh || !c.count) continue;
      if (!c.geometry.boundingSphere) c.geometry.computeBoundingSphere();
      const far = 650 * c.geometry.boundingSphere.radius * instScale(c);
      if (far < 9000) G.lodC.push([c, far]), (c.userData.lodFar = far);
      else if (c.userData.townNear || c.userData.townFar) G.lodC.push([c, Infinity]);
    }
  }
  // 町の家：近い形の区画は境目（TOWN_SW の1.15倍）より先を、簡略形の区画は境目（0.85倍）より手前だけのときは描かない（21c-town-far.js）。
  // 1つずつの家の切り替えは、描き方（シェーダー）の中で、このカメラの位置から
  for (const [c, far] of G.lodC) {
    const w = chunkCenter(c),
      R = c.boundingSphere.radius,
      r = far + R + FAR_STEP,
      d2 = (w.x - cp.x) ** 2 + (w.z - cp.z) ** 2,
      u = c.userData;
    c.visible = d2 < r * r && (!u.townNear || d2 < (TOWN_SW * 1.15 + R + FAR_STEP) ** 2) && (!u.townFar || TOWN_SW * 0.85 - FAR_STEP < R || d2 > (TOWN_SW * 0.85 - R - FAR_STEP) ** 2);
  }
  // 名所・水上建築・港などを組み立てている1つずつの部品にも、同じ決まりを使う（画面で約1.5点より小さくなる距離から先は描かない）。
  // 湖の真ん中では、3kmより遠い部品の半分あまりがこの大きさで、描く回数だけを増やしていた。
  //  ・細かい部品（まとまりの大きさの2割より小さい物：手すり・柱・飾りなど）は、その部品が約1.5点より小さくなったら
  //  ・まとまりの主な形（屋根・壁など）は、まとまり全体が約1.5点より小さくなるまで描く（名所の姿が欠けないように）
  //  ・光る物・透ける物（灯り・窓明かり・水しぶきなど）は、小さくても遠くから見えるので対象にしない
  // 見え隠れ（visible）は季節や時刻の切り替えに使われているので触らず、描く層（layers）で切り替える
  if (!G.lodP) {
    G.lodP = [];
    scene.updateMatrixWorld();
    const box = new THREE.Box3(),
      sph = new THREE.Sphere(),
      groupR = new Map(),
      rOf = (g) => {
        if (!groupR.has(g)) groupR.set(g, g === scene ? Infinity : box.setFromObject(g).isEmpty() ? 0 : box.getBoundingSphere(sph).radius);
        return groupR.get(g);
      },
      plain = (m) => (m.isMeshLambertMaterial || m.isMeshStandardMaterial) && !m.transparent && m.blending === THREE.NormalBlending && !(m.emissive && m.emissive.getHex()) && !m.emissiveMap;
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.chunkOf || !o.parent || o.children.length || ![].concat(o.material).every(plain)) return;
      for (let p = o; p; p = p.parent) if (p === house || p.isInstancedMesh) return; // 放った建築と、区画に分けた物は対象外
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const e = o.matrixWorld.elements,
        r = g.boundingSphere.radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
      let R = rOf(o.parent);
      if (!(R < 400)) R = r; // 親が湖じゅうの物を束ねているだけのとき（半径2km以上）は、その部品ひとつで考える
      const far = 650 * (r < R * 0.2 ? r : Math.max(r, R));
      if (far < 9000) G.lodP.push([o, far, r]);
    });
  }
  for (const [o, far, rr] of G.lodP) {
    const e = o.matrixWorld.elements,
      u = o.userData;
    if (!u.wc) (u.wc = new THREE.Vector3()), (u.wk = [NaN, 0, 0]);
    if (u.wk[0] !== e[12] || u.wk[1] !== e[13] || u.wk[2] !== e[14]) {
      u.wk[0] = e[12];
      u.wk[1] = e[13];
      u.wk[2] = e[14];
      u.wc.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
    }
    const r = far + rr + FAR_STEP;
    o.layers.mask = (u.wc.x - cp.x) ** 2 + (u.wc.z - cp.z) ** 2 < r * r ? 1 : 0;
  }
}
