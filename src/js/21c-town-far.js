/* ---------- 遠くの家の簡略形 ----------
   カメラから TOWN_SW（21-villages-walls-roofs.js）より遠い家を、壁の箱と切妻の屋根だけの1つの形で描く。
   近い形の部品（壁・屋根・腰屋根・妻壁・軒・棟、物置と工場の壁と屋根）は境目より先を描かないので、
   遠くの町の区画は、部品の数だけ描いていたのが1回で済む。色は近い形と同じ（壁の窓の模様の分だけ、壁を少し暗く）。
   鉄筋の建物は夜に窓が灯るので、簡略にせず近い形のまま描く。
   ここで作る物は本当の乱数で（noRnd。読み込みの間の乱数をずらさない → 21-villages-walls-roofs.js） ---------- */
noRnd(() => {
  const list = houses.filter((h) => h.fc);
  // 形：壁の4面（高さ 0〜1）・妻の三角（屋根の高さに合わせて伸びる）・屋根の2面（棟は横 x の向き。軒を少し出す）
  const P = [],
    T = [],
    face = (top, ...vs) => {
      const tri = vs.length === 3 ? vs : [vs[0], vs[1], vs[2], vs[0], vs[2], vs[3]];
      for (const v of tri) P.push(...v), T.push(top);
    };
  face(0, [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]);
  face(0, [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]);
  face(0, [0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5]);
  face(0, [-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5]);
  face(0, [0.5, 1, 0.5], [0.5, 1, -0.5], [0.5, 2, 0]);
  face(0, [-0.5, 1, -0.5], [-0.5, 1, 0.5], [-0.5, 2, 0]);
  face(1, [-0.52, 1, 0.54], [0.52, 1, 0.54], [0.52, 2, 0], [-0.52, 2, 0]);
  face(1, [0.52, 1, -0.54], [-0.52, 1, -0.54], [-0.52, 2, 0], [0.52, 2, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("aTop", new THREE.Float32BufferAttribute(T, 1));
  geo.computeVertexNormals();
  const aWc = new Float32Array(list.length * 3),
    aR = new Float32Array(list.length);
  const mat = townCut(new THREE.MeshLambertMaterial({ color: 0xffffff }), true),
    base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.uniforms.uRS = roofSnowU;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aWc;attribute float aR,aTop;uniform float uRS;")
      // 屋根の面の向き：屋根の高さ（aR）で傾きが変わるので、ここで決め直す
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nif(aTop>.5)objectNormal=normalize(vec3(0.,.54,aR*sign(position.z)));")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nif(position.y>1.001)transformed.y=1.+(position.y-1.)*aR;")
      // 屋根は屋根の色（雪の季節は白く）、壁と妻は壁の色
      .replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb=aTop>.5?mix(instanceColor,vec3(.93,.95,.97),uRS*.85):aWc;");
  };
  mat.customProgramCacheKey = () => "townFar";
  const I = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)),
    M = new THREE.Matrix4(),
    Qq = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    c = new THREE.Color();
  list.forEach((h, i) => {
    Qq.setFromEuler(E.set(0, -h.rot, 0));
    M.compose(V.set(h.x * S, 0.6 + h.ground * S * VEX, h.y * S), Qq, Sc.set(h.w, h.h, h.d));
    I.setMatrixAt(i, M);
    I.setColorAt(i, c.setHex(h.fc[1]));
    c.setHex(h.fc[0]).multiplyScalar(0.86); // 近い形の壁の窓・板目の分だけ暗く
    aWc[i * 3] = c.r;
    aWc[i * 3 + 1] = c.g;
    aWc[i * 3 + 2] = c.b;
    aR[i] = h.fc[2] / h.h;
  });
  geo.setAttribute("aWc", new THREE.InstancedBufferAttribute(aWc, 3));
  geo.setAttribute("aR", new THREE.InstancedBufferAttribute(aR, 1));
  I.count = list.length;
  I.userData.townFar = true;
  scene.add(I);
});
// 家の高さの補い（21-villages-walls-roofs.js の townCut）：家ごとに、細かい地形の所なら粗い地形の高さまでの差を持たせる。
// 同じ形を別の並びの家で使い回している物があるので、形は物ごとに分けて（頂点は共有のまま）属性を足す
{
  const M = new THREE.Matrix4(),
    V = new THREE.Vector3(),
    seen = new Set();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !TOWN_MATS.has(o.material)) return;
    if (seen.has(o.geometry)) {
      const g = new THREE.BufferGeometry();
      g.index = o.geometry.index;
      for (const [k, a] of Object.entries(o.geometry.attributes)) g.setAttribute(k, a);
      for (const q of o.geometry.groups) g.addGroup(q.start, q.count, q.materialIndex);
      o.geometry = g;
    }
    seen.add(o.geometry);
    const gd = new Float32Array(o.instanceMatrix.count);
    for (let i = 0; i < gd.length; i++) {
      o.getMatrixAt(i, M);
      V.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld);
      const x = V.x / S,
        y = V.z / S;
      if (nearAt(x, y) !== null) gd[i] = 0.6 + Math.max(0, terrGrid(x, y, terrHD)) * S * VEX - landY(x, y);
    }
    o.geometry.setAttribute("aGdy", new THREE.InstancedBufferAttribute(gd, 1));
  });
}
