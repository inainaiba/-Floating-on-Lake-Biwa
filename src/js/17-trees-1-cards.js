// 板をこちらへ向ける頂点の計算。tc：木からカメラへの向き（影を描くときは光の向き）
const TREE_VERT = `mat3 im_=mat3(instanceMatrix);vec4 tw=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
float sx_=length(im_[0]),sy_=length(im_[1]),td=length(tc.xz);vec2 th=tc.xz/max(td,1e-4);
float el=clamp(atan(tc.y,td),0.,.9)*.55; // 見下ろすときは、板を少し寝かせる
vRg=vec3(th.y,0.,-th.x);vUp=vec3(-th.x*sin(el),cos(el),-th.y*sin(el));
float az=atan(th.x,th.y)-atan(-im_[0].z,im_[0].x);vA=fract(az/6.2832+1.)*${TREE_VIEWS}.;
float h1=fract(sin(dot(floor(tw.xz*7.),vec2(12.9898,78.233)))*43758.5);vRow=ROW*2.+step(.5,h1);vTu=uv;
vec3 of_=vRg*position.x*sx_+vUp*position.y*sy_;`,
  TREE_VARY = "varying vec2 vTu;varying float vRow;varying float vA;varying vec3 vRg;varying vec3 vUp;",
  // 見る向きに近い2枚を混ぜる。rgb は「抜け」の分だけ薄まっているので割り戻す
  TREE_FRAG = `float i0=floor(vA),kv=smoothstep(.3,.7,vA-i0);vec2 tq=vec2(vTu.x,floor(vRow+.5)+vTu.y)/8.;
if(kv>.5){i0+=1.;kv=1.-kv;}float i1=i0+(vA>i0?1.:-1.);
vec4 ts=texture2D(tTree,vec2(mod(i0,8.)/8.,0.)+tq);
if(kv>.02)ts=mix(ts,texture2D(tTree,vec2(mod(i1+8.,8.)/8.,0.)+tq),kv); // ほぼ正面の木は1枚の読み取りで済ませる
`;
function cardTreeGeom(h, w) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
// 影：光のほうを向けた板で落とす（高画質だけ）
function treeDepthMat(kind) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => "treeDepth|" + kind;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tTree = TREE_U.tTree;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + TREE_VARY + "\n#define ROW " + glf(TREE_KIND[kind].row))
      .replace("#include <begin_vertex>", "vec3 tc=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);" + TREE_VERT + "vec3 transformed=inverse(im_)*of_;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tTree;" + TREE_VARY)
      .replace("#include <map_fragment>", TREE_FRAG + "if(ts.a<.4)discard;");
  };
  return m;
}
function cardTreeMat(kind, near, far) {
  const K = TREE_KIND[kind],
    m = new THREE.MeshBasicMaterial({ alphaTest: QUALITY.msaa ? 0.06 : 0.4, alphaToCoverage: true, side: THREE.DoubleSide }),
    uAu = { value: 0 }; // 紅葉の月：葉の地の色をなくし、木ごとの色（49-frame-sky-light.js）をそのまま使う
  m.userData.card = 1;
  m.userData.kind = kind;
  m.userData.uAu = uAu;
  // 消える距離を描き方の文に埋めているので、距離ごとに別の描き方として扱わせる
  m.customProgramCacheKey = () => "card|" + kind + "|" + near + "|" + far;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = reedU.uT;
    sh.uniforms.uW = reedU.uW;
    sh.uniforms.uAu = uAu;
    Object.assign(sh.uniforms, LITE, TREE_U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uT;uniform vec2 uW;varying float vFd;" + TREE_VARY + "\n#define ROW " + glf(K.row))
      .replace(
        "#include <begin_vertex>",
        `vec3 tc=cameraPosition-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;${TREE_VERT}
// 遠くでは、木ごとに少しずつ違う距離で薄れて、山肌の樹冠の絵につながる
float fd_=mix(${glf(near)},${glf(far * 0.86)},fract(h1*7.31));vFd=1.-smoothstep(fd_,fd_*1.16,td);
of_*=.7+.3*vFd;if(vFd<=0.)of_=vec3(0.,-60.,0.);
float hh=position.y/10.;of_.xz+=uW*.25*hh*hh*sin(uT*1.1+tw.x*.2+tw.z*.17);
vec3 transformed=inverse(im_)*of_;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tTree;uniform float uSn,uAu;varying float vFd;" + TREE_VARY + LITE_GLSL)
      .replace(
        "#include <alphatest_fragment>",
        `{${TREE_FRAG}if(ts.a<.1)discard;vec3 tv=ts.rgb/ts.a;
// 葉のすき間を保ちながら縁をなめらかに：遠くで絵がならされるほど、しきい値をゆるめる
vec2 mu_=dFdx(vTu)*${glf(TREE_PX)},mv_=dFdy(vTu)*${glf(TREE_PX)};float ml_=max(0.,.5*log2(max(max(dot(mu_,mu_),dot(mv_,mv_)),1e-4)));
diffuseColor.a=clamp((ts.a*(1.+.12*ml_)-.42)/clamp(fwidth(ts.a),.08,.8)+.5,0.,1.)*vFd;
vec3 n_=vec3(tv.xy*2.-1.,0.);n_.z=sqrt(max(0.,1.-dot(n_.xy,n_.xy)));vec3 fw_=cross(vRg,vUp),wn_=normalize(vRg*n_.x+vUp*n_.y+fw_*(n_.z+.12));
float lf_=smoothstep(.2,.32,tv.z),sh_=clamp((tv.z-.3)/.7,0.,1.);
vec3 al_=mix(vec3(${K.wood.map(glf)})*(.2+3.4*tv.z),diffuseColor.rgb*mix(vec3(${K.base.map(glf)}),vec3(1.),uAu),lf_);
al_*=mix(1.,mix(.8,1.12,sh_),lf_)*mix(vec3(.96,.98,1.02),vec3(1.06,1.02,.9),sh_); // 奥の葉は青み、外の葉はわずかに黄み
al_=mix(al_,vec3(.8,.83,.87),uSn*smoothstep(.15,.75,wn_.y)*(.35+.65*sh_)); // 雪の日は、枝の上に雪
vec3 vd_=normalize(-fw_);
diffuseColor.rgb=al_*(lite(wn_,.15)*mix(1.,.16+1.06*sh_,lf_)*1.45+uLS*pow(max(dot(vd_,uLD),0.),3.)*.12*lf_*sh_);}
#include <alphatest_fragment>`,
      );
  };
  return fitGround(m); // 粗い地形の所では、描かれる地面の高さに合わせる（16-terrain-2b-fit.js）
}
// 木ごとの色のむら（黄緑寄り〜青緑寄り）。季節の塗り直し（49-frame-sky-light.js）と共通
const treeHue = (c, i) => {
  const hv = ((i * 29) % 11) / 10 - 0.5;
  return c.setRGB(1.02 + hv * 0.2, 1 + hv * 0.04, 0.97 - hv * 0.1).multiplyScalar(0.86 + ((i * 13) % 7) * 0.05);
};
// tint：木の色にかける倍率 [r, g, b]（1より大きくもできる。竹生島のカワウで白く枯れた木などに使う）
function cardForest(kind, list, hgt, wid, near, far, shadow, tint) {
  list = list.filter(([x, y]) => !inRiver(x, y) && !meishoClear(x, y)); // 川の上と、名所の建物の上（03b-meisho-sites.js）には立てない
  placeLog("木・" + ({ broad: "広葉樹", pine: "松", cedar: "杉", bamboo: "竹" }[kind] || kind), "land", list);
  if (!list.length) return;
  // 区画（00-head.js の CHUNK）ごとに分けて、画面の外の区画を描かないようにする。形と材質は区画どうしで共有
  const geo = cardTreeGeom(hgt, wid),
    mat = cardTreeMat(kind, near, far),
    dep = shadow ? treeDepthMat(kind) : null,
    byChunk = new Map();
  for (const p of list) {
    const k = chunkOf(p[0], p[1]);
    if (!byChunk.has(k)) byChunk.set(k, []);
    byChunk.get(k).push(p);
  }
  for (const sel of byChunk.values()) {
    // 形は区画ごとに、頂点の配列を共有して1つずつ持つ（木ごとの高さの差 aGdy を持たせるため → 16-terrain-2b-fit.js）
    const g2 = new THREE.BufferGeometry();
    g2.index = geo.index;
    for (const k in geo.attributes) g2.setAttribute(k, geo.attributes[k]);
    g2.setAttribute("aGdy", new THREE.InstancedBufferAttribute(Float32Array.from(sel, ([x, y]) => gdy(x, y)), 1));
    const I = new THREE.InstancedMesh(g2, mat, sel.length),
      M = new THREE.Matrix4(),
      c = new THREE.Color();
    sel.forEach(([x, y, gy, s, r], i) => {
      M.compose(
        new THREE.Vector3(x * S, gy, y * S),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r * 6.28, 0)),
        new THREE.Vector3(s, s * (0.85 + ((i * 7) % 5) * 0.06), s),
      );
      I.setMatrixAt(i, M);
      I.setColorAt(i, treeHue(c, i));
      if (tint) I.instanceColor.setXYZ(i, c.r * tint[0], c.g * tint[1], c.b * tint[2]);
    });
    if (dep) I.customDepthMaterial = dep;
    I.castShadow = !!shadow;
    I.userData.kind = kind;
    I.userData.tint = tint; // 季節の塗り直し（49-frame-sky-light.js）でも同じ倍率をかける
    I.userData.noChunk = true; // すでに区画ごと
    I.userData.far = far; // これより遠い区画は描かない（53-frame.js。木は far までに薄れて消えている）
    I.computeBoundingSphere();
    lazyMatrix(I); // 森の区画は動かない（00-head.js）
    scene.add(I);
    G.chunks.push(I);
    (G.forest = G.forest || []).push(I);
  }
}
