/* ---------- 近江八景「唐崎の夜雨」：唐崎神社の岸に、枝を低く横へ広げた一つ松（2026年12月） ----------
   松は太い幹から長い枝を水平に伸ばし、枝の下を何本もの支柱が支える（いまの唐崎の松も、そうして守られている）。
   松の下、湖に近い所に石灯籠が一つ。日が暮れると灯り、雨の夜は灯りのにじみが少し広がる。人は描かない。
   雨の日は、松の葉を打つ細い雨音と、枝から水面へ落ちるしずくの音（30d-rain.js の rainDrip）が、松の近くで聞こえる。
   置き場所と、木や家をどける範囲は 03b-meisho-sites.js の karasakiSpot。入切は LOOK.show.karasaki ---------- */
if (LOOK.show.karasaki) {
  const [KX_, KY_, ANG] = karasakiSpot(),
    R = rndFor("karasaki"),
    base = landY(KX_, KY_),
    g = new THREE.Group();
  g.position.set(KX_ * S, base, KY_ * S);
  g.rotation.y = Math.PI / 2 - ANG; // 組み立ての +z を沖へ向ける
  placeLog("唐崎の一つ松", "land", [[KX_, KY_]]);
  // 灯籠の明かりが、近くの枝・葉・支柱・石をほのかに照らす（夜。雨の夜に松の影が闇に沈みきらないように）。
  // uLan：灯の位置（作品の座標）と強さ
  const uLan = { value: new THREE.Vector4(0, 0, 0, 0) },
    lanLit = (m) => {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uLan = uLan;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vLw,vLn;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLw=(modelMatrix*vec4(transformed,1.)).xyz;vLn=normalize(mat3(modelMatrix)*objectNormal);");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform vec4 uLan;varying vec3 vLw,vLn;")
          .replace(
            "#include <emissivemap_fragment>",
            "#include <emissivemap_fragment>\nvec3 dl_=uLan.xyz-vLw;float d2_=dot(dl_,dl_);totalEmissiveRadiance+=vec3(1.,.62,.32)*(diffuseColor.rgb*.6+.04)*uLan.w*(.35+.65*max(dot(normalize(vLn),dl_*inversesqrt(d2_+1e-4)),0.))*5./(1.+d2_*.18);",
          );
      };
      return m;
    };
  const bark = lanLit(new THREE.MeshLambertMaterial({ color: 0x4a3c30 })),
    leaf = lanLit(new THREE.MeshLambertMaterial({ color: 0x3d5a36 })),
    prop = lanLit(new THREE.MeshLambertMaterial({ color: 0x847a6c })), // 支柱（雨風にさらされた木）
    stone = lanLit(new THREE.MeshLambertMaterial({ color: 0x8a857b }));
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    up = V(0, 1, 0),
    add = (geo, m, p, q) => {
      const o = new THREE.Mesh(geo, m);
      o.position.copy(p);
      if (q) o.quaternion.copy(q);
      g.add(o);
      return o;
    };
  // 2点を結ぶ、先へ細くなる枝の一節（継ぎ目に小さな球を置いて、曲がり目のすき間を隠す）
  function seg(a, b, r0, r1) {
    const d = b.clone().sub(a),
      L = d.length();
    add(new THREE.CylinderGeometry(r1, r0, L, 7, 1, true), bark, a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
    add(new THREE.SphereGeometry(r1, 7, 5), bark, b);
  }
  // 松葉の固まり：平たくつぶした球を、少しいびつにしたもの（3通りの形を使い回す）
  const PADS = [0, 1, 2].map(() => {
    const geo = new THREE.IcosahedronGeometry(1, 1),
      p = geo.attributes.position,
      ks = new Map(); // 面ごとに頂点が分かれているので、同じ位置の頂点は同じだけ動かす（すき間を出さない）
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1000)).join();
      if (!ks.has(key)) ks.set(key, 0.8 + R() * 0.35);
      const k = ks.get(key);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    return geo;
  });
  function pad(c, r) {
    const o = add(PADS[Math.floor(R() * 3)], leaf, c);
    o.scale.set(r, r * (0.32 + R() * 0.1), r * (0.75 + R() * 0.2));
    o.rotation.y = R() * Math.PI;
  }
  // 地面の高さ（組み立ての座標の点 p の真下。湖の上なら水面）を、組み立ての高さで
  const tmp = V(0, 0, 0);
  function groundAt(p) {
    tmp.copy(p).applyAxisAngle(up, g.rotation.y);
    const x = KX_ + tmp.x / S,
      y = KY_ + tmp.z / S;
    return (inLake(x, y) ? 0 : landY(x, y)) - base;
  }
  // 幹：根元は太く、湖の方へ傾きながら立ち上がる
  const trunk = [V(0, -0.3, -1.2), V(0.3, 1.4, -0.7), V(0.1, 2.6, 0), V(-0.2, 3.5, 0.5), V(0, 4.6, 0.7)],
    tr = [0.55, 0.45, 0.38, 0.3, 0.2];
  for (let i = 0; i < trunk.length - 1; i++) seg(trunk[i], trunk[i + 1], tr[i], tr[i + 1]);
  // 長い枝：岸に沿って左右へ長く、湖へ向けても伸ばす（φ は組み立ての x から z へ測る向き、L は長さ m）
  const LIMBS = [
    [0.1, 11, 2],
    [Math.PI - 0.15, 10, 2],
    [0.75, 8, 3],
    [2.4, 8.5, 3],
    [1.55, 7, 3],
    [-0.9, 5, 2],
    [-2.3, 5.5, 2],
  ];
  const props = [];
  for (const [phi, L, at] of LIMBS) {
    let p = trunk[at].clone(),
      a = phi + (R() - 0.5) * 0.2,
      pitch = 0.22;
    const n = 5,
      st = L / n;
    for (let i = 0; i < n; i++) {
      a += (R() - 0.5) * 0.35;
      pitch -= 0.07 + R() * 0.03; // 先へ行くほど垂れる
      const q = p.clone().add(V(Math.cos(a) * Math.cos(pitch) * st, Math.sin(pitch) * st, Math.sin(a) * Math.cos(pitch) * st)),
        r0 = 0.24 * (1 - i / n) + 0.05,
        r1 = 0.24 * (1 - (i + 1) / n) + 0.05;
      seg(p, q, r0, r1);
      if (i >= 1) {
        pad(q.clone().add(V(0, 0.45, 0)), 1.4 + R() * 0.7);
        // 横へ出る小枝と、その先の葉の固まり
        if (R() < 0.7) {
          const b = a + (R() < 0.5 ? 1 : -1) * (0.7 + R() * 0.6),
            l = 1.4 + R() * 1.4,
            e = q.clone().add(V(Math.cos(b) * l, 0.1 + R() * 0.3, Math.sin(b) * l));
          seg(q, e, r1 * 0.7, 0.04);
          pad(e.clone().add(V(0, 0.35, 0)), 1.1 + R() * 0.6);
        }
      }
      if ((i === 2 || i === 4) && L > 6) props.push([q.clone(), r1]);
      p = q;
    }
  }
  // 樹冠の上
  for (let k = 0; k < 3; k++) pad(trunk[4].clone().add(V((R() - 0.5) * 2.4, 0.3 + R() * 0.6, (R() - 0.5) * 2.4)), 1.5 + R() * 0.6);
  // 支柱：長い枝の中ほどと先の下に、地面から立てる
  for (const [q, r] of props) {
    const b = V(q.x, groundAt(q), q.z),
      top = q.clone().add(V(0, -r, 0));
    if (top.y - b.y < 0.4) continue;
    add(new THREE.CylinderGeometry(0.07, 0.08, top.y - b.y, 6), prop, b.clone().add(top).multiplyScalar(0.5));
    add(new THREE.BoxGeometry(0.6, 0.08, 0.1), prop, top.clone().add(V(0, -0.04, 0)), new THREE.Quaternion().setFromAxisAngle(up, R() * Math.PI)); // 枝を受ける横木
  }
  // 石灯籠：松の下、湖の側に一つ（高さ約2.2m）
  const L0 = V(1.6, 0, 3.4);
  L0.y = groundAt(L0);
  add(new THREE.BoxGeometry(0.75, 0.25, 0.75), stone, L0.clone().add(V(0, 0.12, 0)));
  add(new THREE.CylinderGeometry(0.13, 0.16, 0.95, 8), stone, L0.clone().add(V(0, 0.72, 0)));
  add(new THREE.BoxGeometry(0.62, 0.14, 0.62), stone, L0.clone().add(V(0, 1.26, 0)));
  add(new THREE.BoxGeometry(0.44, 0.4, 0.44), stone, L0.clone().add(V(0, 1.53, 0)));
  add(new THREE.ConeGeometry(0.58, 0.36, 6), stone, L0.clone().add(V(0, 1.91, 0)));
  add(new THREE.SphereGeometry(0.09, 8, 6), stone, L0.clone().add(V(0, 2.14, 0)));
  // 火袋の窓（灯りがもれる）と、にじみ
  const OFF = new THREE.Color(0x1c1915),
    ON = new THREE.Color(1.0, 0.6, 0.28).multiplyScalar(0.9),
    wm = new THREE.MeshBasicMaterial({ color: OFF, side: THREE.DoubleSide });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2,
      o = add(new THREE.PlaneGeometry(0.2, 0.22), wm, L0.clone().add(V(Math.sin(a) * 0.225, 1.53, Math.cos(a) * 0.225)));
    o.rotation.y = a;
  }
  mergeStatic(g); // 枝・葉・支柱・石を材質ごとに束ねる
  scene.add(g);
  const hm = new THREE.SpriteMaterial({ map: G.dotTex, color: 0xffb070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
    halo = new THREE.Sprite(hm);
  halo.position.copy(L0).add(V(0, 1.53, 0)).applyAxisAngle(up, g.rotation.y).add(g.position);
  uLan.value.set(halo.position.x, halo.position.y, halo.position.z, 0);
  halo.visible = false;
  scene.add(halo);
  // 松の雨の音：葉を打つ細い雨音（最初に雨が降ったときに作る）と、枝から落ちるしずく
  let PS = null,
    nextDrip = 0;
  G.karasaki = { at: [KX_, KY_], group: g, halo, snd: () => PS }; // 確認用
  onFrame(143, (f) => {
    const nt = Math.max(0, Math.min(1, (0.16 - f.day) / 0.1)), // 日が暮れてから灯る
      rain = f.wxNow.rain || 0,
      fl = 1 + LOOK.flicker[0] * 2 * Math.sin(f.t * 1.3 + 2) + LOOK.flicker[1] * 3 * Math.sin(f.t * 8.1 + Math.sin(f.t * 2.7)); // 火の小さな揺らぎ
    wm.color.lerpColors(OFF, ON, nt * fl);
    uLan.value.w = nt * fl;
    hm.opacity = (0.18 + 0.08 * rain) * nt * fl;
    halo.scale.setScalar(2.2 * (1 + 0.6 * rain)); // 雨の夜は、にじみが広がる
    halo.visible = nt > 0;
    if (!SND.ctx) return;
    const ac = SND.ctx,
      now = ac.currentTime,
      d = Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z) / S, // 実寸m
      near = Math.max(0, 1 - d / 1200),
      want = SND.on && !isFar ? rain * near * near : 0;
    if (!PS) {
      if (want < 0.01) return;
      const w = ac.createBufferSource(),
        bp = ac.createBiquadFilter(),
        gn = ac.createGain(),
        pn = ac.createStereoPanner();
      w.buffer = SND.white;
      w.loop = true;
      bp.type = "bandpass";
      bp.frequency.value = 5200; // 松葉の雨は、水の雨より高く細い
      bp.Q.value = 0.4;
      gn.gain.value = 0;
      w.connect(bp).connect(gn).connect(pn).connect(SND.master);
      if (SND.rev) pn.connect(SND.rev);
      w.start(0, Math.random() * 3);
      PS = { gn, pn };
    }
    PS.gn.gain.setTargetAtTime(want * 0.013, now, 1.2);
    PS.pn.pan.setTargetAtTime(panV(g.position.x, g.position.z) * 0.6, now, 0.3);
    if (want > 0.04 && now > nextDrip) {
      // しずく：枝の広がりの中のどこかから。雨が強いほど、近いほど多い
      nextDrip = now + (0.25 + Math.random() * 1.2) / (0.4 + rain);
      const a = Math.random() * 6.28,
        r = Math.random() * 10;
      rainDrip(g.position.x + Math.cos(a) * r, g.position.z + Math.sin(a) * r, 0.022 * want, 0.8 + Math.random() * 0.5);
    }
  });
}
