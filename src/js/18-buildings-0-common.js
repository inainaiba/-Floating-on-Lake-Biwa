/* ---------- 建物：10種類（水土空間 note「水上建築」の浮遊型を抽象化） ---------- */
const WOODTX = (() => {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#86643f";
  g.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x += 8) {
    g.fillStyle = "rgba(30,18,8,.35)";
    g.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? 40 : 150},${Math.random() < 0.5 ? 25 : 110},10,.12)`;
    g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 8 + Math.random() * 30);
  }
  for (let i = 0; i < 64; i += 8) {
    g.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.15})`;
    g.fillRect(i, 0, 1, 256);
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? "40,25,10" : "160,120,80"},.18)`;
    g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 6, 1);
  }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  return tx;
})();
const MAT = {
  body: () => new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9, map: G.plTx || null }),
  wood: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, map: WOODTX }),
  dark: () => new THREE.MeshStandardMaterial({ color: 0x34343a, roughness: 0.8 }),
  glass: () =>
    new THREE.MeshStandardMaterial({
      color: 0x8fa9b8,
      roughness: 0.05,
      metalness: 0.25,
      emissive: 0x000000,
      transparent: true,
      opacity: 0.6,
    }),
};
function gable(L, W, H, m) {
  const s = new THREE.Shape([
    new THREE.Vector2(-W / 2, 0),
    new THREE.Vector2(W / 2, 0),
    new THREE.Vector2(0, H),
  ]);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false })
    .translate(0, 0, -L / 2)
    .rotateY(Math.PI / 2);
  return new THREE.Mesh(g, m);
}
const bbox = (w, h, d) => {
  const r = Math.min(0.12, w * 0.08, h * 0.08, d * 0.08),
    s = new THREE.Shape();
  const x = w / 2 - r,
    y = h / 2 - r;
  s.moveTo(-x, -h / 2);
  s.lineTo(x, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y);
  s.lineTo(w / 2, y);
  s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
  s.lineTo(-x, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y);
  s.lineTo(-w / 2, -y);
  s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - 2 * r,
    bevelEnabled: true,
    bevelSize: r,
    bevelThickness: r,
    bevelSegments: 2,
    curveSegments: 2,
  }).translate(0, 0, -(d - 2 * r) / 2);
  g.computeVertexNormals();
  return g;
};
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  // 細すぎる部材は遠目にちらつくので、最小の太さをそろえる
  w = Math.max(w, 0.06);
  h = Math.max(h, 0.06);
  d = Math.max(d, 0.06);
  const o = new THREE.Mesh(w > 0.5 && h > 0.5 && d > 0.5 ? bbox(w, h, d) : new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
};
// 漂い方のパラメータ：draft喫水(流れに乗る) wind受風 align縦横比(向きを揃える速さ) rock揺れやすさ rudder舵 mass重さ reeds=ヨシ帯に入れる
const rod = (a, b, r, m) => {
  const A = new THREE.Vector3(...a),
    Bv = new THREE.Vector3(...b),
    L = A.distanceTo(Bv),
    o = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(r, 0.045), Math.max(r, 0.045), L, 6), m);
  o.position.copy(A).add(Bv).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
  return o;
};
// 細い部材をまとめて並べる道具
const posts = (g, m, pts, y0, y1, r = 0.05) => pts.forEach(([x, z]) => g.add(rod([x, y0, z], [x, y1, z], r, m)));
const ringPts = (R, n, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + (i / n) * Math.PI * 2) * R, Math.sin(a0 + (i / n) * Math.PI * 2) * R]);
const ring = (g, m, R, y, r = 0.03, seg = 64) => {
  const t = new THREE.Mesh(new THREE.TorusGeometry(R, r, 5, seg), m);
  t.rotation.x = Math.PI / 2;
  t.position.y = y;
  g.add(t);
  return t;
};
// 灯り：建物の内側に置く光る面（夜だけ内側から明るくなる）
const glowBox = (g, m, w, h, d, x, y, z) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.glow);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noShadow = true;
  g.add(o);
  return o;
};
// 季節で替わる飾り（庵の軒の風鈴・干し柿など）：作るときに months（0〜11 の月）を付けて登録し、毎コマ、いまの月だけ見せる
let HOUSE_SEASON = [];
const seasonal = (o, months) => {
  o.traverse((c) => c.isMesh && (c.userData.keep = true));
  o.userData.keep = true;
  HOUSE_SEASON.push([o, months]);
  return o;
};
onFrame(131, (f) => {
  for (const [o, ms] of HOUSE_SEASON) o.visible = ms.includes(f.c.month);
});
// 水上建築の一覧（18-buildings-1・-2 が足していく。順番が番号になる）
const BUILDINGS = [];
let glassMats = []; // 夜に灯る窓の材質（組み立てのたびに入れ直す。49-frame-sky-light.js が明るさを変える）
