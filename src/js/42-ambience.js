/* ---------- 湖の暮らしの気配：釣り舟、はさ掛け、眺めるだけの時間 ---------- */
G.ambience = (() => {
  const R = rnd(7171);
  // 釣り舟：湖岸から少し沖を、ゆっくり行き来する小舟（自分の近くに3そう）
  const hullM = new THREE.MeshLambertMaterial({ color: 0x5a4a3a }),
    roofM2 = new THREE.MeshLambertMaterial({ color: 0xd8d4c8 }),
    manM = new THREE.MeshLambertMaterial({ color: 0x2a2a2e });
  const mkBoat = () => {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.BoxGeometry(6, 0.7, 1.6), hullM);
    h.position.y = 0.2;
    g.add(h);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4), hullM);
    bow.position.set(3.6, 0.25, 0);
    bow.scale.set(1, 0.45, 1);
    g.add(bow);
    const man = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.2, 6), manM);
    man.position.set(-1.6, 1.1, 0);
    g.add(man);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 8), roofM2);
    hat.position.set(-1.6, 1.85, 0);
    g.add(hat);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.5, 4), manM);
    rod.position.set(0.2, 1.8, 0);
    rod.rotation.z = -1.0;
    g.add(rod);
    g.visible = false;
    mergeStatic(g); // 舟の部品を材質ごとに束ねる
    scene.add(g);
    return { g, a: R() * 6.28, r: 0, cx: 0, cz: 0, sp: 0.004 + R() * 0.004, on: false };
  };
  const boats = [mkBoat(), mkBoat(), mkBoat()];
  // はさ掛け：稲刈り後（9〜10月）、田のわきに稲を干す木の架け
  const hzM = fitGround(new THREE.MeshLambertMaterial({ color: 0x9c8a64 })),
    poleM = fitGround(new THREE.MeshLambertMaterial({ color: 0x4a3a2a }));
  // いまでは珍しい。ところどころに、小さく（大きく多いと、遠くで橙色の板が並んで見える）
  const hz = paddies.filter((_, i) => i % 11 === 1);
  const rack = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.42, 0.95, 5, 1).rotateY(0.3).scale(6, 1, 0.7).translate(0, 1.2, 0), hzM, Math.max(1, hz.length));
  const poles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.75, 0.07).translate(0, 0.87, 0), poleM, Math.max(1, hz.length * 3));
  {
    const M = new THREE.Matrix4(),
      Q2 = new THREE.Quaternion(),
      E = new THREE.Euler(),
      V = new THREE.Vector3();
    hz.forEach((p, i) => {
      const gy = landY(p.x, p.y) + 0.03,
        rot = -p.rot,
        ox = Math.sin(rot) * 5,
        oz = Math.cos(rot) * 5;
      Q2.setFromEuler(E.set(0, rot, 0));
      M.compose(V.set(p.x * S + ox, gy, p.y * S + oz), Q2, new THREE.Vector3(1, 1, 1));
      rack.setMatrixAt(i, M);
      for (let k = 0; k < 3; k++) {
        const s = (k - 1) * 2;
        M.compose(V.set(p.x * S + ox + Math.cos(rot) * s, gy, p.y * S + oz - Math.sin(rot) * s), Q2, new THREE.Vector3(1, 1, 1));
        poles.setMatrixAt(i * 3 + k, M);
      }
    });
  }
  rack.visible = poles.visible = false;
  rack.castShadow = poles.castShadow = QUALITY.treeShadow;
  scene.add(rack, poles);

  function update(dt, t, c, day) {
    const cx = camera.position.x,
      cz = camera.position.z;
    // 釣り舟は昼間だけ、自分から200〜500mの岸寄りの水面に現れる
    const daytime = day > 0.15;
    for (const b of boats) {
      if (!b.on && daytime && Math.random() < dt * 0.05) {
        for (let k = 0; k < 20; k++) {
          const a = Math.random() * 6.28,
            d = 200 + Math.random() * 300,
            x = cx + Math.cos(a) * d,
            z = cz + Math.sin(a) * d;
          const dp = depth(x / S, z / S);
          if (inLake(x / S, z / S) && dp > 2 && dp < 12) {
            b.cx = x;
            b.cz = z;
            b.r = 30 + Math.random() * 50;
            b.on = true;
            b.g.visible = true;
            break;
          }
        }
      }
      if (b.on) {
        if (!daytime || Math.hypot(b.cx - cx, b.cz - cz) > 900) {
          b.on = false;
          b.g.visible = false;
          continue;
        }
        b.a += b.sp * dt * 6;
        const x = b.cx + Math.cos(b.a) * b.r,
          z = b.cz + Math.sin(b.a) * b.r;
        b.g.position.set(x, water.position.y + waveH(x, z, t) * 0.8, z);
        b.g.rotation.set(0, -b.a - Math.PI / 2 + Math.PI, Math.sin(t * 1.3 + b.a) * 0.04);
      }
    }
    rack.visible = poles.visible = c.month === 8 || c.month === 9;
  }
  return { update, boats };
})();
onFrame(50, (f) => G.ambience.update(f.dt, f.t, f.c, f.day)); // 毎フレームの更新（釣り舟・はさ掛け。順番は 00-head.js の onFrame）

// 眺めるだけの時間：しばらく操作がないと、カメラがゆっくり湖を見渡す
{
  const touch = () => (G.lastInput = performance.now());
  for (const ev of ["pointerdown", "keydown", "wheel"]) addEventListener(ev, touch, { passive: true });
  touch();
}
// 気ままな視線：40秒ほど操作がないと、カメラがゆっくり見渡しながら、水面すれすれに下りたり、
// 空を仰いだり、少し離れて遠くの山を眺めたりする。決まった順番はなく、数分かけてうつろう。触れたら、その視線のまま手に戻す
const IDLE = { k: 0, p0: null, d0: null };
function idleLook(dt) {
  if (STATE !== "lake" || isFar || G.watch || G.camFix || G.tFix != null) return; // 確認用に時計を止めているとき・紹介動画の撮影中（53-frame.js の __cam）は、気ままな視線を止める（実時間で動くので、撮るたびに画角がぶれる）
  const idle = (performance.now() - (G.lastInput || 0)) / 1000;
  if (idle < 40) {
    IDLE.k = 0;
    IDLE.p0 = null;
    return;
  }
  if (IDLE.p0 === null) (IDLE.p0 = pitch), (IDLE.d0 = distT);
  IDLE.k = Math.min(1, (idle - 40) / 20); // 20秒かけて、ゆっくり入る
  const s = idle * (RM ? 0.5 : 1),
    n = (a, b) => Math.sin(s * a + b) * 0.6 + Math.sin(s * a * 2.31 + b * 1.7) * 0.4; // ゆるい揺らぎ（周期の違う波の重ね）
  yawT += dt * (RM ? 0.012 : 0.028) * IDLE.k * (0.6 + 0.6 * n(0.011, 2));
  // 目線：-0.12（空を仰ぐ）〜0.28（少し見下ろす）。低い所にいる時間を長く
  const pT = 0.06 + 0.13 * n(0.0093, 0.4) + 0.05 * n(0.021, 3.1);
  pitch += (IDLE.p0 + (pT - IDLE.p0) * IDLE.k - pitch) * Math.min(1, dt * 0.25);
  // 距離：家のそば（水面すれすれ）から、少し離れて遠景を眺めるまで
  distT = IDLE.d0 + (Math.max(30, 70 + 50 * n(0.0071, 1.3)) - IDLE.d0) * IDLE.k;
}
