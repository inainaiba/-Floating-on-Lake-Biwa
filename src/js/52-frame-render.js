/* ---------- 毎フレーム⑤：描画（映り込み → 本描画 → 色の仕上げ） ---------- */
// 数が0の InstancedMesh（季節や時刻で出ない鳥・走っていない電車・灯っていない灯りなど）は描かない。
// 中身がなくても描画の回数（映り込み・影・本描画）だけは増えるため。描く間だけ隠し、描き終えたら戻す（53-frame.js）
let INST = null;
function hideEmpty() {
  if (!INST) {
    INST = [];
    scene.traverse((o) => o.isInstancedMesh && !o.userData.chunkOf && !o.children.length && INST.push(o)); // 区画の子（数は変わらない）は見ない
  }
  const hid = G._hid || (G._hid = []);
  hid.length = 0;
  // 区画ごとの子に分けた物（00-head.js の chunkify）の親は数が0でも隠さない（隠すと子の区画もすべて消える）
  for (const o of INST)
    if (o.visible && o.count === 0) {
      o.visible = false;
      hid.push(o);
    }
  return hid;
}
// 物の位置（行列）の計算は、1コマに1回だけ、自分で行う（00-head.js の updTree）。three.js が描くたびに行う計算は止めてある（12-renderer.js）
function renderFrame(c, W, wxNow, day, sunAngle) {
  {
    const q = 5000 / (QUALITY.waterGrid);
    water.position.x = Math.round(camera.position.x / q) * q;
    water.position.z = Math.round(camera.position.z / q) * q;
  }
  updTree(scene, false); // 物の位置の計算は、1コマに1回だけ（映り込みのために一部を隠す前に）
  fitRT(G.rt, VIEW.W, VIEW.H, VIEW.w, VIEW.h, G.gq.material.uniforms.uSc.value);
  {
    if (!G.rf) {
      G.rf = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapNearestFilter }); // 映り込みは波でにじむので、画面の6〜7割ほどの解像度で描く（画質の表の reflection。1コマおきに描くようにして浮いた分、以前より少し細かくした）
      G.rc = new THREE.PerspectiveCamera();
    }
    const rs = QUALITY.reflection;
    fitRT(G.rf, Math.floor(VIEW.W * rs), Math.floor(VIEW.H * rs), Math.floor(VIEW.w * rs), Math.floor(VIEW.h * rs), waterU.uRfS.value);
    const rc = G.rc;
    const wy = water.position.y;
    camera.updateMatrixWorld();
    // 映り込みは1コマおきに描く。漂いはゆっくりなので、前のコマの絵を「描いたときの視点」（uTM）のまま水面に貼れば、
    // 景色は同じ場所に留まる。指で見回す・建物のまわりを回り込む間も1コマおきのまま、向きの動く速さに合わせてひとまわり広く描いておき（mg）、
    // 視点の動いた分は水面の材質で補う（uRfT、14-water-*.js）。広く描いた分や補える分を超えて動いたコマは、待たずに描き直す。
    // 影の描き直し（下）は偶数のコマなので、奇数のコマに描いて、1コマの重さをならす。
    // 確認用に時計を止めているとき（G.tFix）は毎コマ描く（撮るたびに同じ絵になるように）
    const RL = G._rfL || (G._rfL = { p: new THREE.Vector3(), d: new THREE.Vector3(), d1: new THREE.Vector3(), fov: 0, w: 0, h: 0, mg: 0, near: 0, n: 0 }),
      rdir = G._dir || (G._dir = new THREE.Vector3());
    camera.getWorldDirection(rdir);
    const lazyRf = G.tFix == null || G.rfSkipTest; // rfSkipTest：確認用（時計を止めたまま、1コマおきの描き方を確かめる）
    // 空を仰いで、画面の下の端も水平より上を向いているとき（水面が画面にない）は、映り込みを描かない
    const skyOnly = lazyRf && rdir.y > Math.sin((camera.fov / 2 + 3) * THREE.MathUtils.DEG2RAD);
    // 真下近くを見下ろして、画面の上の端も水平より35°以上下を向いているとき：水面に映るのは高い空だけなので、映り込みの景物は描かず、
    //   映り込みの画像を空（透明）にしておく（水面の空の色は、水面の材質が自分で出す）
    const downOnly = lazyRf && -rdir.y > Math.sin((camera.fov / 2 + 35) * THREE.MathUtils.DEG2RAD);
    if (downOnly && !G.rfEmpty && G.rf.width > 1) {
      const cc0 = renderer.getClearColor(G._cc0 || (G._cc0 = new THREE.Color())),
        ca0 = renderer.getClearAlpha();
      renderer.setRenderTarget(G.rf);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.setRenderTarget(null);
      renderer.setClearColor(cc0, ca0);
      G.rfEmpty = true;
      RL.w = 0; // 見下ろすのをやめたら、すぐ描き直す
    }
    // 1コマで向きが変わった角度（ラジアン）と、映り込む物までのいちばん近い距離（岸・水上建築。10コマに1回調べる）
    const angle = (a, b) => 2 * Math.asin(Math.min(1, a.distanceTo(b) / 2)),
      turn = angle(RL.d1, rdir);
    RL.d1.copy(rdir);
    if (RL.n++ % 10 === 0) {
      RL.near = distShore(camera.position.x / S, camera.position.z / S, 2400) * S;
      for (const o of Object.values(G.halls || {})) if (o) RL.near = Math.min(RL.near, Math.hypot(o.x - camera.position.x, o.z - camera.position.z));
    }
    const moved = RL.p.distanceTo(camera.position);
    const doRefl =
      !skyOnly &&
      !downOnly &&
      (!lazyRf ||
        (G.shTick || 0) % 2 === 0 || // この後で1つ進むので、ここで偶数なら「奇数のコマ」
        RL.w !== G.rf.width ||
        RL.h !== G.rf.height ||
        Math.abs(RL.fov - camera.fov) > 0.3 ||
        moved > Math.max(0.5, Math.min(4, RL.near * 0.03)) || // 岸が遠いほど、動いても映り込みはずれない
        angle(RL.d, rdir) > RL.mg);
    // 使い回すコマ：岸までの距離の2倍を、遠くの物の見立ての距離にする（岸から山までのずれがいちばん小さくなる）
    waterU.uRfT.value.set(doRefl || moved < 0.01 ? 0 : Math.max(60, RL.near * 2), moved);
    if (doRefl) {
    G.rfEmpty = false;
    RL.p.copy(camera.position);
    RL.d.copy(rdir);
    RL.fov = camera.fov;
    RL.w = G.rf.width;
    RL.h = G.rf.height;
    const dir = rdir;
    rc.position.set(camera.position.x, 2 * wy - camera.position.y, camera.position.z);
    rc.up.set(0, 1, 0);
    rc.lookAt(rc.position.x + dir.x, rc.position.y - dir.y, rc.position.z + dir.z);
    // 前のコマの絵を使い回す間に視点が動いても端が欠けないよう、ひとまわり広く描く（止まっているときも少し、向きが動いている間はその速さに合わせて6度まで）
    {
      const tv = Math.tan((camera.fov * THREE.MathUtils.DEG2RAD) / 2),
        th = tv * camera.aspect,
        wide = (t) => Math.max(t * 1.06, Math.tan(Math.atan(t) + RL.mg));
      RL.mg = Math.max(0.012, Math.min(0.105, turn * 1.3));
      const wv = lazyRf ? wide(tv) : tv,
        wh = lazyRf ? wide(th) : th;
      rc.fov = 2 * THREE.MathUtils.RAD2DEG * Math.atan(wv);
      rc.aspect = wh / wv;
    }
    rc.near = camera.near;
    rc.far = camera.far;
    rc.updateProjectionMatrix();
    rc.updateMatrixWorld();
    waterU.uTM.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(rc.projectionMatrix)
      .multiply(rc.matrixWorldInverse);
    // 映り込みを描く間は、水面の材質を使うもの（湖・内湖）を隠す。
    // 隠さないと、描いている最中の映り込みの画像を自分で読むことになる（WebGL のフィードバックループ）
    const vis = [water.visible, skyDome.visible],
      inner = (G.innerMeshes || []).map((m) => m.visible);
    water.visible = false;
    skyDome.visible = false;
    for (const m of G.innerMeshes || []) m.visible = false;
    // 映り込みには、小さなもの（石・草・生け垣・粒）を描かない。水面では見分けられず、描く量だけが増えるので
    if (!G.noRefl) {
      G.noRefl = [];
      scene.traverse((o) => {
        if (o.isPoints || o.userData.noRefl) return G.noRefl.push(o); // noRefl：水面に貼りつく帯（航跡など）。映り込みに描くと暗い帯になる
        if (!o.isInstancedMesh || (!o.count && o.children.length)) return; // 数が 0 で中身のある物は、区画に分けた後の空の入れ物（隠すと、中の区画がまるごと水に映らない）
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere.radius * (o.material.transparent ? 1 : instScale(o)) < 1.6) G.noRefl.push(o); // 透ける板（地面の影など）と、置いた大きさが約1.6より小さい物（小物・草・石）。形は1の大きさで作り、家ごとに伸ばして置く壁や屋根があるので、伸ばした後の大きさで
      });
    }
    const nrVis = G._nrVis || (G._nrVis = []);
    nrVis.length = 0;
    for (const o of G.noRefl) nrVis.push(o.visible);
    for (const o of G.noRefl) o.visible = false;
    // 映り込みには遠い区画の景物（家・森・ヨシなど）を描かない。水面では波でにじんで見分けられないため（山並みと空は描く）
    const far2 = (QUALITY.reflFar * S) ** 2,
      cp = camera.position,
      farHid = G._farHid || (G._farHid = []);
    farHid.length = 0;
    for (const c of G.chunks) {
      if (!c.visible || c.userData.farRefl) continue; // farRefl：遠くでも水に映す物（南湖の街。高い塔の姿は、離れても分かる）
      const w = chunkCenter(c),
        d2 = (w.x - cp.x) ** 2 + (w.z - cp.z) ** 2,
        lf = c.userData.lodFar ? (c.userData.lodFar * 0.28 + c.boundingSphere.radius) ** 2 : Infinity; // 小さな物は、映り込みではもっと近くまで（波でにじむ。本描画の3割ほどの距離まで）
      if (d2 > far2 || d2 > lf) {
        c.visible = false;
        farHid.push(c);
      }
    }
    const cc = renderer.getClearColor(G._cc || (G._cc = new THREE.Color())),
      ca = renderer.getClearAlpha();
    renderer.setClearColor(0, 0);
    // 水面より下を切り取る：カメラの手前の面（near）を水面に重ねる（斜めの投影）。
    // 以前は renderer.clippingPlanes で切っていたが、切る面の有無が映り込みと本描画で入れ替わるたびに、
    // three.js が全部の材質の描き方を確かめ直し（毎コマ2回）、毎コマの計算の3割ほどを使っていた
    {
      const pl = G._clipP || (G._clipP = new THREE.Plane()),
        cv = G._clipV || (G._clipV = new THREE.Vector4()),
        qv = G._clipQ || (G._clipQ = new THREE.Vector4()),
        e = rc.projectionMatrix.elements;
      pl.normal.set(0, 1, 0);
      pl.constant = -wy + 0.05;
      pl.applyMatrix4(rc.matrixWorldInverse);
      cv.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      qv.set((Math.sign(cv.x) + e[8]) / e[0], (Math.sign(cv.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      cv.multiplyScalar(2 / cv.dot(qv));
      e[2] = cv.x;
      e[6] = cv.y;
      e[10] = cv.z + 1;
      e[14] = cv.w;
      rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    }
    renderer.setRenderTarget(G.rf);
    renderer.clear();
    G.groveLod(true); // 山の森も
    G.reedLod(true); // 映り込みのヨシは、少ない板で
    TERR_RF.value = 1; // 映り込みの山肌は、細かい模様を省く（16-terrain-1-colors.js）
    renderer.render(scene, rc);
    G.reedLod(false);
    G.groveLod(false);
    TERR_RF.value = 0;
    renderer.setRenderTarget(null);
    renderer.setClearColor(cc, ca);
    water.visible = vis[0];
    skyDome.visible = vis[1];
    (G.innerMeshes || []).forEach((m, i) => (m.visible = inner[i]));
    G.noRefl.forEach((o, i) => (o.visible = nrVis[i]));
    for (const c of farHid) c.visible = true;
    } // doRefl
    waterU.uRefl.value = G.rf.texture;
    waterU.uRfP.value = G.rf.height;
    waterU.uWy.value = wy;
    waterU.uCalm.value = Math.max(0, 1 - W.s / 6) * (wxNow.rain > 0.3 ? 0.3 : 1);
    WVF.update(waterU.uT2.value);
    SHORE.update();
    trailBound();
  }
  // 影：家や木は動かず、太陽はゆっくり動くので、2フレームに1回で足りる。映り込みの描画では描き直さない
  //（以前は映り込みと本描画の2回、毎フレーム描いていた）
  //   さらに、カメラも建物もほとんど動いていない間は4コマに1回、日が沈んでいる間（影がほとんど見えない）は6コマに1回にする
  {
    const cp = camera.position,
      q = camera.quaternion,
      L = G._shL || (G._shL = [0, 0, 0, 0, 0, 0, 0]),
      mv = Math.abs(cp.x - L[0]) + Math.abs(cp.y - L[1]) + Math.abs(cp.z - L[2]) + (Math.abs(q.x - L[3]) + Math.abs(q.y - L[4]) + Math.abs(q.z - L[5]) + Math.abs(q.w - L[6])) * 40;
    L[0] = cp.x;
    L[1] = cp.y;
    L[2] = cp.z;
    L[3] = q.x;
    L[4] = q.y;
    L[5] = q.z;
    L[6] = q.w;
    const still = mv < 0.02 && Math.hypot(B.vx || 0, B.vy || 0) < 0.02,
      every = G.tFix != null ? 1 : sunAngle < -0.08 ? (still ? 60 : (G.moonLit || 0) > 0.5 ? 6 : 12) : still ? 4 : 2; // 夜（月明かりの淡い影だけ）は、止まっている間は約1秒に1回、月の暗い夜は12コマに1回 // 偶数だけ（映り込みを描く奇数のコマと重ねない）。確認用に時計を止めているときは毎コマ（撮る瞬間で影が変わらないように）
    G.shTick = (G.shTick || 0) + 1;
    if (G.shTick % every === 0) renderer.shadowMap.needsUpdate = true;
  }
  // 立体的な入道雲のパノラマ（13-sky-1-clouds.js の G.skyCu）：毎コマ、縦の短冊をひとつずつ描き直す（一回りで全体が新しくなる）。
  // 時刻が飛んだとき・雲の量や日の向きが急に変わったとき・雲が出はじめたときは、全体を描き直す。入道雲のない空では描かない
  if (G.skyCu) {
    const K = G.skyCu,
      on = skyU.uCu.value > 0.01 && skyDome.visible;
    skyU.uCuOn.value = on ? 1 : 0;
    if (on) {
      const sd = skyU.uSunD.value,
        sig = [skyU.uT.value, skyU.uCu.value, sd.x, sd.y, sd.z, skyU.uDark.value],
        o = K.sig,
        full = !o || Math.abs(sig[0] - o[0]) > 2 || Math.abs(sig[1] - o[1]) > 0.02 || Math.abs(sig[2] - o[2]) + Math.abs(sig[3] - o[3]) + Math.abs(sig[4] - o[4]) > 0.01 || Math.abs(sig[5] - o[5]) > 0.02;
      K.sig = sig;
      const rt = K.rt;
      if (full) rt.scissorTest = false;
      else {
        const w = Math.ceil(K.PW / K.NS);
        rt.scissor.set(K.k * w, 0, w, K.PH);
        rt.scissorTest = true;
        K.k = (K.k + 1) % K.NS;
      }
      const nu = renderer.shadowMap.needsUpdate; // 影の描き直しは本描画で（雲の画では使わない）
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.render(K.scene, G.gc);
      renderer.shadowMap.needsUpdate = nu;
      rt.scissorTest = false;
    } else K.sig = null; // 次に雲が出たときは全体を描き直す
  }
  renderer.setRenderTarget(G.rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderPost(c, wxNow, day, sunAngle);
}
