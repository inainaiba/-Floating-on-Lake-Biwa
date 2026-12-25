/* ---------- 水際の深さの絵 ----------
   水深のデータ（data/depth.json）は 200m 間隔で、水際の数メートルは描けない。描かれている地形の網目を真上から見て、
   カメラのまわりの「水面から底までの深さ」を1枚の絵に描いておき、水面の材質（14-water-2-blend.js の水際）が読む。
   地形そのものから作るので、水と陸の境目にぴったり合う。
   描き直すのは、カメラが絵の端に近づいたとき・細かい網目（G.nearPatch）が作り直されたとき・湖の水位が変わったときだけ */
const SHORE = (() => {
  const D = 4, // この深さ（作品の単位）より深い所は区別しない。陸は、水面からの高さをマイナスで（平らな浜でも、際の傾きが分かるように）
    HALF = 220, // 絵の範囲（カメラから）
    N = { high: 1024, mid: 768, low: 512 }[QUAL] || 768,
    rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false }),
    uC = { value: new THREE.Vector4(0, 0, 1 / HALF, 0) }, // 中心 x, z・1/範囲・水面の高さ
    sc = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    CC = new THREE.Color(),
    mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.MinEquation, // 重なる網目では、浅い（高い）方を残す
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: { uC, uNear: NEAR_U },
      // 粗い網目を沈める所は、地形の材質（16-terrain-2-mesh.js）と同じ
      vertexShader: `attribute float aNear,aCell,aSink;uniform vec4 uC,uNear;varying float vD;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;
if(aNear<.5&&uNear.w>.5){vec2 dn=abs(p.xz-uNear.xy);if(max(dn.x,dn.y)<uNear.z-aCell)p.y-=80.;else if(max(dn.x,dn.y)<uNear.z)p.y-=.6;}p.y-=80.*aSink;
vD=uC.w-p.y;gl_Position=vec4((p.xz-uC.xy)*uC.z,0.,1.);}`,
      fragmentShader: `varying float vD;void main(){gl_FragColor=vec4(vec3(clamp(vD/${glf(D)},-1.,1.)),1.);}`,
    }),
    list = [], // [元の網目, 描く写し]
    last = { nx: NaN, nz: NaN, on: -1 };
  scene.traverse((o) => {
    if (!o.isMesh || o.material !== terrMat) return;
    const m = new THREE.Mesh(o.userData.bed || o.geometry, mat);
    m.frustumCulled = m.matrixAutoUpdate = false;
    sc.add(m);
    list.push([o, m]);
  });
  const box = new THREE.Vector3(1e9, 1e9, 0.5 / HALF); // 絵の中心 x, z・1/一辺
  waterU.uShT.value = rt.texture;
  waterU.uShB.value = box;
  return {
    prep: [sc, cam],
    update() {
      const x = camera.position.x,
        z = camera.position.z,
        y = water.position.y,
        n = NEAR_U.value;
      if (Math.max(Math.abs(x - box.x), Math.abs(z - box.y)) < HALF * 0.25 && Math.abs(y - uC.value.w) < 0.01 && n.x === last.nx && n.y === last.nz && n.w === last.on) return;
      const q = ((2 * HALF) / N) * 8; // 画素の升にそろえて動かす（描き直しても、水際が揺れない）
      box.x = Math.round(x / q) * q;
      box.y = Math.round(z / q) * q;
      uC.value.set(box.x, box.y, 1 / HALF, y);
      (last.nx = n.x), (last.nz = n.y), (last.on = n.w);
      for (const [o, m] of list) {
        m.matrix.copy(o.matrixWorld);
        m.matrixWorldNeedsUpdate = true;
        const s = m.geometry.boundingSphere;
        m.visible = !o.frustumCulled ? o.visible : !s || (Math.abs(s.center.x + o.matrixWorld.elements[12] - box.x) < HALF + s.radius && Math.abs(s.center.z + o.matrixWorld.elements[14] - box.y) < HALF + s.radius);
      }
      const t = renderer.getRenderTarget(),
        a = renderer.getClearAlpha();
      renderer.getClearColor(CC);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      renderer.render(sc, cam);
      renderer.setRenderTarget(t);
      renderer.setClearColor(CC, a);
    },
  };
})();
