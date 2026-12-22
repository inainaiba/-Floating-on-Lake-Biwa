/* ---------- 画面サイズ ---------- */
// 画面の大きさ（canvas）：窓の大きさが変わったときだけ作り直す
function resize() {
  const w = innerWidth,
    h = innerHeight,
    d = Math.min(devicePixelRatio, QUALITY.pixelMax, MOBILE ? 9 : 1.75) * QUALITY.canvas; // PC の高解像度の画面（Retina・4K）は1.75倍まで（見分けられない細かさは描かない）
  renderer.setPixelRatio(d);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  far.width = w * d;
  far.height = h * d;
  far._dpr = d;
  setRes(resScale / QUALITY.canvas);
}
// 景色を描く大きさ（VIEW。12-renderer.js）：画面のうち、どれだけの細かさで描くか（s：1＝画面と同じ）。描く速さに合わせて 53-frame.js から変える
function setRes(s) {
  VIEW.W = renderer.domElement.width;
  VIEW.H = renderer.domElement.height;
  VIEW.s = Math.min(1, s);
  VIEW.w = Math.max(1, Math.round(VIEW.W * VIEW.s));
  VIEW.h = Math.max(1, Math.round(VIEW.H * VIEW.s));
  // 光の粒などの点の大きさは、画面の点の数で決まるので合わせる（毎コマ大きさを変える窓明かりと道の灯りは、49-frame-sky-light.js で掛ける）
  scene.traverse((o) => {
    if (!o.isPoints || !o.material.isPointsMaterial) return;
    const u = o.material.userData;
    if (u.size0 == null) u.size0 = o.material.size;
    o.material.size = u.size0 * VIEW.s;
  });
}
addEventListener("resize", resize);
document.addEventListener("gesturestart", (e) => e.preventDefault());
resize();
