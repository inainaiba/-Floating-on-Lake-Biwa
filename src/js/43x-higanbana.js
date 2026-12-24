/* ---------- 桂浜の彼岸花（2026年12月） ----------
   今津の北、貫川の口のあたりの湖岸（桂浜園地）は、松の林の下草に彼岸花が群れて咲く。
   9月だけ、木の根もとに赤い花がひとむらずつ灯り、10月は色のあせた名残がわずかに残る。葉はなく、茎と花だけ。
   水の上からは、松の幹のあいだの細い赤い帯に見え、岸へ寄るとひと株ずつに分かれる。
   位置は地理院の地図の岸の林の記号から（実寸m。03b-meisho-sites.js の KATSURA。この岸だけヨシ原を空ける）。入切は LOOK.show.higanbana。乱数は自前（ほかの配置を変えない） */
if (LOOK.show.higanbana)
  noRnd(() => {
    const R = rndFor("higanbana"),
      [A, B] = KATSURA, // 岸の北の端と南の端
      shore = []; // 岸の点と、陸の向き [x, y, nx, ny]
    for (let i = 0; i < outer.length - 1; i++) {
      const [x1, y1] = outer[i],
        [x2, y2] = outer[i + 1],
        L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 1 || Math.max(y1, y2) < Math.min(A[1], B[1]) || Math.min(y1, y2) > Math.max(A[1], B[1])) continue;
      if (Math.min(Math.abs(x1 - A[0]), Math.abs(x1 - B[0])) > 700) continue;
      const nx = -(y2 - y1) / L,
        ny = (x2 - x1) / L,
        sg = inLake((x1 + x2) / 2 + nx * 20, (y1 + y2) / 2 + ny * 20) ? -1 : 1;
      for (let s = 0; s < L; s += 6) {
        const y = y1 + ((y2 - y1) * s) / L;
        if (y > Math.min(A[1], B[1]) && y < Math.max(A[1], B[1])) shore.push([x1 + ((x2 - x1) * s) / L, y, nx * sg, ny * sg]);
      }
    }
    const land = (x, y, d) => !inLake(x, y) && !inRiver(x, y) && distShore(x, y, d + 1) >= d,
      home = (x, y, r) => houses.some((h) => Math.abs(h.x - x) < r && Math.abs(h.y - y) < r);
    // 松の林：岸から20〜95mに、間をあけて（位置は実寸m。木は実物の大きさなので、間は1/4の地図で7m前後になる）
    const pine = [];
    for (const [x, y, nx, ny] of shore)
      if (R() < 0.62) {
        const d = 22 + R() * 72,
          px = x + nx * d + (R() - 0.5) * 8,
          py = y + ny * d + (R() - 0.5) * 8;
        if (!land(px, py, 16) || home(px, py, 40) || pine.some(([a, b]) => (a - px) ** 2 + (b - py) ** 2 < 25 * 25)) continue;
        pine.push([px, py, 0.8 + R() * 0.5]);
      }
    cardForest("pine", pine.map(([x, y, s], i) => [x, y, landY(x, y), s, i * 0.71]), 10, 10.5, QUALITY.nearTrees[0], QUALITY.nearTrees[1], QUALITY.treeShadow);
    // 花：木の根もとのまわりと、林の縁に、大小のむらになって
    const pts = [],
      most = QUALITY.nearPatch ? 900 : 480,
      heart = [];
    for (const [x, y] of pine) if (R() < 0.8) heart.push([x, y, 11 + R() * 19]);
    for (const [x, y, nx, ny] of shore) if (R() < 0.2) heart.push([x + nx * (15 + R() * 22), y + ny * (15 + R() * 22), 9 + R() * 16]);
    for (let n = 0; n < most * 3 && pts.length < most && heart.length; n++) {
      const [x, y, r] = heart[Math.floor(R() * heart.length)],
        a = R() * 6.283,
        q = r * Math.sqrt(R()) * (0.6 + R() * 0.4),
        px = x + Math.cos(a) * q,
        py = y + Math.sin(a) * q;
      if (land(px, py, 9) && !home(px, py, 26)) pts.push([px, py]);
    }
    placeLog("桂浜の彼岸花", "land", pts);
    G.higanbana = { n: pts.length, pines: pine.length, at: shore[shore.length >> 1] };
    if (!pts.length) return;
    // 花の絵：葉のない細い茎の先に、反り返った花びらと、長く弧を描く蕊（しべ）
    const tex = cvTex(256, 128, (g, w, h) => {
      const r = rndFor("higanbana-tex");
      g.clearRect(0, 0, w, h);
      // 透けた所にも、ごく薄く色を敷く（黒のままだと、遠くで絵が縮むとき、花が黒ずむ）
      g.fillStyle = "rgba(180,48,42,.04)";
      g.fillRect(0, 0, w, h * 0.62);
      g.fillStyle = "rgba(96,112,64,.04)";
      g.fillRect(0, h * 0.62, w, h * 0.38);
      g.lineCap = "round";
      const heads = [];
      for (let k = 0; k < 8; k++) heads.push([20 + ((w - 40) * (k + 0.5)) / 8 + (r() - 0.5) * 16, 26 + r() * 48]);
      heads.sort(() => r() - 0.5);
      for (const [x, y] of heads) {
        g.strokeStyle = r() < 0.5 ? "#6c7f49" : "#5c6e40";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + (r() - 0.5) * 12, h);
        g.quadraticCurveTo(x + (r() - 0.5) * 8, (y + h) / 2, x, y);
        g.stroke();
      }
      for (const [x, y] of heads) {
        const s = 0.85 + r() * 0.35;
        for (let k = 0; k < 9; k++) {
          // 蕊：花から外へ伸び、先が上へ反る
          const a = Math.PI * (1.02 + (0.96 * k) / 8) + (r() - 0.5) * 0.2,
            l = (15 + r() * 5) * s;
          g.strokeStyle = "#c9584a";
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + Math.cos(a) * l * 0.8, y + Math.sin(a) * l * 0.35 + 3, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.75 - 5);
          g.stroke();
        }
        for (let k = 0; k < 15; k++) {
          // 花びら：細く、外へ反り返る
          const a = (6.283 * k) / 15 + r() * 0.3,
            l = (8 + r() * 4) * s;
          g.strokeStyle = ["#b92f2a", "#cf4035", "#a62626"][Math.floor(r() * 3)];
          g.lineWidth = 2.7;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.3 - 4, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.55 + 1);
          g.stroke();
        }
      }
    });
    const pl = new THREE.PlaneGeometry(1.5, 0.75, 1, 2).translate(0, 0.37, 0),
      two = [pl.toNonIndexed(), pl.clone().rotateY(1.75).translate(0.16, 0, 0.1).toNonIndexed()],
      geo = new THREE.BufferGeometry();
    for (const [k, n] of [["position", 3], ["uv", 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(two.flatMap((o) => [...o.attributes[k].array]), n));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(two.flatMap((o) => Array.from(o.attributes.position.array, (_, i) => (i % 3 === 1 ? 1 : 0))), 3)); // 上向き（板の向きで明るさが変わらない）
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.32, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = reedU.uT;
      sh.uniforms.uW = reedU.uW;
      // 茎の先ほど、風でわずかに揺れる
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uT;uniform vec2 uW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 hw_=instanceMatrix*vec4(0.,0.,0.,1.);transformed.xz+=(uW*.05+.012)*position.y*position.y*1.8*sin(uT*1.5+hw_.x*.7+hw_.z*.5);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);") // 板の裏も、表と同じ明るさに
        .replace("#include <map_fragment>", "#include <map_fragment>\n{vec2 d_=fwidth(vMapUv)*vec2(256.,128.);diffuseColor.a*=1.+.2*log2(max(dot(d_,d_)*.4,1.));}"); // 遠くで絵が縮んでも、細い花が消えない
    };
    mat.customProgramCacheKey = () => "higanbana";
    const mesh = new THREE.InstancedMesh(geo, softEdge(fitGround(mat)), pts.length),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(),
      V = new THREE.Vector3(),
      Sc = new THREE.Vector3(),
      C = new THREE.Color();
    pts.forEach(([x, y], i) => {
      const s = 0.8 + R() * 0.45;
      M.compose(V.set(x * S, landY(x, y) - 0.05, y * S), Q.setFromEuler(E.set(0, R() * 6.28, 0)), Sc.set(s, s * (0.85 + R() * 0.3), s));
      mesh.setMatrixAt(i, M);
      const b = 0.86 + R() * 0.24;
      mesh.setColorAt(i, C.setRGB(b, b * (0.92 + R() * 0.12), b * (0.92 + R() * 0.12)));
    });
    mesh.receiveShadow = true;
    mesh.visible = false;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    onFrame(139, (f) => {
      const v = SEASON.higanbana[f.c.month];
      mesh.visible = v > 0 && !isFar;
      if (!mesh.visible) return;
      mesh.count = Math.round(pts.length * v);
      mat.color.setHex(v < 1 ? 0xb8a08c : 0xffffff); // 10月の名残は色があせる
    });
  });
