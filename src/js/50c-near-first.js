/* ---------- 近い株から描く ----------
   ヨシや木の板は、岸の近くでは何十枚も重なる。手前から描けば、奥の板は、隠れる画素の計算をしないで済む（中画質で本描画の約1割。絵は変わらない）。
   区画の中の並びを、カメラが動いたぶんだけ、1コマに1区画ずつ並べ替える（1区画は数百〜数千枚。1回 0.5ミリ秒ほど） */
const NEAR_FIRST = { list: null, k: 0, key: new Float64Array(1), tmp: new Float32Array(1), n: 0 };
const NEAR_FIRST_R = 600; // これより遠い区画は、板が小さく重なりも浅いので、並べ替えない
// 区画 c の板を、カメラ（世界の x, z）から近い順に。1つずつの値を持つ表は、すべて同じ順に並べ替える
function sortNear(c, x, z) {
  const n = c.count,
    m = c.instanceMatrix.array,
    e = c.matrixWorld.elements,
    F = NEAR_FIRST;
  if (F.key.length < n) (F.key = new Float64Array(n)), (F.tmp = new Float32Array(n * 16));
  const K = F.key.subarray(0, n);
  // 距離と番号を1つの数にまとめて、数の並べ替えにする（番号は下の5桁）
  for (let i = 0; i < n; i++) K[i] = Math.floor(((m[i * 16 + 12] + e[12] - x) ** 2 + (m[i * 16 + 14] + e[14] - z) ** 2) * 4) * 1e5 + i;
  K.sort();
  const put = (a) => {
    const w = a.itemSize,
      A = a.array,
      T = F.tmp;
    T.set(A.subarray(0, n * w));
    for (let j = 0, o = 0; j < n; j++) for (let q = 0, s = (K[j] % 1e5) * w; q < w; q++) A[o++] = T[s++];
    a.needsUpdate = true;
  };
  put(c.instanceMatrix);
  if (c.instanceColor) put(c.instanceColor);
  for (const k in c.geometry.attributes) if (c.geometry.attributes[k].isInstancedBufferAttribute) put(c.geometry.attributes[k]);
}
function updateNearFirst() {
  const F = NEAR_FIRST,
    p = camera.position;
  if (!F.list || F.n !== G.chunks.length) {
    F.n = G.chunks.length;
    F.list = G.chunks.filter((c) => c.isInstancedMesh && c.count > 60 && c.count < 1e5 && (c.material.alphaToCoverage || c.material.alphaTest > 0)).map((c) => ({ c, x: 1e9, z: 1e9 }));
  }
  // 1コマに少しずつ見回り、並びが古くなった区画を1つだけ直す（遠い区画ほど、カメラが動いても順は変わりにくい）
  for (let t = Math.min(24, F.list.length); t > 0; t--) {
    const q = F.list[(F.k = (F.k + 1) % F.list.length)],
      { c } = q;
    if (!c.visible || !c.parent.visible) continue;
    const w = chunkCenter(c),
      d = Math.max(0, Math.hypot(w.x - p.x, w.z - p.z) - c.boundingSphere.radius);
    if (d > NEAR_FIRST_R || Math.hypot(p.x - q.x, p.z - q.z) < 5 + d * 0.2) continue;
    sortNear(c, p.x, p.z);
    (q.x = p.x), (q.z = p.z);
    return;
  }
}
