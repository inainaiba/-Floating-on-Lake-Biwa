// ヨシ（指定区域の近くの、浅い岸だけに立てる）
// （中心は湖岸の上。内陸に置いていた7か所は、区域の中に岸がなくヨシが立たなかったので、いちばん近い岸へ寄せた。
//   野洲の内陸に置いていた1か所は、寄せると赤野井のえりの並ぶ水面を覆うので除き、隣の小浜で受け持つ）
const REED_SITES = [
  [136.1986, 35.4591, 2500], // 片山（地名は近くの地理院の注記）
  [136.07, 35.345, 2200], // 新旭
  [136.03, 35.405, 1500], // 今津
  [136.045, 35.3, 1500], // 横江浜
  [136.1968, 35.4319, 1500], // 延勝寺
  [136.1945, 35.2499, 1500], // 三津屋
  [136.0662, 35.1531, 1500], // 津田
  [135.971, 35.1211, 1200], // 小浜
  [135.9174, 35.0229, 1500], // 山田
  [135.93, 35.115, 1000], // 堅田
].map(([lo, la, r]) => [...ll(lo, la), r]);
const reedPts = [];
{
  const o = outer,
    STEP = 25 / (5 * S) ** 2; // 岸に沿った株の間隔（実寸m）。縮尺が変わっても作品の中で同じ密さに見えるよう、1/5 のときの25mから広さの比で縮める
  for (const [cx, cy, r] of REED_SITES) {
    const R = rndFor("reeds:" + Math.round(cx) + "," + Math.round(cy)); // 区域ごとの乱数（区域を足し引きしても、ほかの区域は変わらない）
    for (let i = 0; i < o.length - 1; i++) {
      const a = o[i],
        b = o[i + 1];
      if (Math.hypot(a[0] - cx, a[1] - cy) > r + 2000) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      for (let s = 0; s < L; s += STEP) {
        const px = a[0] + ((b[0] - a[0]) * s) / L,
          py = a[1] + ((b[1] - a[1]) * s) / L;
        if (Math.hypot(px - cx, py - cy) > r + 1500) continue;
        // 群落の沖の縁：岸からの幅が、場所ごとにゆるやかに変わる（入り江と張り出し）。沖へ点々と散らすと、上から見て藁束を撒いたように見える
        const wd = 0.62 * vnoise(px / 520, py / 520) + 0.38 * vnoise(px / 170 + 9, py / 170),
          lim = 50 + 250 * Math.min(1, Math.max(0, (wd - 0.22) / 0.56));
        for (let n = 0; n < 3; n++) {
          const q = 20 + lim * R() ** 1.25, // 岸寄りほど密に、沖へまばらに（一様だと、どこも同じ間隔で株が散らばり、綿の玉を撒いたように見えた）
            sg = inLake(px + nx * 60, py + ny * 60) ? 1 : -1,
            x = px + nx * q * sg + (R() - 0.5) * 20,
            y = py + ny * q * sg + (R() - 0.5) * 20;
          if (inLake(x, y) && depth(x, y) < 4 && !reedGap(x, y)) reedPts.push([x, y]);
        }
      }
    }
  }
}
const reedGeo = reedGeom();
const reeds = new THREE.InstancedMesh(reedGeo, reedMat(true), reedPts.length * QUALITY.reedPer);
{
  const m = new THREE.Matrix4();
  // ヨシ原の縁：まわりの株が少ない所（群落の端・沖側）ほど、まとまりを細く、少しだけ低くして、四角い塊の縁を崩す
  //（低くしすぎると、丸い茂みが水に浮いているように見える）
  const cell = (x, y) => Math.floor(x / 60) + "," + Math.floor(y / 60),
    cnt = new Map();
  for (const [x, y] of reedPts) cnt.set(cell(x, y), (cnt.get(cell(x, y)) || 0) + 1);
  const around = (x, y) => {
    let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += cnt.get(cell(x + a * 60, y + b * 60)) || 0;
    return n;
  };
  const ns = reedPts.map(([x, y]) => around(x, y)),
    med = [...ns].sort((a, b) => a - b)[ns.length >> 1] || 1;
  let i = 0;
  G.reedCells = new Map(); // 近くの形の株（43e-reed-near.js）が使う、まとまりの行列（作品の32単位の升ごと。x, z, 横の行列4つ, 高さの倍率）
  reedPts.forEach(([x, y], j) => {
    const R = rnd((Math.imul(Math.round(x * 8), 73856093) ^ Math.imul(Math.round(y * 8), 19349663)) >>> 0); // 株ごとの乱数（1か所を空けても、ほかの株は変わらない）
    const e = Math.min(1, Math.max(0, (ns[j] / med - 0.2) / 0.7));
    for (let k = 0; k < QUALITY.reedPer; k++) {
      const s = (0.88 + R() * 0.3) * (0.85 + 0.3 * vnoise(x / 700, y / 700)) * (0.56 + 0.44 * e); // 背丈をそろえて、群落の帯に
      m.makeRotationY(R() * 3.14).premultiply(new THREE.Matrix4().makeScale(s, (s * (0.92 + R() * 0.16) * (0.74 + 0.26 * e)) / (0.56 + 0.44 * e), s));
      m.setPosition(x * S + (R() - 0.5) * 16, 0, y * S + (R() - 0.5) * 16);
      const q = m.elements,
        ck = Math.floor(q[12] / 32) * 65536 + Math.floor(q[14] / 32);
      if (!G.reedCells.has(ck)) G.reedCells.set(ck, []);
      G.reedCells.get(ck).push([q[12], q[14], q[0], q[8], q[2], q[10], q[5]]);
      reeds.setMatrixAt(i++, m);
    }
  });
  reeds.count = i;
}

// 内湖の水面（陸より少し上の静かな面）とまわりのヨシ
const INNER_Y = 0.63;
G.innerMeshes = []; // 映り込みを描く間は隠す水面
{
  // 内湖と水路の水面を、1つの形に（枚数の分だけ描く回数が増えるため）
  const P = [];
  for (const p of [...innerPolys, ...innerChan]) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * S, -y * S))), 4).toNonIndexed().attributes.position;
    for (let k = 0; k < g.count; k++) P.push(g.getX(k), 0, -g.getY(k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, water.material);
  m.frustumCulled = false;
  m.position.y = INNER_Y;
  m.renderOrder = water.renderOrder;
  scene.add(m);
  G.innerMeshes.push(m);
}
const innerReedPts = [];
{
  innerPolys.forEach((p, pi) => {
    const R = rndFor("innerReeds:" + INNER[pi][0]); // 内湖ごとの乱数
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i],
        b = p[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < L; s += 12) {
        const x = a[0] + ((b[0] - a[0]) * s) / L + (R() - 0.5) * 60,
          y = a[1] + ((b[1] - a[1]) * s) / L + (R() - 0.5) * 60;
        if (!innerChan.some((c) => inPoly(x, y, c))) innerReedPts.push([x, y]);
      }
    }
  });
}
const innerReeds = new THREE.InstancedMesh(reedGeo, reedMat(), innerReedPts.length * 2);
{
  const m = new THREE.Matrix4(),
    R = rnd(5);
  let i = 0;
  for (const [x, y] of innerReedPts)
    for (let k = 0; k < 2; k++) {
      const s = 0.75 + R() * 0.5;
      m.makeRotationY(R() * 3.14).premultiply(new THREE.Matrix4().makeScale(s, s, s));
      m.setPosition(x * S + (R() - 0.5) * 6, INNER_Y, y * S + (R() - 0.5) * 6);
      innerReeds.setMatrixAt(i++, m);
    }
  innerReeds.count = i;
}
scene.add(innerReeds);
// 遠景の線画とヨシ帯の判定にも加える
scene.add(reeds);
// 株の足もと：根もとの茂みと、その下の暗い水。上から見たとき、株と株のすき間に明るい水がのぞいて粒の集まりに見えないよう、
// にじんだ暗がりで群落をひと続きにする。低い目線では薄れる
const REED_BED_COL = { winter: 0x6b5126, autumn: 0x5b4c28, early: 0x3a3f1c, summer: 0x1f3413, spring: 0x33401c, cut: 0x4a3c22, burnt: 0x17130f };
const reedBed = (() => {
  const L = reedPts.filter(([x, y]) => inLake(x, y)),
    m = new THREE.MeshBasicMaterial({ color: REED_BED_COL.summer, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LITE, { uRS: roofSnowU, uCutT: reedU.uCutT });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vBu,vBw;varying float vBa;")
      .replace(
        "#include <project_vertex>",
        `vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);vBu=position.xz;vBw=wp.xz;vec3 tb_=cameraPosition-wp.xyz;float bd_=length(tb_);
vBa=smoothstep(.02,.22,tb_.y/max(length(tb_.xz),1.));vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
vec4 bz_=projectionMatrix*viewMatrix*vec4(wp.xyz+tb_/bd_*min(min(3.,bd_*.3),.3*bd_/max(tb_.y,.1)),1.);gl_Position.z=bz_.z/bz_.w*gl_Position.w; // 小さな波（高さ0.3ほど）に隠れないだけ、奥行きを手前に。ずらしすぎると、見下ろすとき茎の下のほうまで塗りつぶして、横一線に切れて見える`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRS,uCutT;varying vec2 vBu,vBw;varying float vBa;" + REED_RN + LITE_GLSL)
      .replace("#include <map_fragment>", `float br_=length(vBu);if(br_>1.)discard;diffuseColor.a=.5*vBa*pow(1.-br_*br_,1.5);
// 刈り取った所（株の板の keep と同じ式）は、日が届いて明るい：枯れ葉の敷いた淡い色を、薄く
if(uCutT>0.){float kp_=smoothstep(uCutT-.04,uCutT+.04,rn_(vBw*.03)*.65+rn_(vBw*.11)*.35);diffuseColor.rgb=mix(vec3(.3,.25,.165),diffuseColor.rgb,kp_);diffuseColor.a*=mix(.42,1.,kp_);}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.45,.5),uRS*.6)*lite(vec3(0.,1.,0.),.3);`);
  };
  const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, L.length),
    M = new THREE.Matrix4();
  L.forEach(([x, y], i) => I.setMatrixAt(i, M.makeScale(12, 1, 12).setPosition(x * S, 0.15, y * S)));
  I.userData.chunkSize = 1600;
  I.userData.noRefl = true;
  I.renderOrder = 1;
  scene.add(I);
  return I;
})();
reeds.userData.chunkSize = 1600; // ヨシ原の中で、遠い所だけ板を減らせるよう、細かい区画に分ける
// 区画ごとに、板の数を選ぶ（近いほうの端が210より遠ければ4枚。reedMat の lf_ で、残りの板が畳み終わる距離）。映り込み（refl）ではどこも4枚
let reedN0 = 0;
G.reedLod = (refl) => {
  // 近くの株（43e-reed-near.js）は水に映さないので、映り込みでは、近くも板のヨシを残す（足もとに何も映らないと、水の上に置いたように硬く見える）
  if (refl) (reedN0 = reedU.uReedN.value), (reedU.uReedN.value = 0);
  else reedU.uReedN.value = reedN0;
  for (const p of [reeds, innerReeds, ...(G.reedExtra || [])])
    for (const c of p.children.length ? p.children : [p]) {
      if (!c.boundingSphere) c.computeBoundingSphere();
      const w = chunkCenter(c),
        d = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) - c.boundingSphere.radius;
      // 先の4枚（6頂点×4）だけ。映り込みでは、離れれば2枚（波でにじんで見分けられない）。形そのものは替えない（区画ごとに高さ合わせの値 aGdy を持つ）
      c.geometry.setDrawRange(0, refl ? (d > 100 ? 12 : 24) : d > 210 ? 24 : Infinity);
    }
};
