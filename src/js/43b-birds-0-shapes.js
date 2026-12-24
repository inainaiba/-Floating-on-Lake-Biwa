/* ---------- 鳥の形と描き方：泳ぐ形・立つ形・飛ぶ「へ」の字の5種類、鳥の種類ごとの色と大きさ、1羽ずつの書き出し。
   群れがどこにいて、どう動くかは 43b-birds-1-flocks.js ---------- */
const BIRD = (() => {
  const NEAR_HIDE = 160, // これより近い鳥は描かない（作品の中の長さ。実寸で約640m）
    VIS = 2.5,
    U = { uT: { value: 0 } },
    Mx = (x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));

  // ---- 形：部品を1つの形にまとめる（wing は羽、羽ばたきで上下する）。長さは実寸m、+x が前 ----
  const seg = (ax, ay, bx, by, r, z = 0) => [new THREE.CylinderGeometry(r * 0.8, r, Math.hypot(bx - ax, by - ay), 5), Mx((ax + bx) / 2, (ay + by) / 2, z, 1, 1, 1, Math.atan2(-(bx - ax), by - ay))];
  function merge(parts) {
    let n = 0;
    const gs = parts.map(([g, m, w]) => {
      const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
      q.computeVertexNormals();
      n += q.attributes.position.count;
      return [q, w];
    });
    const P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      Wg = new Float32Array(n);
    let i = 0;
    for (const [q, w] of gs) {
      const p = q.attributes.position,
        nm = q.attributes.normal;
      for (let k = 0; k < p.count; k++, i++) {
        P.set([p.getX(k), p.getY(k), p.getZ(k)], i * 3);
        N.set([nm.getX(k), nm.getY(k), nm.getZ(k)], i * 3);
        Wg[i] = w ? 1 : 0;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    geo.setAttribute("wing", new THREE.BufferAttribute(Wg, 1));
    geo.computeBoundingSphere();
    return geo;
  }
  // 形は描き込みすぎない（2026年11月）：くちばし・頭・首・脚は描かず、遠くに見える「気配」だけにする。
  // 泳ぐ鳥は水面の低い点（白い鳥は少し長く、カワウは低く細く首の一筆）、立つ鳥は細い一筆の縦線、
  // 飛ぶ鳥は「へ」の字の翼だけ（胴はほとんど見えない細い線）
  const low = (x, y, sx, sy, sz) => [new THREE.SphereGeometry(1, 6, 3), Mx(x, y, 0, sx, sy, sz)];
  function vWings(span) {
    // 付け根から先へ、後ろに流れて少し上がる薄い翼（静かに浮かぶときの浅いV字）
    const v = [];
    for (const s of [-1, 1]) {
      const r0 = [0.06, 0, s * 0.03],
        r1 = [-0.1, 0, s * 0.03],
        m0 = [0.02, span * 0.1, s * span * 0.5],
        m1 = [-0.1, span * 0.1, s * span * 0.5],
        t = [-0.16, span * 0.16, s * span];
      v.push(...r0, ...m0, ...r1, ...r1, ...m0, ...m1, ...m0, ...t, ...m1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return [g, new THREE.Matrix4(), true];
  }
  const GEO = {
    duck: merge([low(0, 0.04, 0.26, 0.08, 0.12), low(0.16, 0.1, 0.07, 0.06, 0.06)]),
    swan: merge([low(0, 0.08, 0.5, 0.16, 0.24), low(0.32, 0.22, 0.09, 0.16, 0.07)]),
    corm: merge([low(0, 0.02, 0.36, 0.06, 0.1), seg(0.3, 0.04, 0.33, 0.3, 0.035)]),
    heron: merge([seg(0, 0, 0, 0.58, 0.015), low(0.03, 0.74, 0.17, 0.19, 0.08)]),
    fly: merge([low(0, 0, 0.22, 0.04, 0.05), vWings(0.75)]),
  };
  // 飛ぶ鳥の材質：羽（wing）の頂点を、付け根からの隔たりに比べて上下させる。aAnim＝（位相・速さ・振れ幅）
  const flyMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  flyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = U.uT;
    sh.vertexShader =
      "uniform float uT;\nattribute float wing;\nattribute vec3 aAnim;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y += wing * abs(position.z) * aAnim.z * sin(uT * aAnim.y + aAnim.x);");
  };
  const CAP = { duck: 460, swan: 90, corm: 160, heron: 70, fly: 460 },
    MESH = {};
  for (const k in CAP) {
    const I = new THREE.InstancedMesh(GEO[k], k === "fly" ? flyMat : new THREE.MeshLambertMaterial({ color: 0xffffff }), CAP[k]);
    I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3), 3);
    if (k === "fly") GEO.fly.setAttribute("aAnim", (I.aAnim = new THREE.InstancedBufferAttribute(new Float32Array(CAP.fly * 3), 3)));
    I.count = 0;
    I.frustumCulled = false;
    I.userData.noChunk = true; // 毎フレーム動かす
    scene.add(I);
    MESH[k] = I;
  }

  // ---- 鳥の種類：泳ぐ形・色・大きさ・飛ぶときの形（長さ・羽の長さ）・羽ばたき・速さ・飛ぶ高さ・逃げ出す距離（作品の中の長さ）----
  const SP = {
    duck: { swim: "duck", cols: [0x5b4b3b, 0x6d5c47, 0x45403a, 0x7c6b55, 0x8a7a62, 0x1f1e1d], sz: 1, len: 0.9, span: 0.95, freq: 15, amp: 1, v: 10, alt: 9, flush: 38 },
    gull: { swim: "duck", cols: [0xf2f2ee, 0xe4e6e8], sz: 0.75, len: 0.85, span: 1.35, freq: 8, amp: 0.8, v: 8, alt: 9, flush: 0 },
    swan: { swim: "swan", cols: [0xf7f6f1, 0xefeee8], sz: 1, len: 1.6, span: 1.45, freq: 5.5, amp: 0.7, v: 12, alt: 14, flush: 55 },
    goose: { swim: "duck", cols: [0x6d5f4d, 0x5f5444, 0x7a6b58], sz: 1.45, len: 1.3, span: 1.3, freq: 7, amp: 0.8, v: 13, alt: 34, flush: 50 },
    // オオヒシクイ（湖北で越冬。天然記念物）
    hishikui: { swim: "duck", cols: [0x564737, 0x4d4031, 0x625140], sz: 1.75, len: 1.4, span: 1.4, freq: 5.8, amp: 0.85, v: 12, alt: 34, flush: 60 },
    corm: { swim: "corm", cols: [0x1c1c1e, 0x26252a], sz: 1, len: 1.2, span: 1.05, freq: 11, amp: 0.85, v: 12, alt: 7, flush: 34 },
    heron: { stand: true, cols: [0x8f969c, 0x868d93], sz: 1, len: 1.1, span: 1.35, freq: 4, amp: 1, v: 7, alt: 9, flush: 30 },
    egret: { stand: true, cols: [0xf3f3ee], sz: 0.9, len: 1.05, span: 1.3, freq: 4.2, amp: 1, v: 7, alt: 8, flush: 26 },
    grebe: { swim: "duck", cols: [0x4b3a2b, 0x55432f], sz: 0.5, flush: 22 },
    kite: { cols: [0x5c4835, 0x4e3d2e], sz: 1.3, len: 1, span: 1.55, freq: 2.2, amp: 0.12, v: 6 },
  };
  // 色は種類ごとに決まった数色だけなので、描く色への変換は初めの1回だけにする
  const LIN = new Map(),
    lin = (c) => LIN.get(c) || (LIN.set(c, new THREE.Color(c)), LIN.get(c));
  const colOf = (sp, i) => SP[sp].cols[i % SP[sp].cols.length];

  // ---- 1フレームの書き出し ----
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    cnt = { duck: 0, swan: 0, corm: 0, heron: 0, fly: 0 };
  function put(kind, x, y, z, hd, pitch, roll, sx, sy, sz, c, anim) {
    const I = MESH[kind],
      i = cnt[kind];
    if (i >= CAP[kind]) return;
    // 近くの鳥は描かない（間近では形の粗さが目立ち不自然なため）。遠景の群れと編隊だけを見せる
    if ((x - camera.position.x) ** 2 + (z - camera.position.z) ** 2 < NEAR_HIDE * NEAR_HIDE) return;
    cnt[kind]++;
    E.set(roll, -hd, pitch, "YZX");
    M.compose(V.set(x, y, z), Q.setFromEuler(E), Sc.set(sx, sy, sz));
    I.setMatrixAt(i, M);
    I.setColorAt(i, lin(c));
    if (anim) I.aAnim.setXYZ(i, anim[0], anim[1], anim[2]);
  }
  const swimKind = (sp) => SP[sp].swim || "duck";
  function putSwim(sp, x, z, hd, c, ph, t, wy) {
    const s = VIS * SP[sp].sz,
      y = wy + waveH(x, z, t) + Math.sin(t * 1.3 + ph) * 0.03;
    put(swimKind(sp), x, y, z, hd, Math.sin(t * 1.1 + ph) * 0.05, Math.sin(t * 0.9 + ph) * 0.06, s, s, s, c);
  }
  function putFly(sp, x, y, z, hd, pitch, c, ph, flap) {
    const P = SP[sp],
      s = VIS * P.sz;
    put("fly", x, y, z, hd, pitch, 0, s * P.len, s, s * P.span, c, [ph, P.freq * (flap > 1 ? 1.25 : 1), P.amp * flap]);
  }
  return { NEAR_HIDE, VIS, U, CAP, MESH, SP, cnt, colOf, put, putSwim, putFly };
})();
