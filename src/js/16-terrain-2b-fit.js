/* ---------- 高さ合わせ：地面に置いた物を、そのとき描かれている地面の高さに合わせる ----------
   物は細かい地形の高さ（landY）に置くが、細かい地形を描くのはカメラのまわりだけ（16-terrain-2-mesh.js の G.nearPatch）。
   その外では、地面は粗い網目で描かれるので、そのままだと急な斜面の家・道・灯りが、遠くから見て宙に浮く（または埋まる）。
   そこで、物ごとに「粗い網目の高さ − 置いた高さ」（aGdy）を持たせ、細かい網目の外では、描くときに足す。

   使い方
     fitGround(材質)          … 地面に置く物の材質に付ける。区画の物（InstancedMesh）・点（Points）・地面に沿わせた面（Mesh）のどれでも。
                                aGdy は、読み込みの終わりに fitAll()（53-frame.js）がまとめて入れるので、置く側は何もしなくてよい
     fitShader(材質)          … 自前のシェーダー（ShaderMaterial）の物に。頂点の計算に ${FIT_GLSL} を入れ、高さに fitY(世界の xz) を足しておく
     geo.setAttribute("aGdy") … 自分で入れておけば、その値を使う（家の窓の灯りのように、家と同じ量だけ動かしたいとき）
   低画質では細かい地形を描かないので、landY がはじめから粗い網目の高さを返す（20-villages-layout.js の groundM）。差は0になる */
const FIT_MATS = new Set();
const FIT_GLSL = `uniform vec4 uNear;attribute float aGdy;
float fitY(vec2 p){return aGdy*(1.-uNear.w*step(max(abs(p.x-uNear.x),abs(p.y-uNear.y)),uNear.z));}
`;
// 粗い網目の高さ（実寸m）：描かれる三角形そのものの高さ（1マスを、左下と右上を結ぶ線で2つの三角形に分けて描いている）。
// 4つの角をならした高さ（terrGrid）だと、起伏のある所で三角形の面と最大4ほどずれて、物が浮いた
function meshM(x, y) {
  const i = Math.max(0, Math.min(TW - 1.001, (x - tx0) / tdx)),
    j = Math.max(0, Math.min(TH - 1.001, (y - ty0) / tdy)),
    i0 = Math.floor(i),
    j0 = Math.floor(j),
    u = i - i0,
    v = j - j0,
    k = j0 * TW + i0,
    b = terrHD[k + 1],
    c = terrHD[k + TW];
  if (u + v <= 1) return terrHD[k] + (b - terrHD[k]) * u + (c - terrHD[k]) * v;
  const d = terrHD[k + TW + 1];
  return d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
// 粗い網目の上に置くときの高さ（作品の単位。landY と同じ決まりで 0.6 上）
const meshY = (x, y) => 0.6 + Math.max(0, meshM(x, y)) * S * VEX;
// 細かい網目の外で足す高さ。湖の中と島は、細かい網目と関係なく描かれるので 0
function gdy(x, y) {
  return inLake(x, y) || isleH(x, y) !== null ? 0 : meshY(x, y) - landY(x, y);
}
function fitGround(m) {
  if (FIT_MATS.has(m)) return m;
  FIT_MATS.add(m);
  const base = m.onBeforeCompile,
    key = m.hasOwnProperty("customProgramCacheKey") ? m.customProgramCacheKey() : String(base);
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.uniforms.uNear = NEAR_U;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + FIT_GLSL).replace(
      "#include <project_vertex>",
      `#include <project_vertex>
{
#ifdef USE_INSTANCING
vec4 g_=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
#else
vec4 g_=modelMatrix*vec4(position,1.);
#endif
mvPosition.xyz+=(viewMatrix*vec4(0.,fitY(g_.xz),0.,0.)).xyz;gl_Position=projectionMatrix*mvPosition;}`,
    );
  };
  m.customProgramCacheKey = () => key + "|fit";
  return m;
}
function fitShader(m) {
  FIT_MATS.add(m);
  m.uniforms.uNear = NEAR_U;
  return m;
}
// 読み込みの終わりに1度だけ：印の付いた材質の物に、まとめて aGdy を入れる（区画に分ける前に）。
// 同じ形を別の並びで使い回している物があるので、形は物ごとに分ける（頂点は共有のまま）。乱数の順番は変えない（noRnd）
function fitAll() {
  const M = new THREE.Matrix4(),
    V = new THREE.Vector3(),
    seen = new Set();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.geometry || !FIT_MATS.has(o.material) || (o.geometry.attributes.aGdy && !seen.has(o.geometry))) return; // 自分で入れてある物は、その値を使う
    const src = o.geometry,
      inst = o.isInstancedMesh;
    if (seen.has(src)) {
      const g = noRnd(() => new THREE.BufferGeometry());
      g.index = src.index;
      for (const [k, a] of Object.entries(src.attributes)) if (k !== "aGdy") g.setAttribute(k, a);
      for (const q of src.groups) g.addGroup(q.start, q.count, q.materialIndex);
      o.geometry = g;
    }
    seen.add(src);
    const n = inst ? o.instanceMatrix.count : src.attributes.position.count,
      gd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (inst) o.getMatrixAt(i, M), V.setFromMatrixPosition(M);
      else V.fromBufferAttribute(src.attributes.position, i);
      V.applyMatrix4(o.matrixWorld);
      gd[i] = gdy(V.x / S, V.z / S);
    }
    o.geometry.setAttribute("aGdy", inst ? new THREE.InstancedBufferAttribute(gd, 1) : new THREE.BufferAttribute(gd, 1));
  });
}
