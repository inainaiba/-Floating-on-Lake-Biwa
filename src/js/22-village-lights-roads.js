// 夜の窓の灯り
// 灯りの暮らし：窓ごとに「灯る暗さ」「消える時刻」「朝に灯る時刻」を持たせ、一斉ではなく一つずつ灯って一つずつ消える。
// 一階（台所・居間）は暗くなりはじめに早く灯って、夜10時ごろから消えていく。二階は遅く灯って、夜更けまで残る。
// 玄関の灯りなど、ひと晩じゅう点いている窓も少し。冬の朝は、早起きの台所が日の出前に灯る
const winGeo = new THREE.BufferGeometry(),
  wp = [],
  wUp = [];
/*窓は家の正面に*/ for (const h of houses)
  if ((((h.x * 7 + h.y * 3) % 10) + 10) % 10 < 8) {
    const fx = -Math.sin(h.rot),
      fz = Math.cos(h.rot),
      up = h.h > 5 && (h.x | 0) % 2 ? 1 : 0;
    for (const o of [-0.25, 0.2]) {
      wp.push(
        h.x * S + Math.cos(h.rot) * h.w * o + fx * h.d * 0.51,
        0.6 + h.ground * S * VEX + 1.6 + up * 2.6,
        h.y * S + Math.sin(h.rot) * h.w * o + fz * h.d * 0.51,
      );
      wUp.push(up);
    }
  }
winGeo.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
{
  // aLit：x＝灯る暗さ（昼の明るさがこれより下がると灯る）、y＝消える時刻（時。24を超えると翌日の夜中）、z＝朝に灯る時刻（灯らない窓は99）
  const n = wp.length / 3,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const up = wUp[i],
      allNight = Math.random() < 0.07;
    a[i * 3] = up ? 0.06 + Math.random() * 0.12 : 0.16 + Math.random() * 0.16;
    a[i * 3 + 1] = allNight ? 40 : up ? 22.3 + Math.pow(Math.random(), 0.8) * 3.6 : 20.8 + Math.random() * 2.8;
    a[i * 3 + 2] = allNight ? 0 : !up && Math.random() < 0.35 ? 4.6 + Math.random() * 1.9 : 99;
  }
  winGeo.setAttribute("aLit", new THREE.Float32BufferAttribute(a, 3));
}
const winU = { uHour: { value: 20 }, uDay: { value: 0 }, uSup: { value: 0 } }; // uSup：夕餉の時刻（夕方〜夜の始め）の強さ 0〜1
{
  const n = wp.length / 3,
    cl = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = Math.random(),
      k = r < 0.22 ? 0 : 0.55 + Math.random() * 0.45;
    const w = Math.random();
    cl[i * 3] = k;
    // 色は電球の暖かい橙。2割は少し白い灯り（蛍光灯）だが、真っ白にはしない
    cl[i * 3 + 1] = k * (w < 0.2 ? 0.86 : 0.7 + Math.random() * 0.1);
    cl[i * 3 + 2] = k * (w < 0.2 ? 0.66 : 0.38 + Math.random() * 0.14);
  }
  winGeo.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3));
}
const windows = new THREE.Points(
  winGeo,
  new THREE.PointsMaterial({
    vertexColors: true,
    color: 0xffffff,
    size: 3.4,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.9,
  }),
);
windows.material.onBeforeCompile = (sh) => {
  sh.uniforms.uHour = winU.uHour;
  sh.uniforms.uDay = winU.uDay;
  sh.uniforms.uSup = winU.uSup;
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec3 aLit;uniform float uHour;uniform float uDay;uniform float uSup;")
    .replace(
      "#include <color_vertex>",
      // 夕方〜夜：暗くなったら灯り、消える時刻まで。夜中（0〜12時）は前の晩の続き。朝：決まった時刻から明るくなるまで
      "#include <color_vertex>\nfloat dark=step(uDay,aLit.x);float h=uHour;float eve=h>=12.?step(h,aLit.y):step(h+24.,aLit.y);float morn=h<12.?step(aLit.z,h):0.;float on=dark*max(eve,morn);vColor*=on;" +
        // 夕餉の窓：夕方〜夜の始め、一階（台所・居間。灯る暗さ aLit.x が高い窓）の灯りを少し橙に、湯気のように少しにじませる
        "float vSup=uSup*step(.155,aLit.x);vColor*=mix(vec3(1.),vec3(1.1,.86,.62),vSup);",
    )
    .replace("gl_PointSize = size;", "gl_PointSize = size*on*(1.+.3*vSup);");
  // 形：点の四角いっぱいに光らせると、白く大きな四角に見える（隣の窓と重なって横長の板にもなる）。
  // 真ん中に小さな窓の明るさを置き、まわりはうすいにじみにする
  sh.fragmentShader = sh.fragmentShader.replace(
    "#include <color_fragment>",
    "#include <color_fragment>\nvec2 q_=abs(gl_PointCoord-.5)*2.;float e_=max(q_.x,q_.y*1.2);diffuseColor.a*=mix(.16*(1.-smoothstep(.4,1.,e_)),1.,1.-smoothstep(.3,.46,e_));",
  );
};
windows.material.customProgramCacheKey = () => "village-windows";
scene.add(windows);
// 岸沿いの道
{
  const pos = [];
  for (let [x1, y1, x2, y2] of roads) {
    {
      let bad = false;
      const L0 = Math.hypot(x2 - x1, y2 - y1) || 1,
        nx0 = (-(y2 - y1) / L0) * 30,
        ny0 = ((x2 - x1) / L0) * 30;
      for (let u = 0; u <= 1 && !bad; u += 0.125)
        for (const s of [-1, 1]) {
          const x = x1 + (x2 - x1) * u + nx0 * s,
            y = y1 + (y2 - y1) * u + ny0 * s;
          if (inLake(x, y) || distShore(x, y) < 15) {
            bad = true;
            break;
          }
        }
      if (bad) continue;
    }
    {
      const ex = (x2 - x1) * 0.12,
        ey = (y2 - y1) * 0.12;
      x1 -= ex;
      y1 -= ey;
      x2 += ex;
      y2 += ey;
    }
    const dx = x2 - x1,
      dy = y2 - y1,
      L = Math.hypot(dx, dy) || 1,
      nx = (-dy / L) * 22,
      ny = (dx / L) * 22;
    pos.push(
      x1 + nx,
      y1 + ny,
      x2 + nx,
      y2 + ny,
      x2 - nx,
      y2 - ny,
      x1 + nx,
      y1 + ny,
      x2 - nx,
      y2 - ny,
      x1 - nx,
      y1 - ny,
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      pos.flatMap((v, i) =>
        i % 2 ? [] : [pos[i] * S, landY(pos[i], pos[i + 1]) + 0.06, pos[i + 1] * S],
      ),
      3,
    ),
  );
  g.computeVertexNormals();
  const rdM = new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({
      color: 0x66655f,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  scene.add(rdM);
}
// 実際の道（20-villages-layout.js の streets）：幅の段ごとの帯。地形の網目は粗いので、約60mごとに区切って地面に沿わせる
{
  const pos = [],
    HW = [9, 11, 16, 22, 26, 30]; // 道の半分の幅（実寸m）：地理院の幅の段 0〜5（作品では家と同じく実物大に見えるよう5倍）
  for (const { w, p } of streets) {
    const hw = HW[Math.min(5, w)];
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[i + 1],
        L = Math.hypot(bx - ax, by - ay);
      if (L < 1) continue;
      const nx = (-(by - ay) / L) * hw,
        ny = ((bx - ax) / L) * hw,
        n = Math.max(1, Math.ceil(L / 60));
      for (let k = 0; k < n; k++) {
        const x1 = ax + ((bx - ax) * k) / n,
          y1 = ay + ((by - ay) * k) / n,
          x2 = ax + ((bx - ax) * (k + 1)) / n,
          y2 = ay + ((by - ay) * (k + 1)) / n;
        if (inLake(x1, y1) || inLake(x2, y2) || inRiver((x1 + x2) / 2, (y1 + y2) / 2)) continue;
        pos.push(x1 + nx, y1 + ny, x2 + nx, y2 + ny, x2 - nx, y2 - ny, x1 + nx, y1 + ny, x2 - nx, y2 - ny, x1 - nx, y1 - ny);
      }
    }
  }
  if (pos.length) {
    // 道の高さは細かい地形（landY）。カメラのまわりの細かい網目の外では、山は粗い地形で描かれるので、
    // 木（17-trees.js の aGdy）と同じく、粗い地形の高さまでの差（aGdy）を描くときに足す。
    // 足さないと、岸近くの急な山（海津・菅浦など）を越える道が、遠くから見て山の上に布のように浮いて見えた
    const g = new THREE.BufferGeometry(),
      v = new Float32Array((pos.length / 2) * 3),
      gd = new Float32Array(pos.length / 2);
    for (let i = 0, j = 0; i < pos.length; i += 2, j += 3) {
      const x = pos[i],
        y = pos[i + 1];
      v[j] = x * S;
      v[j + 1] = landY(x, y) + 0.08;
      v[j + 2] = y * S;
      if (nearAt(x, y) !== null) gd[j / 3] = 0.6 + Math.max(0, terrGrid(x, y, terrHD)) * S * VEX + 0.08 - v[j + 1];
    }
    g.setAttribute("position", new THREE.BufferAttribute(v, 3));
    g.setAttribute("aGdy", new THREE.BufferAttribute(gd, 1));
    g.computeVertexNormals();
    const rm = new THREE.MeshLambertMaterial({ color: 0x6f6d66, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    rm.onBeforeCompile = (sh) => {
      sh.uniforms.uNear = NEAR_U;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform vec4 uNear;attribute float aGdy;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y+=aGdy*(1.-uNear.w*step(max(abs(position.x-uNear.x),abs(position.z-uNear.y)),uNear.z));");
    };
    rm.customProgramCacheKey = () => "road";
    scene.add(new THREE.Mesh(g, rm));
  }
}
