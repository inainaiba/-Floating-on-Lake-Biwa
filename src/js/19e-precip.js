/* ---------- 雨と雪：カメラのまわりに降る粒 ----------
   粒の置き場所は初めに決めた1組だけ。落ちる・流れる・カメラのまわりへ巡らせる計算は、描き方（シェーダー）の中で行う。
   （粒の位置を毎コマ計算して送り直すと、雨や雪の日だけ重くなる） */
const PRECIP = (() => {
  const N = 3600,
    BOX = 160, // 粒のある箱：横 160・高さ 60
    TOP = 60,
    pos = new Float32Array(N * 3),
    rnd = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - 0.5) * BOX, Math.random() * TOP, (Math.random() - 0.5) * BOX], i * 3);
    rnd.set([Math.random(), Math.random()], i * 2);
  }
  // 箱を巡らせた粒の場所：横はカメラを中心に、高さは水面から（高い所から見るときはカメラのまわり）
  const PLACE = `uniform vec3 uO;uniform float uA;attribute vec2 aR;varying float vA;
vec3 place(vec3 p){vec3 c=cameraPosition;float b=max(0.,c.y-30.);p+=uO;
p.xz=c.xz+mod(p.xz-c.xz+${glf(BOX / 2)},${glf(BOX)})-${glf(BOX / 2)};p.y=b+mod(p.y-b,${glf(TOP)});return p;}
`,
    mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, ...o }),
    add = (m) => {
      m.frustumCulled = false;
      m.userData.noRefl = true;
      m.visible = false;
      scene.add(m);
      return m;
    };
  // 雨：短い線。1粒ごとに長さと濃さを変え、上の端ほど淡く（切り取ったような線の端を見せない）
  const rU = { uO: { value: new THREE.Vector3() }, uA: { value: 0 }, uSl: { value: new THREE.Vector2() }, uC: { value: new THREE.Color() } },
    rg = new THREE.BufferGeometry(),
    p2 = new Float32Array(N * 6),
    r2 = new Float32Array(N * 4),
    e2 = new Float32Array(N * 2);
  for (let i = 0; i < N; i++)
    for (let k = 0; k < 2; k++) {
      p2.set(pos.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3);
      r2.set(rnd.subarray(i * 2, i * 2 + 2), (i * 2 + k) * 2);
      e2[i * 2 + k] = k;
    }
  rg.setAttribute("position", new THREE.BufferAttribute(p2, 3));
  rg.setAttribute("aR", new THREE.BufferAttribute(r2, 2));
  rg.setAttribute("aE", new THREE.BufferAttribute(e2, 1));
  // カメラに近い粒ほど短く：目の前の粒が、画面を縦に切る長い線にならないように（見かけの長さは、どの距離でも約4度まで）
  const rain = add(
    new THREE.LineSegments(
      rg,
      mat({
        uniforms: rU,
        vertexShader: `${PLACE}uniform vec2 uSl;attribute float aE;
void main(){vec3 p=place(position);float d=distance(p,cameraPosition),l=clamp((d-1.5)/24.,.05,1.)*(.7+.6*aR.x);
p-=aE*vec3(uSl.x,1.6,uSl.y)*l;
vA=uA*(.25+aE)*(.5+.7*aR.y)*(1.-smoothstep(45.,80.,d));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform vec3 uC;varying float vA;void main(){gl_FragColor=vec4(uC,vA);}`,
      }),
    ),
  );
  // 雪：大きさの違う、縁のやわらかい粒。1粒ずつ別の調子で左右に揺れる。目の前の粒は大きな白い円にならないよう、小さく淡く
  const sU = { uO: { value: new THREE.Vector3() }, uA: { value: 0 }, uT: { value: 0 }, uPx: PX_U },
    sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  sg.setAttribute("aR", new THREE.BufferAttribute(rnd, 2));
  const snow = add(
    new THREE.Points(
      sg,
      mat({
        uniforms: sU,
        vertexShader: `${PLACE}uniform float uT,uPx;
void main(){vec3 q=position;q.xz+=(.35+.5*aR.y)*vec2(sin(uT*(.5+.5*aR.x)+aR.y*6.28),cos(uT*(.4+.4*aR.y)+aR.x*6.28));q.y-=fract(aR.x*7.3)*uT*.35;
vec3 p=place(q);float d=distance(p,cameraPosition),s=uPx*(.16+.3*aR.x*aR.x)/d,m=uPx*.014;
gl_PointSize=max(min(s,m),1.6);vA=uA*min(1.,s*s/2.56)*smoothstep(1.5,9.,d)*(1.-smoothstep(50.,80.,d))*(.6+.4*aR.y);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(1.),vA*exp(-2.6*r)*(1.-r*r));}`,
      }),
    ),
  );
  // 粒の流れた長さを足していく（箱の大きさで巡らせ、数が大きくなって粗くならないように）
  const flow = (o, x, y, z) => o.set((o.x + x) % BOX, (o.y + y) % TOP, (o.z + z) % BOX);
  return {
    update(wx, W, dt, t) {
      // 時雨：晩秋、日が差したまま細い雨が斜めに光る
      const sh = G.shigure || 0,
        rn = Math.max(wx.rain, sh * 0.55);
      rain.visible = rn > 0.02;
      if (rain.visible) {
        const k = 0.15 + sh * 0.25;
        rU.uSl.value.set(W.x * k, W.y * k);
        flow(rU.uO.value, W.x * k * 8 * dt, -28 * dt, W.y * k * 8 * dt);
        rU.uA.value = Math.min(0.35, rn * 0.4) + sh * 0.12;
        rU.uC.value.setHex(sh > wx.rain ? 0xfff0d8 : 0xcfd8e0);
      }
      snow.visible = wx.snow > 0.02;
      if (snow.visible) {
        flow(sU.uO.value, W.x * 0.2 * dt, -2.2 * dt, W.y * 0.2 * dt);
        sU.uA.value = wx.snow * 0.9;
        sU.uT.value = t;
      }
    },
  };
})();
