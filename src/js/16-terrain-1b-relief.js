/* ---------- 山ひだの絵と、樹冠の絵 ----------
   ・山ひだ：実際の標高（65m間隔）から作った絵 data/relief.webp（tools/relief.py）。200mの地形との高さの差だけが入っているので、
     開いた後に読み込み、200mの地形と足して「斜面の向き・谷の暗さ」の絵に1度だけ直す（GPU で）。届くまでは、なめらかな山のまま
   ・樹冠：上から見た森のふくらみ（向き・高さ・木ごとの番号）の、くり返せる絵。読み込みのときに作る */
const REL_STEP = 65,
  REL_AMP = 110, // tools/relief.py の STEP・AMP と同じ値
  REL_UNI = {
    tRel: { value: null },
    uRelOn: { value: 0 }, // 山ひだの効き（届いてから、ゆっくり 1 へ）
    uRelM: { value: new THREE.Vector4(DEM.x0 * S - 0.5 * REL_STEP * S, DEM.y0 * S - 0.5 * REL_STEP * S, 1, 1) }, // 絵の左上の角と、1/大きさ（作品の単位）
    tCrown: { value: null },
  };
noRnd(() => {
  const N = 512,
    R = rnd(9191),
    H = new Float32Array(N * N),
    I = new Float32Array(N * N);
  // ふくらみ1つ：中心 cx, cy・半径 r・てっぺん top・裾の高さ low（てっぺんに対する割合）
  const dome = (cx, cy, r, top, low, id) => {
    const ex = 0.82 + R() * 0.36,
      sk = (R() - 0.5) * 0.5,
      w = Math.ceil(r * 1.35);
    for (let y = -w; y <= w; y++)
      for (let x = -w; x <= w; x++) {
        const u = (x * ex + y * sk) / r,
          v = y / ex / r,
          d = u * u + v * v;
        if (d >= 1) continue;
        const h = top * (low + (1 - low) * Math.sqrt(1 - d)),
          k = ((Math.round(cy) + y + N) % N) * N + ((Math.round(cx) + x + N) % N);
        if (h > H[k]) (H[k] = h), (I[k] = id);
      }
  };
  for (let n = 0; n < 820; n++) {
    // 木ひとつ：丸い樹冠1つだと、近くで石積みや鱗に見える。大小の葉のかたまりを寄せて、もこもこした樹冠にする
    const cx = R() * N,
      cy = R() * N,
      q = R(),
      r = 11 + q * q * 20,
      id = R(),
      top = (0.5 + R() * 0.5) * (0.72 + r / 90);
    dome(cx, cy, r * 0.8, top * 0.86, 0.35, id);
    for (let i = 0, m = 7 + Math.floor(r / 3); i < m; i++) {
      const a = i * 2.4 + R(),
        t = Math.sqrt((i + 0.5) / m) * 0.95,
        c = r * (0.24 + R() * 0.16);
      dome(cx + Math.cos(a) * r * t, cy + Math.sin(a) * r * t, c, top * (1.04 - 0.42 * t * t) * (0.9 + R() * 0.15), 0.62, (id + (R() - 0.5) * 0.16 + 1) % 1);
    }
  }
  for (let k = 0; k < N * N; k++) H[k] += (R() - 0.5) * 0.08; // 葉のざらつき
  const A = new Uint8Array(N * N * 4);
  for (let y = 0, k = 0; y < N; y++)
    for (let x = 0; x < N; x++, k++) {
      const nx = (H[y * N + ((x + N - 1) % N)] - H[y * N + ((x + 1) % N)]) * 5,
        nz = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * 5,
        l = 127 / Math.sqrt(nx * nx + nz * nz + 1);
      A[k * 4] = nx * l + 128;
      A[k * 4 + 1] = nz * l + 128;
      A[k * 4 + 2] = Math.min(255, Math.max(0, H[k] * 240));
      A[k * 4 + 3] = I[k] * 255;
    }
  const T = new THREE.DataTexture(A, N, N);
  T.wrapS = T.wrapT = THREE.RepeatWrapping;
  T.magFilter = THREE.LinearFilter;
  T.minFilter = THREE.LinearMipmapLinearFilter;
  T.generateMipmaps = true;
  T.anisotropy = 4;
  T.needsUpdate = true;
  REL_UNI.tCrown.value = T;
});
// 高さの差の絵（1枚の灰色）と200mの地形から、向きと谷の暗さの絵を作る
function bakeRelief(img) {
  const n = img.width,
    m = img.height,
    tR = new THREE.Texture(img),
    tD = new THREE.DataTexture(DEM_D, DEM.w, DEM.h, THREE.RedFormat);
  tR.flipY = false;
  tR.generateMipmaps = false;
  tR.minFilter = THREE.LinearFilter;
  tR.needsUpdate = tD.needsUpdate = true;
  tD.unpackAlignment = 1;
  const rt = new THREE.WebGLRenderTarget(n, m, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }),
    q = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { tR: { value: tR }, tD: { value: tD } },
        depthTest: false,
        depthWrite: false,
        vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `uniform sampler2D tR,tD;
const ivec2 DW=ivec2(${DEM.w - 1},${DEM.h - 1}),RW=ivec2(${n - 1},${m - 1});
float hd(ivec2 p){float v=texelFetch(tD,clamp(p,ivec2(0),DW),0).r;return v*v*${glf(DEM.top)};}
float hr(ivec2 p){float v=clamp((texelFetch(tR,clamp(p,ivec2(0),RW),0).r*255.-128.)/127.,-.995,.995);return .5*log((1.+v)/(1.-v))*${glf(REL_AMP)};}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 u=vec2(p)*${glf(REL_STEP / DEM.step)};ivec2 i=ivec2(floor(u));vec2 f=u-vec2(i),g=1.-f;
// 200mの地形を、なめらかな曲線（3次Bスプライン）でつないだ高さと傾き（tools/relief.py の smooth と同じ）
vec2 w[4]=vec2[4](g*g*g/6.,(3.*f*f*f-6.*f*f+4.)/6.,(-3.*f*f*f+3.*f*f+3.*f+1.)/6.,f*f*f/6.),d[4]=vec2[4](-g*g/2.,(3.*f*f-4.*f)/2.,(-3.*f*f+2.*f+1.)/2.,f*f/2.);
float h=0.;vec2 dh=vec2(0.);
for(int b=0;b<4;b++)for(int a=0;a<4;a++){float z=hd(i+ivec2(a-1,b-1));h+=z*w[a].x*w[b].y;dh+=z*vec2(d[a].x*w[b].y,w[a].x*d[b].y);}
dh/=${glf(DEM.step)};
dh+=vec2(hr(p+ivec2(1,0))-hr(p-ivec2(1,0)),hr(p+ivec2(0,1))-hr(p-ivec2(0,1)))/${glf(REL_STEP * 2)};
vec3 nn=normalize(vec3(-dh.x*${glf(VEX)},1.,-dh.y*${glf(VEX)}));
// 谷の暗さ：まわりより低いほど小さく（細かい沢は差の絵から、大きな谷は約800m先の8か所の平均から）
float r=hr(p),av=0.;for(int k=0;k<8;k++){float a=float(k)*.7854;av+=hd(ivec2(round(u+4.*vec2(cos(a),sin(a)))));}
float cv=clamp(r/45.,-1.,1.)*.5+clamp((h-av/8.)/110.,-1.,1.)*.5;
gl_FragColor=vec4(nn.xz*.5+.5,.5+.5*cv,1.);}`,
      }),
    ),
    sc = new THREE.Scene(),
    old = renderer.getRenderTarget();
  sc.add(q);
  renderer.setRenderTarget(rt);
  renderer.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(old);
  tR.dispose();
  tD.dispose();
  q.geometry.dispose();
  q.material.dispose();
  REL_UNI.tRel.value = rt.texture;
  REL_UNI.uRelM.value.z = 1 / (n * REL_STEP * S);
  REL_UNI.uRelM.value.w = 1 / (m * REL_STEP * S);
}
const RELIEF_LOAD = fetch(new URL("__RELIEF__", document.baseURI))
  .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("relief " + r.status))))
  .then((b) => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))
  .catch((e) => console.warn("山ひだの絵を読み込めませんでした（なめらかな山のまま描きます）", e)); // 絵がなくても作品は動く
RELIEF_LOAD.then((img) => {
  if (!img) return;
  noRnd(() => bakeRelief(img)); // 読み込みの途中に届いても、配置の乱数をずらさない
  if (window.__floating) REL_UNI.uRelOn.value = 1;
});
if (window.__floating) await RELIEF_LOAD; // 確認用（?debug）では、絵が入ってから先へ進む（いつも同じ絵で撮るため）
onFrame(3, (f) => {
  const u = REL_UNI.uRelOn;
  if (REL_UNI.tRel.value && u.value < 1) u.value = Math.min(1, u.value + f.dt / 2.5); // 届いたら、霧が晴れるようにゆっくり現れる
});
