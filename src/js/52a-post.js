/* ---------- 仕上げ：本描画の絵（G.rt）を、にじみを足し、色を整えて画面へ描く ----------
   ・にじみ：明るい所だけを縦横4分の1の絵へまとめ（G.brQ）、それをぼかす（G.blQ・近いにじみ）→ さらに8分の1でぼかす（G.bl2Q・広いにじみ）。
     先に小さくまとめるので、画素ごとに何十回も調べずに済み、小さな灯りもちらつかない
   ・色の調子と粒子は G.gq の1枚。描く先の大きさは fitRT（使う範囲だけ）
   本描画までは 52-frame-render.js ---------- */
// 本描画の描く先と、仕上げ・にじみの材質を作る（53-frame.js が、読み込みの終わりに1回呼ぶ）
function initPost() {
  setRes(VIEW.s); // 33-resize.js より後の部品が作った光の粒にも、点の大きさを合わせる
  // 後処理の前の描画もマルチサンプルで滑らかに（細い部材や遠景のちらつきを抑える）
  G.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: QUALITY.msaa });
  // 画面いっぱいの1枚を描く場面を作る（geo は、頂点で計算する粗い網目がほしいときだけ）
  const full = (uniforms, fragmentShader, geo = new THREE.PlaneGeometry(2, 2), vertexShader = "varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}") => {
    const q = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader, fragmentShader })),
      sc = new THREE.Scene();
    q.frustumCulled = false;
    sc.add(q);
    return [q, sc];
  };
  [G.gq, G.gs] = full(
    {
      tD: { value: null },
      tBl: { value: null },
      tBl2: { value: null },
      uSc: { value: new THREE.Vector4() }, // tD・tBl・tBl2 の、使っている範囲（fitRT）
      uSb: { value: new THREE.Vector4() },
      uSb2: { value: new THREE.Vector4() },
      ...NZ_U,
      uAsp: { value: 1.6 },
      uSunS: { value: new THREE.Vector3(0, 0, 0) },
      uBlue: { value: 0 },
      uTm: { value: 0 },
      uWarm: { value: 0 },
      uDay: { value: 1 },
      uMorn: { value: 0 },
      uDull: { value: 0 }, // 曇り・霧・雨の昼の、日の差さない緑
      uMoonL: { value: 1 },
      uVeil: { value: 0 },
      uDeep: { value: 0 },
    },
    `uniform sampler2D tD;uniform sampler2D tBl;uniform sampler2D tBl2;uniform vec4 uSc,uSb,uSb2;uniform float uAsp;uniform vec3 uSunS;uniform float uBlue;

uniform float uWarm,uDay,uMorn,uDull,uTm,uMoonL,uVeil,uDeep;
varying vec2 vU,vD;
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}
vec3 sD(vec2 u){return texture2D(tD,min(u*uSc.xy,uSc.zw)).rgb;}
   void main(){
// 輪郭をほどく：画面を筆の流れのような向きの場に沿って、少しずつずらした色を重ねる。
// 輪郭がにじんで隣の色と溶け合う。画面の上（遠景）ほど強く、下（手前）は控えめ。場（vD）はゆっくり漂うだけで、ちらつかない
vec3 c0=sD(vU)*.76+sD(vU+vD)*.09+sD(vU-vD)*.09+sD(vU+vD*2.2)*.06;
vec3 c=aces(c0*1.15);
vec3 bl=texture2D(tBl,min(vU*uSb.xy,uSb.zw)).rgb,bl2=texture2D(tBl2,min(vU*uSb2.xy,uSb2.zw)).rgb; // 明るい所のにじみ：近いにじみ（半分の解像度）と、広く空気ごと光るにじみ（8分の1の解像度）
vec3 glowT=mix(vec3(1.,.98,.95),vec3(1.,.95,.86),uWarm); // にじみの色：朝夕は金色に
float gk=mix(1.,.3,uDay*(1.-uWarm)); // 昼の明るい空まで光らせない（朝夕・夜に強く）
c+=bl*vec3(.15,.14,.13)*glowT+bl2*.02*glowT*gk;
// 太陽を向いたときのレンズの光のにじみ（ごく控えめに）
if(uSunS.z>.01){vec2 d=(vU-uSunS.xy)*vec2(uAsp,1.);float r=length(d);c+=vec3(1.,.93,.82)*(exp(-r*r*18.)*.05+exp(-r*5.)*.018)*uSunS.z;vec2 gp=vec2(1.)-uSunS.xy;float g2=length((vU-mix(uSunS.xy,gp,.7))*vec2(uAsp,1.));c+=vec3(.7,.85,1.)*smoothstep(.06,.04,g2)*smoothstep(.02,.04,g2)*.008*uSunS.z;}
// 逆光のとき、太陽の側の画面の縁から、ごくわずかに光がさしこむ（ほんの僅か）
if(uSunS.z>.01){vec2 sd_=(vU-uSunS.xy)*vec2(uAsp,1.);float ed_=length(sd_);c+=vec3(1.,.95,.86)*exp(-ed_*2.2)*.018*uSunS.z;c=mix(c,c+vec3(.012,.01,.008),uSunS.z*smoothstep(1.4,.2,ed_));}
c=pow(c,vec3(1./2.2));
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,.86);
                                // 彩度を抑えて淡く
  float lift=max(uDay*.7*(1.-uMorn*.6),uWarm*.9);
// 日陰の葉：空の青い光だけを受けると、赤みが抜けて宝石のような緑に見える。緑に比べて赤が足りない分だけ、戻す（水の青緑には掛けない）
c.r+=max(0.,.72*c.g-c.r)*.5*smoothstep(0.,.05,c.g-c.b);
// 曇りや雨の昼：日の差さない葉は、黄みが抜けて深く静かな緑になる（山・木・草・田・ヨシをまとめて、ここで）
{float g_=max(0.,c.g-max(c.r,c.b)),y_=max(0.,min(c.r,c.g)-c.b);c+=vec3(-.1,-.34,.34)*g_*uDull+vec3(-.1,-.03,.22)*y_*uDull;}
c*=mix(vec3(1.),${v3(PALETTE.gradeGolden)},uWarm*.6);
c=c*(.9-.05*uWarm)+mix(vec3(.08,.09,.1),vec3(.086,.084,.102),uWarm)*lift+.012;
                                // 影を持ち上げて明るい調子に
  float ngt=1.-max(uDay,uWarm);
vec3 tint=mix(mix(${v3(PALETTE.gradeDayTint)},${v3(PALETTE.gradeDuskTint)},uWarm),${v3(PALETTE.gradeNightTint)},ngt);
 // 昼は水色、朝夕は桃色寄り
  c*=tint;
// 月のない夜：青みを抜いて暗く。灯りの暖かさが引き立つ
{float dk=ngt*(1.-uMoonL);float ll=dot(c,vec3(.299,.587,.114));c=mix(c,mix(vec3(ll),c,.75)*vec3(1.02,1.,.94),dk*.7);c*=1.-dk*.18;}
c=mix(c,mix(${v3(PALETTE.gradeHorizonLow)},${v3(PALETTE.gradeHorizonHigh)},smoothstep(.35,1.,vU.y)),uWarm*.16);
        // 朝夕は地平が桃・ラベンダー（画面全体にかかるので、ごく薄く。強いと空も水も灰桃色に濁る）
  vec3 hi=vec3(1.,.98,.96);
c=mix(c,hi,smoothstep(.7,1.1,l)*.35*lift);
   // ハイライトのにじみ
  {float l2=dot(c,vec3(.299,.587,.114));
vec3 cm=mix(vec3(.38,.49,.54),vec3(.87,.9,.91),smoothstep(.15,.95,l2));
c=mix(c,cm,uMorn*.34); // 朝のうちは、少し水色に淡く（強いと、空も水も青緑の一色に濁る）
c=mix(c,vec3(.88,.91,.92),uMorn*.24*smoothstep(.55,.95,vU.y));
}
  // 夜明け前の青：空と湖の境目が消える、青一色の時間
  {float lb=dot(c,vec3(.299,.587,.114));c=mix(c,vec3(.5,.68,1.)*(lb*1.15+.04),uBlue*.55);}
  // 影を色で塗る：暗い所を黒ではなく、空の色（昼は青、朝夕は紫、夜は藍）で満たす。明るい所はわずかに暖かく。真っ黒は残さない
  {float ls=dot(c,vec3(.299,.587,.114));
  vec3 shC=mix(mix(vec3(.30,.38,.62),vec3(.42,.30,.58),uWarm),vec3(.16,.19,.36),ngt);
  float sh=1.-smoothstep(.04,.5,ls);
  c=mix(c,shC*(ls*1.5+.05),sh*.035);
  c*=mix(vec3(1.),mix(vec3(1.04,1.01,.95),vec3(1.08,.98,.86),uWarm),smoothstep(.5,1.,ls)*.07);
  c=max(c,shC*.01);}
  // 夜は暗い所を深い藍に沈める（灯りの暖かさは明るい所に残る）。月のない夜は控えめに
  {float ln=dot(c,vec3(.299,.587,.114)),dn=ngt*(1.-smoothstep(.04,.45,ln))*(.4+.6*uMoonL);
  c=mix(c,c*vec3(.84,.9,1.12),dn*${glf(LOOK.nightIndigo)});}
  // 雲が日をかすめる：画面全体がわずかに沈んで青み、また明るむ（光の色の小さな揺らぎ）
  c*=mix(vec3(1.),vec3(.93,.95,.99),uVeil);
  // 夜更け：全体をわずかに暗く、静かに
  c*=1.-.12*uDeep;
  // 淡く明るい調子（ほんの少し）：明るい昼ほど、明るい所を上でやわらかく白へ寄せ、暗い所をわずかに持ち上げ、全体を乳白に少しだけ
  {float lp=dot(c,vec3(.299,.587,.114)),dk=uDay*(1.-uWarm*.6);
  c=mix(c,vec3(1.,.995,.985),smoothstep(.62,1.05,lp)*.1*dk);
  c=c*(1.-.035*dk)+vec3(.035,.035,.034)*dk;}
  float v=distance(vU,vec2(.5));
c=mix(c,c*1.04+.03,smoothstep(.3,.75,v)*uDay*.6);
{float gr=fract(sin(dot(floor(vU*vec2(1920.,1080.)),vec2(12.9898,78.233))+uTm*7.13)*43758.5453)-.5;
c+=gr*(.022-.01*l);
}
  // 昼の影の底：暗い所だけをやわらかく持ち上げる（朝夕と夜は沈んだまま）
  vec3 cd_=max(c,0.);float tk_=uDay*(1.-uWarm*.7)*(1.-uMorn*.5)*(1.-smoothstep(.1,.62,dot(cd_,vec3(.299,.587,.114))))*${glf(LOOK.toeDay)};
  gl_FragColor=vec4(mix(pow(cd_,vec3(2.2)),pow(cd_,vec3(1.5)),tk_),1.);
}`,
    new THREE.PlaneGeometry(2, 2, 96, 64), // 筆の流れの向き vD は大きなうねりなので、粗い網目の頂点で決めて間をつなぐ（画素ごとに雑音を読まない）
    `${GLSL_NOISE}uniform float uAsp,uTm;varying vec2 vU,vD;
void main(){vU=uv;vec2 q=uv*vec2(uAsp,1.);float fa=(nzN(q*9.+uTm*.004)*.7+nzN(q*23.-uTm*.003)*.3)*6.2832;
vD=vec2(cos(fa),sin(fa))*vec2(1./uAsp,1.)*(.00015+.00025*smoothstep(.15,.75,uv.y));gl_Position=vec4(position.xy,0.,1.);}`,
  );
  const u = G.gq.material.uniforms,
    small = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }),
    uSr = { value: new THREE.Vector4() };
  // 明るい所だけを、縦横4分の1の絵へまとめる（16画素を4回で読む）。w：夜の灯りの尾に使う、とても強い光の割合
  G.brRT = small();
  [G.brQ, G.brS] = full(
    { tD: { value: null }, uSc: u.uSc, uPx: { value: new THREE.Vector2() } },
    `uniform sampler2D tD;uniform vec4 uSc;uniform vec2 uPx;varying vec2 vU;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec4 b(vec2 o){vec3 s=aces(texture2D(tD,min((vU+o*uPx)*uSc.xy,uSc.zw)).rgb*1.15);float m=max(s.r,max(s.g,s.b));return vec4(max(s-.55,0.),max(m-.7,0.)/max(m,.01));}
void main(){gl_FragColor=(b(vec2(-1.,-1.))+b(vec2(1.,-1.))+b(vec2(-1.,1.))+b(vec2(1.,1.)))*.25;}`,
  );
  G.brQ.userData.uSr = uSr;
  // 近いにじみ：上の小さな絵を、渦巻きの16か所で広げる
  G.blRT = small();
  [G.blQ, G.blS] = full(
    { tB: { value: null }, uSr, uNt: { value: 0 } },
    `uniform sampler2D tB;uniform vec4 uSr;uniform float uNt;varying vec2 vU;
vec4 sB(vec2 u){return texture2D(tB,min(u*uSr.xy,uSr.zw));}
void main(){vec3 bl=vec3(0.);
for(int i=0;i<16;i++){float a=float(i)*2.399,r=.003+.0032*float(i);
bl+=sB(vU+vec2(cos(a),sin(a))*r*vec2(1.,1.6)).rgb*(1.-float(i)/20.);}
// 夜の灯りの尾：強い光だけを、下へ長く・上へ短く、縦に薄く引きのばす（長く開けた写真のにじみ。ほんの少し）
if(uNt>0.){vec3 st=vec3(0.);for(int j=1;j<5;j++){float o=float(j)*.0044,k=1.12-float(j)*.25;
vec4 d=sB(vU+vec2(0.,o)),p=sB(vU-vec2(0.,o*.5));
st+=(d.rgb/max(max(d.r,max(d.g,d.b)),.01)*d.w+p.rgb/max(max(p.r,max(p.g,p.b)),.01)*p.w*.6)*k*2.;}
bl+=st*uNt*${glf(LOOK.nightStreak)};}
gl_FragColor=vec4(bl,1.);}`,
  );
  // 広いにじみ：近いにじみをさらに8分の1の解像度で大きく広げる（明るい所が周りの空気ごと光る）
  G.bl2RT = small();
  [G.bl2Q, G.bl2S] = full(
    { tB: { value: null }, uSb: u.uSb },
    `uniform sampler2D tB;uniform vec4 uSb;varying vec2 vU;
void main(){vec3 b=vec3(0.);float w=0.;
for(int i=0;i<24;i++){float a=float(i)*2.399,r=.01+.0075*float(i),k=1.-float(i)/28.;
b+=texture2D(tB,min((vU+vec2(cos(a),sin(a))*r*vec2(1.,1.6))*uSb.xy,uSb.zw)).rgb*k;w+=k;}
gl_FragColor=vec4(b/w*1.6,1.);}`,
  );
  G.gc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
// 描く先 rt を W×H で作っておき、使うのは左下の w×h だけにする（VIEW）。sc は、それを読むシェーダーに渡す値（xy：座標に掛ける、zw：使う範囲の端）。
// three.js は rt.width・rt.height を、作るとき（はじめて描く先にしたとき）の大きさと、縁のなめらか処理（MSAA）を1枚にまとめる範囲に使う。
// 作り終えてから w×h に書き換えるので、まとめる手間も使う範囲だけで済む
function fitRT(rt, W, H, w, h, sc) {
  if (rt._W !== W || rt._H !== H) {
    rt.width = 0;
    rt.setSize((rt._W = W), (rt._H = H));
    renderer.setRenderTarget(rt);
    renderer.setRenderTarget(null);
  }
  if (rt.width !== w || rt.height !== h) {
    rt.width = w;
    rt.height = h;
    rt.viewport.set(0, 0, w, h);
    rt.scissor.set(0, 0, w, h);
  }
  sc.set(w / W, h / H, (w - 0.5) / W, (h - 0.5) / H);
}
// 仕上げ：本描画のあとに1回（52-frame-render.js の renderFrame から）
function renderPost(c, wxNow, day, sunAngle) {
  const u = G.gq.material.uniforms,
    part = (v, k) => Math.max(1, v >> k),
    fit = (rt, k, sc) => fitRT(rt, part(VIEW.W, k), part(VIEW.H, k), part(VIEW.w, k), part(VIEW.h, k), sc),
    // 絵 rt（null は画面）へ、場面 sc を描く
    draw = (rt, sc) => {
      renderer.setRenderTarget(rt);
      renderer.render(sc, G.gc);
    },
    tm = renderer.toneMapping,
    warm = Math.max(0, 1 - Math.abs(Math.sin(sunAngle)) * 2.2),
    light = Math.min(1, day * 2.5) * (1 - wxNow.dark);
  fit(G.brRT, 2, G.brQ.userData.uSr.value);
  fit(G.blRT, 2, u.uSb.value);
  fit(G.bl2RT, 3, u.uSb2.value);
  u.tD.value = G.brQ.material.uniforms.tD.value = G.rt.texture;
  G.brQ.material.uniforms.uPx.value.set(1 / VIEW.w, 1 / VIEW.h);
  G.blQ.material.uniforms.tB.value = G.brRT.texture;
  G.blQ.material.uniforms.uNt.value = 1 - Math.max(light, warm); // 夜の深さ（仕上げの ngt と同じ）
  G.bl2Q.material.uniforms.tB.value = u.tBl.value = G.blRT.texture;
  u.tBl2.value = G.bl2RT.texture;
  u.uAsp.value = camera.aspect;
  {
    const sp = (G._sp || (G._sp = new THREE.Vector3())).copy(sun.position).sub(house.position).normalize().multiplyScalar(500).add(camera.position).project(camera);
    const vis = sp.z < 1 && Math.abs(sp.x) < 1.2 && Math.abs(sp.y) < 1.2 ? Math.min(1, day * 2) * (1 - wxNow.gray) : 0;
    u.uSunS.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, vis);
  }
  u.uBlue.value = G.morning ? Math.max(0, 1 - Math.abs((G.sunY || 0) + 0.13) / 0.11) * (1 - wxNow.gray * 0.5) : 0;
  u.uMoonL.value = G.moonLit;
  u.uDeep.value = G.deepNight || 0;
  {
    // 雲が日をかすめる揺らぎ：時計（見る人みな同じ）から、ゆっくりした不規則な重なりで。晴れた昼ほど、雲の多い日ほどよく起きる
    const tt = c.t,
      n = 0.5 + 0.5 * Math.sin(tt * 0.031 + Math.sin(tt * 0.0117) * 2.3) * Math.sin(tt * 0.0193 + 1.7),
      pass = Math.max(0, (n - 0.55) / 0.45),
      cl = Math.min(1, 0.25 + (skyU.uCu.value || 0) + (skyU.uCloud.value || 0) * 0.6);
    u.uVeil.value = pass * pass * cl * Math.min(1, day * 3) * (1 - wxNow.gray);
  }
  u.uTm.value = (performance.now() / 1000) % 100;
  const wk = 1 - 0.8 * Math.min(1, wxNow.gray * 1.1); // 雲が厚いほど、朝夕の金色を抜く（暗くはしない）
  u.uDay.value = Math.max(light, warm * (1 - wk) * 0.8);
  u.uMorn.value = Math.max(0, 1 - Math.abs(c.phase - 0.34) / 0.08) * (1 - wxNow.gray * 0.5);
  u.uWarm.value = warm * wk;
  u.uDull.value = Math.min(1, wxNow.gray * 1.3) * u.uDay.value;
  renderer.toneMapping = THREE.NoToneMapping;
  draw(G.brRT, G.brS);
  draw(G.blRT, G.blS);
  draw(G.bl2RT, G.bl2S);
  draw(null, G.gs);
  renderer.toneMapping = tm;
}
