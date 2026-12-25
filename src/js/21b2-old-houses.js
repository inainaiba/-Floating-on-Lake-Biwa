/* ---------- 湖国の古い建物の形 ----------
   ・茅葺きの大屋根をトタンで覆った家（kaya）：湖北・湖西の集落に今も残る。急な入母屋の屋根に、赤錆・茶・青緑・灰の金属をかぶせ、
     まわりに瓦の低い下屋。棟には、もとの棟飾りの形が残る
   ・土蔵（kura）：白い漆喰の壁の、腰から下に焼板。厚い軒（鉢巻）と瓦の切妻屋根。小さな窓に黒い扉
   どの家を選ぶかは 20-villages-layout.js（実際の建物の大きさと形から）。それぞれ1つの形にまとめ、家の大きさに合わせて伸ばして描く。
   遠くは、ほかの家と同じ簡略形（21c-town-far.js。色は h.fc） ---------- */
noRnd(() => {
  // 形を組む：m は作るときの大きさ（幅・壁の高さ・奥行き）。面ごとに種類 k と、模様の座標（横 m・高さ m）を持つ
  // 種類：0 白壁や土壁・1 屋根（家ごとの色。縦の筋）・2 黒い板・3 瓦（決まった灰）・4 棟（屋根の色を暗く）・5 民家の壁（柱と土壁、腰は板。ところどころ障子の窓）
  function kit(m) {
    const P = [],
      A = [];
    const face = (k, ...v) => {
      // 模様の座標：面に沿った横の向きと、高さ
      const e = [v[1][0] - v[0][0], v[1][2] - v[0][2]],
        l = Math.hypot(...e) || 1;
      for (const q of v.length === 3 ? v : [v[0], v[1], v[2], v[0], v[2], v[3]]) {
        P.push(q[0] / m[0], q[1] / m[1], q[2] / m[2]);
        A.push(k, (q[0] * e[0] + q[2] * e[1]) / l, q[1]);
      }
    };
    return {
      face,
      box(k, w, h, d, x = 0, y = 0, z = 0) {
        const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2],
          t = y + h;
        face(k, [a, y, e], [b, y, e], [b, t, e], [a, t, e]);
        face(k, [b, y, c], [a, y, c], [a, t, c], [b, t, c]);
        face(k, [b, y, e], [b, y, c], [b, t, c], [b, t, e]);
        face(k, [a, y, c], [a, y, e], [a, t, e], [a, t, c]);
        face(k, [a, t, e], [b, t, e], [b, t, c], [a, t, c]);
      },
      // 四角い輪の斜面：下の半幅 (x0,z0) 高さ y0 から、上の半幅 (x1,z1) 高さ y1 まで
      ring(k, x0, z0, y0, x1, z1, y1) {
        for (const s of [1, -1]) {
          face(k, [-s * x0, y0, s * z0], [s * x0, y0, s * z0], [s * x1, y1, s * z1], [-s * x1, y1, s * z1]);
          face(k, [s * x0, y0, s * z0], [s * x0, y0, -s * z0], [s * x1, y1, -s * z1], [s * x1, y1, s * z1]);
        }
      },
      // 切妻：半幅 x、軒の半奥行き z・高さ y0、棟の高さ y1。妻壁は gx の位置に種類 gk
      gable(k, x, z, y0, y1, gk, gx) {
        for (const s of [1, -1]) {
          face(k, [-s * x, y0, s * z], [s * x, y0, s * z], [s * x, y1, 0], [-s * x, y1, 0]);
          if (gk !== undefined) face(gk, [s * gx, y0, s * z * 0.94], [s * gx, y0, -s * z * 0.94], [s * gx, y1 - 0.15, 0]);
        }
      },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute("aPt", new THREE.Float32BufferAttribute(A, 3));
        g.computeVertexNormals();
        return g;
      },
    };
  }
  const kaya = (() => {
    const q = kit([12, 2.9, 9]);
    q.box(5, 12, 3.9, 9, 0, -0.8, 0);
    q.ring(3, 7.1, 5.6, 2.35, 5.7, 4.2, 3.35); // 下屋
    // 大屋根：軒で少しゆるく、中ほどでふくらむ（茅の厚みのある、やわらかな線）
    const r = [[6.6, 5.1, 3.0], [5.75, 4.2, 4.35], [4.45, 2.75, 6.3], [3.5, 1.65, 7.75]];
    for (let i = 0; i < 3; i++) q.ring(1, ...r[i], ...r[i + 1]);
    q.gable(1, 3.75, 1.72, 7.7, 9.5, 5, 3.35);
    q.box(4, 7.7, 0.55, 0.95, 0, 9.25, 0);
    for (let i = 0; i < 5; i++) q.box(4, 0.26, 0.3, 1.35, (i - 2) * 1.5, 9.42, 0); // 棟飾り
    q.box(2, 3.4, 2, 0.12, -1.6, 0, 4.5); // 戸口と縁側の障子の列（暗い開口）
    return q.geo();
  })();
  const kura = (() => {
    const q = kit([7, 5, 5.2]);
    q.box(0, 7, 5.6, 5.2, 0, -0.8, 0);
    q.box(2, 7.12, 1.5, 5.32, 0, 0, 0); // 腰の焼板
    q.box(0, 7.36, 0.55, 5.56, 0, 4.5, 0); // 鉢巻（軒の下の厚い帯）
    q.gable(3, 4.05, 3.2, 4.85, 6.75, 0, 3.55);
    q.box(4, 8.2, 0.34, 0.5, 0, 6.62, 0);
    for (const s of [-1, 1]) {
      q.box(2, 0.1, 0.8, 0.75, s * 3.52, 3.2, 0); // 二階の窓と、両に開いた黒い扉
      for (const t of [-1, 1]) q.box(2, 0.16, 0.95, 0.42, s * 3.6, 3.12, t * 0.68);
    }
    q.box(2, 1.7, 2.1, 0.14, 0, 0, 2.66); // 戸前
    q.ring(3, 1.6, 0.9, 2.3, 1.45, 0.02, 2.75); // 戸前の小庇（壁に埋まる分は見えない）
    return q.geo();
  })();
  const matOf = () => {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRS = roofSnowU;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aPt;varying vec3 vPt;varying float vUpY;flat varying float vTn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPt=aPt;vUpY=normal.y;vTn=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPt;varying float vUpY;flat varying float vTn;uniform float uRS;")
        .replace(
          "#include <color_fragment>",
          `{int k_=int(vPt.x+.5);vec3 c_;float f_=fwidth(vPt.y),fy_=fwidth(vPt.z);
#define LN_(x,p,w,f) mix(1.-smoothstep(w,w+f/p+.02,abs(fract((x)/p)-.5)),w*2.,smoothstep(.3,.9,f/p))
if(k_==1||k_==4){c_=vColor*(k_==4?.72:1.-.22*LN_(vPt.y,.46,.07,f_)-.1*LN_(vPt.z,1.25,.05,fy_));}
else if(k_==5){float b_=vPt.y/1.82+.5,y_=vPt.z,p_=LN_(b_,1.,.045,f_/1.82),w_=step(.72,fract(sin(floor(b_)*12.9898+vTn*78.2)*43758.5453))*step(.75,y_)*step(y_,1.95);c_=mix(vec3(.55,.5,.41),vec3(.1,.075,.055)*(1.-.25*LN_(vPt.y,.24,.06,f_)),step(y_,.72));c_=mix(c_,vec3(.5,.47,.4)*(1.-.75*max(LN_(vPt.y,.3,.08,f_),LN_(y_,.4,.08,fy_))),w_);if(y_>4.)c_=vec3(.12,.095,.075)*(1.-.4*LN_(vPt.y,.3,.1,f_));else c_=mix(c_,vec3(.075,.058,.045),max(p_,smoothstep(.06,.03,abs(y_-2.02))));}
else if(k_==0){c_=vec3(.72,.69,.62)*(1.-.12*smoothstep(1.6,0.,vPt.z));}
else if(k_==2)c_=vec3(.085,.068,.055)*(1.-.35*LN_(vPt.y,.3,.08,f_));
else c_=vec3(.14,.15,.165)*(1.-.3*LN_(vPt.y,.34,.14,f_));
if(k_==1||k_==3||k_==4)c_=mix(c_,vec3(.82,.85,.89),uRS*.9*smoothstep(.2,.5,vUpY));
diffuseColor.rgb=c_;}`,
        )
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05;");
    };
    m.customProgramCacheKey = () => "old-house";
    return townCut(m);
  };
  const mat = matOf(),
    M = new THREE.Matrix4(),
    Qq = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    c = new THREE.Color(),
    TIN = [0x7a3b2c, 0x6a4030, 0x5a4a40, 0x3f5f66, 0x47606a, 0x5c6266, 0x8a4a34, 0x4a5a50];
  for (const [kind, geo, wall, rh] of [["kaya", kaya, 0x9a9080, 6.4], ["kura", kura, 0xc9c6bd, 1.9]]) {
    const list = houses.filter((h) => h.kind === kind);
    if (!list.length) continue;
    const I = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((h, i) => {
      const col = kind === "kaya" ? roofReal(h, bHash(h.x + 3, h.y)) ?? TIN[Math.floor(bHash(h.x + 3, h.y - 8) * TIN.length)] : 0x5a6268;
      M.compose(V.set(h.x * S, 0.6 + h.ground * S * VEX, h.y * S), Qq.setFromEuler(E.set(0, -h.rot, 0)), Sc.set(h.w, h.h, h.d));
      I.setMatrixAt(i, M);
      I.setColorAt(i, c.setHex(col));
      h.fc = [wall, col, rh];
    });
    I.castShadow = I.receiveShadow = QUALITY.treeShadow;
    townNear(I);
    scene.add(I);
  }
});
