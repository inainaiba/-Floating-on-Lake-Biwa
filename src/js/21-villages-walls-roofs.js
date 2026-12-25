/* ---------- 湖岸集落：壁と窓の模様、家並みの組み立て、庭木と草地 ---------- */
// 窓の並びを4種類：腰窓3つ、腰窓2つと小窓、掃き出しの格子戸、高窓と格子
function wallVar(g, ox, k, upper) {
  const w = 128,
    h = 128;
  g.save();
  g.translate(ox, 0);
  g.fillStyle = "#e6e0d4";
  g.fillRect(0, 0, w, h);
  if (!upper) {
    g.fillStyle = "#83705c";
    g.fillRect(0, h * 0.82, w, h * 0.18);
  }
  if (k % 2) {
    g.fillStyle = "#776551";
    g.fillRect(0, h * 0.45, w, h * 0.37);
    for (let x = 0; x < w; x += 6) {
      g.fillStyle = "rgba(0,0,0,.25)";
      g.fillRect(x, h * 0.45, 1, h * 0.37);
    }
  }
  g.fillStyle = "rgba(0,0,0,.18)";
  g.fillRect(0, 0, w, 5);
  g.fillStyle = "rgba(0,0,0,.18)";
  g.fillRect(0, h * 0.2, w, 2);
  const win = (x, y, ww, hh, lat) => {
    g.fillStyle = "#4a5560";
    g.fillRect(x, y, ww, hh);
    g.fillStyle = "rgba(200,215,225,.25)";
    g.fillRect(x, y, ww, hh * 0.3);
    g.strokeStyle = "#cfc8b8";
    g.lineWidth = 2.5;
    g.strokeRect(x, y, ww, hh);
    g.beginPath();
    g.moveTo(x + ww / 2, y);
    g.lineTo(x + ww / 2, y + hh);
    g.stroke();
    if (lat) {
      g.strokeStyle = "#5a4634";
      g.lineWidth = 1.6;
      for (let i = x + 3; i < x + ww; i += 4) {
        g.beginPath();
        g.moveTo(i, y);
        g.lineTo(i, y + hh);
        g.stroke();
      }
    }
  };
  if (k === 0) {
    for (let i = 0; i < 3; i++) win(10 + i * 40, h * 0.28, 26, h * 0.34);
  } else if (k === 1) {
    win(12, h * 0.28, 34, h * 0.34);
    win(58, h * 0.28, 34, h * 0.34);
    win(104, h * 0.3, 14, h * 0.16);
  } else if (k === 2) {
    if (upper) {
      win(16, h * 0.3, 40, h * 0.3);
      win(72, h * 0.3, 40, h * 0.3);
    } else {
      win(8, h * 0.24, 50, h * 0.58, true);
      win(70, h * 0.24, 50, h * 0.58);
    }
  } else {
    win(14, h * 0.26, 30, h * 0.14);
    win(84, h * 0.26, 30, h * 0.14);
    win(50, h * 0.42, 28, h * 0.4, true);
  }
  g.fillStyle = "rgba(0,0,0,.06)";
  for (let i = 0; i < w; i += 6) g.fillRect(i, 0, 1, h);
  const gr = g.createLinearGradient(0, h * 0.6, 0, h);
  gr.addColorStop(0, "rgba(60,50,40,0)");
  gr.addColorStop(1, "rgba(60,50,40,.25)");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,.35)";
  g.fillRect(0, 0, w, 5);
  g.restore();
}
const wallAt = cvTex(512, 128, (g) => {
  for (let k = 0; k < 4; k++) wallVar(g, k * 128, k, false);
});
const wallAt2 = cvTex(512, 256, (g) => {
  for (let k = 0; k < 4; k++) {
    g.save();
    g.translate(0, 0);
    g.scale(1, 1);
    wallVar(g, k * 128, k, true);
    g.restore();
    g.save();
    g.translate(0, 128);
    wallVar(g, k * 128, (k + 1) % 4, false);
    g.restore();
  }
});
function atlasMat(tx) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map: tx });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aVar;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv.x=(fract(vMapUv.x*.9999)+aVar)*.25;");
    // 湖面と空からの照り返し：日陰の壁でも、板目と漆喰の違いが見えるように
    Object.assign(sh.uniforms, LITE);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uLH;")
      .replace("#include <opaque_fragment>", "outgoingLight+=diffuseColor.rgb*uLH*.26;\n#include <opaque_fragment>");
  };
  return m;
}
const wallM2 = atlasMat(wallAt2);
const wallGA = wallG.clone(),
  wallGB = wallG.clone();
{
  const v = new Float32Array(houses.length);
  houses.forEach((h, i) => (v[i] = Math.floor((h.roof * 13 + h.w * 0.37) % 4)));
  wallGA.setAttribute("aVar", new THREE.InstancedBufferAttribute(v, 1));
  wallGB.setAttribute("aVar", new THREE.InstancedBufferAttribute(v.slice(), 1));
}
// 瓦や板壁の家として描くのは、住宅と納屋だけ（物置・工場・鉄筋の建物は 21b-building-kinds.js）
const plainHouse = (h) => !h.kind || h.kind === "house" || h.kind === "barn";
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
// 今の家：明るい外壁（サイディング）と、スレートや金属の屋根
const MODERN_WALL = [0xe9e6df, 0xdcd9d2, 0xcfd3d6, 0xe6dcc6, 0xdac9bc, 0xb9b0a5, 0x8f8c88, 0xd2c2a8],
  MODERN_ROOF = [0x6e7680, 0x7a736c, 0x867364, 0x686f77, 0x979da2, 0x6d7b88, 0x767f88, 0x966050, 0x838b92, 0x607e98];
// ---- 遠くの家は、箱と屋根だけの簡略形（21c-town-far.js）に切り替える ----
// 家の形は部品が十いくつ（壁・屋根・腰屋根・妻壁・軒・棟…）あり、遠くの町の区画でも部品ごとに描いていた。
// カメラから TOWN_SW（実寸約4km。家が画面で10点ほど）より遠い家は、1つの簡略形にまとめて1回で描く。
// 境目は家ごとに ±15% ずらして、輪の形の切り替わりが見えないようにする（同じ家は近い形と簡略形で同じ境目）
const TOWN_SW = 800,
  townU = { uTSw: { value: TOWN_SW }, uTCam: { value: new THREE.Vector2(1e9, 1e9) } };
function townCut(m, far = false) {
  const base = m.onBeforeCompile,
    key = m.hasOwnProperty("customProgramCacheKey") ? m.customProgramCacheKey() : String(base);
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    Object.assign(sh.uniforms, townU);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTSw;uniform vec2 uTCam;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n" +
          "{vec4 o_=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float h_=fract(sin(dot(floor(o_.xz*4.),vec2(12.9898,78.233)))*43758.5453);" +
          `if((distance(o_.xz,uTCam)-uTSw*(.85+.3*h_))${far ? "<" : ">"}0.)gl_Position=vec4(0.,0.,2.,1.);}`,
      );
  };
  m.customProgramCacheKey = () => key + (far ? "|townFar" : "|townNear");
  return fitGround(m); // 粗い地形の所では、描かれる地面の高さに合わせる（16-terrain-2b-fit.js）
}
// 区画ごとの見え隠れ（53-frame.js）：近い形の区画は境目より先を描かない
const townNear = (...ms) => ms.forEach((o) => (o.userData.townNear = true));
// 家の屋根の材質（湖岸の大きな屋根 24-shore-landmarks.js と分ける）
const roofMH = noRnd(() => new THREE.MeshLambertMaterial({ color: 0xffffff, map: roofM.map, side: THREE.DoubleSide }));
roofMH.onBeforeCompile = roofM.onBeforeCompile;
townCut(roofMH);
const walls = new THREE.InstancedMesh(wallGA, townCut(atlasMat(wallAt)), houses.length),
  walls2 = new THREE.InstancedMesh(wallGB, townCut(wallM2), houses.length),
  roofs = new THREE.InstancedMesh(roofHip, roofMH, houses.length),
  roofs2 = new THREE.InstancedMesh(roofGab, roofMH, houses.length),
  skirt = new THREE.InstancedMesh(roofHip, roofMH, houses.length);
townNear(walls, walls2, roofs, roofs2, skirt);
{
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    c = new THREE.Color();
  houses.forEach((h, i) => {
    if (!plainHouse(h)) {
      for (const m of [walls, walls2, roofs, roofs2, skirt]) m.setMatrixAt(i, ZERO_M);
      return;
    }
    const gy = 0.6 + h.ground * S * VEX;
    q.setFromEuler(e.set(0, -h.rot, 0));
    M.compose(new THREE.Vector3(h.x * S, gy, h.y * S), q, new THREE.Vector3(h.w, h.h, h.d));
    {
      const two = h.h > 5;
      (two ? walls2 : walls).setMatrixAt(i, M);
      (two ? walls : walls2).setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
    }
    {
      const wc =
        // 焼杉・古びた板・漆喰・土壁・風雨にさらされて銀鼠になった板（日陰でも板目が見える明るさに）
        h.roof < 0.15
          ? 0x75685b
          : h.roof < 0.3
            ? 0x968471
            : h.roof < 0.44
              ? 0xece6da
              : h.roof < 0.72
                ? 0xc9c0b0
                : 0xa39a8c;
      const wc2 = h.modern ? MODERN_WALL[Math.floor(h.roof * 97) % MODERN_WALL.length] : wc;
      walls2.setColorAt(i, new THREE.Color(wc2));
      h.fc = [wc2, 0, ROOF_H.gab * h.d * (h.modern ? 0.62 : 0.95)]; // 簡略形の壁の色・屋根の色・屋根の高さ（21c-town-far.js）
      walls.setColorAt(i, c.set(wc2));
    }
    M.compose(new THREE.Vector3(h.x * S, gy + h.h, h.y * S), q, new THREE.Vector3(h.d, h.w * 0.75, h.w));
    // 屋根は棟を長手方向に。ExtrudeはZ方向に伸びるので、幅dで回転を合わせる
    const hip = (h.roof * 7) % 1 < 0.5 && !h.modern; // 今の家は切妻（屋根の勾配もゆるく）
    M.compose(new THREE.Vector3(h.x * S, gy + h.h, h.y * S), q, new THREE.Vector3(h.w, h.d * (h.modern ? 0.62 : 0.95), h.d));
    (hip ? roofs : roofs2).setMatrixAt(i, M);
    const Z = new THREE.Matrix4().makeScale(0, 0, 0);
    (hip ? roofs2 : roofs).setMatrixAt(i, Z);
    if (h.h > 5) {
      M.compose(
        new THREE.Vector3(h.x * S, gy + 3, h.y * S),
        q,
        new THREE.Vector3(h.w * 1.02, h.d * 0.35, h.d * 1.04),
      );
      skirt.setMatrixAt(i, M);
    } else skirt.setMatrixAt(i, Z);
    roofs.setColorAt(
      i,
      c
        .set(
          roofReal(h, h.roof) ??
          (h.modern
            ? MODERN_ROOF[Math.floor(h.roof * 53) % MODERN_ROOF.length]
            : h.north
            ? h.roof < 0.85
              ? [0x737b84, 0x7d858d, 0x888f95][Math.floor(h.roof * 3.5) % 3]
              : 0x6b4a3a
            : h.south
              ? ROOF_COLS[Math.floor(h.roof * 8) % 8]
              : h.roof < 0.82
                ? ROOF_COLS[Math.floor(h.roof * 5)]
                : ROOF_COLS[5 + (Math.floor((h.roof - 0.82) / 0.06) % 3)]),
        )
        .offsetHSL(0, 0, (((h.w * 13) % 10) - 5) * 0.006),
    );
    h.fc[1] = c.getHex();
  });
}
for (let i = 0; i < houses.length; i++) {
  const cc = new THREE.Color();
  roofs.getColorAt(i, cc);
  roofs2.setColorAt(i, cc);
  skirt.setColorAt(i, cc.clone().multiplyScalar(0.94));
}
for (const m of [walls, walls2, roofs, roofs2, skirt]) {
  m.castShadow = QUALITY.treeShadow;
  m.receiveShadow = QUALITY.treeShadow;
}
for (const o of [walls, walls2, roofs, roofs2, skirt]) {
  o.castShadow = true;
  o.receiveShadow = true;
}
scene.add(walls, walls2, joinInst([roofs, skirt]), roofs2); // 下屋は、寄棟の屋根と同じ形・同じ材質
const houseBits = []; // 家の小さな箱（軒の裏・戸・室外機・棟瓦・物置）。この部品の終わりで1つにまとめる
{
  // 妻壁：切妻屋根の下側の線（軒の出と、わずかな反り）に沿う形。屋根から突き出ないよう、少し下げる
  const gp = [],
    gu = [],
    N = 8,
    top = Array.from({ length: N + 1 }, (_, i) => {
      const z = i / N - 0.5,
        u = 1 - Math.abs(z) / 0.7; // 0.7：軒の先（roofGeom の ez）
      return [Math.max(0, ROOF_H.gab * u + roofSag(u) - 0.012), z];
    });
  for (const sx of [-1, 1])
    for (let i = 0; i < N; i++) {
      const [y0, z0] = top[i],
        [y1, z1] = top[i + 1],
        Q = [[0, z0], [y0, z0], [y1, z1], [0, z1]];
      for (const k of sx > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        gp.push(sx * 0.5, ...Q[k]);
        gu.push(Q[k][1] + 0.5, Q[k][0] / ROOF_H.gab);
      }
    }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
  gg.setAttribute("uv", new THREE.Float32BufferAttribute(gu, 2));
  gg.computeVertexNormals();
  const GW = new THREE.InstancedMesh(
      gg,
      townCut(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })),
      houses.length,
    ),
    M = new THREE.Matrix4(),
    c = new THREE.Color();
  townNear(GW);
  houses.forEach((h, i) => {
    const hip = (h.roof * 7) % 1 < 0.5 && !h.modern;
    if (hip || !plainHouse(h)) {
      M.makeScale(0, 0, 0);
    } else
      M.compose(
        new THREE.Vector3(h.x * S, 0.6 + h.ground * S * VEX + h.h, h.y * S),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
        new THREE.Vector3(h.w, h.d * (h.modern ? 0.62 : 0.95), h.d),
      );
    GW.setMatrixAt(i, M);
    walls.getColorAt(i, c);
    GW.setColorAt(i, c.clone().multiplyScalar(0.92));
  });
  scene.add(GW);
}
{
  const eb = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.25, 1),
      new THREE.MeshLambertMaterial({ color: 0x2a2622 }),
      houses.length,
    ),
    M = new THREE.Matrix4();
  houses.forEach((h, i) => {
    if (!plainHouse(h)) return eb.setMatrixAt(i, ZERO_M);
    M.compose(
      new THREE.Vector3(h.x * S, 0.6 + h.ground * S * VEX + h.h - 0.12, h.y * S),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(h.w * 1.04, 1, h.d * 1.04),
    );
    eb.setMatrixAt(i, M);
  });
  houseBits.push(eb);
}
{
  const dr = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.6, 2.1, 0.08).translate(0, 1.05, 0),
      new THREE.MeshLambertMaterial({ color: 0x4a3a2c }),
      houses.length,
    ),
    M = new THREE.Matrix4();
  houses.forEach((h, i) => {
    if (!plainHouse(h)) return dr.setMatrixAt(i, ZERO_M);
    const fx = -Math.sin(h.rot),
      fz = Math.cos(h.rot);
    M.compose(
      new THREE.Vector3(
        h.x * S + fx * h.d * 0.505 + Math.cos(h.rot) * h.w * 0.35,
        0.6 + h.ground * S * VEX,
        h.y * S + fz * h.d * 0.505 + Math.sin(h.rot) * h.w * 0.35,
      ),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(1, 1, 1),
    );
    dr.setMatrixAt(i, M);
  });
  houseBits.push(dr);
}
{
  const ac = houses.filter((_, i) => i % 3 === 1),
    I = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.8, 0.6, 0.35),
      new THREE.MeshLambertMaterial({ color: 0xd8d8d2 }),
      ac.length,
    ),
    M = new THREE.Matrix4();
  ac.forEach((h, i) => {
    const fx = -Math.sin(h.rot),
      fz = Math.cos(h.rot);
    M.compose(
      new THREE.Vector3(
        h.x * S - fx * (h.d * 0.5 + 0.3),
        0.6 + h.ground * S * VEX + 0.4,
        h.y * S - fz * (h.d * 0.5 + 0.3),
      ),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(1, 1, 1),
    );
    I.setMatrixAt(i, M);
  });
  houseBits.push(I);
}
{
  const rg = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.35, 0.45),
      new THREE.MeshLambertMaterial({ color: 0xb4b4b4 }), // 棟瓦：屋根と同じ色を、少し暗く
      houses.length,
    ),
    M = new THREE.Matrix4(),
    c = new THREE.Color();
  houses.forEach((h, i) => {
    const hip = (h.roof * 7) % 1 < 0.5 && !h.modern;
    roofs.getColorAt(i, c);
    rg.setColorAt(i, c);
    if (!plainHouse(h)) return rg.setMatrixAt(i, ZERO_M);
    M.compose(
      new THREE.Vector3(h.x * S, 0.6 + h.ground * S * VEX + h.h + h.d * (h.modern ? 0.62 : 0.95) * (hip ? ROOF_H.hip : ROOF_H.gab) + 0.04, h.y * S),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(hip ? h.w * 0.52 : h.w * 1.16, 1, 1),
    );
    rg.setMatrixAt(i, M);
  });
  houseBits.push(rg);
}
{
  const sh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      townCut(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })),
      houses.length,
    ),
    M = new THREE.Matrix4();
  houses.forEach((h, i) => {
    M.compose(
      new THREE.Vector3(h.x * S + 0.8, landY(h.x, h.y) + 0.02, h.y * S + 0.8), // 田や道の上に落ちるよう、地面の少し上に
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(h.w * 1.4, 1, h.d * 1.4),
    );
    sh.setMatrixAt(i, M);
  });
  townNear(sh); // 家の下の影も、遠くの簡略形の家では描かない
  scene.add(sh);
}
{
  const gt = houses.filter((_, i) => i % 3 === 0);
  cardForest(
    "broad",
    gt.map((h, i) => {
      const x = h.x + (Math.cos(h.rot + 1.6) * 7) / S,
        y = h.y + (Math.sin(h.rot + 1.6) * 7) / S;
      return [x, y, landY(x, y), 0.55 + ((i * 37) % 10) / 22, i * 0.37];
    }),
    9,
    9,
    QUALITY.nearTrees[0],
    QUALITY.nearTrees[1],
    QUALITY.treeShadow,
  );
}
{
  const hd = [];
  for (const [x1, y1, x2, y2] of roads) {
    if (inLake(x1, y1) || inLake(x2, y2)) continue;
    const L = Math.hypot(x2 - x1, y2 - y1);
    for (let s = 0; s < L; s += 40) {
      const x = x1 + ((x2 - x1) * s) / L,
        y = y1 + ((y2 - y1) * s) / L,
        nx = -(y2 - y1) / L,
        ny = (x2 - x1) / L;
      hd.push([x + nx * 30, y + ny * 30, Math.atan2(y2 - y1, x2 - x1)]);
    }
  }
  const H = new THREE.InstancedMesh(
    lumpy(1, rnd(12), QUALITY.hedgeDetail, 0.12).scale(1.8, 0.6, 0.7).translate(0, 0.5, 0), // 生け垣：細かさを1段落とす（数が多いので。低画質ではもう1段）
    NEAR_TREE_MAT(),
    hd.length,
  );
  H.material.vertexColors = false;
  fitGround(H.material);
  H.material.color.set(0x8fae72);
  const M = new THREE.Matrix4();
  hd.forEach(([x, y, r], i) => {
    // 生け垣は家のそばの平らな所だけ（森の斜面や浜にまで並び、半分埋まって黒い穴のように見えたため。2026年12月）
    if (inLake(x, y) || distShore(x, y, 70) < 60 || !houseNear(x, y, 110) || inRiver(x, y) || luNearest(x, y, 90, [2, 3, 4]) || Math.abs(landY(x + 40, y) - landY(x - 40, y)) + Math.abs(landY(x, y + 40) - landY(x, y - 40)) > 4) {
      M.makeScale(0, 0, 0);
    } else
      M.compose(
        new THREE.Vector3(x * S, landY(x, y) - 0.5, y * S),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -r, 0)),
        new THREE.Vector3(1, 1, 1),
      );
    H.setMatrixAt(i, M);
  });
  scene.add(H);
}
{
  const pl = [];
  roads.forEach(([x1, y1, x2, y2], i) => {
    if (i % 2 || inLake(x1, y1)) return;
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    pl.push([x1 - ((y2 - y1) / L) * 28, y1 + ((x2 - x1) / L) * 28]);
  });
  {
    const sg = new THREE.BufferGeometry();
    sg.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        pl.flatMap(([x, y]) => [x * S, landY(x, y) + 6.2, y * S]),
        3,
      ),
    );
    G.street = new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        color: 0xfff0d0,
        size: 2.4,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    fitGround(G.street.material);
    scene.add(G.street);
  }
  const P = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.1, 6.5, 5).translate(0, 3.25, 0).toNonIndexed(),
      fitGround(new THREE.MeshLambertMaterial({ color: 0x8a857c })),
      pl.length,
    ),
    M = new THREE.Matrix4();
  pl.forEach(([x, y], i) => {
    if (inLake(x, y) || distShore(x, y, 20 + 10) < 20) {
      M.makeScale(0, 0, 0);
      P.setMatrixAt(i, M);
      return;
    }
    M.makeTranslation(x * S, landY(x, y), y * S);
    P.setMatrixAt(i, M);
  });
  scene.add(P);
}
{
  const R2 = rnd(71),
    gs = [];
  for (let i = 0; i < outer.length - 1 && gs.length < 6000; i++) {
    const a = outer[i],
      b = outer[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / L,
      ny = (b[0] - a[0]) / L;
    if (inLake(a[0] + nx * 60, a[1] + ny * 60)) {
      nx = -nx;
      ny = -ny;
    }
    for (let s = 0; s < L; s += 30) {
      const q = 25 + R2() * 120,
        x = a[0] + ((b[0] - a[0]) * s) / L + nx * q,
        y = a[1] + ((b[1] - a[1]) * s) / L + ny * q;
      if (!inLake(x, y) && !inReeds(x, y) && landY(x, y) > 0.75) gs.push([x, y, R2()]); // 波の寄せる所には生えない
    }
  }
  const grassTex = cvTex(64, 64, (g, w, h) => {
    for (let i = 0; i < 46; i++) {
      // 浜の草：灰みのある緑。中ほどが高く、両端は低くまばらに
      const x = 32 + (Math.random() + Math.random() - 1) * 27,
        k = 0.75 + (0.4 * i) / 46;
      g.strokeStyle = `rgb(${[132 + Math.random() * 34, 142 + Math.random() * 26, 104 + Math.random() * 14].map((v) => (v * k) | 0)})`;
      g.lineWidth = 1 + Math.random() * 0.9;
      g.beginPath();
      g.moveTo(x, 64);
      g.quadraticCurveTo(
        x + (Math.random() - 0.5) * 10,
        40,
        x + (Math.random() - 0.5) * 18,
        10 + Math.random() * 26 + Math.abs(x - 32) * 0.75,
      );
      g.stroke();
    }
  });
  const gGeo = (() => {
    const a = new THREE.PlaneGeometry(1.4, 1).translate(0, 0.5, 0),
      b = a.clone().rotateY(Math.PI / 2);
    const m = new THREE.BufferGeometry();
    const pa = [...a.attributes.position.array, ...b.attributes.position.array],
      ua = [...a.attributes.uv.array, ...b.attributes.uv.array];
    m.setAttribute("position", new THREE.Float32BufferAttribute(pa, 3));
    m.setAttribute("uv", new THREE.Float32BufferAttribute(ua, 2));
    m.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(
        new Array(pa.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    m.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + 4)]);
    return m;
  })();
  const grassI = (G.grass = new THREE.InstancedMesh(
      gGeo,
      treeFade(
        new THREE.MeshLambertMaterial({
          color: 0xffffff,
          map: grassTex,
          alphaTest: 0.5,
          side: THREE.DoubleSide,
        }),
        140,
        220,
      ),
      gs.length,
    )),
    M = new THREE.Matrix4(),
    cc = new THREE.Color();
  gs.forEach(([x, y, r], i) => {
    M.compose(
      new THREE.Vector3(x * S, landY(x, y) - 0.55, y * S),
      new THREE.Quaternion(),
      new THREE.Vector3(1 + r, 0.6 + r, 1 + r),
    );
    grassI.setMatrixAt(i, M);
    grassI.setColorAt(i, cc.setHSL(0.17 + r * 0.07, 0.24, 0.34 + r * 0.14));
  });
  leafCard(grassI.material);
  scene.add(grassI);
}
{
  const sd = houses.filter((_, i) => i % 5 === 2),
    I = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3, 2.2, 2.6).translate(0, 1.1, 0),
      new THREE.MeshLambertMaterial({ color: 0x7d7468 }),
      sd.length,
    ),
    M = new THREE.Matrix4();
  sd.forEach((h, i) => {
    const bx = -Math.sin(h.rot) * (h.d * 0.5 + 3),
      bz = Math.cos(h.rot) * (h.d * 0.5 + 3);
    M.compose(
      new THREE.Vector3(h.x * S - bx, 0.6 + h.ground * S * VEX, h.y * S - bz),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -h.rot, 0)),
      new THREE.Vector3(1, 1, 1),
    );
    I.setMatrixAt(i, M);
  });
  houseBits.push(I);
}
// 斜面の家の石積みの土台：谷側の足もとが浮かないよう、いちばん低い角まで石を積む（菅浦・海津の集落の石垣）。平らな所の家には置かない
noRnd(() => {
  const R = rndFor("foundation"),
    // 四隅の地面と家の足もとの差（近くの細かい地形と、遠くの粗い網目の、大きい方）
    drop = (h) => {
      const c = Math.cos(h.rot),
        s = Math.sin(h.rot),
        y0 = 0.6 + h.ground * S * VEX,
        g0 = gdy(h.x, h.y);
      let d = 0;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = h.x + ((u * h.w * c - v * h.d * s) * 0.5) / S,
          y = h.y + ((u * h.w * s + v * h.d * c) * 0.5) / S;
        if (inLake(x, y)) continue;
        d = Math.max(d, y0 - (landY(x, y) - 0.6), y0 + g0 - (meshY(x, y) - 0.6));
      }
      return d;
    },
    L = houses.map((h) => [h, drop(h)]).filter(([, d]) => d > 0.45);
  if (!L.length) return;
  const tx = cvTex(128, 64, (g, w, h) => {
      g.fillStyle = "#6d6a62"; // 目地の暗がり
      g.fillRect(0, 0, w, h);
      for (let y = 0, k = 0; y < h; y += 13, k++)
        for (let x = -((k * 11) % 17); x < w; ) {
          const l = 12 + R() * 13,
            b = 150 + R() * 60;
          g.fillStyle = `rgb(${b | 0},${(b * 0.98) | 0},${(b * 0.93) | 0})`;
          g.beginPath();
          g.ellipse(x + l / 2, y + 6.5, l / 2 - 0.6, 5.9, (R() - 0.5) * 0.2, 0, 7);
          g.fill();
          x += l;
        }
    }),
    geo = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.5) p.setX(i, p.getX(i) * 1.06), p.setZ(i, p.getZ(i) * 1.06); // 下ほど広い石垣の勾配
  const I = new THREE.InstancedMesh(geo, townCut(new THREE.MeshLambertMaterial({ color: 0xffffff, map: tx })), L.length),
    M = new THREE.Matrix4(),
    Qf = new THREE.Quaternion(),
    E = new THREE.Euler(),
    c = new THREE.Color();
  L.forEach(([h, d], i) => {
    M.compose(
      new THREE.Vector3(h.x * S, 0.65 + h.ground * S * VEX, h.y * S),
      Qf.setFromEuler(E.set(0, -h.rot, 0)),
      new THREE.Vector3(h.w * 1.03, Math.min(7, d + 0.3), h.d * 1.03),
    );
    I.setMatrixAt(i, M);
    I.setColorAt(i, c.setHSL(0.1, 0.06, 0.5 + R() * 0.12));
  });
  I.receiveShadow = true;
  townNear(I); // 遠くの簡略形の家は、壁を地面の下まで延ばしてある
  scene.add(I);
  G.found = I;
});
{
  const sw = [];
  for (const [x1, y1, x2, y2] of roads) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    let nx = -(y2 - y1) / L,
      ny = (x2 - x1) / L;
    if (!inLake(x1 + nx * 80, y1 + ny * 80)) {
      nx = -nx;
      ny = -ny;
    }
    const mx = (x1 + x2) / 2 + nx * 45,
      my = (y1 + y2) / 2 + ny * 45;
    if (!inLake(mx, my) && !inReeds(mx, my)) sw.push([mx, my, Math.atan2(y2 - y1, x2 - x1), L]);
  }
  const I = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1.1, 0.8).translate(0, -0.2, 0),
      new THREE.MeshLambertMaterial({
        color: 0x8d8a80,
        map: cvTex(64, 32, (g, w, h) => {
          g.fillStyle = "#fff";
          g.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 8)
            for (let x = ((y / 8) % 2) * 6; x < w; x += 12) {
              g.strokeStyle = "rgba(0,0,0,.35)";
              g.strokeRect(x, y, 12, 8);
            }
        }),
      }),
      sw.length,
    ),
    M = new THREE.Matrix4();
  sw.forEach(([x, y, r, L], i) => {
    if (inLake(x, y) || distShore(x, y, 20 + 10) < 20) {
      M.makeScale(0, 0, 0);
      I.setMatrixAt(i, M);
      return;
    }
    M.compose(
      new THREE.Vector3(x * S, landY(x, y), y * S),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -r, 0)),
      new THREE.Vector3(L * S * 1.05, 1, 1),
    );
    I.setMatrixAt(i, M);
  });
  scene.add(I);
}
{
  // 家の小さな箱を1つに（遠くの簡略形の家では描かない）
  const I = joinInst(houseBits, noRnd(() => townCut(new THREE.MeshLambertMaterial({ color: 0xffffff }))));
  townNear(I);
  I.userData.noRefl = true; // 水には映さない（波でにじんで見分けられない）
  scene.add(I);
}
