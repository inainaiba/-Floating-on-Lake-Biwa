/* ---------- 葉の縁をなめらかに ----------
   木・ヨシ・草花は、絵を貼った板の「抜け」を切り抜いて描く。有る・無いの2つで切ると縁が画素の段になり、昔のゲームのように硬く見える。
   そこで本描画では、抜けを「覆っている割合」として点の網（MSAA）に渡す（alphaToCoverage）。絵が縮むほど、割合のまま薄く重ねる。
   three.js 0.160 は、透けない材質の濃さを最後に 1 へ書き換える（opaque_fragment の OPAQUE）ので、そのままでは割合が捨てられる。ここで差し替える。
   水への映り込みは点の網を使わず、濃さを「映った物の有る・無し」に使う（14-water-2-blend.js の rf.a）ので、切り抜いて 1 を書く。
   切る境目は、絵が縮むほど下げる（ヨシのような細い葉の集まりは、縮むと覆う割合が半分に届かず、水に何も映らなくなる）。

   使い方
     softEdge(材質)            … 絵を貼って alphaTest で切り抜く材質に付ける。onBeforeCompile を書いた後に（fitGround・leafCard と同じ）
     SOFT_EDGE_END             … 自分で割合を決める材質（17-trees-1-cards.js）が、最後の書き出しだけ使う */
const SOFT_EDGE_END = "if(uRefl>.5){if(diffuseColor.a<.5)discard;diffuseColor.a=1.;}\ngl_FragColor=vec4(outgoingLight,diffuseColor.a);",
  // 割合は点の数だけの段になる。画素ごとの小さなずれを足して、段を目立たせない
  SOFT_EDGE_GLSL = `uniform float uRefl;
float edgeDither(float a){return clamp(a+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*${glf(QUALITY.msaa ? 0.9 / QUALITY.msaa : 0)}*step(.02,a)*step(a,.98),0.,1.);}
`;
// 絵が縮んでいる段（0 はそのまま、1 で半分、2 で4分の1）
const mipLevel = (uv, w, h) => `max(0.,.5*log2(max(max(dot(dFdx(${uv})*vec2(${glf(w)},${glf(h)}),dFdx(${uv})*vec2(${glf(w)},${glf(h)})),dot(dFdy(${uv})*vec2(${glf(w)},${glf(h)}),dFdy(${uv})*vec2(${glf(w)},${glf(h)}))),1e-4)))`;
// far：縮んだ絵の濃さに掛ける倍率（細い葉が消えないように）。mip：絵の縮みを材質がすでに計算しているときは、その名前
function softEdge(m, far = 1.3, mip) {
  if (!QUALITY.msaa) return m;
  const base = m.onBeforeCompile,
    key = m.hasOwnProperty("customProgramCacheKey") ? m.customProgramCacheKey() : String(base),
    cut = glf(m.alphaTest),
    { width: w = 256, height: h = 256 } = m.map?.image || {};
  m.alphaToCoverage = true;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.uniforms.uRefl = TERR_RF; // 映り込みを描く間だけ 1（52-frame-render.js）
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + SOFT_EDGE_GLSL)
      .replace(
        "#include <alphatest_fragment>",
        `{float ea_=diffuseColor.a,em_=${mip || mipLevel("vMapUv", w, h)};
if(uRefl>.5)ea_=step(mix(${cut},.2,smoothstep(.2,1.6,em_)),ea_);else
ea_=mix(clamp((ea_-${cut})/clamp(fwidth(ea_),.05,.7)+.5,0.,1.),clamp(ea_*${glf(far)}-.05,0.,1.),smoothstep(.2,1.6,em_));
if(ea_<.03)discard;diffuseColor.a=edgeDither(ea_);}`,
      )
      .replace("#include <opaque_fragment>", SOFT_EDGE_END);
  };
  m.customProgramCacheKey = () => key + "|soft" + [cut, w, h, far];
  return m;
}
