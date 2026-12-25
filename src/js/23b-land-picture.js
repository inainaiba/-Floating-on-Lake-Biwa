/* ---------- 平地の絵：道と田を、板として立てずに地面の色として塗る ----------
   田（23-paddies.js）と道（20-villages-layout.js の roads・streets）を、真上から見た1枚の絵に描いておき、
   地形の材質（16-terrain-1-colors.js の landPic）が山肌の色と同じ所で読む。地面にぴったり付き、縁もなめらか。
   描く三角形は絵を描き直すときだけ（湖全体の道 約4.5万枚を毎コマ描かずに済む）。映り込みでは読まない。
   絵は3枚：0 家のまわり（細かい）・1 その外（約5km まで）・2 湖全体（粗い。月が変わったときだけ描き直す） */
const LAND_PIC = (() => {
  // 道の帯：[幅の半分（実寸m）, 色]。地理院の幅の段 0〜5（家と同じく実物大に見えるよう、約5倍）
  const W = [
      [8, 0x8e8872],
      [10, 0x89857a],
      [14, 0x85827a],
      [19, 0x807e79],
      [23, 0x7d7c78],
      [27, 0x7d7c78],
    ],
    pos = [],
    side = [],
    col = [],
    C = new THREE.Color(),
    // 1本の帯。ua・ub は、両端の [左, 右] の幅の割合
    strip = (ax, ay, bx, by, k, ua = [1, 1], ub = ua, hex = W[k][1]) => {
      const L = Math.hypot(bx - ax, by - ay) || 1,
        hw = W[k][0],
        ex = ((bx - ax) / L) * hw * 0.35, // 曲がり角にすき間ができないよう、少し延ばす
        ey = ((by - ay) / L) * hw * 0.35,
        nx = (-(by - ay) / L) * hw,
        ny = ((bx - ax) / L) * hw;
      (ax -= ex), (ay -= ey), (bx += ex), (by += ey);
      C.set(hex);
      const A = [ax + nx * ua[0], ay + ny * ua[0], 1],
        B = [bx + nx * ub[0], by + ny * ub[0], 1],
        D = [bx - nx * ub[1], by - ny * ub[1], -1],
        E = [ax - nx * ua[1], ay - ny * ua[1], -1];
      for (const [x, y, s] of [A, B, D, A, D, E]) {
        pos.push(x * S, y * S, hw * S);
        side.push(s);
        col.push(C.r, C.g, C.b);
      }
    };
  // 岸沿いの道（集落の配置で決めたもの）。湖にかかる所は省く
  for (const [x1, y1, x2, y2] of roads) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 1,
      nx = (-(y2 - y1) / L) * 30,
      ny = ((x2 - x1) / L) * 30;
    let bad = false;
    for (let u = 0; u <= 1 && !bad; u += 0.125)
      for (const s of [-1, 1]) {
        const x = x1 + (x2 - x1) * u + nx * s,
          y = y1 + (y2 - y1) * u + ny * s;
        if (inLake(x, y) || distShore(x, y) < 15) bad = true;
      }
    if (bad) continue;
    const ex = (x2 - x1) * 0.12,
      ey = (y2 - y1) * 0.12;
    strip(x1 - ex, y1 - ey, x2 + ex, y2 + ey, 2);
  }
  // 実際の道：約60mごとに湖と川を確かめ、続いている所は1本の帯にまとめる。
  //   道は実際より幅広く描くので、川の横の道は、川の側だけ細くする（川を隠さない）。川を渡る所（500m まで）には橋を架ける
  const half = (x, y, nx, ny) => {
      // 道の中心から片側へ、川に入らずに取れる幅の割合
      if (!riverCell(x, y)) return 1;
      let t0 = 0.12;
      for (const t of [0.35, 0.7, 1.1]) {
        if (inRiver(x + nx * t, y + ny * t)) return t0;
        t0 = t;
      }
      return 1;
    },
    BR = [0x9a988f, 0x9a988f, 0x98968f, 0x94938d, 0x908f8a, 0x908f8a]; // 橋
  for (const { w, p } of streets) {
    const k = Math.min(5, w),
      q = [], // [x, y, この先の約60m：0 道・1 川・2 湖（描かない）]
      st = [];
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[i + 1],
        L = Math.hypot(bx - ax, by - ay);
      if (L < 1) continue;
      const n = Math.max(1, Math.ceil(L / 60));
      for (let u = 0; u < n; u++) {
        const x = ax + ((bx - ax) * u) / n,
          y = ay + ((by - ay) * u) / n,
          x2 = ax + ((bx - ax) * (u + 1)) / n,
          y2 = ay + ((by - ay) * (u + 1)) / n;
        q.push([x, y, x2, y2, i]);
        st.push(inLake(x, y) || inLake(x2, y2) ? 2 : inRiver((x + x2) / 2, (y + y2) / 2) ? 1 : 0);
      }
    }
    for (let i = 0; i < q.length; ) {
      const s = st[i];
      let j = i + 1;
      if (s === 1) {
        // 川の上の続き：両側が道で、短ければ橋
        while (j < q.length && st[j] === 1) j++;
        const [x, y] = q[i],
          [, , x2, y2] = q[j - 1];
        if (i > 0 && j < q.length && st[i - 1] === 0 && st[j] === 0 && Math.hypot(x2 - x, y2 - y) < 500) strip(x, y, x2, y2, k, [0.72, 0.72], [0.72, 0.72], BR[k]);
      } else if (s === 0) {
        // 道：同じまっすぐな区間で、川から遠い所はまとめて1本に
        const [x, y, , , seg] = q[i],
          far = (e) => !riverCell(e[0], e[1]) && !riverCell(e[2], e[3]);
        if (far(q[i])) while (j < q.length && st[j] === 0 && q[j][4] === seg && far(q[j])) j++;
        const [, , x2, y2] = q[j - 1],
          L = Math.hypot(x2 - x, y2 - y) || 1,
          nx = (-(y2 - y) / L) * W[k][0],
          ny = ((x2 - x) / L) * W[k][0];
        strip(x, y, x2, y2, k, [half(x, y, nx, ny), half(x, y, -nx, -ny)], [half(x2, y2, nx, ny), half(x2, y2, -nx, -ny)]);
      }
      i = j;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); // z は幅の半分（縁のぼかしに使う）
  g.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute("aCol", new THREE.Float32BufferAttribute(col, 3));
  const uC = { value: new THREE.Vector4() }, // 絵の範囲：中心 x, z・1/半分の幅
    uPx = { value: 1 }, // 1画素の幅（作品の単位）
    mk = (o) =>
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        transparent: true,
        premultipliedAlpha: true, // 抜けの分だけ薄めた色で重ねる
        ...o,
        uniforms: { uC, uPx, ...NZ_U, ...o.uniforms },
      }),
    road = new THREE.Mesh(
      g,
      mk({
        vertexShader:
          "attribute float aSide;attribute vec3 aCol;uniform vec4 uC;varying float vS;varying vec3 vC;varying vec2 vP;void main(){vS=aSide;vC=aCol;vP=position.xy;gl_Position=vec4((position.xy-uC.xy)*uC.zw,0.,1.);}",
        // 縁は1画素分でなめらかに。色は、わだちと土ぼこりのむらをわずかに
        fragmentShader: `varying float vS;varying vec3 vC;varying vec2 vP;${GLSL_NOISE}
void main(){float f=max(fwidth(vS),.12),a=clamp((1.-abs(vS))/f,0.,1.)*min(1.,2./f)*.92;
vec3 c=vC*(.9+.2*nzN(vP*.35))*(1.-.1*smoothstep(.35,.0,abs(abs(vS)-.45)));gl_FragColor=vec4(sqrt(c)*a,a);}`,
      }),
    );
  // 田：絵いっぱいの1枚の板に、区画の形と色を計算して塗る（23-paddies.js の FIELD）
  const farm = noRnd(() => new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    mk({
      uniforms: FIELD.uni,
      vertexShader: "uniform vec4 uC;varying vec2 vP;void main(){vP=position.xy/uC.zw+uC.xy;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform float uPx;varying vec2 vP;${GLSL_NOISE}
${FIELD_GLSL}
void main(){vec4 c=fields(vP,uPx);gl_FragColor=vec4(sqrt(max(c.rgb,0.))*c.a,c.a);}`,
    }),
  ));
  // 川と池：水の印（青）を混ぜた暗い青緑と、縁の河原（23a-rivers.js）
  const [river, bank] = noRnd(() =>
    [
      [
        RIVER_PIC.water,
        "varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4((position.xy-uC.xy)*uC.zw,0.,1.);}",
        `varying vec2 vP;${GLSL_NOISE}
void main(){vec3 c=mix(vec3(.035,.085,.085)*(.8+.4*nzN(vP*.05)),vec3(.1,.12,.5),.58);gl_FragColor=vec4(sqrt(c),1.);}`,
      ],
      [
        RIVER_PIC.bank,
        "attribute float aSide;varying float vS;varying vec2 vP;void main(){vS=aSide;vP=position.xy;gl_Position=vec4((position.xy-uC.xy)*uC.zw,0.,1.);}",
        `varying float vS;varying vec2 vP;${GLSL_NOISE}
void main(){float n=nzN(vP*.16),a=smoothstep(1.,.25,abs(vS)+(n-.5)*.7)*.85;vec3 c=mix(vec3(.3,.29,.24),vec3(.12,.19,.07),smoothstep(.4,.6,nzN(vP*.06+7.)))*(.8+.4*n);gl_FragColor=vec4(sqrt(c)*a,a);}`,
      ],
    ].map(([geo, vs, fragmentShader], i) => {
      const m = new THREE.Mesh(geo, mk({ vertexShader: "uniform vec4 uC;" + vs, fragmentShader }));
      m.frustumCulled = false;
      m.renderOrder = 0.6 + i * 0.1; // 田と庭の上、道の下
      return m;
    }),
  );
  // 内陸の家並み（21d-inland.js）の足もと：庭や路地の、土と草の混じった色。家と同じ区画・同じ位置の値を使い、絵にかかる区画だけ描く
  const yardM = mk({
      vertexShader: "attribute vec3 aP;uniform vec4 uC;varying vec2 vU,vP;void main(){vU=position.xy;vP=aP.xz+position.xy*13.;gl_Position=vec4((vP-uC.xy)*uC.zw,0.,1.);}",
      fragmentShader: `varying vec2 vU,vP;${GLSL_NOISE}
void main(){float n=nzN(vP*.09),a=smoothstep(1.,.45,length(vU)+(n-.5)*.35)*.7;vec3 c=mix(vec3(.27,.255,.2),vec3(.17,.2,.115),smoothstep(.35,.65,nzN(vP*.22+3.)))*(.85+.3*n);gl_FragColor=vec4(sqrt(c)*a,a);}`,
    }),
    quad = new THREE.PlaneGeometry(2, 2),
    yards = G.inland.list.map((o) => {
      const q = new THREE.InstancedBufferGeometry();
      q.index = quad.index;
      q.setAttribute("position", quad.attributes.position);
      q.setAttribute("aP", o.geometry.attributes.aP);
      q.instanceCount = o.userData.r.length;
      const m = new THREE.Mesh(q, yardM);
      m.frustumCulled = false;
      m.renderOrder = 0.5; // 田の上、道の下
      m.userData.s = o.geometry.boundingSphere;
      return m;
    });
  const sc = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // びわ湖バレイの草の斜面（23a2-biwako-valley.js）：草の色は畦と同じ、冬は雪
  const slope = noRnd(() => new THREE.Mesh(
    VALLEY_PIC,
    mk({
      uniforms: { uBank: FIELD.uni.uBank, uSki: FIELD.uni.uSki },
      vertexShader: "uniform vec4 uC;attribute vec3 aS;varying vec3 vS;varying vec2 vP;void main(){vS=aS;vP=position.xy;gl_Position=vec4((position.xy-uC.xy)*uC.zw,0.,1.);}",
      fragmentShader: `uniform vec3 uBank;uniform float uSki;varying vec3 vS;varying vec2 vP;${GLSL_NOISE}
void main(){float n=nzN(vP*.11)*.6+nzN(vP*.31)*.4,d=length(vec2(vS.x,vS.y-clamp(vS.y,0.,vS.z))),a=smoothstep(1.3,.75,d+(n-.5)*.9);
vec3 c=mix(uBank*(.72+.3*n),vec3(.9,.92,.95)*(.9+.1*n),uSki*smoothstep(.1,.4,n+uSki*.4));gl_FragColor=vec4(sqrt(c)*a,a);}`,
    }),
  ));
  farm.frustumCulled = road.frustumCulled = slope.frustumCulled = false;
  road.renderOrder = 1; // 田の上に道
  slope.renderOrder = 0.4;
  sc.add(farm, river, bank, road, ...(LOOK.show.valley ? [slope] : []), ...yards);
  const N = { high: 1536, mid: 1024, low: 768 }[QUAL] || 1024,
    rt = (w, h, an) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: an }),
    an = { high: 8, mid: 4, low: 2 }[QUAL] || 4,
    // 湖全体の絵の範囲：田と道のある所
    box = (() => {
      let a = 1e9,
        b = -1e9,
        c = 1e9,
        d = -1e9;
      const add = (x, y) => ((a = Math.min(a, x)), (b = Math.max(b, x)), (c = Math.min(c, y)), (d = Math.max(d, y)));
      for (const p of paddies) add(p.x * S, p.y * S);
      for (const m of yards) add(m.userData.s.center.x, m.userData.s.center.z); // 内陸の家のある所まで
      for (let i = 0; i < pos.length; i += 3) add(pos[i], pos[i + 1]);
      for (const { pts } of VALLEY.slopes) for (const [x, y] of pts) add(x * S, y * S);
      return { x: (a + b) / 2, y: (c + d) / 2, w: (b - a) / 2 + 40, h: (d - c) / 2 + 40 };
    })(),
    hN = Math.min(4096, Math.round(((N / 2) * box.h) / box.w / 64) * 64),
    L = [rt(N, N, an), rt(N, N, an), rt(N / 2, hN, 2)].map((t, k) => ((LAND_U["tLd" + k].value = t.texture), { t, u: LAND_U["uLd" + k].value, x: 1e9, y: 1e9, r: 0, old: true }));
  const draw = (l, x, y, rx, ry) => {
    const o = renderer.getRenderTarget(),
      cc = renderer.getClearColor(new THREE.Color()),
      ca = renderer.getClearAlpha();
    uC.value.set(x, y, 1 / rx, 1 / ry);
    uPx.value = (2 * rx) / l.t.width;
    for (const m of yards) {
      const s = m.userData.s;
      m.visible = Math.abs(s.center.x - x) < rx + s.radius && Math.abs(s.center.z - y) < ry + s.radius;
    }
    renderer.setRenderTarget(l.t);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(sc, cam);
    renderer.setRenderTarget(o);
    renderer.setClearColor(cc, ca);
    l.u.set(x, y, 0.5 / rx, 0.5 / ry);
    (l.x = x), (l.y = y), (l.r = rx), (l.old = false);
  };
  return {
    prep: [sc, cam], // 描き方を先に用意しておくための場面とカメラ（53-frame.js）
    // 季節の色が変わったら、3枚とも描き直す
    season() {
      for (const l of L) l.old = true;
    },
    // 毎コマ：家が動いて絵の端に近づいたら（か、視点を引いたら）描き直す。1コマに1枚だけ
    update() {
      if (L[2].old) draw(L[2], box.x, box.y, box.w, box.h);
      const wide = dist > 210 ? 1 : dist < 170 ? 0 : L[0].r > 400 ? 1 : 0;
      for (const [k, r] of [
        [0, wide ? 760 : 340],
        [1, wide ? 2600 : 1500],
      ]) {
        const l = L[k],
          d = Math.max(Math.abs(camX - l.x), Math.abs(camZ - l.y));
        if (!l.old && l.r === r && d < r * 0.22) continue;
        const q = ((2 * r) / N) * 8, // 画素の升にそろえて置く（描き直しても、道の縁がずれて見えない）
          far = l.old || d > r * 0.6;
        draw(l, Math.round(camX / q) * q, Math.round(camZ / q) * q, r, r);
        if (!far) return;
      }
    },
  };
})();
onFrame(4, () => LAND_PIC.update());
