/* ---------- 田 ----------
   湖のまわりの平野は、ほとんどが田。1枚ずつ板を置くのではなく、「どこが田か」の小さな絵（mask）と「田の向き」の表（reg）だけを持ち、
   区画の形と色は、真上から見た地面の絵（23b-land-picture.js）を描くときに計算する。だから平野いっぱいに広がっても、毎コマの重さは変わらない。
   ・区画：長方形の田（およそ 10〜17 × 40、作品の単位）が横に並び、その間に畦。数枚ごとに農道、2列の間に用水
   ・向き：およそ 1.8km の範囲ごとにそろう（条里の名残のように、範囲の境で少し変わる）
   ・色：稲と、集落ごとにまとめて作る麦・大豆（転作）。月ごとの色は 02-season.js の SEASON.paddy・SEASON.barley
   ・水を張った田は「水」の印（青）で塗り、地形の材質が空を映す（16-terrain-1-colors.js の wtr_） */
const FIELD = noRnd(() => {
  const C = 460, // 向きをそろえる範囲の大きさ（作品の単位）
    x0 = DEM.x0 * S,
    z0 = DEM.y0 * S,
    nx = Math.ceil((DEM.w * DEM.step * S) / C),
    nz = Math.ceil((DEM.h * DEM.step * S) / C),
    R = rndFor("field-regions"),
    T = new Uint8Array(nx * nz * 4);
  for (let i = 0; i < T.length; i++) T[i] = Math.floor(R() * 256); // 中心のずれ x, z・向き・（空き）
  const data = (a, w, h, f, l) => {
      const t = new THREE.DataTexture(a, w, h, f);
      t.minFilter = t.magFilter = l;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      return t;
    },
    // 田の範囲の中心と向き（シェーダーの region と同じ計算）
    region = (x, z) => {
      const u = (x - x0) / C,
        v = (z - z0) / C;
      let b = null,
        bd = 1e9;
      for (let j = Math.floor(v) - 1; j < Math.floor(v) + 2; j++)
        for (let i = Math.floor(u) - 1; i < Math.floor(u) + 2; i++) {
          if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
          const k = (j * nx + i) * 4,
            cx = i + 0.2 + (0.6 * T[k]) / 255,
            cz = j + 0.2 + (0.6 * T[k + 1]) / 255,
            d = (cx - u) ** 2 + (cz - v) ** 2;
          if (d < bd) (bd = d), (b = { x: x0 + cx * C, z: z0 + cz * C, rot: (T[k + 2] / 255 - 0.5) * 1.1 });
        }
      return b;
    };
  // どこが田か：120m の升ごとに、R＝田にしてよいか（平らで、湖・森・名所でない）・G＝家の立てこみ（内陸の家の升と、岸の家から）
  const c2 = INLAND.c * 2,
    W = INLAND.w >> 1,
    H = INLAND.h >> 1,
    M = new Uint8Array(W * H * 2),
    at = (x, y) => {
      const i = Math.floor((x - INLAND.x0) / c2),
        j = Math.floor((y - INLAND.y0) / c2);
      return i < 0 || j < 0 || i >= W || j >= H ? -1 : (j * W + i) * 2;
    },
    dem = (i, j) => DEM.top * (DEM_D[Math.min(DEM.h - 1, Math.max(0, j)) * DEM.w + Math.min(DEM.w - 1, Math.max(0, i))] / 255) ** 2,
    // 200mの格子ごとの、まわりとの高さの差から見た平らさ
    flat = new Float32Array(DEM.w * DEM.h);
  for (let j = 0; j < DEM.h; j++)
    for (let i = 0; i < DEM.w; i++) {
      const h = dem(i, j),
        s = Math.max(Math.abs(h - dem(i + 1, j)), Math.abs(h - dem(i - 1, j)), Math.abs(h - dem(i, j + 1)), Math.abs(h - dem(i, j - 1))) / DEM.step;
      flat[j * DEM.w + i] = Math.min(1, Math.max(0, (0.036 - s) / 0.016));
    }
  const lake = (x, y) => {
    const i = Math.round((x - minX) / CELL),
      j = Math.round((y - minY) / CELL);
    return i >= 0 && j >= 0 && i < GW && j < GH && depthG[j * GW + i] > 0;
  };
  for (let j = 0, k = 0; j < H; j++)
    for (let i = 0; i < W; i++, k += 2) {
      const x = INLAND.x0 + (i + 0.5) * c2,
        y = INLAND.y0 + (j + 0.5) * c2,
        u = (x - DEM.x0) / DEM.step,
        v = (y - DEM.y0) / DEM.step,
        a = Math.floor(u),
        b = Math.floor(v),
        f = u - a,
        g = v - b,
        q = b * DEM.w + a;
      let s = (flat[q] * (1 - f) + flat[q + 1] * f) * (1 - g) + (flat[q + DEM.w] * (1 - f) + flat[q + DEM.w + 1] * f) * g;
      if (s > 0 && (lake(x, y) || distShore(x, y, 170) < 170)) s = 0; // 岸のすぐ後ろは、浜と草地と道
      M[k] = s * 255;
      M[k + 1] = (inlandAt(i * 2, j * 2) + inlandAt(i * 2 + 1, j * 2) + inlandAt(i * 2, j * 2 + 1) + inlandAt(i * 2 + 1, j * 2 + 1)) * 60;
    }
  // 内湖とその岸も、田にしない
  for (const p of innerPolys) {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (const [x, y] of p) (a = Math.min(a, x)), (b = Math.max(b, x)), (c = Math.min(c, y)), (d = Math.max(d, y));
    for (let y = c - 200; y < d + 200 + c2; y += c2)
      for (let x = a - 200; x < b + 200 + c2; x += c2) {
        const k = at(x, y);
        if (k < 0 || !M[k]) continue;
        const u = INLAND.x0 + (Math.floor((x - INLAND.x0) / c2) + 0.5) * c2,
          v = INLAND.y0 + (Math.floor((y - INLAND.y0) / c2) + 0.5) * c2;
        if (inPoly(u, v, p) || inPoly(u + 150, v, p) || inPoly(u - 150, v, p) || inPoly(u, v + 150, p) || inPoly(u, v - 150, p)) M[k] = 0;
      }
  }
  const add = (x, y, o, v) => {
    const k = at(x, y);
    if (k >= 0) M[k + o] = Math.min(255, Math.max(0, M[k + o] + v));
  };
  for (const h of houses) add(h.x, h.y, 1, 60);
  for (const h of townRest) add(h[0], h[1], 1, 60);
  for (const [k, x, y] of luPts)
    if (k > 1) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) add(x + a * 80, y + b * 80, 0, a || b ? -70 : -255); // 森の記号のまわりは田にしない
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 2) if (M[k] && meishoClear(INLAND.x0 + (i + 0.5) * c2, INLAND.y0 + (j + 0.5) * c2)) M[k] = 0;
  const lin = (a, k) => a.map(([hex, share, wet = 0]) => [new THREE.Color(hex).multiplyScalar(k), share, wet]),
    st = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }),
    uni = {
      tFr: { value: data(T, nx, nz, THREE.RGBAFormat, THREE.NearestFilter) },
      uFr: { value: new THREE.Vector3(x0, z0, C) },
      tFm: { value: data(M, W, H, THREE.RGFormat, THREE.LinearFilter) },
      uFm: { value: new THREE.Vector4(INLAND.x0 * S, INLAND.y0 * S, 1 / (W * c2 * S), 1 / (H * c2 * S)) },
      uRice: st(3), // 稲：色と、水の張り具合（w）
      uDry: st(2), // 麦・大豆
      uShare: { value: new THREE.Vector4() }, // 稲の1つ目・2つ目までの割合、麦・大豆の1つ目の割合、刈り跡やうねの筋の濃さ
      uBank: { value: new THREE.Color() }, // 畦の草の色
      uVeg: { value: new THREE.Color() }, // 家のそばの畑の色
      uSki: { value: 0 }, // びわ湖バレイの斜面の雪（23b-land-picture.js）
    };
  return {
    uni,
    region,
    // 月ごとの色
    season(m) {
      const put = (u, a) => u.value.forEach((v, i) => ((a = a[i] ? a : [...a, a[a.length - 1]]), v.set(a[i][0].r, a[i][0].g, a[i][0].b, a[i][2]))),
        k = SEASON.fieldLight[m],
        r = lin(SEASON.paddy[m], k),
        d = lin(SEASON.barley[m], k);
      put(uni.uRice, r);
      put(uni.uDry, d);
      uni.uShare.value.set(r[0][1], r[0][1] + (r[1] ? r[1][1] : 1), d[0][1], SEASON.furrow[m]);
      uni.uBank.value.set(SEASON.bank[m]).multiplyScalar(k);
      uni.uVeg.value.set(SEASON.field[m]).multiplyScalar(k);
      uni.uSki.value = SEASON.ski[m];
    },
  };
});
// 田の並ぶ向き（ビニールハウス・はさ掛け（42-ambience.js）を、区画に沿わせる）
for (const p of paddies) p.rot = FIELD.region(p.x * S, p.y * S).rot;
const FIELD_GLSL = `uniform sampler2D tFr,tFm;uniform vec3 uFr,uBank,uVeg;uniform vec4 uFm,uRice[3],uDry[2],uShare;
float fh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// 線の濃さ：中心から d 離れた画素（幅 w）に、半分の幅 h の線がどれだけかかるか（細い線が点線にならないように）
float ln_(float d,float h,float w){return clamp(min(d+w*.5,h)-max(d-w*.5,-h),0.,w)/w;}
// いちばん近い範囲：xy 中心（作品の座標）・z 向き・w 番号
vec4 region(vec2 p){vec2 q=(p-uFr.xy)/uFr.z;ivec2 i=ivec2(floor(q)),n=textureSize(tFr,0)-1;float bd=1e9;vec4 r=vec4(0.);
for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){ivec2 k=i+ivec2(a,b);if(k.x<0||k.y<0||k.x>n.x||k.y>n.y)continue;vec4 t=texelFetch(tFr,k,0);vec2 o=vec2(k)+.2+.6*t.xy,e=o-q;float d=dot(e,e);if(d<bd){bd=d;r=vec4(o*uFr.z+uFr.xy,(t.z-.5)*1.1,float(k.y*(n.x+1)+k.x));}}return r;}
// 田の色。a は塗る濃さ。px は1画素の幅（作品の単位）：画素より細い畦や筋は、平均の色へ溶かす
vec4 fields(vec2 p,float px){
vec2 m0=texture2D(tFm,(p-uFm.xy)*uFm.zw).rg;if(m0.x+m0.y<.02)return vec4(0.);
float far=smoothstep(4.,10.,px);
vec4 g=region(p);float c=cos(g.z),s=sin(g.z);vec2 l=p-g.xy,q=vec2(l.x*c+l.y*s,-l.x*s+l.y*c);
const vec2 B=vec2(106.,85.);const float RD=2.6;
vec2 bi=floor(q/B),f=q-bi*B;float bh=fh(bi+g.w*.37),hl=(B.y-RD)*.5,row=floor((f.y-RD)/hl);
float n=floor(6.+bh*4.99),w=(B.x-RD)/n,k=floor((f.x-RD)/w);
row=clamp(row,0.,1.);k=clamp(k,0.,n-1.);
if(fh(vec2(floor(k*.5),row)+bi*3.7+g.w)<.3&&mod(n,2.)<.5){w*=2.;k=floor(k*.5);} // ところどころ、2枚をつないだ大きな田
vec2 fc=bi*B+RD+vec2((k+.5)*w,(row+.5)*hl),fd=abs(q-fc),wc=g.xy+vec2(fc.x*c-fc.y*s,fc.x*s+fc.y*c);
vec2 rd=abs(mod(f-RD*.5+B*.5,B)-B*.5);float road=max(ln_(rd.x,RD*.5,px*2.),ln_(rd.y,RD*.5,px*2.)); // 農道
if(px>5.)wc=p;
float id=fh(vec2(k,row)+bi*7.3+g.w*1.7),id2=fract(id*57.31);
vec2 m=texture2D(tFm,(wc-uFm.xy)*uFm.zw).rg;
float on=step(.45,m.x+(id-.5)*.25*(1.-far))*(region(wc).w==g.w?1.:0.);
// 家の立てこんだ所：田は無く、庭・路地・駐車場の、灰みの土の色。そのまわりは小さく分けた畑
float town=smoothstep(.42,.75,m0.y+(nzN(p*.06)-.5)*.3)*smoothstep(.05,.3,m0.x);
vec3 yard=mix(vec3(.2,.19,.165),vec3(.12,.15,.08),smoothstep(.45,.75,nzN(p*.13+5.)))*(.85+.3*nzN(p*.4));
if(on<.5)return vec4(yard,town*.8);
// 作るもの：稲か、まとまって作る麦・大豆か（ひと区画ごと）。進み具合は集落のまとまりごと
vec2 bc=(bi+.5)*B,bw=g.xy+vec2(bc.x*c-bc.y*s,bc.x*s+bc.y*c);
float dry=step(.6,nzN(bw*.0052+7.)),h=clamp((nzN(wc*.0105+2.)-.5)*1.7+.5+(id-.5)*.35*(1.-far),0.,.999);
vec4 v=dry>.5?(h<uShare.z?uDry[0]:uDry[1]):(h<uShare.x?uRice[0]:h<uShare.y?uRice[1]:uRice[2]);
float gp=0.,gar=smoothstep(.1,.2,m.y)*(1.-far)*step(id2,.65);
if(gar>.5){ // 家のそばの畑：うねの向きも、作るものもまちまち
vec2 gz=vec2(w*.5,9.5),gf=(q-fc)/gz+50.,gq=floor(gf),ge=(.5-abs(gf-gq-.5))*gz;float a=fh(gq+id*31.);gp=ln_(min(ge.x,ge.y),.4,px*1.8);v=vec4(mix(uVeg*mix(vec3(.75,.95,.6),vec3(1.25,1.02,.85),a),a<.25?uBank:vec3(.17,.125,.075),step(.6,fract(a*7.7))*.8),0.);}
vec3 col=v.rgb;float wet=v.w;
col*=(.9+.2*id2)*(.93+.14*nzN(p*.16));col.r*=.97+.06*id;
// うね・刈り跡の筋：田の長い向きに
{float sp=gar>.5?1.3:2.1,sv=(1.-smoothstep(.2,.55,px/sp))*uShare.w;col*=1.+sv*(1.-wet*.7)*sin(q.x*6.2832/sp+(nzN(p*.2)-.5)*1.5);}
// 水：風の当たる所と、泥の透ける所のむら
wet*=.86+.14*smoothstep(.3,.6,nzN(p*.11+id*9.));
// 畦：草の生えた細い帯。水を張った田では、囲む線がはっきり見える
vec2 eh=abs(vec2(w,hl)*.5-fd);float bk=ln_(min(eh.x,eh.y),.55,px*1.8);
if((row>.5)==(q.y<fc.y))bk=max(bk,ln_(eh.y,1.1,px*1.8)); // 用水のある側は、少し広く
col=mix(col,uBank*.85,gp*.8);
vec3 bank=uBank*(1.+(nzN(p*.5)-.5)*.4*smoothstep(1.2,.3,px));
col=mix(col,bank,bk*.85);wet*=1.-bk*.9;
col=mix(col,mix(bank,vec3(.32,.295,.24),
.75*ln_(min(rd.x,rd.y),.85,px*2.)/max(ln_(0.,RD*.5,px*2.),.01)),road);wet*=1.-road;
col=mix(col,vec3(.1,.12,.5),wet); // 水の印（青）。地形の材質で空の色に置き換える
return vec4(mix(col,yard,town*.7*(1.-wet)),1.);}`;
const ghI = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(1.6, 1.6, 14, 10, 1, false, 0, Math.PI)
    .rotateZ(Math.PI / 2)
    .rotateY(Math.PI / 2),
  fitGround(new THREE.MeshLambertMaterial({ color: 0xb9c2bf, transparent: true, opacity: 0.8 })),
  paddies.length,
);
{
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler();
  let n = 0;
  paddies.forEach((p) => {
    if (p.v < 0.985) return;
    // ビニールハウス：田の長い向きに、2〜4棟ずつ並ぶ（多すぎると、田の広がりより白い粒のほうが目立つ）
    const k = 2 + Math.floor(bHash(p.x, p.y) * 2.99),
      c = Math.cos(p.rot),
      s = Math.sin(p.rot);
    for (let i = 0; i < k; i++) {
      const o = ((i - (k - 1) / 2) * 4.3) / S,
        x = p.x + o * c,
        y = p.y + o * s;
      M.compose(new THREE.Vector3(x * S, landY(x, y) + 0.03, y * S), Q.setFromEuler(E.set(0, -p.rot, 0)), new THREE.Vector3(1, 1, 1));
      if (n < paddies.length) ghI.setMatrixAt(n++, M);
    }
  });
  ghI.count = n;
}
ghI.userData.noRefl = true; // 低いので、映り込みには描かない
scene.add(ghI);
// 月が変わったとき：田の色を替えて、地面の絵を描き直す
function paddySeason(m) {
  FIELD.season(m);
  LAND_PIC.season();
}
