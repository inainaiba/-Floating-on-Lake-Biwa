// 板をこちらへ向ける頂点の計算。tc：木からカメラへの向き（影を描くときは光の向き）
const TREE_VERT = `mat3 im_=mat3(instanceMatrix);vec4 tw=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
float sx_=length(im_[0]),sy_=length(im_[1]),td=length(tc.xz);vec2 th=tc.xz/max(td,1e-4);
float el=clamp(atan(tc.y,td),0.,.9)*.55; // 見下ろすときは、板を少し寝かせる
vRg=vec3(th.y,0.,-th.x);vUp=vec3(-th.x*sin(el),cos(el),-th.y*sin(el));
float az=atan(th.x,th.y)-atan(-im_[0].z,im_[0].x);vA=fract(az/6.2832+1.)*${TREE_VIEWS}.;
float h1=fract(sin(dot(floor(tw.xz*7.),vec2(12.9898,78.233)))*43758.5);float br_=step(fract(h1*23.17)+.001,uBr);vRow=mix(uRow,5.,br_)*2.+step(.5,h1);vMi=fract(h1*13.7)<.5?1.:-1.;vA=vMi>0.?vA:mod(${TREE_VIEWS}.-vA,${TREE_VIEWS}.);vTu=vec2(.5+(uv.x-.5)*vMi,uv.y); // 半分の木は左右を裏返して、同じ姿が並ばないように

vec3 of_=vRg*position.x*sx_+vUp*position.y*sy_;
of_.xz+=vec2(cos(h1*57.),sin(h1*57.))*position.y*sy_*(abs(uRow-1.)<.5?.04+.17*fract(h1*31.7):.05*fract(h1*31.7));`,
  // 山の森は「木立」：1つの置き場所に、ひとまわり小さい木を何本かまとめて立てる（1本ずつ大きく描くより、森が細かく柔らかく見える。
  // 描く回数は1本のときと同じ）。aQ 木立の中の何本目か・aGr・aGc 東西南北それぞれへの上り坂。細かい地面・粗い地面のそれぞれ。tw と tc を、その木の場所へずらす
  GROVE_VERT = `vec2 gw_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;float q1=fract(sin(dot(floor(gw_*7.),vec2(12.9898,78.233)))*43758.5),qa=aQ*2.4+q1*6.283,sg_=length(vec3(instanceMatrix[0]));
vec3 gv_=vec3(cos(qa),0.,sin(qa))*sqrt(aQ+.25)*min(sg_,1.7)*uTg.w;
vec4 g4_=mix(aGc,aGr,nearK(gw_));gv_.y=dot(g4_,max(vec4(gv_.x,-gv_.x,gv_.z,-gv_.z),0.));vec2 gs_=(g4_.xz-g4_.yw)*.5;tc-=gv_;`,
  TREE_VARY = "varying float vMi;varying vec2 vTu;varying float vRow;varying float vA;varying vec3 vRg;varying vec3 vUp;",
  // 見る向きに近い2枚を混ぜる。rgb は「抜け」の分だけ薄まっているので割り戻す
  TREE_FRAG = `float i0=floor(vA),kv=smoothstep(.3,.7,vA-i0);vec2 tq=vec2(vTu.x/${TREE_VIEWS}.,(floor(vRow+.5)+vTu.y)/${TREE_ROWS}.);
if(kv>.5){i0+=1.;kv=1.-kv;}float i1=i0+(vA>i0?1.:-1.);
vec4 ts=texture2D(tTree,vec2(mod(i0,8.)/8.,0.)+tq);
if(kv>.02)ts=mix(ts,texture2D(tTree,vec2(mod(i1+8.,8.)/8.,0.)+tq),kv); // ほぼ正面の木は1枚の読み取りで済ませる
`;
// 葉を落とした木：近くでは、枝の細い線まで描いた細かい絵（tBare。17-trees-0-bake.js）を読む。遠くでは、小枝は縮めた絵の淡さのまま、
// 向こうが半分透ける煙のような濃さになる
const BARE_FRAG = `if(vRow>9.5){float nr_=uBn*smoothstep(1.2,.2,.5*log2(max(max(dot(mu_,mu_),dot(mv_,mv_)),1e-4))+1.),ta_=ts.a*mix(1.35,1.9,smoothstep(.4,2.,ml_))-.05;
if(nr_>0.){vec2 tb=vec2(vTu.x/${TREE_VIEWS}.,(floor(vRow+.5)-10.+vTu.y)*.5);float b_=texture2D(tBare,vec2(mod(i0,8.)/8.,0.)+tb).r;if(kv>.02)b_=mix(b_,texture2D(tBare,vec2(mod(i1+8.,8.)/8.,0.)+tb).r,kv);ta_=mix(ta_,b_*1.4-.1,nr_);}
diffuseColor.a=clamp(ta_,0.,1.);${QUALITY.msaa ? "diffuseColor.a=edgeDither(diffuseColor.a);" : ""}}`;
// 近くの木：姿絵が引き伸ばされる分だけ、葉の1枚ずつの明暗とすき間（tLeaf）を重ねる。樹冠の縁は、ぼかした姿絵の濃さに葉の絵を足して
// 切り直す（姿絵のままだと、大きな星形の葉を貼り合わせたように見える）。幹には、同じ絵を縦に引き伸ばして樹皮の筋に。
// 見る向きの絵が替わるときは、葉も一緒に入れ替わる
const LEAF_FRAG = `vec2 mu_=dFdx(vTu)*${glf(TREE_PX)},mv_=dFdy(vTu)*${glf(TREE_PX)};float rl_=.5*log2(max(max(dot(mu_,mu_),dot(mv_,mv_)),1e-4)),ml_=max(0.,rl_),nl_=(1.-smoothstep(-1.4,.4,rl_))*step(vRow,9.5),le_=.5;
if(nl_>.01){vec4 tb_=texture2D(tTree,vec2(mod(i0,8.)/8.,0.)+tq,2.);if(kv>.02)tb_=mix(tb_,texture2D(tTree,vec2(mod(i1+8.,8.)/8.,0.)+tq,2.),kv);
if(tb_.a>.05){vec2 lu_=vTu*5.;le_=texture2D(tLeaf,lu_+i0*.37).r;if(kv>.02)le_=mix(le_,texture2D(tLeaf,lu_+i1*.37).r,kv);
float wd_=1.-smoothstep(.2,.32,ts.b/max(ts.a,.01)),k_=nl_*(1.-wd_*step(.3,ts.a))*smoothstep(.2,.34,tb_.b/tb_.a),a_=clamp(.5+(tb_.a-.44)*1.25+(le_-.5)*1.15,0.,1.);
vec3 c_=mix(tb_.rgb/tb_.a,ts.rgb/max(ts.a,.01),smoothstep(.15,.6,ts.a));a_=mix(ts.a,a_,k_);ts=vec4(c_*a_,a_);
le_=mix(.5,mix(le_,texture2D(tLeaf,vTu*vec2(9.,1.2)).r,wd_),nl_);}}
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
function treeDepthMat(row) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => "treeDepth";
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tTree = TREE_U.tTree;
    Object.assign(sh.uniforms, row);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uRow,uBr;" + TREE_VARY)
      .replace("#include <begin_vertex>", "vec3 tc=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);" + TREE_VERT + "vec3 transformed=inverse(im_)*of_;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tTree;" + TREE_VARY)
      .replace("#include <map_fragment>", TREE_FRAG + "if(ts.a<.4)discard;");
  };
  return m;
}
// grove：山の森（木立）だけ。{ n 木立の本数, size 1本の大きさ, r 広がり, far どこまで描くか, keep 残す割合, grow 大きくする割合, at 地面の高さの式（島など、陸でない所） }。
// far から先は、木の一部だけを残し、その分ひとまわり大きくして森を保つ。まばらな所の木（aSp が小さい）は早めに消して、山肌の樹冠の絵に任せる
function cardTreeMat(kind, near, far, grove) {
  const K = TREE_KIND[kind],
    m = new THREE.MeshBasicMaterial({ alphaTest: QUALITY.msaa ? 0.06 : 0.4, alphaToCoverage: true, side: THREE.DoubleSide }),
    uAu = { value: 0 }; // 紅葉の月：葉の地の色をなくし、木ごとの色（49-frame-sky-light.js）をそのまま使う
  m.userData.card = 1;
  m.userData.kind = kind;
  m.userData.uAu = uAu;
  // 種類・色・消える距離は値で渡す。描き方（シェーダー）は「1本の木」と「木立」の2つだけで済む
  const own = {
    ...(m.userData.row = { uRow: { value: K.row }, uBr: { value: 0 } }), // 絵の段・葉を落とした木の割合（影と共通。季節は 49-frame-sky-light.js）
    uEg: { value: new THREE.Vector3(1, 1, 1) }, // 冬も葉のある木の色（材質の色は裸木の灰茶なので、緑へ戻す倍率）
    uWood: { value: new THREE.Vector3(...K.wood) },
    uBase: { value: new THREE.Vector3(...K.base) },
    uTk: { value: grove ? new THREE.Vector4(near, far * 0.86, grove.far * 0.7, grove.far * 0.86) : new THREE.Vector4(near, far * 0.86, 0, 0) },
    uTg: { value: grove ? new THREE.Vector4(grove.keep, grove.grow, grove.size, grove.r / Math.sqrt(grove.n)) : new THREE.Vector4() }, // 残す割合・大きくする割合・1本の大きさ・広がり
  };
  m.userData.uEg = own.uEg;
  m.customProgramCacheKey = () => "card|" + !!grove;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = reedU.uT;
    sh.uniforms.uW = reedU.uW;
    sh.uniforms.uAu = uAu;
    sh.uniforms.uHaze = LITE.uAirT; // 山肌と同じかすみ・谷の霧・雲の影（16-terrain-1-colors.js の TERR_FS_HAZE）を、木にも
    sh.uniforms.uMist = MIST_U;
    Object.assign(sh.uniforms, LITE, TREE_U, own);
    // 木立の木のうち、岸を越えて水の上に出るもの（高さ .9 より下）は描かない。
    // 遠くでは、木ごとに少しずつ違う距離で低く縮んで、山肌の樹冠の絵につながる（薄めて消すと、幹だけ先に消えて葉が宙に浮いて見えた）
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uT,uMist;uniform vec2 uW,uCS;varying float vHz;varying vec3 vLm;" +
          (grove ? "varying float vGs;varying vec3 vGn;varying vec2 vFr;" : "") +
          LITE_GLSL +
          TREE_VARY +
          "uniform float uRow,uBr;uniform vec3 uEg;uniform vec4 uTk,uTg;" +
          (grove ? "attribute float aQ,aSp;attribute vec4 aGr,aGc;" : ""),
      )
      // 板の奥行きは、幹の立つ所の1点にそろえる。並んだ板どうしが斜めに切り合って、葉の中にまっすぐな線が出るのを防ぐ
      .replace("#include <fog_vertex>", "#include <fog_vertex>\n{vec4 cz_=projectionMatrix*(viewMatrix*vec4(tw.xyz+tc*min(1.2/max(length(tc),1e-3),.5),1.)+vec4((viewMatrix*vec4(0.,fitY(gb_),0.,0.)).xyz,0.));if(cz_.w>1.)gl_Position.z=cz_.z/cz_.w*gl_Position.w;}")
      .replace(
        "#include <begin_vertex>",
        `vec2 gb_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;vec3 tc=cameraPosition-(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
${grove ? GROVE_VERT + TREE_VERT.replace("vec4(0.,0.,0.,1.);", "vec4(0.,0.,0.,1.);tw.xyz+=gv_;") + `float sz_=fract(h1*5.7);of_*=uTg.z*(.74+.85*sz_*sz_);vA=fract(vA/${TREE_VIEWS}.+h1)*${TREE_VIEWS}.;vColor*=mix(vec3(.86,.93,.92),vec3(1.13,1.05,.98),fract(h1*9.3));` : TREE_VERT}
float vFd,fd_=mix(uTk.x,uTk.y,fract(h1*7.31));${
          grove
            ? `
if(fract(h1*3.17)<uTg.x){fd_=mix(uTk.z,uTk.w,fract(h1*7.31));of_*=1.+uTg.y*smoothstep(.75,1.,aSp)*smoothstep(uTk.x*.9,uTk.y*1.16,td);}
fd_*=aSp;of_.y-=2.2*sy_*uTg.z*smoothstep(80.,260.,td);`
            : ""
        }
vFd=(1.-smoothstep(fd_,fd_*1.16,td))${grove ? "*step(.9,tw.y)" : ""};of_*=vFd;if(vFd<=0.)of_=vec3(0.,-60.,0.);
float hh=position.y/10.;of_.xz+=uW*.25*hh*hh*sin(uT*1.1+tw.x*.2+tw.z*.17);${grove ? "of_+=gv_;" : ""}
vec3 transformed=inverse(im_)*of_;
float cs_=smoothstep(.35,.8,.5+.5*sin((tw.x+uCS.x*2.6)*.0045+sin(tw.z*.0031)*2.)*sin((tw.z+uCS.x*1.3)*.0038+sin(tw.x*.0027)*1.7));
if(br_<.5)vColor*=uEg;vColor*=(1.-cs_*${glf(LOOK.cloudShadowLand)}*uCS.y)*(1.+(1.-cs_)*${glf(LOOK.sunlitBoost)}*uCS.y);
vLm=lamp(tw.xyz+vec3(0.,of_.y,0.))*.5;
${grove ? `vec2 bk_=-normalize(tc.xz);vGs=.85*smoothstep(60.,200.,td)*smoothstep(.02,.2,dot(g4_,max(vec4(bk_.x,-bk_.x,bk_.y,-bk_.y),0.))+min(tc.y/td,0.));vFr=vec2(smoothstep(200.,900.,td),smoothstep(${glf(LOOK.farDarkFrom)},${glf(LOOK.farDarkTo)},td));vColor*=1.-.2*smoothstep(200.,800.,td);vGn=normalize(vec3(-gs_.x,1.,-gs_.y))*1.6*smoothstep(150.,900.,td);` : ""}vHz=(1.-exp(-td/${glf(LOOK.hazeDist)}))*(.55+.45*smoothstep(5.,160.,tw.y))*${glf(LOOK.hazeAmount)};vHz=1.-(1.-vHz)*(1.-(1.-smoothstep(8.,90.,tw.y))*smoothstep(40.,350.,td)*(.06+.16*uMist));`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + SOFT_EDGE_GLSL + "uniform sampler2D tTree,tBare,tLeaf;uniform float uBn,uSn,uAu;uniform vec3 uHaze,uWood,uBase;varying float vHz;varying vec3 vLm;" + (grove ? "uniform float uLT;uniform vec3 uAirN,uAirF;varying float vGs;varying vec3 vGn;varying vec2 vFr;" : "") + TREE_VARY + LITE_GLSL)
      .replace(
        "#include <alphatest_fragment>",
        `{${TREE_FRAG}${LEAF_FRAG}float lo_=vRow>9.5?.02:.1;if(ts.a<lo_)discard;vec3 tv=ts.rgb/ts.a;
// 近くは葉のすき間を保ちながら縁をなめらかに。絵が縮むほど（木が小さく見えるほど）、しきい値で切らずに、覆っている割合のまま薄める。
// 切り抜くと、遠い木が角ばった板に見える（→ 13c-soft-edge.js）
// 縮んだ絵では、姿絵の隣の段や隣の向きがにじんで、梢の上に小さな点線が出る。升の縁では消す
vec2 eg_=vec2(.5-abs(vTu.x-.5),1.-vTu.y)*${glf(TREE_PX)}/exp2(ml_);ts.a*=clamp(min(eg_.x,eg_.y)-.4,0.,1.);if(ts.a<lo_*.5)discard;
diffuseColor.a=clamp((ts.a*(1.+.12*ml_)-.42)/clamp(fwidth(ts.a),.08,.8)+.5,0.,1.);${
          QUALITY.msaa
            ? `
diffuseColor.a=edgeDither(mix(diffuseColor.a,clamp(ts.a*(1.2+.26*min(ml_,5.))-.05-.03*min(ml_,5.),0.,1.),smoothstep(.2,1.6,ml_)));`
            : ""
        }
${BARE_FRAG}${
          grove
            ? `
// 森の中では、木の裾を後ろの木に溶け込ませる（1本ずつの輪郭が、うろこのように並んで見えないよう）。後ろに斜面が続く所だけ（vGs）：
// 平らな所や尾根では、後ろの空が透けて、葉が宙に浮いて見える
diffuseColor.a*=mix(1.,smoothstep(.2,.62,vTu.y+(ts.g-.5)*.25),vGs);`
            : ""
        }
vec3 n_=vec3(tv.xy*2.-1.,0.);n_.x*=vMi;n_.z=sqrt(max(0.,1.-dot(n_.xy,n_.xy)));vec3 fw_=cross(vRg,vUp),wn_=normalize(vRg*n_.x+vUp*n_.y+fw_*(n_.z+.12));
${grove ? "wn_=normalize(wn_+vGn);" : ""} // 遠いほど、山肌と同じ斜面の向きで光を受ける
float lf_=smoothstep(.2,.32,tv.z),sh_=clamp((tv.z-.3)/.7+(le_-.5)*.8,0.,1.);
vec3 al_=mix(uWood*mix(vec3(.86,1.02,1.1),vec3(1.12,.98,.88),smoothstep(.08,.5,vTu.y))*(.2+3.4*tv.z)*(.55+.9*le_),diffuseColor.rgb*mix(uBase,vec3(1.),uAu),lf_);
al_*=mix(1.,mix(.86,1.1,sh_),lf_)*mix(vec3(.97,.99,1.05),vec3(1.05,1.02,.92),sh_); // 奥の葉は青み、外の葉はわずかに黄み
al_=mix(al_,vec3(.78,.81,.86),uSn*smoothstep(-.35,.7,wn_.y)*(.55+.45*sh_)); // 雪の日は、枝の上に雪
vec3 vd_=normalize(-fw_);
diffuseColor.rgb=al_*(lite(wn_,mix(.15,.4,lf_))*mix(1.,.3+.92*sh_,lf_)*1.42+vLm+uLS*pow(max(dot(vd_,uLD),0.),3.)*.12*lf_*sh_);
${grove ? "vec3 hz_=mix(uHaze,mix(uAirN,uAirF,vFr.y)*(lite(normalize(vGn+vec3(0.,1e-3,0.)),0.)+uLT),vFr.x);diffuseColor.rgb=mix(diffuseColor.rgb,hz_,vHz*mix(.8,1.,vFr.x));" : "diffuseColor.rgb=mix(diffuseColor.rgb,uHaze,vHz*.45);"}} // 遠い木立のかすみは、山肌と同じ式（斜面の向きの光）で
#include <alphatest_fragment>`,
      )
      .replace("#include <opaque_fragment>", QUALITY.msaa ? SOFT_EDGE_END : "#include <opaque_fragment>");
    sh.uniforms.uRefl = TERR_RF;
  };
  return fitGround(m); // 粗い地形の所では、描かれる地面の高さに合わせる（16-terrain-2b-fit.js）
}
// 木ごとの色のむら（黄緑寄り〜青緑寄り）。季節の塗り直し（49-frame-sky-light.js）と共通
const treeHue = (c, i) => {
  const hv = ((i * 29) % 11) / 10 - 0.5;
  return c.setRGB(1.01 + hv * 0.11, 1 + hv * 0.03, 0.97 - hv * 0.07).multiplyScalar(0.92 + ((i * 13) % 7) * 0.028); // 差が大きいと、隣どうしが市松に見える
};
// 映り込み（refl）では、木立を3本だけにする。波でにじんで見分けられず、描く量だけが増えるので（52-frame-render.js）
G.groveLod = (refl) => {
  for (const I of G.forest || []) if (I.userData.grove) I.geometry.setDrawRange(0, refl ? 18 : Infinity);
};
// tint：木の色にかける倍率 [r, g, b]（1より大きくもできる。竹生島のカワウで白く枯れた木などに使う）
// rule：点検（tools/audit.py）の決まり。水に浸かって立つ林は "shallow"
function cardForest(kind, list, hgt, wid, near, far, shadow, tint, grove, rule = "land") {
  list = list.filter(([x, y]) => !inRiver(x, y) && !meishoClear(x, y)); // 川の上と、名所の建物の上（03b-meisho-sites.js）には立てない
  placeLog((rule === "land" ? "木・" : "水辺の林・") + ({ broad: "広葉樹", pine: "松", cedar: "杉", bamboo: "竹", willow: "ヤナギ" }[kind] || kind), rule, list);
  const made = [];
  if (!list.length) return made;
  // 区画（00-head.js の CHUNK）ごとに分けて、画面の外の区画を描かないようにする。形と材質は区画どうしで共有
  const geo = cardTreeGeom(hgt, wid, grove?.n),
    mat = cardTreeMat(kind, near, far, grove),
    dep = shadow ? treeDepthMat(mat.userData.row) : null,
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
      // 木立の中の木を地面に沿って立てるための、東・西・南・北それぞれへの上り坂（作品の単位）。1つの傾きだけで決めると、
      // 斜面から尾根を越えた先の木が、宙に持ち上がる。測る距離は木立の広がりほど
      const q = 9,
        d = q / S;
      for (const [name, at] of [["aGr", grove.at || landY], ["aGc", grove.at || meshY]]) {
        const gr = new Float32Array(sel.length * 4);
        sel.forEach(([x, y], i) => {
          const h = at(x, y);
          gr.set([(at(x + d, y) - h) / q, (at(x - d, y) - h) / q, (at(x, y + d) - h) / q, (at(x, y - d) - h) / q], i * 4);
        });
        g2.setAttribute(name, new THREE.InstancedBufferAttribute(gr, 4));
      }
      g2.setAttribute("aSp", new THREE.InstancedBufferAttribute(Float32Array.from(sel, (p) => p[5] ?? 1), 1));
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
    made.push(I);
  }
  return made;
}
// 桜や柳のように、季節の色を自分で決める木：葉の色を材質の色（葉の地の色をかけない）で渡す。季節の塗り直し（49-frame-sky-light.js）からは外す
// 桜の木の一年（月ごとの色。null は花）：4月は花、5〜9月は葉桜の緑、10〜11月は紅葉、12〜3月は枝（3月はつぼみの赤み）
const SAKURA_YEAR = [0x75685c, 0x75685c, 0x8a7468, null, 0x728a50, 0x607a45, 0x587041, 0x5a7042, 0x69763f, 0x9c7444, 0x8c5c40, 0x75685c];
function sakuraSeason(trees, month) {
  if (trees.month === month) return;
  trees.month = month;
  const c = SAKURA_YEAR[month];
  for (const I of trees) {
    c === null ? I.material.color.setRGB(...SAKURA) : I.material.color.setHex(c);
    I.material.userData.row.uBr.value = Math.ceil(TREE_BARE[month]); // 冬は枝ばかり
    // 紅葉のころは、色づきが木ごとに違う（まだ緑の残る木・黄の木・赤い木）。並木が1色の帯に見えないように
    if (!I.instanceColor) continue;
    const u = I.userData,
      C = I.instanceColor.array,
      E = I.instanceMatrix.array,
      on = month === 9 || month === 10 ? month - 8 : 0;
    if ((u.fall || 0) === on) continue;
    u.fall = on;
    u.hue0 = u.hue0 || C.slice();
    for (let i = 0; i < I.count; i++) {
      const k = Math.sin(E[i * 16 + 12] * 12.9898 + E[i * 16 + 14] * 78.233) * 43758.5453,
        q = k - Math.floor(k),
        red = Math.max(0, q - 0.45) / 0.55, // 赤み
        grn = Math.max(0, 0.4 - q) / 0.4; // 緑の残り
      const m = on ? [1.02 + 0.12 * red - 0.34 * grn, 1.16 - 0.34 * red + (on === 1 ? 0.2 : 0.1) * grn, 0.9 - 0.12 * red + 0.05 * grn] : [1, 1, 1];
      for (let j = 0; j < 3; j++) C[i * 3 + j] = u.hue0[i * 3 + j] * m[j];
    }
    I.instanceColor.needsUpdate = true;
  }
}
function ownColorTrees(made, kind) {
  for (const I of made) {
    I.userData.kind = kind;
    I.material.userData.uAu.value = 1;
  }
  return made;
}
