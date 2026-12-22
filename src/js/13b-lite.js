/* ---------- 共通の光 ----------
   山・家（光を計算する材質）と、木・ヨシ（板に描いた絵）を、同じ日差し・空の明るさ・地面の照り返しで描くための値。
   値は 49-frame-sky-light.js が毎コマ、sun と hemi（13-sky-dome.js）を決めたすぐ後に liteUp で写す。
   板の材質では LITE_GLSL を入れて「絵の色 × lite(向き, 光の回り込み)」とする（向きは作品の座標で） */
const LITE = {
  uLS: { value: new THREE.Color() }, // 日差しの色×強さ
  uLD: { value: new THREE.Vector3(0.5, 0.7, 0.3) }, // 日（夜は月）の向き
  uLH: { value: new THREE.Color() }, // 空の光
  uLG: { value: new THREE.Color() }, // 地面と湖面の照り返し
  uLT: { value: 0 }, // 薄明の霞の明るさ：日が沈む前後、遠い山なみを空の色の霞が浮かべる（16-terrain-1-colors.js の TERR_FS_LIT）
};
const LITE_GLSL =
  "uniform vec3 uLS,uLD,uLH,uLG;\nvec3 lite(vec3 n,float w){return (uLS*clamp((dot(n,uLD)+w)/(1.+w),0.,1.)+mix(uLG,uLH,n.y*.5+.5))*.31831;}\n";
function liteUp() {
  LITE.uLS.value.copy(sun.color).multiplyScalar(sun.intensity);
  LITE.uLH.value.copy(hemi.color).multiplyScalar(hemi.intensity);
  LITE.uLG.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity);
  LITE.uLD.value.copy(sun.position).sub(sun.target.position).normalize();
}
