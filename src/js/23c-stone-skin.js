/* ---------- 岸の石と、コンクリート・板の肌 ----------
   ・stoneGeo・stoneMat：岸の石。1つの形を、置いた場所ごとに頂点の計算でゆがめ、2か所を平らに欠く（同じ形の石が並ばない）。
     水面のそばは濡れて黒い。色は stoneTone（灰・灰茶・青みの灰）
   ・solidSkin：のっぺりした箱の材質に、打ち継ぎ目・雨だれ・むら・水ぎわの濡れと藻を付ける。wood なら、板を1枚ずつ並べた床に。
     目地や板は長い向き（axis。省くと物の x の向き）に並べ、遠くでは細かい模様をならす
   どちらも絵は使わず、雑音（NZ_U）から計算する。fitGround は、この後に付ける */
const stoneGeo = (r) => {
  skipRnd(4); // 形を1つ作ったときと同じだけ、読み込みの間の乱数を進める（あとの部品の配置を変えない）
  return noRnd(() => stoneGeo_(r));
};
const stoneGeo_ = (r) => {
  // 角の少ない玉（42点）。点をまとめて、面の境をなめらかに
  const g0 = new THREE.IcosahedronGeometry(r, 1).attributes.position,
    P = [],
    I = [],
    at = new Map();
  for (let i = 0; i < g0.count; i++) {
    const p = [g0.getX(i), g0.getY(i), g0.getZ(i)],
      k = p.map((v) => Math.round((v / r) * 1e3)).join(",");
    if (!at.has(k)) at.set(k, P.push(...p) / 3 - 1);
    I.push(at.get(k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((v) => v / r), 3));
  g.setIndex(I);
  return g;
};
const STONE_TONES = [
  [0.27, 0.255, 0.23],
  [0.33, 0.315, 0.285],
  [0.215, 0.215, 0.22],
  [0.36, 0.325, 0.27],
  [0.24, 0.215, 0.185],
  [0.3, 0.3, 0.295],
];
// v：0〜1 の乱数
const stoneTone = (c, v) => c.setRGB(...STONE_TONES[Math.floor(v * 997) % 6]).multiplyScalar(1.15 + ((v * 131) % 1) * 0.5);
// near：カメラからこの距離より手前は描かない（目の前の石が、画面を横切る大きな面に見えるため）
function stoneMat(near = 0) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, NZ_U, { uWL: wetU });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vSt;")
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 sr_=fract(sin(vec3(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)),dot(instanceMatrix[3].zx,vec2(39.35,11.13)),dot(instanceMatrix[3].xz,vec2(73.16,52.23))))*4375.5)*6.2832,
sd_=normalize(position),c1_=normalize(sin(sr_)+.01),c2_=normalize(cos(sr_.yzx*1.7)+.01);
float sk_=1.+.17*sin(sd_.x*2.4+sr_.x)*sin(sd_.y*2.1+sr_.y)+.1*sin(sd_.z*4.1+sr_.z+sd_.x*2.);
vec3 objectNormal=sd_;
float q1_=dot(sd_,c1_)*sk_/(.66+.02*sr_.y),q2_=dot(sd_,c2_)*sk_/(.7+.02*sr_.z);
if(q1_>1.){sk_/=q1_;objectNormal=normalize(mix(sd_,c1_,.8));}else if(q2_>1.){sk_/=q2_;objectNormal=normalize(mix(sd_,c2_,.8));}`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed=position*sk_;vec4 st_=modelMatrix*instanceMatrix*vec4(transformed,1.);vSt=vec4(st_.xyz,normalize(mat3(instanceMatrix)*objectNormal).y);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec4 vSt;uniform float uWL;\n${GLSL_NOISE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
${near ? `if(length(vViewPosition)<${glf(near)})discard;` : ""}
{float px_=fwidth(vSt.x)+fwidth(vSt.z),n_=nzN(vSt.xz*2.3+vSt.y*1.9),g_=mix(nzN(vSt.xz*17.+vSt.y*13.),.5,smoothstep(.02,.12,px_));
diffuseColor.rgb*=(.74+.52*n_)*(.86+.28*g_)*(.62+.38*smoothstep(-.7,.45,vSt.w)); // まだらと粒。地面に接する下の側は暗く
float w_=smoothstep(.34,.08,vSt.y-uWL+(n_-.5)*.2);diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.61,.6),w_);} // 波に濡れた所`,
      );
  };
  m.customProgramCacheKey = () => "stone|" + near;
  return m;
}
// 形をつないで1つにする（点と向きだけ）
const uniteGeo = (list) => {
  const P = [],
    N = [];
  for (const g of list) {
    const q = g.index ? g.toNonIndexed() : g;
    P.push(...q.attributes.position.array);
    N.push(...q.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  return g;
};
function solidSkin(m, { joint = 5, axis = null, wood = false } = {}) {
  const J = glf(joint);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, NZ_U, { uWL: wetU });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec4 vSk;").replace(
      "#include <project_vertex>",
      `#include <project_vertex>
{mat4 km_=modelMatrix;
#ifdef USE_INSTANCING
km_=modelMatrix*instanceMatrix;
#endif
vec4 kw_=km_*vec4(transformed,1.);vec2 ka_=${axis ? `vec2(${axis.map(glf)})` : "normalize(km_[0].xz)"};vSk=vec4(dot(kw_.xz,ka_),kw_.y,dot(kw_.xz,vec2(-ka_.y,ka_.x)),normalize(mat3(km_)*objectNormal).y);}`,
    );
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vSk;uniform float uWL;\n${GLSL_NOISE}`).replace(
      "#include <color_fragment>",
      `#include <color_fragment>
{float up_=smoothstep(.6,.9,vSk.w),px_=fwidth(vSk.x)+fwidth(vSk.z)*.5+1e-4;vec2 sp_=mix(vSk.xy,vSk.xz,up_);
float n_=nzF4(sp_*vec2(.5,.8)+7.),jx_=vSk.x/${J},jd_=(.5-abs(fract(jx_)-.5))*${J},ji_=floor(jx_);
${
  wood
    ? `float dt_=1.-smoothstep(${J}*.25,${J}*.8,px_),h_=nzH(vec2(ji_,1.7)),gr_=nzN(vec2(vSk.x*21.,vSk.z*1.7+ji_*5.));
diffuseColor.rgb*=mix(1.,.7+.52*h_,dt_)*(.86+.28*n_)*mix(1.,.86+.28*gr_,dt_)*mix(vec3(1.),mix(vec3(1.07,.98,.88),vec3(.94,1.,1.07),nzH(vec2(ji_,4.1))),dt_); // 板ごとの濃淡と木目
diffuseColor.rgb*=1.-.72*(1.-smoothstep(.012,.03+px_*.6,jd_))*dt_; // 板のすき間`
    : `float dt_=1.-smoothstep(.12,.7,px_);
diffuseColor.rgb*=(.92+.14*nzH(vec2(ji_,3.3)))*(.78+.42*n_)*mix(1.,.9+.2*nzN(sp_*6.1),dt_)*(1.+.08*up_); // 打った区切りごとの濃淡・むら・粒
diffuseColor.rgb*=1.-.5*(1.-smoothstep(.03,.07+px_,jd_))*dt_; // 打ち継ぎ目
diffuseColor.rgb*=1.-.26*(1.-up_)*smoothstep(.48,.8,nzN(vec2(vSk.x*1.7,2.7))*.65+nzN(vec2(vSk.x*5.3,vSk.y*.4))*.35); // 雨だれ`
}
float wl_=vSk.y-uWL+(n_-.5)*.5;diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.45,.4),smoothstep(.62,.2,wl_));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.062,.03),smoothstep(.3,-.1,wl_)*.5*(1.-up_));} // 波に濡れた所と、水ぎわの藻`,
    );
  };
  m.customProgramCacheKey = () => ["skin", J, axis ? axis.map(glf) : "", wood].join("|");
  return m;
}
