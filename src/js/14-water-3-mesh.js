/* ---------- 水④：水面の網目と材質 ---------- */
// 残っている航跡の輪（uTr）をすべて囲む円
function trailBound() {
  let x = 0,
    y = 0,
    n = 0,
    r = 0;
  for (const v of waterU.uTr.value) if (v.z <= 14 && v.w > 0) (x += v.x), (y += v.y), n++;
  if (n) for (const v of waterU.uTr.value) if (v.z <= 14 && v.w > 0) r = Math.max(r, Math.hypot(v.x - x / n, v.y - y / n) + v.z * 1.6 + 0.5 + 3 * (1.2 + v.z * 0.35));
  waterU.uTrB.value.set(n ? x / n : 0, n ? y / n : 0, r);
}
// 水面の網目：カメラの近く（±約150）は細かく、波で上下する所（±約500。頂点の計算の att）まではその4倍の大きさ、その外の平らな所は外へ行くほど粗くする。
// 細かい升は粗い升のちょうど4つ割りなので、カメラに付いて網目が動いても（粗い升1つずつ。52-frame-render.js）、波の形は変わらない
// 湖の端まで（描ける距離 camera.far いっぱいまで）張る：途中で終わると、高い所から見たとき、その先の島や対岸が空の色の中に浮いて見える
const WATER_END = camera.far;
function waterGeom() {
  const q = 5000 / QUALITY.waterGrid,
    K1 = Math.round(150 / q),
    K2 = Math.ceil(500 / q) + 1,
    xs = [];
  for (let k = -K1 * 4; k <= K1 * 4; k++) xs.push((k * q) / 4);
  for (let k = K1 + 1; k <= K2; k++) xs.push(k * q), xs.unshift(-k * q);
  for (let x = K2 * q, st = q; x < WATER_END - 1e-6; ) {
    st *= x < 2500 ? 1.4 : 1.8;
    x = WATER_END - (x + st) < st * 0.5 ? WATER_END : x + st;
    xs.push(x);
    xs.unshift(-x);
  }
  const n = xs.length,
    pos = new Float32Array(n * n * 3),
    idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let o = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) (pos[o++] = xs[i]), (pos[o++] = 0), (pos[o++] = xs[j]);
  o = 0;
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = i + n * j,
        b = i + n * (j + 1),
        c = i + 1 + n * (j + 1),
        d = i + 1 + n * j;
      (idx[o++] = a), (idx[o++] = b), (idx[o++] = d), (idx[o++] = b), (idx[o++] = c), (idx[o++] = d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const water = new THREE.Mesh(
  waterGeom(),
  new THREE.ShaderMaterial({
    uniforms: waterU,
    // 岸の際だけ、下の浜を透かす（14-water-2-blend.js の wa_）。transparent にすると描く順が空より後になるので、混ぜ方だけを指定する
    blending: THREE.CustomBlending,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    vertexShader: `${GLSL_SWELL}
varying vec3 vP;
varying vec3 vP0;
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz,q=p;
float att=1.-smoothstep(120.,500.,length(cameraPosition.xz-p.xz));
for(int i=0;i<${NW};i++){float A,f;swell(i,p.xz,A,f);vec2 d=uW[i].xy;float h=uA[i].y/(uW[i].z*3.)*min(1.,A*4.)*cos(f)*att;
q.x+=d.x*h;q.z+=d.y*h;q.y+=A*sin(f)*att;}
vP=q;
vP0=p;
gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`,
    fragmentShader: `${W_FS_HEAD}
void main(){
${W_FS_NORMAL}
${W_FS_COLOR}
${W_FS_REFLECT}
${W_FS_HOUSE}
${W_FS_FOAM}
${W_FS_LIGHT}
${W_FS_MIRROR}
${W_FS_FINISH}
}`,
  }),
);
water.frustumCulled = false;
water.renderOrder = 40; // 陸や建物のあとに描く：それらに隠れる画素では、いちばん重い水の計算をしない（順番の一覧は 16-terrain-2-mesh.js の TERR_ORDER）
scene.add(water);
