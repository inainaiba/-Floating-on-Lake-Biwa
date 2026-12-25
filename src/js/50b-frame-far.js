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
// 光る物・透ける物でない、ふつうの材質（小さくても遠くから見える灯りや窓明かりは、下の決まりの対象にしない）
const plainLook = (m) => (m.isMeshLambertMaterial || m.isMeshStandardMaterial) && !m.transparent && m.blending === THREE.NormalBlending && !(m.emissive && m.emissive.getHex()) && !m.emissiveMap;
// 湖全体に少しずつ散らばる物（橋の部品・標識・杭・漁の道具など。200個より少ないので区画に分けていない → 00-head.js の chunkify）：
// 囲む球が湖全体になるので、1つも画面に入っていなくても毎コマ描かれてしまう。置き場所を1つずつ見て、画面に入っている物
// （水に映る姿も。小さい物は、画面で約1.5点より大きく見える所にあるもの）が無ければ、描く層から外す。
// 4コマで一回りし、画面の少し外まで（指で見回しても間に合うように）と、足もとの近く（影が画面に入る）は描く。
// 位置を動かす物（鳥や舟の部品）は、置き場所の表の版が変わるので見分けて、対象から外す
const SCATTER = (G.scatter = { list: null, k: 0, f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere() });
function scatterView() {
  const cp = camera.position;
  if (!SCATTER.list) {
    SCATTER.list = [];
    scene.traverse((o) => {
      if (!o.isInstancedMesh || o.userData.chunkOf || o.children.length || !o.count || !o.frustumCulled || o.instanceMatrix.usage !== THREE.StaticDrawUsage) return;
      for (let p = o; p; p = p.parent) if (p === house) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (!o.boundingSphere) o.computeBoundingSphere();
      if (!(o.boundingSphere.radius > 600)) return;
      const s = o.geometry.boundingSphere,
        r = (s.radius + s.center.length()) * instScale(o);
      if (r > 0) SCATTER.list.push({ o, r, v: o.instanceMatrix.version, far: [].concat(o.material).every(plainLook) ? (650 * r) ** 2 : 1e12 });
    });
  }
  const { list, f, s } = SCATTER;
  f.setFromProjectionMatrix(SCATTER.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const step = G.tFix == null ? 4 : 1; // 確認用に時計を止めているときは、毎コマすべて見る
  for (let j = SCATTER.k = (SCATTER.k + 1) % step; j < list.length; j += step) {
    const { o, r, v, far } = list[j];
    if (o.instanceMatrix.version !== v) {
      o.layers.mask = 1;
      list.splice(j, 1);
      continue;
    }
    if (!o.visible || !o.count) continue;
    const E = o.instanceMatrix.array,
      e = o.matrixWorld.elements;
    let on = 0;
    for (let i = 0, k = 12; i < o.count && !on; i++, k += 16) {
      const x = e[0] * E[k] + e[4] * E[k + 1] + e[8] * E[k + 2] + e[12],
        y = e[1] * E[k] + e[5] * E[k + 1] + e[9] * E[k + 2] + e[13],
        z = e[2] * E[k] + e[6] * E[k + 1] + e[10] * E[k + 2] + e[14],
        d = (x - cp.x) ** 2 + (z - cp.z) ** 2;
      if (d > far) continue;
      if (d < 4e4) on = 1;
      else {
        s.radius = r + 0.2 * Math.sqrt(d);
        s.center.set(x, 0, z);
        // 高さは、水に映る姿（上下を逆さにした所）まで含める
        s.radius += Math.abs(y);
        if (f.intersectsSphere(s)) on = 1;
      }
    }
    o.layers.mask = on;
  }
}
function updateFar(now) {
  const cp = camera.position;
  scatterView();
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
      };
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.chunkOf || !o.parent || o.children.length || ![].concat(o.material).every(plainLook)) return;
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
