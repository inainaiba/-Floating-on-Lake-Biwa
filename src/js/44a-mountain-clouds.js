/* ---------- 山肌を這う雲：雨上がりや曇りの日、山の中腹に湧いて、ゆっくり流れ、薄れて消える白い雲 ----------
   ・1つの雲は、向きの決まった縦の板3枚（60°ずつ）と水平の板1枚。いつもこちらを向く板だと、視点を回したときに雲の形も一緒に回って見える。
     真横から見える板ほど薄くして、板の縁を見せない
   ・板の点ごとに地面からの高さを測り、地面に近い所ほど薄くする（aC）。板が山肌に刺さる所に、まっすぐな線が出ない
   ・全部の雲を1つの形・1つの材質にまとめる（描画は1回）。雲ごとの流れと濃さは uE で渡す
   ・色は、その時の霞の色（朝夕は桃色、雨の日は灰色）に、昼は少し白を足す */
if (LOOK.show.mountainClouds) {
  const N = { high: 40, mid: 32, low: 22 }[QUAL] || 32,
    P = []; // 1つの雲の点：[x, y, z（中心から。横幅を1とする）, u, v（-1〜1）, 板の向き nx, ny, nz]
  const ix = [],
    plane = (nx, ny, f) => {
      const o = P.length;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(f((i / nx) * 2 - 1, (j / ny) * 2 - 1));
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = o + j * (nx + 1) + i,
            b = a + nx + 1;
          ix.push(a, a + 1, b + 1, a, b + 1, b);
        }
    };
  for (let k = 0; k < 3; k++) {
    const c = Math.cos((k * Math.PI) / 3),
      s = Math.sin((k * Math.PI) / 3);
    plane(10, 4, (u, v) => [(u * c) / 2, v * 0.16, (-u * s) / 2, u, v, s, 0, c]);
  }
  plane(8, 8, (u, v) => [u / 2, 0, v / 2, u, v, 0, 1, 0]);
  const V = P.length,
    g = new THREE.BufferGeometry(),
    attr = (n, d) => (g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * V * d), d)), g.attributes[n]),
    pos = attr("position", 3),
    nor = attr("normal", 3),
    uv = attr("uv", 2),
    aC = attr("aC", 1),
    aK = attr("aK", 1);
  for (let n = 0; n < N; n++) P.forEach((p, i) => (uv.setXY(n * V + i, p[3], p[4]), aK.setX(n * V + i, n)));
  g.setIndex(Array.from({ length: N }, (_, n) => ix.map((i) => i + n * V)).flat());
  const E = Array.from({ length: N }, () => new THREE.Vector4()), // 流れた分 x, z・濃さ・模様のずれ
    U = { uE: { value: E }, uT: { value: 0 }, uCol: { value: new THREE.Color() }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...NZ_U };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U,
      fog: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `#include <common>
#include <fog_pars_vertex>
uniform vec4 uE[${N}];attribute float aC,aK;varying vec2 vU;varying vec3 vQ;varying float vA;
void main(){vec4 e=uE[int(aK+.5)];vU=uv;vQ=position+vec3(e.w*900.,0.,e.w*400.);vec3 p=position+vec3(e.x,0.,e.y);vec4 mvPosition=viewMatrix*vec4(p,1.);
vA=e.z*aC*smoothstep(.1,.6,abs(dot(normal,normalize(cameraPosition-p))))*smoothstep(60.,260.,-mvPosition.z);
gl_Position=vA>0.||e.z>0.?projectionMatrix*mvPosition:vec4(0.,0.,2.,1.);
#include <fog_vertex>
}`,
      fragmentShader: `#include <common>
#include <fog_pars_fragment>
${GLSL_NOISE}
uniform vec3 uCol;uniform float uT;varying vec2 vU;varying vec3 vQ;varying float vA;
void main(){float e=1.-dot(vU,vU);if(e<=0.||vA<.004)discard;
// 雲の形：真ん中ほど濃い楕円を、流れながら形の変わる雑音でほぐす
vec2 q=vec2(dot(vQ.xz,vec2(.83,.56)),vQ.y*1.7+dot(vQ.xz,vec2(-.31,.46)));
float n=nzF4(q*.0085+vec2(uT*.0022,uT*.0009))*.62+nzF4(q*.027-vec2(uT*.004,-uT*.0015))*.38,a=vA*smoothstep(0.,.6,e)*smoothstep(.34,.86,n+.34*e);
gl_FragColor=vec4(uCol*(.94+.1*vU.y),a);
#include <fog_fragment>
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = false;
  scene.add(mesh);
  const C = Array.from({ length: N }, () => ({ ok: false, x: 0, y: 0, z: 0, t0: 0, life: 1, a: 0 })); // 雲ごとの置き場所・湧いた時刻・寿命・流れる向き
  const WHITE = new THREE.Color(1, 1, 1);
  let R = rnd(4417),
    at = null,
    turn = 0;
  // 地面からの高さを測り直して、近い所ほど薄く（流れる間も、順ぐりに）
  const fit = (n) => {
    const e = E[n];
    for (let i = n * V; i < (n + 1) * V; i++) {
      const h = pos.getY(i) - groundH((pos.getX(i) + e.x) / S, (pos.getZ(i) + e.y) / S),
        k = Math.min(1, Math.max(0, (h - 3) / 34));
      aC.setX(i, k * k * (3 - 2 * k));
    }
    aC.addUpdateRange(n * V, V);
    aC.needsUpdate = true;
  };
  const place = (n, t, any) => {
    const c = C[n];
    c.ok = false;
    for (let k = 0; k < 30 && !c.ok; k++) {
      const a = R() * 6.28,
        d = 400 + R() * 1600,
        x = at[0] + Math.cos(a) * d,
        z = at[1] + Math.sin(a) * d,
        h = terrainAt(x / S, z / S) * S * VEX;
      if (h > 35) Object.assign(c, { ok: true, x, z, y: h * (0.55 + R() * 0.25) });
    }
    c.life = 110 + R() * 120;
    c.t0 = t - (any ? R() * c.life : 0);
    c.a = R() * 6.28;
    E[n].set(0, 0, 0, R());
    if (!c.ok) return;
    const w = 260 + R() * 320,
      r = R() * 6.28,
      cs = Math.cos(r),
      sn = Math.sin(r);
    P.forEach((p, i) => {
      pos.setXYZ(n * V + i, c.x + (p[0] * cs + p[2] * sn) * w, c.y + p[1] * w, c.z + (p[2] * cs - p[0] * sn) * w);
      nor.setXYZ(n * V + i, p[5] * cs + p[7] * sn, p[6], p[7] * cs - p[5] * sn);
    });
    pos.needsUpdate = nor.needsUpdate = true;
    fit(n);
  };
  onFrame(71, (f) => {
    const w = f.wxNow,
      want = f.day > 0.05 ? Math.min(1, Math.max(0, (w.gray - 0.35) * 2) + w.rain * 0.8 + w.white * 0.6) : 0;
    mesh.visible = want > 0.02 && !isFar;
    if (!mesh.visible) return;
    const cx = camera.position.x,
      cz = camera.position.z,
      t = f.t;
    if (!at || Math.hypot(at[0] - cx, at[1] - cz) > 1200) {
      at = [cx, cz];
      R = rnd(4417 + Math.abs(Math.round(cx / 100) * 31 + Math.round(cz / 100)));
      for (let n = 0; n < N; n++) place(n, t, true);
    }
    for (let n = 0; n < N; n++) {
      const c = C[n],
        q = (t - c.t0) / c.life;
      if (q > 1 || q < 0) {
        at = [cx, cz];
        place(n, t, false); // 消えた雲は、いまの場所のまわりの別の山に湧く
        continue;
      }
      const d = (t - c.t0) * 1.2;
      E[n].x = Math.cos(c.a) * d;
      E[n].y = Math.sin(c.a) * d;
      E[n].z = c.ok ? want * 0.62 * Math.min(1, Math.sin(q * Math.PI) * 1.6) : 0;
    }
    if (C[(turn = (turn + 1) % (N * 3)) % N].ok && turn < N) fit(turn);
    U.uT.value = t;
    U.uCol.value.copy(scene.fog.color).lerp(WHITE, 0.3 * Math.min(1, f.day * 1.6));
  });
}
