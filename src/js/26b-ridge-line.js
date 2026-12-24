/* ---------- 稜線のふち ----------
   遠い山は、木を描かずに山肌の絵だけで見せる。そのままだと、空（や後ろの山）との境がなめらかな1本の線になって、粘土の山のように見える。
   そこで、いまカメラから見て山の輪郭になっている網目の辺を拾い、その上にだけ、梢のでこぼこを立てる。
   ・輪郭の辺：両どなりの三角形の、片方がこちらを向き、もう片方が向こうを向いている辺（見る場所で変わる。向きは関係ない）
   ・色は山肌と同じ材質（TERR_UNI・terrShader → 16-terrain-2-mesh.js）で塗るので、季節・雪・かすみ・夜もそのまま山と揃う
   ・でこぼこの形は、山肌の樹冠の絵 tCrown の高さを、その場所で切った断面。世界の場所で決まるので、動いても流れない
   カメラが約30m動くたびに、数コマに分けて拾い直す。近くは本物の木（17-trees-1-cards.js）があるので出さない */
const RIDGE = { near: [220, 460], far: 4300, up: 7.5, max: QUAL === "low" ? 3000 : 6000 }; // 出し始める距離・どこまで・いちばん高い梢（作品の単位）・辺の数の上限
G.ridgeLine = noRnd(() => {
  const P = terrGeo.attributes.position.array,
    NR = terrGeo.attributes.normal.array,
    CL = terrGeo.attributes.color.array,
    CV = terrGeo.attributes.aCv.array,
    ox = terr.position.x,
    oz = terr.position.z,
    wx = tdx * S,
    wz = tdy * S,
    LOW = 45 * S * VEX,
    N = RIDGE.max;
  // 木のある高さの重み：低い丘から始まり、山頂の草地や岩場では低く
  const veg = (h) => Math.min(1, Math.max(0, (h / (S * VEX) - 45) / 70)) * (1 - 0.7 * Math.min(1, Math.max(0, (h / (S * VEX) - 850) / 250)));
  // 調べる升：山のある所だけ（行ごとに並べる）
  const rows = [];
  for (let j = 1; j < TH - 2; j++) {
    const y = ty0 + j * tdy;
    if (y < minY - 8000 || y > maxY + 8000) continue;
    const r = [];
    for (let i = 1; i < TW - 2; i++) {
      const x = tx0 + i * tdx,
        v = j * TW + i;
      if (x < minX - 8000 || x > maxX + 8000) continue;
      if (Math.max(P[v * 3 + 1], P[v * 3 + 4], P[(v + TW) * 3 + 1], P[(v + TW) * 3 + 4]) > LOW) r.push(v);
    }
    if (r.length) rows.push(Int32Array.from(r));
  }
  const geo = new THREE.BufferGeometry(),
    A = {};
  for (const [k, n] of [["position", 3], ["normal", 3], ["color", 3], ["aCv", 1], ["aFin", 2]]) {
    A[k] = new Float32Array(N * 4 * n);
    geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 4 * n), n).setUsage(THREE.DynamicDrawUsage));
  }
  // 網目の沈め（aNear・aCell・aSink）は、山肌と同じ値で：カメラのまわりの細かい網目の中では、一緒に沈んで隠れる
  geo.setAttribute("aNear", new THREE.BufferAttribute(new Float32Array(N * 4), 1));
  geo.setAttribute("aCell", new THREE.BufferAttribute(new Float32Array(N * 4).fill(TERR_CELL), 1));
  const ix = new Uint32Array(N * 6);
  for (let k = 0; k < N; k++) ix.set([0, 1, 2, 0, 2, 3].map((q) => q + k * 4), k * 6);
  geo.setIndex(new THREE.BufferAttribute(ix, 1));
  geo.setDrawRange(0, 0);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: !!QUALITY.msaa });
  mat.customProgramCacheKey = () => "ridge";
  mat.onBeforeCompile = (sh) => {
    terrShader(sh);
    sh.uniforms.uRefl = TERR_RF;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aFin;varying vec2 vFin;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFin=aFin;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vFin;" + SOFT_EDGE_GLSL)
      .replace(
        "#include <color_fragment>",
        // 梢の高さ：細かい樹冠と、木のまとまり。vFin.x は辺からの高さ、vFin.y はその場所の木の高さの割合
        `float fa_;{float tp_=(texture2D(tCrown,vXZ*.0125).z*.62+texture2D(tCrown,mat2(.8,.6,-.6,.8)*vXZ*.0039+.31).z*.5)*${glf(RIDGE.up)}*vFin.y-.6;
fa_=clamp((tp_-vFin.x)/max(fwidth(vFin.x),1e-4)+.5,0.,1.);if(fa_<.04)discard;}
#include <color_fragment>`,
      )
      .replace("#include <opaque_fragment>", "diffuseColor.a=" + (QUALITY.msaa ? "edgeDither(fa_)" : "1.") + ";" + SOFT_EDGE_END);
  };
  const m = new THREE.Mesh(geo, mat);
  m.name = "ridge-line";
  m.frustumCulled = false; // まわり全部の輪郭を1つに持つ
  m.userData.keep = true;
  m.userData.noRefl = true;
  scene.add(m);

  let n = 0;
  const put = (a, b, f, ka, kb) => {
    if (n >= N) return;
    for (let q = 0; q < 4; q++) {
      const v = q === 0 || q === 3 ? a : b,
        k = q === 0 || q === 3 ? ka : kb,
        t = q < 2 ? -2 : RIDGE.up,
        o = (n * 4 + q) * 3;
      A.position[o] = P[v * 3] + ox;
      A.position[o + 1] = P[v * 3 + 1] + t;
      A.position[o + 2] = P[v * 3 + 2] + oz;
      for (let c = 0; c < 3; c++) (A.normal[o + c] = NR[v * 3 + c]), (A.color[o + c] = CL[v * 3 + c]);
      A.aCv[n * 4 + q] = CV[v];
      A.aFin[(n * 4 + q) * 2] = t;
      A.aFin[(n * 4 + q) * 2 + 1] = k;
    }
    n++;
  };
  const [n0, n1] = RIDGE.near,
    F2 = RIDGE.far * RIDGE.far;
  function* scan(cx, cy, cz) {
    n = 0;
    const up = new Int8Array(TW), // 上の行の升の、下側の三角形の向き
      upRow = new Int32Array(TW).fill(-1);
    const wt = (v) => {
      const d = Math.hypot(P[v * 3] + ox - cx, P[v * 3 + 2] + oz - cz),
        t = Math.min(1, Math.max(0, (d - n0) / (n1 - n0)));
      return veg(P[v * 3 + 1]) * t * (1 - Math.min(1, Math.max(0, (d - RIDGE.far * 0.75) / (RIDGE.far * 0.25))));
    };
    const edge = (a, b, f) => {
      const ka = wt(a),
        kb = wt(b);
      if (ka > 0.02 || kb > 0.02) put(a, b, f, ka, kb);
    };
    for (let r = 0; r < rows.length; r++) {
      const R = rows[r],
        j = Math.floor(R[0] / TW),
        z0 = P[R[0] * 3 + 2] + oz;
      if (Math.abs(z0 - cz) < RIDGE.far) {
        let lastV = -9,
          left = 0;
        for (let q = 0; q < R.length; q++) {
          const a = R[q],
            i = a - j * TW,
            x0 = P[a * 3] + ox,
            dx = cx - x0,
            dz = cz - z0;
          if (dx * dx + dz * dz > F2) continue;
          const b = a + TW,
            d = a + 1,
            c = b + 1,
            ha = P[a * 3 + 1],
            hb = P[b * 3 + 1],
            hc = P[c * 3 + 1],
            hd = P[d * 3 + 1],
            // 三角形の面から見て、カメラが上にあれば、こちらを向いている
            s0 = cy - ha - ((hd - ha) / wx) * dx - ((hb - ha) / wz) * dz > 0 ? 1 : -1,
            s1 = cy - hc - ((hc - hb) / wx) * (dx - wx) - ((hc - hd) / wz) * (dz - wz) > 0 ? 1 : -1;
          if (s0 !== s1) edge(b, d);
          if (upRow[i] === j - 1 && up[i] !== s0) edge(a, d);
          if (lastV === a - 1 && left !== s0) edge(a, b);
          up[i] = s1;
          upRow[i] = j;
          left = s1;
          lastV = a;
        }
      }
      if (r % 40 === 39) yield;
    }
    for (const k in A) {
      const at = geo.attributes[k];
      at.array.set(A[k].subarray(0, n * 4 * at.itemSize));
      at.clearUpdateRanges();
      at.addUpdateRange(0, n * 4 * at.itemSize);
      at.needsUpdate = true;
    }
    geo.setDrawRange(0, n * 6);
  }
  let job = null,
    at = null;
  onFrame(134, () => {
    if (job && job.next().done) job = null;
    const p = camera.position;
    if (job || (at && Math.hypot(at[0] - p.x, (at[1] - p.y) * 4, at[2] - p.z) < 8)) return;
    const jump = !at || Math.hypot(at[0] - p.x, at[2] - p.z) > 60;
    at = [p.x, p.y, p.z];
    job = scan(...at);
    if (jump) {
      while (!job.next().done);
      job = null;
    }
  });
  return { mesh: m, count: () => n, scan: () => { const t = performance.now(); for (const _ of scan(camera.position.x, camera.position.y, camera.position.z)); return performance.now() - t; } }; // 確認用
});
