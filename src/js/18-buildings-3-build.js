// カスタマイズ（色・灯り・素材感）。通信で送るのは番号と設定値だけ
const BODY_COLORS = [0xe9e4d8, 0x8c3b2f, 0x2f4a5a, 0x6f7f4e, 0xc9a65a, 0x2a2a2a];
const LIGHT_COLORS = [0xffd9a0, 0xfff4e0, 0xa8d0ff, 0xff9a7a];
const CUST = { b: (+Q.get("b") || 0) % 10, body: 0, light: 0, bright: 0.7, mat: 0 };
const house = noRnd(() => new THREE.Group());
scene.add(house);
noRnd(() => {
  house.lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0 }),
  );
  house.light = new THREE.PointLight(0xffc98a, 0, 70, 1.25);
  // 灯りのにじみ（大きさと濃さは 49-frame-sky-light.js）
  house.halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d"),
          gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, "rgba(255,220,160,.9)");
        gr.addColorStop(1, "rgba(255,200,120,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
      })(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  house.halo.visible = false;
  house.lamp.add(house.halo);
});
let BP = BUILDINGS[0].p;
// 喫水線の濡れた色：水面のすぐ上は濡れて暗く艶があり、水に浸かる所は緑がかって暗い（建物の形によらず、高さで決める）
const wetU = { value: 0 };
function wetPatch(mat) {
  if (!mat || mat.userData.wet || !/Standard|Lambert|Phong/.test(mat.type)) return;
  mat.userData.wet = 1;
  const prev = mat.onBeforeCompile,
    prevKey = mat.customProgramCacheKey.call(mat);
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uWL = wetU;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vWY;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n{vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWY=(modelMatrix*wq).y;}",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vWY;uniform float uWL;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n{float wz=vWY-uWL;float wet=1.-smoothstep(.02,.32,wz);diffuseColor.rgb*=mix(1.,.62,wet);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.95,.85)*.7,smoothstep(.0,-.12,wz));}",
      );
    if (sh.fragmentShader.includes("#include <roughnessmap_fragment>"))
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor*=mix(1.,.45,1.-smoothstep(.02,.32,vWY-uWL));",
      );
  };
  mat.customProgramCacheKey = () => prevKey + "|wet";
}
// 灯りを抱く和紙：夜は灯り（lamp）に近い所ほど明るく、離れるほど深い色に沈む（提灯の濃淡）。glow が灯りの届く広がり
function paperMat(Bd, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xf5f0e4, roughness: 0.95, map: BOAT_TX.washi, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLp = { value: new THREE.Vector3(...Bd.lamp) };
    sh.uniforms.uLs = { value: new THREE.Vector3(...Bd.glow) };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp=position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLp;uniform vec3 uLp,uLs;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n{vec3 q_=(vLp-uLp)/uLs;float f_=exp(-dot(q_,q_)*.85);float k_=max(max(emissive.r,emissive.g),max(emissive.b,1e-4));totalEmissiveRadiance=k_*pow(totalEmissiveRadiance/k_,vec3(2.2-1.35*f_))*(.3+.7*f_)*diffuseColor.rgb*diffuseColor.rgb;}",
      );
  };
  m.customProgramCacheKey = () => "boatPaper";
  m.userData.nk = o.nk || 1.75;
  return m;
}
// 夜に自分で光る材質の明るさは userData.nk（灯りの強さにかける倍率）。細い部材にも、内からの照り返しをわずかに
function boatMats(Bd) {
  const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }),
    nk = (m, k, tone) => ((m.userData.nk = k), tone && (m.userData.tone = new THREE.Color(tone)), m),
    thin = (color, o) => nk(thinMat(S(color, { map: BOAT_TX.grain, ...o })), 0.06, color);
  // 浮き：えらんだ色と肌（0 つや消し・1 漆のつや・2 透ける樹脂）
  const body = S(BODY_COLORS[CUST.body], [{ roughness: 0.9, map: BOAT_TX.grain }, { roughness: 0.32 }, { roughness: 0.16, transparent: true, opacity: 0.55 }][CUST.mat]);
  body.side = THREE.DoubleSide;
  nk(body, 0.035, BODY_COLORS[CUST.body]); // 灯りに照らされた水からの、かすかな照り返し
  const m = {
    body,
    wood: thin(0xd8bd92), // 檜の白木
    woodD: thin(0x9c7a56), // 少し焼けた杉
    bamboo: thin(0xcdb377, { roughness: 0.6 }),
    reed: thin(0xd6bd86, { roughness: 1 }),
    rope: thin(0x8a7048, { roughness: 1 }),
    bundle: nk(S(0xffffff, { map: BOAT_TX.bundle, roughness: 0.95 }), 0.03, 0xcbb27c), // ヨシの束の肌
    roof: nk(S(0x7d6853, { map: BOAT_TX.grain, side: THREE.DoubleSide }), 0.03, 0xa08468), // 杉皮
    paper: paperMat(Bd),
    sheer: paperMat(Bd, { map: null, color: 0xf8f6f0, transparent: true, opacity: 0.6, depthWrite: false, nk: 0.55 }), // 薄い幕
    sudare: nk(S(0xffffff, { map: BOAT_TX.sudare, emissiveMap: BOAT_TX.sudareLit, roughness: 1, side: THREE.DoubleSide }), 0.95), // 簾：茎の隙間から光る
    glow: nk(S(0xf3ecdc, { map: BOAT_TX.washi, roughness: 0.95, side: THREE.DoubleSide }), 0.9), // 小さな行灯・提灯
  };
  glassMats = Object.values(m).filter((x) => x.userData.nk);
  return m;
}
const buildHouse = () => noRnd(makeHouse);
function makeHouse() {
  // 前の建物を外す。形は作り直すので、前の形を手放す（材質と模様は使い回すものがあるので残す）
  while (house.children.length) {
    const o = house.children[0];
    house.remove(o);
    if (o !== house.lamp && o !== house.light) o.traverse((q) => q.geometry && q.geometry.dispose());
  }
  HOUSE_SEASON = [];
  const Bd = BUILDINGS[CUST.b];
  BP = Bd.p;
  const g = Bd.make(boatMats(Bd));
  mergeStatic(g); // 束ねられる形は材質ごとに1つにして、描画の回数を減らす
  {
    const bb = new THREE.Box3().setFromObject(g),
      sz = bb.getSize(new THREE.Vector3());
    // 足もとの、ほの白い水の輪：内と外の縁を消して、水ににじませる（円ごとの濃さを頂点の色に入れる。外径は下の縮尺を決める大きさに入るので変えない）
    const R = Math.max(sz.x, sz.z),
      rg = new THREE.RingGeometry(R * 0.42, R * 0.62, 48, 4).rotateX(-Math.PI / 2),
      n = rg.attributes.position.count,
      al = new Float32Array(n * 4).fill(1);
    for (let i = 0; i < n; i++) al[i * 4 + 3] = [0, 1, 0.9, 0.45, 0][Math.floor(i / 49)];
    rg.setAttribute("color", new THREE.BufferAttribute(al, 4));
    const fo = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.11, depthWrite: false }));
    fo.scale.set(1, 1, sz.z / R);
    fo.position.set((bb.min.x + bb.max.x) / 2, 0.08, (bb.min.z + bb.max.z) / 2);
    g.add(fo);
  }
  const bb2 = new THREE.Box3().setFromObject(g),
    s2 = bb2.getSize(new THREE.Vector3()),
    fp = Math.max(s2.x, s2.z),
    k = Math.min(1, 11 / fp);
  g.scale.setScalar(k);
  house.add(g);
  house.size = fp * k;
  house.remove(g);
  g.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(g);
  house.add(g);
  g.traverse((o) => {
    if (o.isMesh && !o.material.transparent) wetPatch(o.material);
  });
  // 灯りの位置：建物の内側・頂部（光源の玉そのものは見せない）
  const [lx, ly, lz] = Bd.lamp;
  house.lamp.position.set(lx * k, ly * k, lz * k);
  house.lamp.material.visible = false;
  house.light.position.copy(house.lamp.position);
  house.add(house.lamp, house.light);
  house.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.userData.noShadow;
      o.receiveShadow = true;
    }
  });
  house.h = top.max.y;
}
buildHouse();
skipRnd(10136);
// ヨシ帯の範囲（田舟だけが入れる）
const reedMask = new Set();
for (const [x, y] of reedPts)
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) reedMask.add(Math.floor(x / 120) + a + "," + (Math.floor(y / 120) + b));
const inReeds = (x, y) => reedMask.has(Math.floor(x / 120) + "," + Math.floor(y / 120));
