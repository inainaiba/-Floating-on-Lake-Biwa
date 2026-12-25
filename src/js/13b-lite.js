/* ---------- 共通の光 ----------
   山・家（光を計算する材質）と、木・ヨシ（板に描いた絵）を、同じ日差し・空の明るさ・地面の照り返しで描くための値。
   値は 49-frame-sky-light.js が毎コマ、sun と hemi（13-sky-2-dome.js）を決めたすぐ後に liteUp で写す。
   板の材質では LITE_GLSL を入れて「絵の色 × lite(向き, 光の回り込み)」とする（向きは作品の座標で）。
   lamp(位置) は、夜の建物の灯りが届く分 */
const LITE = {
  uLS: { value: new THREE.Color() }, // 日差しの色×強さ
  uLD: { value: new THREE.Vector3(0.5, 0.7, 0.3) }, // 日（夜は月）の向き
  uLH: { value: new THREE.Color() }, // 空の光
  uLG: { value: new THREE.Color() }, // 地面と湖面の照り返し
  uLT: { value: 0 }, // 薄明の霞の明るさ：日が沈む前後、遠い山なみを空の色の霞が浮かべる（16-terrain-1-colors.js の TERR_FS_LIT）
  uLP: { value: new THREE.Vector4() }, // 夜、自分の乗る建物の灯りの位置と強さ。近くのヨシ・木・岸をほのかに照らす
  uLPc: { value: new THREE.Color() },
  uAirN: { value: new THREE.Color(0x9fb4c8) }, // かすみの色：近く・遠く（airUp が毎コマ決める。山・木・内陸の家で同じ）
  uAirF: { value: new THREE.Color(0x9fb4c8) },
  uAirT: { value: new THREE.Color(0x9fb4c8) }, // 木の板のかすみ：uAirN に、その時の明るさを掛けた色（夜は山と同じく、空の明るさのまま）
};
// 晴れた昼、遠い山は白くなる前に青く見える（空気が青い光を散らすため）。地平の空が青く明るい日ほど強い
const airUp = (hor, haze) => {
  const k = Math.min(1, Math.max(0, (hor.b - hor.r - 0.12) / 0.08)),
    set = (u, base, blue) => u.value.setRGB(...["r", "g", "b"].map((c, i) => haze[c] * (base[i] + (blue[i] - base[i]) * k)));
  set(LITE.uAirN, [1.05, 1.05, 1.05], LOOK.airNear);
  set(LITE.uAirF, [0.5, 0.56, 0.68], LOOK.airFar);
  const nt = Math.min(1, Math.max(0, (0.02 - G.sunY) / 0.12)),
    N = LITE.uAirN.value,
    lit = (c) => N[c] * (nt + ((1 - nt) * (LITE.uLS.value[c] * Math.max(0, LITE.uLD.value.y) + LITE.uLH.value[c])) / Math.PI);
  LITE.uAirT.value.setRGB(lit("r"), lit("g"), lit("b"));
};
// 霧（three.js の fog）も同じ考えで：濃くなる途中は青く、いちばん遠くで地平の空の色に溶ける
const FOG_AIR = `vec3 fogAir(vec3 c,float f){return c*mix(vec3(1.),vec3(${LOOK.fogBlue.map(glf)}),smoothstep(.12,.2,c.b-c.r)*(1.-smoothstep(.5,1.,f)));}
`;
// 霧の日：水面の近くと、離れた所ほど霧が濃い（岸の裾が白く沈み、山の頭がのぞく）。濃さは fogNear の小数の所で受け取る（0.5 で1。49-frame-sky-light.js）
// 近い山腹にも、むらのある薄い霧をかける（足した距離の分だけ白む。目の前の建物は、これまでどおり澄んで見える）
const FOG_LOW = `float fogLow(float d,vec3 p,float n){float k=fract(n)*2.;if(k<.01)return d;
float w=sin(p.x*.021+sin(p.z*.017)*1.6+p.y*.05)*sin(p.z*.019+p.x*.008-p.y*.034);
return d*(1.+k*1.8*smoothstep(50.,260.,d)*exp(-max(p.y,0.)/15.))+k*${glf(LOOK.fogNear)}*(1.+.45*w)*smoothstep(25.,170.,d)*(1.-.7*smoothstep(250.,700.,d));}
`;
// three.js のシェーダーの部品を書き換える。組み立てで空白が詰められる（tools/glslmin.py）ので、空白の違いは問わない。
// 見つからないときは止める（黙って効かないままになるのを防ぐ。ほかの書き換えも tools/audit.py が調べる）
function patchChunk(name, from, to) {
  const re = new RegExp([...from.replace(/\s+/g, "")].map((c) => c.replace(/[^\w]/, "\\$&")).join("\\s*")),
    src = THREE.ShaderChunk[name];
  if (!re.test(src)) throw new Error("シェーダーの書き換え先が見つからない：" + name + " " + from);
  THREE.ShaderChunk[name] = src.replace(re, () => to);
}
patchChunk("fog_pars_vertex", "#endif", "uniform float fogNear;\n" + FOG_LOW + "#endif");
patchChunk("fog_vertex", "#endif", "vFogDepth=fogLow(vFogDepth,cameraPosition+mvPosition.xyz*mat3(viewMatrix),fogNear);\n#endif");
patchChunk("fog_pars_fragment", "#endif", "#endif\n" + FOG_AIR);
patchChunk("fog_fragment", "fogColor, fogFactor", "fogAir(fogColor,fogFactor),fogFactor");
// 点光源（建物・舟・鳥居の灯り、花火）は、昼や遠くでは計算を飛ばす。数を変えると描き方を作り直すことになるので、数はいつも同じ
patchChunk(
  "lights_fragment_begin",
  "getPointLightInfo( pointLight, geometryPosition, directLight );",
  `directLight.direction=pointLight.position-geometryPosition;
if(pointLight.color.r>0.&&(pointLight.distance<=0.||dot(directLight.direction,directLight.direction)<pointLight.distance*pointLight.distance)){
getPointLightInfo(pointLight,geometryPosition,directLight);`,
);
patchChunk("lights_fragment_begin", "material, reflectedLight );", "material,reflectedLight);\n}"); // 初めに出てくるのが点光源
const LITE_GLSL =
  "uniform vec3 uLS,uLD,uLH,uLG;\nvec3 lite(vec3 n,float w){return (uLS*clamp((dot(n,uLD)+w)/(1.+w),0.,1.)+mix(uLG,uLH,n.y*.5+.5))*.31831;}\n" +
  "uniform vec4 uLP;uniform vec3 uLPc;vec3 lamp(vec3 p){vec3 d=p-uLP.xyz;float q=dot(d,d);return uLPc*(uLP.w*exp(-q/3000.)/(1.+q/320.));}\n";
function liteUp() {
  LITE.uLS.value.copy(sun.color).multiplyScalar(sun.intensity);
  LITE.uLH.value.copy(hemi.color).multiplyScalar(hemi.intensity);
  LITE.uLG.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity);
  LITE.uLD.value.copy(sun.position).sub(sun.target.position).normalize();
}
