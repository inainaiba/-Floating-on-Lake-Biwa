// カスタマイズ（色・灯り・素材感）。通信で送るのは番号と設定値だけ
const BODY_COLORS = [0xe9e4d8, 0x8c3b2f, 0x2f4a5a, 0x6f7f4e, 0xc9a65a, 0x2a2a2a];
const LIGHT_COLORS = [0xffd9a0, 0xfff4e0, 0xa8d0ff, 0xff9a7a];
const CUST = { b: (+Q.get("b") || 0) % 10, body: 0, light: 0, bright: 0.7, mat: 0 };
const house = new THREE.Group();
scene.add(house);
house.lamp = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0xffd9a0 }),
);
house.light = new THREE.PointLight(0xffc98a, 0, 60, 1.2);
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
function buildHouse() {
  // 前の建物を外す。形は作り直すので、前の形を手放す（材質と模様は使い回すものがあるので残す）
  while (house.children.length) {
    const o = house.children[0];
    house.remove(o);
    if (o !== house.lamp && o !== house.light) o.traverse((q) => q.geometry && q.geometry.dispose());
  }
  // 前の灯りのにじみを外す（残すと、選び直すたびに重なって明るくなる）
  if (house.halo) {
    house.lamp.remove(house.halo);
    house.halo.material.map.dispose();
    house.halo.material.dispose();
  }
  HOUSE_SEASON = [];
  const Bd = BUILDINGS[CUST.b];
  BP = Bd.p;
  const body =
    CUST.mat === 0
      ? new THREE.MeshStandardMaterial({ color: BODY_COLORS[CUST.body], roughness: 0.9 })
      : CUST.mat === 1
        ? new THREE.MeshStandardMaterial({ color: BODY_COLORS[CUST.body], roughness: 0.5, metalness: 0 })
        : new THREE.MeshStandardMaterial({
            color: BODY_COLORS[CUST.body],
            roughness: 0.2,
            transparent: true,
            opacity: 0.55,
          });
  if (CUST.mat === 0) body.color.multiply(new THREE.Color(0xeee2cc));
  body.side = THREE.DoubleSide;
  if (!G.plTx) {
    G.plTx = cvTex(128, 128, (g, w, h) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        const v = 225 + Math.random() * 30;
        g.fillStyle = `rgb(${v},${v},${v - 4})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      g.fillStyle = "rgba(0,0,0,.08)";
      for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 1);
    });
    G.plTx.wrapS = G.plTx.wrapT = THREE.RepeatWrapping;
  }
  if (CUST.mat !== 2) {
    body.map = G.plTx;
  }
  const m = {
    body,
    wood: MAT.wood(),
    roof: new THREE.MeshStandardMaterial({ color: 0x3a3a3e, roughness: 0.75, map: G.roofTex || null }),
    dark: MAT.dark(),
    glass: MAT.glass(),
    // 灯りの面：昼は和紙や内壁の色、夜は内側から光る
    glow: new THREE.MeshStandardMaterial({ color: 0xece2cc, roughness: 0.95, emissive: 0x000000 }),
  };
  glassMats = [m.glass, m.glow];
  G.glowMat = m.glow;
  const g = Bd.make(m);
  mergeStatic(g); // 細い部材を材質ごとに束ねて、描画の回数を減らす
  {
    const bb = new THREE.Box3().setFromObject(g),
      sz = bb.getSize(new THREE.Vector3());
    {
      // 足もとの、ほの白い水の輪：内と外の縁を消して、水ににじませる（円ごとの濃さを頂点の色に入れる。外径は下の縮尺を決める大きさに入るので変えない）
      const R = Math.max(sz.x, sz.z),
        rg = new THREE.RingGeometry(R * 0.42, R * 0.62, 48, 4).rotateX(-Math.PI / 2),
        n = rg.attributes.position.count,
        al = new Float32Array(n * 4).fill(1);
      for (let i = 0; i < n; i++) al[i * 4 + 3] = [0, 1, 0.9, 0.45, 0][Math.floor(i / 49)];
      rg.setAttribute("color", new THREE.BufferAttribute(al, 4));
      const fo = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.11, depthWrite: false }));
      fo.scale.set(1, 1, sz.z / Math.max(sz.x, sz.z));
      fo.position.set((bb.min.x + bb.max.x) / 2, 0.08, (bb.min.z + bb.max.z) / 2);
      g.add(fo);
    }
    if (!Bd.noWL) {
      const wl = new THREE.Mesh(
        new THREE.BoxGeometry(sz.x * 1.01, 0.25, sz.z * 1.01),
        new THREE.MeshStandardMaterial({ color: 0x2d2a24, roughness: 1 }),
      );
      wl.position.set((bb.min.x + bb.max.x) / 2, 0.05, (bb.min.z + bb.max.z) / 2);
      g.add(wl);
    }
  }
  const bb2 = new THREE.Box3().setFromObject(g),
    s2 = bb2.getSize(new THREE.Vector3()),
    fp = Math.max(s2.x, s2.z),
    k = Math.min(1, 11 / fp, 8.5 / Math.max(1, bb2.max.y)) * (CUST.b <= 1 ? 0.85 : 1); // 01・02（浮かぶ学校・漏斗の舞台）は少し小さく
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
  const [lx, ly, lz] = Bd.lamp || [0, 2, 0];
  house.lamp.position.set(lx * k, ly * k, lz * k);
  house.lamp.material.visible = false;
  house.light.position.copy(house.lamp.position);
  {
    const sp = new THREE.Sprite(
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
    sp.scale.setScalar(2.4);
    sp.visible = false;
    house.lamp.add(sp);
    house.halo = sp;
  }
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
// ヨシ帯の範囲（田舟だけが入れる）
const reedMask = new Set();
for (const [x, y] of reedPts)
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) reedMask.add(Math.floor(x / 120) + a + "," + (Math.floor(y / 120) + b));
const inReeds = (x, y) => reedMask.has(Math.floor(x / 120) + "," + Math.floor(y / 120));
