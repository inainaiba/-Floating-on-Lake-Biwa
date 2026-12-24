/* ---------- 家の形と肌：屋根（寄棟・切妻）の形、壁と瓦の絵、瓦の艶と雪 ---------- */
const ROOF_COLS = [0x737c86, 0x7e8790, 0x91979c, 0xa8adb1, 0x72818d, 0x965a4c, 0x5a82a4, 0x679a92];
const wallG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const roofShape = new THREE.Shape([
  new THREE.Vector2(-0.66, -0.04),
  new THREE.Vector2(0.66, -0.04),
  new THREE.Vector2(0.66, 0),
  new THREE.Vector2(0, 0.42),
  new THREE.Vector2(-0.66, 0),
]);
const roofG = new THREE.ExtrudeGeometry(roofShape, { depth: 1.1, bevelEnabled: false }).translate(
  0,
  0,
  -0.55,
);
const ROOF_H = { hip: 0.36, gab: 0.33 }; // 屋根の頂の高さ（屋根の形の中での割合）。棟と妻壁（21-villages-walls-roofs.js）もこれに合わせる
const roofSag = (u) => -0.03 * Math.sin(Math.PI * u); // 屋根面のわずかな反り（u：軒0〜棟1）
function roofGeom(hip) {
  const ex = 0.6,
    ez = 0.7,
    rh = hip ? ROOF_H.hip : ROOF_H.gab,
    rx = hip ? 0.26 : ex,
    N = 6,
    pos = [];
  for (const sz of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      const u0 = i / N,
        u1 = (i + 1) / N;
      const row = (u) => {
        const z = sz * ez * (1 - u),
          y = rh * u + roofSag(u),
          x = ex + (rx - ex) * u;
        return [
          [-x, y, z],
          [x, y, z],
        ];
      };
      const [a0, b0] = row(u0),
        [a1, b1] = row(u1);
      if (sz < 0) pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
      else pos.push(...a0, ...b1, ...b0, ...a0, ...a1, ...b1);
    }
  }
  if (hip) {
    for (const sx of [-1, 1]) {
      const A = [sx * ex, 0, -ez],
        B = [sx * ex, 0, ez],
        Rr = [sx * rx, rh, 0];
      if (sx > 0) pos.push(...A, ...Rr, ...B);
      else pos.push(...A, ...B, ...Rr);
    }
  }

  // 軒裏（下面）
  pos.push(
    -ex,
    -0.001,
    -ez,
    ex,
    -0.001,
    ez,
    ex,
    -0.001,
    -ez,
    -ex,
    -0.001,
    -ez,
    -ex,
    -0.001,
    ez,
    ex,
    -0.001,
    ez,
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const uv = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] * 2, pos[i + 2] * 2 + pos[i + 1] * 2);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const roofHip = roofGeom(true),
  roofGab = roofGeom(false);
function cvTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}
const wallTex = cvTex(128, 128, (g, w, h) => {
  g.fillStyle = "#e6e0d4";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#6b5a48";
  g.fillRect(0, h * 0.82, w, h * 0.18); // 腰板
  g.fillStyle = "rgba(0,0,0,.18)";
  g.fillRect(0, h * 0.2, w, 2);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = "#4a5560";
    g.fillRect(10 + i * 40, h * 0.28, 26, h * 0.34);
    g.fillStyle = "rgba(200,215,225,.25)";
    g.fillRect(10 + i * 40, h * 0.28, 26, h * 0.1);
    g.strokeStyle = "#cfc8b8";
    g.lineWidth = 2.5;
    g.strokeRect(10 + i * 40, h * 0.28, 26, h * 0.34);
    g.beginPath();
    g.moveTo(23 + i * 40, h * 0.28);
    g.lineTo(23 + i * 40, h * 0.62);
    g.stroke();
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
});
const roofTex = cvTex(128, 128, (g, w, h) => {
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    const gr = g.createLinearGradient(0, y, 0, y + 16);
    gr.addColorStop(0, "rgba(0,0,0,.42)");
    gr.addColorStop(0.25, "rgba(255,255,255,.1)");
    gr.addColorStop(1, "rgba(0,0,0,.05)");
    g.fillStyle = gr;
    g.fillRect(0, y, w, 16);
    for (let x = ((y / 16) % 2) * 8; x < w; x += 16) {
      g.fillStyle = "rgba(0,0,0,.22)";
      g.fillRect(x, y, 1.5, 16);
    }
  }
});
roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping;
roofTex.repeat.set(1.5, 1.5);
roofTex.anisotropy = 8;
G.roofTex = roofTex;
buildHouse();
const wallM = new THREE.MeshLambertMaterial({ color: 0xffffff, map: wallTex }),
  roofM = new THREE.MeshLambertMaterial({ color: 0xffffff, map: roofTex, side: THREE.DoubleSide });
const roofSnowU = { value: 0 };
roofM.onBeforeCompile = (sh) => {
  sh.uniforms.uRS = roofSnowU;
  Object.assign(sh.uniforms, LITE);
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying float vUp;")
    .replace(
      "#include <beginnormal_vertex>",
      "#include <beginnormal_vertex>\nvUp=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal).y;",
    );
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vUp;uniform float uRS;uniform vec3 uLH,uLS,uLD;")
    // いぶし瓦の艶：空の色を淡く映し、斜めに見るほど銀色に。日の向きの照り返しも少し
    .replace(
      "#include <opaque_fragment>",
      `{vec3 nv_=normalize(vNormal),ev_=normalize(vViewPosition);if(dot(nv_,ev_)<0.)nv_=-nv_;float up_=smoothstep(.3,.7,vUp)*(1.-.7*uRS);
outgoingLight+=(uLH*(.06+.1*pow(1.-dot(nv_,ev_),2.))+uLS*.05*pow(max(dot(nv_,normalize(ev_+(viewMatrix*vec4(uLD,0.)).xyz)),0.),12.))*up_;}
#include <opaque_fragment>`,
    )
    .replace(
      "#include <color_fragment>", // 瓦の色を掛けたあとに雪をのせる
      "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.97),uRS*smoothstep(0.,.4,dot(vNormal,vViewPosition)<0.?-vUp:vUp));",
    );
};
