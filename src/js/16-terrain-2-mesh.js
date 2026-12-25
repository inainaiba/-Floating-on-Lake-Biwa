// ---------- 地形の材質と網目：遠い山の粗い網目、カメラのまわりの細かい網目（G.nearPatch）、遠景の等高線
const NEAR_U = { value: new THREE.Vector4(0, 0, 0, 0) }; // 細かい網目の中心 x, z・半分の幅（作品の単位）・使うか
const TERR_RF = { value: 0 }; // 水面の映り込みを描いている間だけ 1（52-frame-render.js）。波でにじんで見分けられない細かい模様（細い沢の筋・樹冠のふくらみ）の計算を省く
const MIST_U = { value: 0 }; // 朝の霧の濃さ（42b-mist.js が毎フレーム決める）。谷にたまる霞に使う
const terrMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// 地形の材質の値：稜線のふち（26b-ridge-line.js）も、同じ値を使う
const TERR_UNI = {
  uHaze: { value: new THREE.Color(0x9fb4c8) },
  uLow: { value: 0 },
  uLT: LITE.uLT, // 薄明の霞（13b-lite.js）
  uAirN: LITE.uAirN,
  uAirF: LITE.uAirF,
  uTopT: skyU.uTop, // 水を張った田に映る空の色
  uHorT: skyU.uHor,
  ...NZ_U,
  ...REL_UNI, // 山ひだと樹冠の絵（16-terrain-1b-relief.js）
  ...KIND_U, // 岸の種類（15b-shore-kinds.js）
  ...LAND_U, // 平地の道と田の絵（23b-land-picture.js）
  uSnow: { value: 0 },
  uSpr: { value: 0 },
  uSea: { value: new THREE.Vector3(0, 0, 0) }, // 山肌の季節のむら：山桜・新緑・薄雪（49-frame-sky-light.js）
  uCT: { value: 0 },
  uCSh: { value: 1 },
  uSunT: { value: new THREE.Vector3(0, 1, 0) },
  uMoonT: { value: new THREE.Vector3(0, 1, 0) },
  uNear: NEAR_U,
  uMist: MIST_U,
  uMoonL: { value: 0 },
  uNt: { value: 0 },
  uRf: TERR_RF, // 映り込みを描いている間は 1（細かい模様を省く）
  uSL: { value: 0 },
  uWin: { value: 0 },
  uAut: { value: 0 },
};
Object.assign(terrMat.userData, { low: TERR_UNI.uLow, haze: TERR_UNI.uHaze, sh: { uniforms: TERR_UNI } });
const terrShader = (sh) => {
  Object.assign(sh.uniforms, TERR_UNI);
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying float vH;varying vec2 vXZ;attribute float aCv;varying float vCv;varying vec3 vWN;attribute float aNear;varying float vNear;uniform vec4 uNear;attribute float aSink;attribute float aCell;")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvH=position.y;vXZ=(modelMatrix*vec4(position,1.)).xz;vCv=aCv;vWN=normal;vNear=aNear;" +
        // 細かい網目の中の粗い地形は、切り抜かずに下へ沈める（切り抜くと、網目の縁の向こうの山を下から覗くことになり、
        // 空が透けて山の切れ端が宙に浮いて見えた）。網目の縁をまたぐ三角形は下り坂の壁になって、細かい地形の下に隠れる
        "if(aNear<.5&&uNear.w>.5){vec2 dn_=abs(vXZ-uNear.xy);if(max(dn_.x,dn_.y)<uNear.z-aCell)transformed.y-=80.;else if(max(dn_.x,dn_.y)<uNear.z)transformed.y-=.6;}transformed.y-=80.*aSink;",
        // 沈めるのは、細かい網目の縁から粗い網目の1マス（aCell）以上内側の点だけ。縁をまたぐ三角形が網目の外まで斜めに沈んで、
        // 陸が割けて見えないように（2026年11月）。縁の近くの粗い点は少しだけ下げて、細かい網目（縁の近くは粗い地形の高さにつなぐ）を上に
    );
  sh.fragmentShader = sh.fragmentShader
    .replace(
      "#include <common>",
      "#include <common>\n" + GLSL_NOISE + LAND_GLSL + "\nuniform sampler2D tKd;uniform vec4 uKd;uniform sampler2D tRel,tCrown;uniform float uRelOn;uniform vec4 uRelM;uniform float uLT;uniform vec3 uTopT,uHorT,uAirN,uAirF;vec3 TN,hzC_;float hzA_,wtr_=0.;uniform float uRf;varying float vH;varying vec2 vXZ;varying float vCv;varying vec3 vWN;varying float vNear;uniform vec4 uNear;uniform float uMist;uniform float uSnow;uniform float uSL;uniform float uSpr;uniform vec3 uSea;uniform float uCT;uniform float uCSh;uniform vec3 uSunT;uniform float uWin;uniform float uAut;uniform vec3 uHaze;uniform float uLow;uniform vec3 uMoonT;uniform float uMoonL;uniform float uNt;",
    )
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
${TERR_FS_SLOPE}${TERR_FS_ROCK}${TERR_FS_SHORE}${TERR_FS_FOREST}${TERR_FS_WINTER}${TERR_FS_SEASON}${TERR_FS_HAZE}`,
    )
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(TN,0.)).xyz);")
    .replace("#include <opaque_fragment>", TERR_FS_LIT + "#include <opaque_fragment>")
    .replace("#include <fog_fragment>", TERR_FS_BOSETSU + "#include <fog_fragment>\n" + TERR_FS_NIGHT);
};
terrMat.onBeforeCompile = terrShader;
terrGeo.setAttribute("aNear", new THREE.BufferAttribute(new Float32Array(terrGeo.attributes.position.count), 1));
// 粗い網目の1マスの大きさ（作品の中の長さ）：カメラのまわりの細かい網目の縁で、どこまで内側を沈めるかに使う
const TERR_CELL = Math.max(tdx, tdy) * S * 1.05;
terrGeo.setAttribute("aCell", new THREE.BufferAttribute(new Float32Array(terrGeo.attributes.position.count).fill(TERR_CELL), 1));
// 地形の網目：湖とそのまわり（湖から約8km）は細かい網目のまま、その外の遠い山は3つおきの粗い網目で描く（三角形がおよそ半分に）。
// 粗い網目は細かい網目の所では下へ沈めて隠し（aSink）、細かい網目の縁の点は、粗い網目の辺の上にそろえて、すき間を作らない
// 描く順：木や家（0）→ 地形（30）→ 水（40）→ 空（50）。計算の重い物ほど後にして、手前の物に隠れる画素の計算を省く
const TERR_ORDER = 30;
// 湖底の網目は描かない（いつも水の下に隠れるのに、重い地形の計算をしていた）。三角形の3点とも、この高さ（作品の単位）より低いもの。
// 水面は、水位の低い月で -0.5、嵐の波の谷でも -2 ほど。水際の深さの絵（16-terrain-5-shore.js）は水面から 4 までの深さを使うので、
// カメラのまわりの細かい網目では、それより深い所だけを省く
const BED_Y = -2.5,
  BED_Y_NEAR = -5;
// 形 geo の点を共有して、三角形 ix だけを持つ形。範囲は、その三角形の点だけから（高さは、細かい網目の下へ沈めた分も含める）
function partGeo(geo, ix) {
  const g = new THREE.BufferGeometry(),
    P = geo.attributes.position,
    bb = new THREE.Box3(),
    v3 = new THREE.Vector3();
  for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a);
  g.setIndex(ix);
  for (const v of ix) bb.expandByPoint(v3.fromBufferAttribute(P, v));
  bb.min.y -= 80;
  g.boundingBox = bb;
  g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
  return g;
}
// 地形の網目を1枚作る（湖底を除く。すべて湖底なら null）。湖底も含む形は userData.bed に残す（水際の深さの絵が使う）
function terrPart(geo, all) {
  const P = geo.attributes.position,
    ix = [];
  for (let k = 0; k < all.length; k += 3) {
    const a = all[k],
      b = all[k + 1],
      c = all[k + 2];
    if (P.getY(a) > BED_Y || P.getY(b) > BED_Y || P.getY(c) > BED_Y) ix.push(a, b, c);
  }
  if (!ix.length) return null;
  const m = new THREE.Mesh(partGeo(geo, ix), terrMat);
  if (ix.length < all.length) m.userData.bed = partGeo(geo, all);
  m.renderOrder = TERR_ORDER;
  m.receiveShadow = true;
  return m;
}
const terr = new THREE.Mesh(terrGeo, terrMat);
terr.receiveShadow = true;
terr.position.set((tx0 + ((TW - 1) * tdx) / 2) * S, 0, (ty0 + ((TH - 1) * tdy) / 2) * S);
{
  const ST = 3,
    MG = 8000,
    al = (v, lo) => (lo ? Math.floor(v / ST) * ST : Math.ceil(v / ST) * ST),
    ci0 = Math.max(0, al(Math.floor((minX - MG - tx0) / tdx), true)),
    ci1 = Math.min(TW - 1, al(Math.ceil((maxX + MG - tx0) / tdx), false)),
    cj0 = Math.max(0, al(Math.floor((minY - MG - ty0) / tdy), true)),
    cj1 = Math.min(TH - 1, al(Math.ceil((maxY + MG - ty0) / tdy), false)),
    pos = terrGeo.attributes.position,
    idxA = terrGeo.index.array,
    qw = TW - 1;
  // 粗い網目（全体を3つおき。最後の行・列は必ず含める）
  const lst = (n) => {
      const a = [];
      for (let i = 0; i < n - 1; i += ST) a.push(i);
      a.push(n - 1);
      return a;
    },
    IX = lst(TW),
    JY = lst(TH),
    nv = IX.length * JY.length,
    og = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "color", "aCv"]) {
    const A = terrGeo.attributes[k],
      n = A.itemSize,
      arr = new Float32Array(nv * n);
    let o = 0;
    for (const j of JY)
      for (const i of IX) {
        const v = j * TW + i;
        for (let c = 0; c < n; c++) arr[o++] = A.array[v * n + c];
      }
    og.setAttribute(k, new THREE.BufferAttribute(arr, n));
  }
  const sink = new Float32Array(nv);
  {
    let o = 0;
    for (const j of JY) for (const i of IX) sink[o++] = i > ci0 + ST - 1 && i < ci1 - ST + 1 && j > cj0 + ST - 1 && j < cj1 - ST + 1 ? 1 : 0;
  }
  og.setAttribute("aSink", new THREE.BufferAttribute(sink, 1));
  og.setAttribute("aNear", new THREE.BufferAttribute(new Float32Array(nv), 1));
  og.setAttribute("aCell", new THREE.BufferAttribute(new Float32Array(nv).fill(TERR_CELL * ST), 1)); // 遠い山の網目は3つおき
  const oi = [],
    W = IX.length;
  for (let b = 0; b < JY.length - 1; b++)
    for (let a = 0; a < W - 1; a++) {
      const p0 = b * W + a,
        p1 = p0 + 1,
        p2 = p0 + W,
        p3 = p2 + 1;
      // 細かい網目の中に入る粗いマスは、三角形ごと省く
      if (IX[a] >= ci0 && IX[a + 1] <= ci1 && JY[b] >= cj0 && JY[b + 1] <= cj1) continue;
      oi.push(p0, p2, p1, p2, p3, p1);
    }
  // 細かい網目の外側の一列を含めて省くと縁にすき間ができるので、細かい網目の縁から1マス内側までの粗いマスは残し、沈めて隠す
  for (let b = 0; b < JY.length - 1; b++)
    for (let a = 0; a < W - 1; a++) {
      if (!(IX[a] >= ci0 && IX[a + 1] <= ci1 && JY[b] >= cj0 && JY[b + 1] <= cj1)) continue;
      if (IX[a] > ci0 && IX[a + 1] < ci1 && JY[b] > cj0 && JY[b + 1] < cj1) continue;
      const p0 = b * W + a,
        p1 = p0 + 1,
        p2 = p0 + W,
        p3 = p2 + 1;
      oi.push(p0, p2, p1, p2, p3, p1);
    }
  og.setIndex(oi);
  og.computeBoundingSphere();
  // 細かい網目：湖のまわりの範囲の三角形だけ
  const sub = [];
  for (let j = cj0; j < cj1; j++) {
    const o = (j * qw + ci0) * 6;
    for (let k = 0; k < (ci1 - ci0) * 6; k++) sub.push(idxA[o + k]);
  }
  // 縁の点：粗い網目の点（3つおき）の間にある点の高さを、両端の点の直線の上にそろえる（T字のすき間をなくす）
  const fix = (i, j, i0, j0, i1, j1, u) => {
    const v = j * TW + i,
      a = j0 * TW + i0,
      b = j1 * TW + i1;
    pos.setY(v, pos.getY(a) * (1 - u) + pos.getY(b) * u);
  };
  for (const j of [cj0, cj1])
    for (let i = ci0; i <= ci1; i++)
      if (i % ST) {
        const i0 = Math.floor(i / ST) * ST,
          i1 = Math.min(TW - 1, i0 + ST);
        fix(i, j, i0, j, i1, j, (i - i0) / (i1 - i0));
      }
  for (const i of [ci0, ci1])
    for (let j = cj0; j <= cj1; j++)
      if (j % ST) {
        const j0 = Math.floor(j / ST) * ST,
          j1 = Math.min(TH - 1, j0 + ST);
        fix(i, j, i, j0, i, j1, (j - j0) / (j1 - j0));
      }
  pos.needsUpdate = true;
  terrGeo.setIndex(sub);
  terrGeo.computeBoundingSphere();
  // 区画に分ける：地形を1枚で描くと、背中側の山も毎コマ（本描画と映り込みの両方で）描くことになる。
  // 頂点はそのまま共有して、三角形だけを区画（実寸で細かい網目は約18km、遠い山は約40km四方）ごとの子に分け、
  // 画面に入っている区画だけを描く（見た目は同じ）。terr 自身は親として残し、何も描かない
  const tiles = (geo, index, size) => {
    const P = geo.attributes.position,
      by = new Map();
    for (let t = 0; t < index.length; t += 3) {
      const v = index[t],
        k = Math.floor(P.getX(v) / (size * S)) * 4096 + Math.floor(P.getZ(v) / (size * S));
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(index[t], index[t + 1], index[t + 2]);
    }
    for (const all of by.values()) {
      const m = terrPart(geo, all);
      if (m) terr.add(m);
    }
  };
  tiles(terrGeo, sub, 18000); // 湖のまわりの細かい網目
  tiles(og, oi, 40000); // 遠い山の粗い網目（位置は terr に合わせる）
  terrGeo.setIndex([]);
  terr.material = new THREE.MeshBasicMaterial({ visible: false }); // 親は描かない（子の区画だけを描く）
}
scene.add(terr);
// カメラのまわりの細かい網目：岸近くの細かい地形（NEAR）を30m間隔で描く。カメラが約240m動いたら作り直す。
// 縁の NEAR_BL マスは粗い地形の高さへなだらかにつなぎ、いちばん外の一周は粗い地形の下へ少し沈めて、すき間が見えないようにする
const NEAR_BL = Math.max(4, Math.ceil(TERR_CELL / (NEAR.step * S)) + 2), // 縁から何マスで、粗い地形の高さへなだらかにつなぐか（粗い網目の1マス分と少し。その下の粗い地形は沈めないので、高さをそろえる）
  // 細かい地形の効き（1：細かい地形の高さ、0：粗い地形の高さ）。p は作品の xz。地面に置く物・木の傾きも、同じ割合でつなぐ（つなぎ方を変えると、縁の近くの物が宙に浮く）
  NEAR_K = `float nearK(vec2 p){vec2 d=abs(p-uNear.xy);float t=clamp((uNear.z-max(d.x,d.y))/${glf(NEAR_BL * NEAR.step * S)},0.,1.);return uNear.w*t*t*(3.-2.*t);}
`;
G.nearPatch = (() => {
  const N = QUALITY.nearPatch;
  if (!N || !nearBlk.size) return null;
  const st = NEAR.step,
    geo = new THREE.PlaneGeometry(N * st * S, N * st * S, N, N).rotateX(-Math.PI / 2),
    pos = geo.attributes.position,
    col = new Float32Array(pos.count * 3),
    cv = new Float32Array(pos.count),
    hh = new Float32Array(pos.count);
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aCv", new THREE.BufferAttribute(cv, 1));
  geo.deleteAttribute("uv");
  geo.setAttribute("aNear", new THREE.BufferAttribute(new Float32Array(pos.count).fill(1), 1));
  geo.setAttribute("aCell", new THREE.BufferAttribute(new Float32Array(pos.count), 1));
  const m = new THREE.Mesh(geo, terrMat),
    full = geo.index.array.slice(); // 湖底も含む、すべての三角形
  m.renderOrder = TERR_ORDER - 1; // この下へ沈めた粗い網目より先に
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  let cx = 1e9,
    cy = 1e9;
  // 作り直しは数コマに分ける（一度にすると約10ms かかり、漂っている最中にコマが引っかかった）。
  //   新しい高さと色は控えの配列に作り、出来上がったコマで一度に入れ替える（それまでは前の網目を描く）
  const pos2 = new Float32Array(pos.count * 3),
    col2 = new Float32Array(pos.count * 3),
    ROWS = Math.ceil((N + 1) / 4); // 1コマで作る行の数（4コマ＋尾根と谷・入れ替えで2コマ）
  function* build(x0, y0) {
    let any = false;
    for (let j0 = 0; j0 <= N; j0 += ROWS) {
      for (let j = j0; j <= Math.min(N, j0 + ROWS - 1); j++)
        for (let i = 0; i <= N; i++) {
          const k = j * (N + 1) + i,
            x = x0 + (i - N / 2) * st,
            y = y0 + (j - N / 2) * st,
            e = Math.min(i, j, N - i, N - j),
            t = Math.min(1, Math.max(0, (e - 1) / NEAR_BL)), // nearK と同じ割合
            hn = nearAt(x, y),
            hf = hn === null ? terrGrid(x, y, terrHD) : hn,
            hc = t < 1 ? meshM(x, y) : 0,
            h = hc + (hf - hc) * t * t * (3 - 2 * t);
          if (hn !== null) any = true;
          hh[k] = h;
          pos2[k * 3] = (i - N / 2) * st * S;
          pos2[k * 3 + 1] = h * S * VEX - (e === 0 ? 1.5 : 0);
          pos2[k * 3 + 2] = (j - N / 2) * st * S;
          const c = terrColor(h);
          col2[k * 3] = c.r;
          col2[k * 3 + 1] = c.g;
          col2[k * 3 + 2] = c.b;
        }
      yield;
    }
    // 尾根と谷（粗い地形と同じ考え方。30m間隔なので、約90m・270m先と比べる）
    const at = (i, j) => Math.max(0, hh[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))]);
    for (let k = 0; k < pos.count; k++) {
      const i = k % (N + 1),
        j = Math.floor(k / (N + 1)),
        h = at(i, j);
      let v = 0;
      if (h > 0) for (const r of [3, 9]) v += (h - (at(i - r, j) + at(i + r, j) + at(i, j - r) + at(i, j + r)) / 4) / (r === 3 ? 5 : 15);
      cv[k] = Math.max(-1, Math.min(1, v));
    }
    yield;
    pos.array.set(pos2);
    col.set(col2);
    pos.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.aCv.needsUpdate = true;
    const ix = geo.index.array;
    ix.set(full);
    geo.computeVertexNormals(); // 向きは、湖底も含めて求める
    let n = 0;
    for (let k = 0; k < full.length; k += 3) {
      const a = full[k],
        b = full[k + 1],
        c = full[k + 2];
      if (Math.max(pos2[a * 3 + 1], pos2[b * 3 + 1], pos2[c * 3 + 1]) > BED_Y_NEAR) (ix[n++] = a), (ix[n++] = b), (ix[n++] = c);
    }
    geo.index.needsUpdate = true;
    geo.setDrawRange(0, n);
    m.position.set(x0 * S, 0, y0 * S);
    m.visible = any;
    NEAR_U.value.set(x0 * S, y0 * S, (N / 2 - 1) * st * S, any ? 1 : 0);
  }
  let job = null;
  return {
    mesh: m,
    blend: NEAR_BL * st * S, // 縁のつなぎの幅（点検用：tools/audit.py）
    at: NEAR_U.value,
    // x, y：カメラの真下（実寸m）。網目の点にそろえ、240m以上ずれたら作り直す。
    //   ふだんは数コマに分けて作る。初めてのときと、遠くへ飛んだとき（約720m以上）は、その場で作り終える
    update(x, y) {
      if (job && job.next().done) job = null;
      const q = st * 8,
        nx = Math.round(x / q) * q,
        ny = Math.round(y / q) * q;
      if (Math.abs(nx - cx) < 240 && Math.abs(ny - cy) < 240) return;
      const jump = Math.abs(nx - cx) > 720 || Math.abs(ny - cy) > 720;
      cx = nx;
      cy = ny;
      job = build(nx, ny);
      if (jump) {
        while (!job.next().done);
        job = null;
      }
    },
  };
})();
const FOREST_TINT = SEASON.forestTint;
const SNOW = SEASON.snowPeak;
