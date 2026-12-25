import * as THREE from "three";

// 読み込みの間（景物の配置・手描きの模様など）の乱数は、決まった種から出す。見る人みな同じ湖になり、確認の撮影も揺れない。
// 種は部品ごと（build.py が部品の始まりに seedPart(部品の名前) を入れる）。1つの部品を直しても、ほかの部品の配置は変わらない。
// 本当の乱数は TRUE_RANDOM（始まりの場所を選ぶときだけ）。組み立てが終わると Math.random を元に戻す（53-frame.js。舟の現れ方などは見る人ごと）
const TRUE_RANDOM = Math.random;
let partRnd = 0x2f6b3a91,
  partNow = "00-head",
  tagParts = null; // ?debug のとき：物に、作った部品の名前（userData.part）を付ける（12-renderer.js。tools/cost.py・look.py who で見える）
const seedPart = (name) => {
  if (tagParts) tagParts(partNow);
  partNow = name;
  partRnd = 0x2f6b3a91;
  for (let i = 0; i < name.length; i++) partRnd = Math.imul(partRnd ^ name.charCodeAt(i), 0x01000193);
};
Math.random = () => {
  partRnd = (partRnd + 0x6d2b79f5) | 0;
  let t = Math.imul(partRnd ^ (partRnd >>> 15), 1 | partRnd);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// 毎フレームの更新：景物の部品は onFrame(順番, 関数) で登録し、53-frame.js が順番の小さい順に呼ぶ。
// 関数は f = { dt, t, c, day, W, wxNow }（経った秒・動きの時刻・時計・昼の明るさ・風・今の天気）を受け取る。
// 部品を足し引きしても 53-frame.js を書き換えずに済む。順番は、ほかの部品の動きを使う部品を後にするためのもの
const FRAME_HOOKS = [];
// 後から作る物：読み込みの間には作らず（配置の乱数の順番を変えないため）、読み込みの後に 53-frame.js が手の空いたときに作る。
// 関数を入れておく（作った物の一覧を返す。53-frame.js がその描き方を先に用意する）
const LATE = [];
function onFrame(order, fn) {
  FRAME_HOOKS.push([order, fn]);
  FRAME_HOOKS.sort((a, b) => a[0] - b[0]);
}
// 部品をまたいで使う共有の値はここに集める。
// URL に ?debug を付けたときだけ、確認用に window.__floating として外から見えるようにする（公開時は閉じておく）
const G = /[?&]debug(?:[=&]|$)/.test(location.search) ? (window.__floating = {}) : {};
if (window.__floating) G.hooks = FRAME_HOOKS; // 確認用：毎コマの更新の重さを部品ごとに測る（tools/cost.py --cpu）
// 確認用（?debug）：組み立ての途中で止まった誤りを G.bad に残す（撮影の道具 tools/check.py の ready が、待ち続けずに知らせる）
if (window.__floating) for (const [k, f] of [["error", (e) => e.message], ["unhandledrejection", (e) => String((e.reason && e.reason.message) || e.reason)]]) addEventListener(k, (e) => (G.bad ||= f(e)));
// three.js の内部シェーダーを文字列で置き換えて改造している箇所の見張り（?debug のときだけ）。
// 置き換え先の目印（#include <…>）が見つからないと、改造が黙って効かなくなるので、コンソールに誤りとして出す。
// 撮影確認（tools/check.py）はコンソールの誤りを拾って失敗にする。
if (window.__floating) {
  const orig = String.prototype.replace;
  String.prototype.replace = function (a, b) {
    if (typeof a === "string" && a.startsWith("#include <") && !this.includes(a)) console.error("[shader] 置き換えの目印が見つかりません：" + a);
    return orig.call(this, a, b);
  };
}
// three.js は物を作るたびに名札（uuid）に Math.random を使う。同じ部品の中の、あとの配置（木など）が変わらないよう、
// 後から足した物は noRnd の中で（本当の乱数で）作る
const noRnd = (fn) => {
  const r = Math.random;
  Math.random = TRUE_RANDOM;
  try {
    return fn();
  } finally {
    Math.random = r;
  }
};
// 点を丸く柔らかく描くための小さな画像（蛍・花びら・落ち葉など）
G.dotTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d"),
    gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.45, "rgba(255,255,255,.8)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
})();

var LEAFTX;
function mkLeaf() {
  return cvTex(128, 128, (g, w, h) => {
    g.fillStyle = "#f2f2ee";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const x = Math.random() * w,
        y = Math.random() * h,
        r = 4 + Math.random() * 7;
      const gr = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,240,.55)");
      gr.addColorStop(0.6, "rgba(200,200,200,.2)");
      gr.addColorStop(1, "rgba(40,50,40,.4)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? 30 : 255},${Math.random() < 0.5 ? 40 : 255},30,.18)`;
      g.lineWidth = 1;
      const x = Math.random() * w,
        y = Math.random() * h,
        a = Math.random() * 6.3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4);
      g.stroke();
    }
  });
}

function NEAR_TREE_MAT() {
  if (!LEAFTX) {
    LEAFTX = mkLeaf();
    LEAFTX.wrapS = LEAFTX.wrapT = THREE.RepeatWrapping;
    LEAFTX.repeat.set(3, 3);
  }
  return new THREE.MeshLambertMaterial({ vertexColors: true, map: LEAFTX });
}

// シェーダーで共有する雑音の関数（空・水・山で使う）：nzH 乱数、nzN なめらかな雑音、nzF4/nzF5 重ね合わせ（4段・5段）。
// どれも、起動のときに作る小さな絵を読むだけ（格子の四隅の乱数を毎回 sin で計算すると、空の描画の4割がこれだった）。使う材質の uniforms に NZ_U を入れること
//  ・tNz（256×256。256ごとに繰り返す）：格子の四隅の乱数を、1点の RGBA にまとめた表。間のつなぎは計算するので、なめらかな所に段が出ない
//  ・tNf（512×512）：重ね合わせの2段目から先をまとめて足した絵（赤＝5段目まで、緑＝4段目まで）。1段目は nzN で、2回の読み取りで済む
const NZ_U = (() => {
  const n = 256,
    m = 512,
    h = new Uint8Array(n * n),
    d = new Uint8Array(n * n * 4),
    F = new Uint8Array(m * m * 2);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5;
      h[y * n + x] = Math.floor((v - Math.floor(v)) * 256);
    }
  for (let y = 0, k = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const x1 = (x + 1) % n,
        y1 = ((y + 1) % n) * n;
      d[k++] = h[y * n + x];
      d[k++] = h[y * n + x1];
      d[k++] = h[y1 + x];
      d[k++] = h[y1 + x1];
    }
  // 2段目は1枚に32升。段ごとに升を半分・強さを半分に。表の違う所を使い、段どうしが重なって見えないように
  const sum = new Float32Array(m * m);
  for (let k = 0, c = 32, amp = 0.5; k < 4; k++, c *= 2, amp /= 2) {
    const px = m / c,
      o = 37 * (k + 1),
      w = [...Array(px)].map((_, i) => ((i + 0.5) / px) ** 2 * (3 - (2 * (i + 0.5)) / px));
    for (let j = 0; j < c; j++)
      for (let i = 0; i < c; i++) {
        const a = (j + o) * n + o,
          b = (((j + 1) % c) + o) * n + o,
          i1 = (i + 1) % c,
          A = h[(a + i) % (n * n)] * amp,
          B = h[(a + i1) % (n * n)] * amp - A,
          C = h[(b + i) % (n * n)] * amp,
          D = h[(b + i1) % (n * n)] * amp - C;
        for (let y = 0; y < px; y++) {
          const p = A + (C - A) * w[y],
            q = B + (D - B) * w[y];
          for (let x = 0, t = (j * px + y) * m + i * px; x < px; x++) sum[t + x] += p + q * w[x];
        }
      }
    if (k > 1) for (let i = 0, g = k > 2 ? 1 / 0.9375 : 1 / 0.875; i < m * m; i++) F[i * 2 + 3 - k] = sum[i] * g + 0.5;
  }
  const tex = (a, s, f, l) => {
    const t = new THREE.DataTexture(a, s, s, f);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = t.magFilter = l;
    t.needsUpdate = true;
    return { value: t };
  };
  return { tNz: tex(d, n, THREE.RGBAFormat, THREE.NearestFilter), tNf: tex(F, m, THREE.RGFormat, THREE.LinearFilter) };
})();
const GLSL_NOISE = `uniform sampler2D tNz,tNf;
float nzH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float nzN(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);vec4 t=textureLod(tNz,(i+.5)*.00390625,0.);t.xy=mix(t.xz,t.yw,f.x);return mix(t.x,t.y,f.y);}
float nzF4(vec2 p){return .5*nzN(p)+.4375*textureLod(tNf,p*.0634375,0.).g;}
float nzF5(vec2 p){return .5*nzN(p)+.46875*textureLod(tNf,p*.0634375,0.).r;}`;

// 動かない部品の束ね：グループの中の普通のメッシュを、同じ材質ごとに1つのメッシュへまとめる。
// 見た目は変えずに描画の回数を減らす（沖島の家並み・水上建築のように細かい部品の多いもの）。
// 模様のない単色の材質（plainMat）は、色（と自己照明）を頂点に持たせて、色の違う部品も1つにまとめる（石・木・鉄…と材質ごとに描かずに済む）。
// 後から色や光を変える材質は userData.live を付けて外す（付け忘れは tools/audit.py が見つける：G.baked に、まとめた材質と元の色・光を控えてある）
// 戻り値：まとめた後のメッシュの数
G.baked = [];
const plainMat = (m) =>
  m.isMeshLambertMaterial && !m.userData.live && !m.map && !m.transparent && !m.vertexColors && !m.emissiveMap && !m.alphaTest && m.fog && !m.polygonOffset && m.depthWrite && m.depthTest && !Object.hasOwn(m, "onBeforeCompile");
const bakedMats = {},
  emOf = (m, c) => c.copy(m.emissive).multiplyScalar(m.emissiveIntensity); // 自己照明（日陰でつぶれないための、ごく弱い光など）
// 自己照明の色も頂点に持つ、まとめ先の材質
const bakeEm = (m) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aEm;varying vec3 vEm;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvEm=aEm;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vEm;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=vEm;");
  };
  m.customProgramCacheKey = () => "bakeEm";
  return m;
};
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    byMat = new Map(),
    seen = new Set(), // まとめた単色の材質
    plain = new Map(), // まとめ先（面の向きなどの違いごと）→ 材質の例
    lamps = new Set(), // まとめた灯りの材質（色は頂点に、明るさはまとめ先の1つの値で）：userData.bake = [まとめ先, 灯った色]
    olds = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o === root) return;
    if (o.userData.keep) return; // 動かす部品は束ねない
    olds.push(o);
    let k = o.material;
    if (k.userData.bake) lamps.add(k), (k = k.userData.bake[0]);
    else if (plainMat(k)) {
      seen.add(k);
      const id = k.side + (k.flatShading ? "f" : "") + (o.userData.noShadow ? "n" : "");
      plain.set(id, k);
      k = id;
    }
    if (!byMat.has(k)) byMat.set(k, []);
    byMat.get(k).push(o);
  });
  const ec = new THREE.Color();
  for (const m of seen) G.baked.push([m, m.color.getHex(), emOf(m, ec).getHex()]);
  // まとめて減ったメッシュの分も乱数を使っておく（three.js は物を作るたびに名札に乱数を使う。あとの物の配置を変えないように）
  for (let k = (seen.size - plain.size + lamps.size - new Set([...lamps].map((m) => m.userData.bake[0])).size) * 8; k > 0; k--) Math.random();
  for (const o of olds) o.parent.remove(o);
  const out = [];
  const M = new THREE.Matrix4(),
    N = new THREE.Matrix3(),
    v = new THREE.Vector3();
  for (const [key, list] of byMat) {
    const ex = plain.get(key); // 単色どうしのまとめ
    const lamp = !ex && list[0].material.userData.bake,
      em = ex && list.some((o) => emOf(o.material, ec).getHex()), // 自己照明のある物が混ざるか
      mat = ex
        ? (bakedMats[key[0] + (ex.flatShading ? "f" : "") + (em ? "e" : "")] ??= noRnd(() => {
            const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: ex.side, flatShading: ex.flatShading });
            return em ? bakeEm(m) : m;
          }))
        : key;
    let n = 0;
    const gs = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      n += g.attributes.position.count;
      return [o, g];
    });
    const P = new Float32Array(n * 3),
      Nn = new Float32Array(n * 3),
      U = ex || lamp ? null : new Float32Array(n * 2),
      C = (ex || lamp) && new Float32Array(n * 3),
      Em = em && new Float32Array(n * 3);
    let i = 0,
      noShadow = false;
    for (const [o, g] of gs) {
      M.multiplyMatrices(inv, o.matrixWorld);
      N.getNormalMatrix(M);
      const p = g.attributes.position,
        nm = g.attributes.normal,
        uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++, i++) {
        v.fromBufferAttribute(p, k).applyMatrix4(M);
        P.set([v.x, v.y, v.z], i * 3);
        if (nm) {
          v.fromBufferAttribute(nm, k).applyMatrix3(N).normalize();
          Nn.set([v.x, v.y, v.z], i * 3);
        }
        if (C) (lamp ? o.material.userData.bake[1] : o.material.color).toArray(C, i * 3);
        else if (uv) U.set([uv.getX(k), uv.getY(k)], i * 2);
      }
      if (Em) for (let k = i - p.count, e = emOf(o.material, ec).toArray(); k < i; k++) Em.set(e, k * 3);
      if (o.userData.noShadow) noShadow = true;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(Nn, 3));
    if (Em) geo.setAttribute("aEm", new THREE.BufferAttribute(Em, 3));
    if (C) geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
    else geo.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !noShadow;
    m.receiveShadow = true;
    m.userData.noShadow = noShadow;
    root.add(m);
    out.push(m);
  }
  return out.length;
}

// 動かない InstancedMesh をいくつか、1つにまとめる（描く回数を減らす）。同じ形ならそのまま並べ、箱どうしなら、大きさ1の箱に
// 直して、置き場所・大きさ・色を1つずつの表に移す（mat：まとめた後の、白い単色の材質）。元の物は画面に足さないこと
function joinInst(list, mat) {
  return noRnd(() => {
    const same = list.every((o) => o.geometry === list[0].geometry),
      R = new THREE.InstancedMesh(same ? list[0].geometry : new THREE.BoxGeometry(1, 1, 1), mat || list[0].material, list.reduce((a, o) => a + o.count, 0)),
      M = new THREE.Matrix4(),
      B = new THREE.Matrix4(),
      v = new THREE.Vector3(),
      c = new THREE.Color(),
      k = new THREE.Color();
    let i = 0;
    for (const o of list) {
      if (!same) {
        if (o.geometry.type !== "BoxGeometry" || o.material.map) throw new Error("joinInst：単色の箱でない物がある");
        o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox;
        B.makeScale(...b.getSize(v).toArray()).setPosition(b.getCenter(v));
      }
      for (let j = 0; j < o.count; j++, i++) {
        o.getMatrixAt(j, M);
        R.setMatrixAt(i, same ? M : M.multiply(B));
        mat ? c.copy(o.material.color) : c.set(0xffffff);
        if (o.instanceColor) o.getColorAt(j, k), c.multiply(k);
        R.setColorAt(i, c);
      }
    }
    R.castShadow = list[0].castShadow;
    R.receiveShadow = list[0].receiveShadow;
    Object.assign(R.userData, list[0].userData);
    return R;
  });
}

// 画面に入っている所だけ描くための区画（実寸6km四方）。湖全体に散らばる景物（家・森・ヨシ・石など）を区画ごとの
// 子に分けると、three.js が画面の外の区画を描かなくなる。映り込みでは遠い区画も省く（52-frame-render.js）
const CHUNK = 6000;
const chunkOf = (x, y, size = CHUNK) => Math.floor(x / size) * 4096 + Math.floor(y / size);
G.chunks = [];
// 物の位置（行列）の計算（1コマに1回。52-frame-render.js の先頭で呼ぶ）。three.js の updateMatrixWorld は、動かない物も含めて
// 毎コマすべて（約3,500個）の行列を作り直すので、置き場所の値が前と変わった物と、その子だけを計算する。
// 隠れている物（と、その子）は見ずに飛ばし、次に見えたときに計算する（_lz）
const OBJ_UP = THREE.Object3D.prototype.updateMatrixWorld;
function updTree(o, force) {
  if (!o.visible) {
    o._lz = true;
    return;
  }
  if (o._lz) {
    o._lz = false;
    force = true;
  }
  if (o.updateMatrixWorld !== OBJ_UP) return o.updateMatrixWorld(force); // 自前の決まりを持つ物（カメラなど）
  if (o.matrixAutoUpdate) {
    const p = o.position,
      q = o.quaternion,
      s = o.scale,
      k = o._k || (o._k = new Float64Array(10).fill(NaN)); // 前に計算したときの置き場所・向き・大きさ
    if (k[0] !== p.x || k[1] !== p.y || k[2] !== p.z || k[3] !== q.x || k[4] !== q.y || k[5] !== q.z || k[6] !== q.w || k[7] !== s.x || k[8] !== s.y || k[9] !== s.z) {
      (k[0] = p.x), (k[1] = p.y), (k[2] = p.z), (k[3] = q.x), (k[4] = q.y), (k[5] = q.z), (k[6] = q.w), (k[7] = s.x), (k[8] = s.y), (k[9] = s.z);
      o.matrix.compose(p, q, s);
      force = true;
    }
  }
  if (force || o.matrixWorldNeedsUpdate) {
    if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    else o.matrixWorld.copy(o.matrix);
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  const c = o.children;
  for (let i = 0; i < c.length; i++) updTree(c[i], force);
}
// 動かない InstancedMesh を区画ごとの子に分ける。元の物は親として残し（見え隠れ・位置・材質の切り替えはそのまま効く）、
// 自分では何も描かない。実行中に1本ずつ位置や色を変える物（userData.noChunk）には使わない
function chunkify(mesh) {
  if (!mesh.isInstancedMesh || mesh.userData.noChunk || mesh.count < 200) return;
  // 置き場所の表（16個ずつの数）を直に読む：Matrix4 を1つずつ作り直すより速い（湖全体で十数万個ある）
  const E = mesh.instanceMatrix.array,
    C = mesh.instanceColor && mesh.instanceColor.array,
    px = mesh.position.x / S,
    pz = mesh.position.z / S,
    groups = new Map();
  for (let i = 0; i < mesh.count; i++) {
    const o = i * 16;
    // 大きさ0で隠した物（その形を使わない家など）は、区画に入れない。描かなくても頂点の計算はかかるため（見た目は同じ）
    const det = E[o] * (E[o + 5] * E[o + 10] - E[o + 6] * E[o + 9]) - E[o + 1] * (E[o + 4] * E[o + 10] - E[o + 6] * E[o + 8]) + E[o + 2] * (E[o + 4] * E[o + 9] - E[o + 5] * E[o + 8]);
    if (Math.abs(det) < 1e-12) continue;
    const k = chunkOf(E[o + 12] / S + px, E[o + 14] / S + pz, mesh.userData.chunkSize), // 区画の大きさを変えたい物は chunkSize（実寸m）
      g = groups.get(k);
    if (g) g.push(i);
    else groups.set(k, [i]);
  }
  // 数の少ない区画（村の外れの数軒など）は、となりの大きな区画に入れる：1〜2軒のために、描く回数が（水の映り込みと合わせて）2つ増えるため
  const cs = mesh.userData.chunkSize || CHUNK;
  for (const [k, idx] of [...groups]) {
    if (idx.length > 16) continue;
    let x = 0,
      y = 0,
      to = null,
      d1 = cs * 1.2;
    for (const i of idx) (x += E[i * 16 + 12] / S + px), (y += E[i * 16 + 14] / S + pz);
    for (const [q, g] of groups) {
      if (g.length <= 16) continue;
      const a = Math.round(q / 4096), // chunkOf の逆
        d = Math.hypot((a + 0.5) * cs - x / idx.length, (q - a * 4096 + 0.5) * cs - y / idx.length);
      if (d < d1) (d1 = d), (to = g);
    }
    if (to) to.push(...idx), groups.delete(k);
  }
  if (groups.size < 2) return;
  // idx の番号の分だけを、n 個ずつの表 a から抜き出す
  const pick = (a, n, idx) => {
    const r = new a.constructor(idx.length * n);
    for (let j = 0, w = 0; j < idx.length; j++) for (let q = 0, o = idx[j] * n; q < n; q++) r[w++] = a[o++];
    return new THREE.InstancedBufferAttribute(r, n);
  };
  // 1つずつの値を持つ属性（窓の模様の種類など）があれば、区画ごとに並べ直した形状を作る（そのままだと番号がずれる）
  const at = Object.entries(mesh.geometry.attributes),
    inst = at.some(([, a]) => a.isInstancedBufferAttribute);
  for (const idx of groups.values()) {
    let geo = mesh.geometry;
    if (inst) {
      geo = new THREE.BufferGeometry();
      geo.index = mesh.geometry.index;
      for (const [k, a] of at) geo.setAttribute(k, a.isInstancedBufferAttribute ? pick(a.array, a.itemSize, idx) : a);
      for (const g of mesh.geometry.groups) geo.addGroup(g.start, g.count, g.materialIndex);
    }
    const c = new THREE.InstancedMesh(geo, mesh.material, 0);
    c.instanceMatrix = pick(E, 16, idx);
    if (C) c.instanceColor = pick(C, 3, idx);
    c.count = idx.length;
    c.castShadow = mesh.castShadow;
    c.receiveShadow = mesh.receiveShadow;
    c.renderOrder = mesh.renderOrder;
    c.userData = { ...mesh.userData, chunkOf: mesh };
    c.computeBoundingSphere();
    mesh.add(c);
    G.chunks.push(c);
  }
  mesh.count = 0;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1e7, 0), 0); // 親は描かない（いつも画面の外とみなす）
  // 親の置き場所・色の表は、子に写し終えたので手放す（同じ表を二重に持つと、湖全体で十数MBになる）
  mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(16), 16);
  if (mesh.instanceColor) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
}
// 区画の中心（世界の座標）。区画は動かないので、毎コマ計算し直さずに覚えておく（親が動かされたときだけ計算し直す）。
// 遠近の入れ替え（53-frame.js）と、映り込みで遠い区画を省く判定（52-frame-render.js）で使う
function chunkCenter(c) {
  const e = c.matrixWorld.elements,
    u = c.userData;
  if (!u.wc) (u.wc = new THREE.Vector3()), (u.wk = [NaN, 0, 0]);
  if (u.wk[0] !== e[12] || u.wk[1] !== e[13] || u.wk[2] !== e[14]) {
    u.wk[0] = e[12];
    u.wk[1] = e[13];
    u.wk[2] = e[14];
    u.wc.copy(c.boundingSphere.center).applyMatrix4(c.matrixWorld);
  }
  return u.wc;
}
// 置き場所の記録（点検用）：景物ごとに位置（実寸の x, y）と、守るべき決まりを残す。
// 決まり：water＝湖の上、land＝陸か島の上、shore＝岸の近く（約250m以内）、shallow＝浅い水か陸。tools/audit.py が数を調べる
const PLACE_LOG = [];
function placeLog(name, rule, pts) {
  if (window.__floating) PLACE_LOG.push({ name, rule, pts }); // 点検（?debug）のときだけ残す。ふだんは場所の一覧を抱えたままにしない
}
// 数の変わる InstancedMesh などの属性：使っている先頭の n 個の値だけを GPU へ送る（全体の枠ではなく）
function uploadTo(attr, n) {
  if (!attr || !n) return;
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, n);
  attr.needsUpdate = true;
}
