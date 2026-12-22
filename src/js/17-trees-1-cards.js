// 板をこちらへ向ける頂点の計算。tc：木からカメラへの向き（影を描くときは光の向き）
const TREE_VERT = `mat3 im_=mat3(instanceMatrix);vec4 tw=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
float sx_=length(im_[0]),sy_=length(im_[1]),td=length(tc.xz);vec2 th=tc.xz/max(td,1e-4);
float el=clamp(atan(tc.y,td),0.,.9)*.55; // 見下ろすときは、板を少し寝かせる
vRg=vec3(th.y,0.,-th.x);vUp=vec3(-th.x*sin(el),cos(el),-th.y*sin(el));
float az=atan(th.x,th.y)-atan(-im_[0].z,im_[0].x);vA=fract(az/6.2832+1.)*${TREE_VIEWS}.;
float h1=fract(sin(dot(floor(tw.xz*7.),vec2(12.9898,78.233)))*43758.5);vRow=ROW*2.+step(.5,h1);vTu=uv;
vec3 of_=vRg*position.x*sx_+vUp*position.y*sy_;`,
  // 山の森は「木立」：1つの置き場所に、ひとまわり小さい木を何本かまとめて立てる（1本ずつ大きく描くより、森が細かく柔らかく見える。
  // 描く回数は1本のときと同じ）。aQ 木立の中の何本目か・aGr・aGc 地面の傾き（xy）と尾根の丸み（z）。細かい地面・粗い地面のそれぞれ。tw と tc を、その木の場所へずらす
  GROVE_VERT = `vec2 gw_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;float q1=fract(sin(dot(floor(gw_*7.),vec2(12.9898,78.233)))*43758.5),qa=aQ*2.4+q1*6.283,sg_=length(vec3(instanceMatrix[0]));
vec3 gv_=vec3(cos(qa),0.,sin(qa))*sqrt((aQ+.25)/NQ)*min(sg_,1.7)*GR;
vec3 gs_=mix(aGc,aGr,uNear.w*step(max(abs(gw_.x-uNear.x),abs(gw_.y-uNear.y)),uNear.z));gv_.y=dot(gs_.xy,gv_.xz)+gs_.z*dot(gv_.xz,gv_.xz);tc-=gv_;`,
  TREE_VARY = "varying vec2 vTu;varying float vRow;varying float vA;varying vec3 vRg;varying vec3 vUp;",
  // 見る向きに近い2枚を混ぜる。rgb は「抜け」の分だけ薄まっているので割り戻す
  TREE_FRAG = `float i0=floor(vA),kv=smoothstep(.3,.7,vA-i0);vec2 tq=vec2(vTu.x,floor(vRow+.5)+vTu.y)/8.;
if(kv>.5){i0+=1.;kv=1.-kv;}float i1=i0+(vA>i0?1.:-1.);
vec4 ts=texture2D(tTree,vec2(mod(i0,8.)/8.,0.)+tq);
if(kv>.02)ts=mix(ts,texture2D(tTree,vec2(mod(i1+8.,8.)/8.,0.)+tq),kv); // ほぼ正面の木は1枚の読み取りで済ませる
`;
// n：木立の本数（1なら1本の木）
function cardTreeGeom(h, w, n = 1) {
  const g = new THREE.BufferGeometry(),
    q = Array.from({ length: n }, (_, i) => i),
    at = (k, a, d) => g.setAttribute(k, new THREE.Float32BufferAttribute(q.flatMap(() => a), d));
  at("position", [-w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0, -w / 2, h, 0], 3);
  at("uv", [0, 0, 1, 0, 1, 1, 0, 1], 2);
  at("normal", [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3);
  if (n > 1) g.setAttribute("aQ", new THREE.Float32BufferAttribute(q.flatMap((i) => [i, i, i, i]), 1));
  g.setIndex(q.flatMap((i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)));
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
// grove：山の森（木立）だけ。{ n 木立の本数, size 1本の大きさ, r 広がり, far どこまで描くか, keep 残す割合, grow 大きくする割合 }。
// far から先は、木の一部だけを残し、その分ひとまわり大きくして森を保つ
function cardTreeMat(kind, near, far, grove) {
  const K = TREE_KIND[kind],
    m = new THREE.MeshBasicMaterial({ alphaTest: QUALITY.msaa ? 0.06 : 0.4, alphaToCoverage: true, side: THREE.DoubleSide }),
    uAu = { value: 0 }; // 紅葉の月：葉の地の色をなくし、木ごとの色（49-frame-sky-light.js）をそのまま使う
  m.userData.card = 1;
  m.userData.kind = kind;
  m.userData.uAu = uAu;
  // 消える距離を描き方の文に埋めているので、距離ごとに別の描き方として扱わせる
  m.customProgramCacheKey = () => "card|" + kind + "|" + near + "|" + far + "|" + (grove ? Object.values(grove) : "");
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = reedU.uT;
    sh.uniforms.uW = reedU.uW;
    sh.uniforms.uAu = uAu;
    sh.uniforms.uHaze = reedU.uHaze; // 山肌と同じかすみ・谷の霧・雲の影（16-terrain-1-colors.js の TERR_FS_HAZE）を、木にも
    sh.uniforms.uMist = MIST_U;
    Object.assign(sh.uniforms, LITE, TREE_U);
    // 木立の木のうち、岸を越えて水の上に出るもの（高さ .9 より下）は描かない。
    // 遠くでは、木ごとに少しずつ違う距離で低く縮んで、山肌の樹冠の絵につながる（薄めて消すと、幹だけ先に消えて葉が宙に浮いて見えた）
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uT,uMist;uniform vec2 uW,uCS;varying float vHz;" +
          TREE_VARY +
          "\n#define ROW " +
          glf(K.row) +
          (grove ? `\nattribute float aQ;attribute vec3 aGr,aGc;\n#define NQ ${glf(grove.n)}\n#define GR ${glf(grove.r)}` : ""),
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 tc=cameraPosition-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
${grove ? GROVE_VERT + TREE_VERT.replace("vec4(0.,0.,0.,1.);", "vec4(0.,0.,0.,1.);tw.xyz+=gv_;") + `of_*=${glf(grove.size)}*(.8+.45*fract(h1*5.7));vA=fract(vA/${TREE_VIEWS}.+h1)*${TREE_VIEWS}.;vColor*=mix(vec3(.86,.93,.92),vec3(1.13,1.05,.98),fract(h1*9.3));` : TREE_VERT}
float vFd,fd_=mix(${glf(near)},${glf(far * 0.86)},fract(h1*7.31));${
          grove
            ? `
if(fract(h1*3.17)<${glf(grove.keep)}){fd_=mix(${glf(grove.far * 0.7)},${glf(grove.far * 0.86)},fract(h1*7.31));of_*=1.+${glf(grove.grow)}*smoothstep(${glf(near * 0.9)},${glf(far)},td);}
of_.y-=2.2*sy_*${glf(grove.size)}*smoothstep(80.,260.,td);`
            : ""
        }
vFd=(1.-smoothstep(fd_,fd_*1.16,td))${grove ? "*step(.9,tw.y)" : ""};of_*=vFd;if(vFd<=0.)of_=vec3(0.,-60.,0.);
float hh=position.y/10.;of_.xz+=uW*.25*hh*hh*sin(uT*1.1+tw.x*.2+tw.z*.17);${grove ? "of_+=gv_;" : ""}
vec3 transformed=inverse(im_)*of_;
float cs_=smoothstep(.35,.8,.5+.5*sin((tw.x+uCS.x*2.6)*.0045+sin(tw.z*.0031)*2.)*sin((tw.z+uCS.x*1.3)*.0038+sin(tw.x*.0027)*1.7));
vColor*=(1.-cs_*${glf(LOOK.cloudShadowLand)}*uCS.y)*(1.+(1.-cs_)*${glf(LOOK.sunlitBoost)}*uCS.y);
vHz=(1.-exp(-td/${glf(LOOK.hazeDist)}))*(.55+.45*smoothstep(5.,160.,tw.y))*${glf(LOOK.hazeAmount)};vHz=1.-(1.-vHz)*(1.-(1.-smoothstep(8.,90.,tw.y))*smoothstep(40.,350.,td)*(.06+.16*uMist));`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tTree;uniform float uSn,uAu;uniform vec3 uHaze;varying float vHz;" + TREE_VARY + LITE_GLSL)
      .replace(
        "#include <alphatest_fragment>",
        `{${TREE_FRAG}if(ts.a<.1)discard;vec3 tv=ts.rgb/ts.a;
// 葉のすき間を保ちながら縁をなめらかに：遠くで絵がならされるほど、しきい値をゆるめる
vec2 mu_=dFdx(vTu)*${glf(TREE_PX)},mv_=dFdy(vTu)*${glf(TREE_PX)};float ml_=max(0.,.5*log2(max(max(dot(mu_,mu_),dot(mv_,mv_)),1e-4)));
diffuseColor.a=clamp((ts.a*(1.+.12*ml_)-.42)/clamp(fwidth(ts.a),.08,.8)+.5,0.,1.);
vec3 n_=vec3(tv.xy*2.-1.,0.);n_.z=sqrt(max(0.,1.-dot(n_.xy,n_.xy)));vec3 fw_=cross(vRg,vUp),wn_=normalize(vRg*n_.x+vUp*n_.y+fw_*(n_.z+.12));
float lf_=smoothstep(.2,.32,tv.z),sh_=clamp((tv.z-.3)/.7,0.,1.);
vec3 al_=mix(vec3(${K.wood.map(glf)})*(.2+3.4*tv.z),diffuseColor.rgb*mix(vec3(${K.base.map(glf)}),vec3(1.),uAu),lf_);
al_*=mix(1.,mix(.8,1.12,sh_),lf_)*mix(vec3(.96,.98,1.02),vec3(1.06,1.02,.9),sh_); // 奥の葉は青み、外の葉はわずかに黄み
al_=mix(al_,vec3(.8,.83,.87),uSn*smoothstep(.15,.75,wn_.y)*(.35+.65*sh_)); // 雪の日は、枝の上に雪
vec3 vd_=normalize(-fw_);
diffuseColor.rgb=al_*(lite(wn_,.15)*mix(1.,.16+1.06*sh_,lf_)*1.45+uLS*pow(max(dot(vd_,uLD),0.),3.)*.12*lf_*sh_);
diffuseColor.rgb=mix(diffuseColor.rgb,uHaze,vHz*${grove ? ".8" : ".45"});}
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
// 映り込み（refl）では、木立を3本だけにする。波でにじんで見分けられず、描く量だけが増えるので（52-frame-render.js）
G.groveLod = (refl) => {
  for (const I of G.forest || []) if (I.userData.grove) I.geometry.setDrawRange(0, refl ? 18 : Infinity);
};
// tint：木の色にかける倍率 [r, g, b]（1より大きくもできる。竹生島のカワウで白く枯れた木などに使う）
function cardForest(kind, list, hgt, wid, near, far, shadow, tint, grove) {
  list = list.filter(([x, y]) => !inRiver(x, y) && !meishoClear(x, y)); // 川の上と、名所の建物の上（03b-meisho-sites.js）には立てない
  placeLog("木・" + ({ broad: "広葉樹", pine: "松", cedar: "杉", bamboo: "竹" }[kind] || kind), "land", list);
  if (!list.length) return;
  // 区画（00-head.js の CHUNK）ごとに分けて、画面の外の区画を描かないようにする。形と材質は区画どうしで共有
  const geo = cardTreeGeom(hgt, wid, grove?.n),
    mat = cardTreeMat(kind, near, far, grove),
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
    if (grove) {
      // 木立の中の木を斜面に沿って立てるための、地面の傾きと丸み（作品の単位）。尾根では、離れた木ほど低く
      const q = 6,
        d = q / S;
      for (const [name, at] of [["aGr", landY], ["aGc", meshY]]) {
        const gr = new Float32Array(sel.length * 3);
        sel.forEach(([x, y], i) => {
          const h = at(x, y),
            e = at(x + d, y),
            w = at(x - d, y),
            n = at(x, y + d),
            s_ = at(x, y - d);
          gr.set([(e - w) / (2 * q), (n - s_) / (2 * q), Math.min(0, (e + w + n + s_ - 4 * h) / (4 * q * q))], i * 3);
        });
        g2.setAttribute(name, new THREE.InstancedBufferAttribute(gr, 3));
      }
    }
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
    I.userData.far = grove ? grove.far : far; // これより遠い区画は描かない（53-frame.js。木は far までに薄れて消えている）
    I.computeBoundingSphere();
    if (grove) (I.boundingSphere.radius += 30), (I.userData.grove = true); // 木立の広がりの分
    scene.add(I);
    G.chunks.push(I);
    (G.forest = G.forest || []).push(I);
  }
}
