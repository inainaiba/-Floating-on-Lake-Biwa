/* ---------- 湖岸の暮らし：家々の灯りの点滅、えり ---------- */
G.shore = (() => {
  // 家々の灯り：日暮れから一軒ずつ灯り、夜更けに一軒ずつ消える
  const wN = winGeo.attributes.color.count,
    wBase = winGeo.attributes.color.array.slice(),
    wOn = new Float32Array(wN),
    wOff = new Float32Array(wN),
    wMorn = new Float32Array(wN);
  {
  const R = rndFor("windows");
  for (let i = 0; i < wN; i++) {
    wOn[i] = 0.7 + R() * 0.1;
    wOff[i] = 0.9 + R() * 0.2;
    wMorn[i] = R() < 0.25 ? 0.19 + R() * 0.06 : 9;
  }
  }
  let wT = 0;
  // えり：浅い沖に竹竿を一列に立て、先を矢じりの形に囲う湖の定置網
  if (LOOK.show.eri) {
    const R = rndFor("eri");
    const P = [];
    const cand = [];
    for (let i = 0; i < outer.length - 1; i += 3) cand.push(i);
    for (let n = 0; n < cand.length && P.length < 30 * 90; n++) {
      if (R() > 0.12) continue;
      const i = cand[n],
        [ax, ay] = outer[i],
        [bx, by] = outer[i + 1],
        L = Math.hypot(bx - ax, by - ay) || 1;
      // 岸から沖へ向かう向き（湖の内側へ）
      let nx = -(by - ay) / L,
        ny = (bx - ax) / L;
      if (!inLake(ax + nx * 40, ay + ny * 40)) (nx = -nx), (ny = -ny);
      if (!inLake(ax + nx * 40, ay + ny * 40)) continue;
      const len = 150 + R() * 250,
        tx = -ny,
        ty = nx;
      const pts = [];
      for (let d = 20; d < len; d += 4) pts.push([ax + nx * d, ay + ny * d]);
      // 先の矢じり：左右に開いて戻る
      const ex = ax + nx * len,
        ey = ay + ny * len;
      for (const s of [-1, 1])
        for (let k = 0; k < 14; k++) {
          const u = k / 13,
            w = Math.sin(u * Math.PI) * 30;
          pts.push([ex + nx * u * 60 + tx * s * w, ey + ny * u * 60 + ty * s * w]);
        }
      if (pts.every(([x, y]) => inLake(x, y) && depth(x, y) < 5 && NO_ERI.every(([u, v, r]) => Math.hypot(x - u, y - v) > r))) for (const p of pts) P.push(p);
    }
    // 竹竿：雨ざらしの灰茶。水際は濡れて暗い。カメラのすぐ前の竿は細くする（目の前に太い棒が立って見えるため）
    const eriM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    eriM.onBeforeCompile = (sh) => {
      sh.uniforms.uRf = TERR_RF; // 水への映り込みを描く間は 1：細い竿が消えないように、少し太く描く
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vEr;uniform float uRf;")
        .replace("#include <begin_vertex>", "vec3 transformed=position;{vec3 eo_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.xz*=smoothstep(.6,7.,distance(eo_.xz,cameraPosition.xz))*(1.+1.8*uRf);vEr=vec2((modelMatrix*instanceMatrix*vec4(position,1.)).y,fract(sin(dot(eo_.xz,vec2(12.99,78.23)))*4375.5));}");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vEr;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.2,.17,.12),vec3(.36,.32,.24),vEr.y)*mix(.42,1.,smoothstep(.05,.5,vEr.x))*(1.-.25*smoothstep(.06,.0,abs(fract(vEr.x*2.6+vEr.y*3.)-.5)));");
    };
    const eri = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 5).translate(0, 0.5, 0), eriM, Math.max(1, P.length)),
      M2 = new THREE.Matrix4(),
      Q2 = new THREE.Quaternion(),
      E2 = new THREE.Euler();
    P.forEach(([x, y], i) => {
      const h = 3 + R() * 2.5;
      Q2.setFromEuler(E2.set((R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12));
      M2.compose(new THREE.Vector3(x * S, -1.2, y * S), Q2, new THREE.Vector3(1, h + 1.2, 1));
      eri.setMatrixAt(i, M2);
    });
    eri.castShadow = false;
    scene.add(eri);
    G.eri = P; // 全体地図に点で描く
    placeLog("えり", "water", P);
  }
  let wSt; // 窓ごとの今の入切（変わった窓があるときだけ GPU へ送る）
  function update(dt, t, c) {
    wT -= dt;
    if (LOOK.show.windowFlicker && wT <= 0) {
      wT = 0.5;
      const p = c.phase,
        ar = winGeo.attributes.color.array;
      if (!wSt) wSt = new Uint8Array(wN).fill(2);
      let ch = false;
      for (let i = 0; i < wN; i++) {
        const on = p >= wOn[i] ? p < wOff[i] : p + 1 < wOff[i] || (p >= wMorn[i] && p < 0.3);
        const k = on ? 1 : 0;
        if (wSt[i] === k) continue;
        wSt[i] = k;
        ch = true;
        ar[i * 3] = wBase[i * 3] * k;
        ar[i * 3 + 1] = wBase[i * 3 + 1] * k;
        ar[i * 3 + 2] = wBase[i * 3 + 2] * k;
      }
      if (ch) winGeo.attributes.color.needsUpdate = true;
    }
  }
  return { update };
})();
onFrame(100, (f) => G.shore.update(f.dt, f.t, f.c, f.day, f.wxNow)); // 毎フレームの更新（家々の灯り・えり。順番は 00-head.js の onFrame）
