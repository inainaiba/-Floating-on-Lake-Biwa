/* ---------- 南湖の街（大津・草津の湖岸）：現代の建物を13種類で。場所・種類・高さは 03e-city-sites.js（実際の位置）。タワーマンション・中層マンション（横に続くバルコニー／縦の格子）・
   ガラス張りのオフィス（縦の方立／横の帯窓）・窓の並ぶ古いビル（白い壁／砂色のタイル）・低く横に長い商業施設・
   低層のアパート・細い雑居ビル（色とりどりの看板の帯）・ホテル・学校や役所（横に長い白い建物）・工場や倉庫（波板の壁）。
   形も一様にしない：高い建物の一部は上の階を細くし（段々）、塔は低い基壇の上に立てる。
   湖岸の目印に、びわ湖大津プリンスホテル（38階）。
   建物は実物大。窓の模様は建物の大きさに合わせて繰り返す（階の高さと柱の間隔をそろえる）。夜は種類ごとに窓が灯る ---------- */
G.city = (() => {
  const R = rnd(5150),
    TYPES = CITY_TYPES,
    bl = cityList(); // 建物の一覧（03e-city-sites.js）

  // ---- 窓の模様：1枚の絵が「柱の間隔4つ×2階」（升の大きさは16×32。絵は2倍の細かさで描く）。昼の壁（map）と、夜に灯る窓（emissiveMap）----
  // 灯る所（1つの升の中の x, y, 幅, 高さ）
  const LIT = { mansion2: [3, 7, 10, 14], office2: [0, 8, 16, 12], old2: [5, 7, 6, 15], apt: [9, 9, 5, 6], shop: [3, 8, 10, 12], hotel: [3, 7, 10, 16], mansion: [2, 7, 12, 13], tower: [2, 7, 12, 13], office: [1, 1, 14, 22], old: [4, 8, 9, 13] };
  // 絵は1枚の重ね（配列テクスチャ）に入れる：0〜12 が昼の壁、13 が無地（屋上の設備）、14〜27 が同じ順の、夜に灯る窓。
  // 13種類の建物が1つの材質・1つの描き方で済む（描く回数と、開くときの用意が13分の1）
  const PX = 128,
    PLAIN = 13,
    sheet = new Uint8Array(PX * PX * 4 * (PLAIN + 1) * 2).fill(255),
    cv = document.createElement("canvas");
  cv.width = cv.height = PX;
  const cg = cv.getContext("2d", { willReadFrequently: true });
  sheet.fill(0, PX * PX * 4 * (PLAIN * 2 + 1)); // 無地の夜は灯らない
  const layer = (n, draw) => {
    cg.setTransform(1, 0, 0, 1, 0, 0);
    draw(cg);
    const px = cg.getImageData(0, 0, PX, PX).data; // 上下を逆に写す（絵の下の端が v=0）
    for (let y = 0; y < PX; y++) sheet.set(px.subarray(y * PX * 4, (y + 1) * PX * 4), (n * PX + PX - 1 - y) * PX * 4);
  };
  const paint = (ty, lit, n) =>
    layer(n, (g) => {
      const Rr = rnd(ty.length * 131 + (lit ? 7 : 0)),
        box = (c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
        // 縦に色の移る面（奥まった所は、上の庇の影で上ほど暗い）
        fade = (a, b, x, y, w, h) => {
          const q = g.createLinearGradient(0, y, 0, y + h);
          q.addColorStop(0, a);
          q.addColorStop(1, b);
          box(q, x, y, w, h);
        },
        // 窓：枠・ガラス（上は庇の影、下は空の照り返し）・ところどころにカーテン・まん中の桟
        win = (x, y, w, h, mull = true) => {
          box("#c9ccca", x - 0.5, y - 0.5, w + 1, h + 1);
          const k = Rr();
          fade(k < 0.5 ? "#3f4b55" : "#4a5660", k < 0.5 ? "#7c8c99" : "#8d9ba5", x, y, w, h);
          if (Rr() < 0.4) fade("#8f8f8a", "#c4c3bc", x + (Rr() < 0.5 ? 0 : w * 0.55), y + 1, w * 0.45, h - 1);
          if (mull) box("#aeb4b5", x + w / 2 - 0.25, y, 0.5, h);
          fade("rgba(20,26,32,.45)", "rgba(20,26,32,0)", x, y, w, 3);
        },
        shade = (x, y, w, h, a = 0.3) => fade(`rgba(40,44,52,${a})`, "rgba(40,44,52,0)", x, y, w, h); // 庇や階の境の下に落ちる影
      g.scale(2, 2);
      box(lit ? "#000" : "#fff", 0, 0, 64, 64);
      for (let f = 0; f < 2; f++) {
        const y0 = f * 32;
        for (let b = 0; b < 4; b++) {
          const x0 = b * 16;
          if (lit) {
            const on = Rr() < (ty === "office" ? 0.55 : 0.4),
              warm = ty === "office" ? "#f4ead6" : Rr() < 0.75 ? "#ffd9a0" : "#fff1d8",
              q = LIT[ty];
            if (ty === "school") {
              if (f === 1 && Rr() < 0.25) fade("#ffe8c6", "#d9b98c", x0 + 0.6, y0 + 9, 14.6, 13);
            } else if (ty === "mall" || (ty === "shop" && f === 0)) {
              if (f === 0) fade("#ffe2b4", "#c79a62", x0 + 1, y0 + 5, 14, 17);
            } else if (ty === "works") {
              if (f === 1 && Rr() < 0.3) fade("#e8ecec", "#a9b0b0", x0, y0 + 9, 15, 5);
            } else if (on || (ty === "hotel" && Rr() < 0.25)) fade(warm, "#c89a62", x0 + q[0], y0 + q[1], q[2], q[3]);
            if (ty === "apt" && Rr() < 0.5) box("#fff4dc", x0 + 1, y0 + 22, 14, 1.5); // 廊下の灯り
            if (ty === "shop" && Rr() < 0.35) box(["#ffb070", "#a0d8ff", "#ff9aa8", "#c8ff9a"][Math.floor(Rr() * 4)], x0 + 2, y0 + 25, 12, 3);
          } else if (ty === "mansion" || ty === "tower") {
            // 横に続くバルコニー：奥まった窓の上に、上の階の床の影。手すりと、階の床の白い線
            fade("#59626b", "#a3a6a5", x0, y0 + 3, 16, 25);
            win(x0 + 2, y0 + 7, 12, 15);
            shade(x0, y0 + 3, 16, 6, 0.5);
            box("#dcdad4", x0 + 15, y0 + 3, 1, 25); // 住戸の境
            fade("#f1efea", "#dddad3", x0, y0 + 18, 16, 10);
            box("#ffffff", x0, y0 + 17.5, 16, 1);
            shade(x0, y0 + 31, 16, 1, 0.25);
          } else if (ty === "mansion2") {
            // 縦の格子の手すりと、住戸ごとの奥まった窓
            fade("#565f67", "#8f9391", x0 + 1, y0 + 4, 14, 23);
            win(x0 + 3, y0 + 7, 10, 16);
            shade(x0 + 1, y0 + 4, 14, 5, 0.5);
            for (let k = 0; k < 14; k += 1.5) box("#ecebe6", x0 + 1 + k, y0 + 18, 0.6, 9);
            box("#f6f5f1", x0 + 0.5, y0 + 17, 15, 1);
          } else if (ty === "office2") {
            // 横に続く帯窓：各階に1本の長い窓と、白い腰壁。窓は細い方立で割れ、ところどころに日よけ。柱の間ごとに、映る空の明るさが違う
            const k = Math.floor(Rr() * 26);
            fade(`rgb(${84 + k},${98 + k},${110 + k})`, `rgb(${150 + k},${166 + k},${176 + k})`, x0, y0 + 8, 16, 12);
            if (Rr() < 0.5) box("rgba(222,221,212,.7)", x0 + 1, y0 + 8, 14, 2 + Rr() * 8);
            for (const q of [5, 10.3]) box("#a9b3b8", x0 + q, y0 + 8, 0.6, 12);
            box("#dfe1de", x0 + 14.6, y0 + 7, 1.4, 14); // 柱
            shade(x0, y0 + 8, 16, 3, 0.4);
            box("#ffffff", x0, y0 + 20, 16, 0.8);
            shade(x0, y0 + 20.8, 16, 4, 0.12);
          } else if (ty === "old2") {
            // タイルの壁：目地の細い線と、白い枠の縦長の窓
            for (let yy = 0; yy < 32; yy += 2) box("rgba(70,60,52,.1)", x0, y0 + yy, 16, 0.5);
            win(x0 + 5, y0 + 7, 6, 15, false);
            box("#eeece6", x0 + 4, y0 + 22, 8, 1);
            shade(x0 + 4, y0 + 23, 8, 4, 0.22);
          } else if (ty === "apt") {
            // 低層のアパート：庇の影の落ちる外の廊下と玄関の扉、小さな窓、手すり
            shade(x0, y0, 16, 12, 0.42);
            fade("#5d5a56", "#86817a", x0 + 2, y0 + 7, 5, 15);
            win(x0 + 9, y0 + 9, 5, 6, false);
            box("#e4e5e2", x0, y0 + 20, 16, 1);
            for (let k = 0; k < 16; k += 2) box("#d2d4d2", x0 + k, y0 + 21, 0.7, 7);
            box("#f3f2ee", x0, y0 + 28, 16, 4);
          } else if (ty === "shop") {
            // 細い雑居ビル：一階は店先、上の階は窓と、落ち着いた色の看板の帯（字は書かない）
            if (f === 0) fade("#39434b", "#7f8a90", x0 + 1, y0 + 5, 14, 20);
            else win(x0 + 3, y0 + 8, 10, 12);
            shade(x0, y0, 16, 5, 0.2);
            if (Rr() < 0.55) box(["#a8705f", "#c4a76c", "#6f8ba0", "#7f9a80", "#dcd8cc", "#8d8596"][Math.floor(Rr() * 6)], x0 + 2, y0 + 25, 12, 3);
          } else if (ty === "hotel") {
            // ホテル：深い窓の列と、細い柱型
            fade("#4a5056", "#8b8e8c", x0 + 2.5, y0 + 6, 11, 18);
            win(x0 + 4, y0 + 8, 8, 15);
            shade(x0 + 2.5, y0 + 6, 11, 4, 0.5);
            fade("#ffffff", "#f1f0ec", x0, y0, 2, 32);
            shade(x0 + 2, y0, 0.8, 32, 0.25);
          } else if (ty === "school") {
            // 学校や役所：柱の間ごとに、4枚の引き違い窓と、開いたり閉じたりのカーテン。上に細い庇
            const k = Math.floor(Rr() * 22);
            fade(`rgb(${88 + k},${102 + k},${113 + k})`, `rgb(${148 + k},${163 + k},${172 + k})`, x0 + 2, y0 + 9, 14, 13);
            for (const [q, w] of [[2, 3.4], [12.4, 3.4]]) if (Rr() < 0.6) fade("#d9d6ca", "#ebe8dd", x0 + q, y0 + 9, w * (0.5 + Rr() * 0.8), 13);
            for (const q of [5.4, 8.8, 12.2]) box("#dde0df", x0 + q, y0 + 9, 0.6, 13);
            box("#dde0df", x0 + 2, y0 + 12.4, 14, 0.5);
            shade(x0 + 2, y0 + 9, 14, 3.5, 0.45);
            fade("#ffffff", "#f3f2ec", x0, y0, 2, 32); // 柱
            box("#ffffff", x0, y0 + 22, 16, 1.4);
            shade(x0, y0 + 23.4, 16, 4, 0.18);
          } else if (ty === "office") {
            // ガラスの壁：縦の方立と、各階の腰の帯。ガラスの1枚ごとに、映る空の明るさが少し違う
            const k = Math.floor(Rr() * 24);
            fade(`rgb(${84 + k},${104 + k},${120 + k})`, `rgb(${128 + k},${150 + k},${166 + k})`, x0, y0, 16, 24);
            fade("#56646e", "#6b7982", x0, y0 + 24, 16, 8);
            box("#c3cbd0", x0 + 15.2, y0, 0.8, 32);
            box("#dfe5e8", x0, y0 + 23.6, 16, 0.6);
          } else if (ty === "works") {
            // 工場・倉庫：波板の壁の細い縦筋と、上の明かり取りの窓。下の階には、ところどころに大きな戸
            for (let xx = 0; xx < 16; xx += 1) box("rgba(60,68,74,.13)", x0 + xx, y0, 0.4, 32);
            if (f === 1) fade("#63707a", "#93a0a8", x0, y0 + 9, 16, 5), box("#d3d6d5", x0 + 15, y0 + 9, 0.8, 5);
            else if (b % 2) fade("#8f979a", "#b6bcbc", x0 + 2, y0 + 8, 12, 24), shade(x0 + 2, y0 + 8, 12, 5, 0.4);
          } else if (ty === "old") {
            // 窓の並ぶビル：壁に四角い窓と、窓台の影
            win(x0 + 4, y0 + 8, 9, 13);
            box("#f4f2ec", x0 + 3.5, y0 + 21, 10, 1);
            shade(x0 + 3.5, y0 + 22, 10, 4, 0.22);
            if (b === 3) box("rgba(70,74,80,.16)", x0 + 15, y0, 0.7, 32); // 雨樋
          } else if (f === 0) {
            // 商業施設：下の階はガラスの店先（庇の影）、上は窓の少ない壁と、細い帯
            fade("#3f4a52", "#8a969d", x0, y0 + 5, 16, 18);
            box("#d5d9d9", x0 + 15.2, y0 + 5, 0.8, 18);
            shade(x0, y0 + 5, 16, 6, 0.5);
          } else {
            shade(x0 + 15.4, y0, 0.6, 32, 0.12);
            box(b % 4 < 2 ? "#8fa3ad" : "#a9b6ba", x0, y0 + 22, 16, 2.5);
            shade(x0, y0 + 24.5, 16, 3, 0.15);
          }
        }
      }
    });
  // 陰の面がつぶれないよう、壁の色に比べた明るさを少し足す（以前の建物の自己照明と同じくらい）
  // 夜は弱める（白い壁が光って、暗い窓と白黒の市松に見えないよう）。昼の窓ガラス（絵の暗い所）は、湖の上の空を映してうっすら明るい
  const CITY_FILL = `totalEmissiveRadiance+=diffuseColor.rgb*mix(.24,.042,uNk);
totalEmissiveRadiance+=uSkyC*(.2*(1.-uNk)*(1.-smoothstep(.12,.5,dot(sampledDiffuseColor.rgb,vec3(.33)))));
`,
    CITY_U = "uniform float uNk;uniform vec3 uSkyC;";
  const CITY_NK = { value: 0 }; // 夜の度合い
  const WIN_ON = { value: 1 }; // 灯る窓の割合（下の update で時刻から）
  const M = new THREE.Matrix4(),
    Qq = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    Sc = new THREE.Vector3(),
    c = new THREE.Color(),
    mats = [];
  const g = new THREE.Group();
  const boxes = [], // [x, y, z, 幅, 高さ, 奥行き, 向き, 色, 明るさ, 種類の番号, 窓の横の間隔, 縦の間隔]
    tys = Object.keys(TYPES);
  // 窓の絵を貼った箱のままに見えないよう、形を足す（無地の箱で、同じまとまりに）：屋上のすぐ下をめぐる庇、片側に少し出て屋上より高い階段室と縦の明かり取り、
  // 玄関の庇と柱。y0 は下の端、up は段々の上の部分か
  const trims = (x, y0, z, w, h, d, r, col, k, ty, up) => {
    if (ty === "office" || ty === "tower" || ty === "mall" || ty === "works") return;
    const cr = Math.cos(r),
      sr = Math.sin(r),
      v = bHash(x * 1.3, z * 0.7),
      at = (ox, oz) => [x + ox * cr - oz * sr, z + ox * sr + oz * cr],
      add = (ox, oy, oz, a, b, c, co, q) => {
        const [px, pz] = at(ox, oz);
        boxes.push([px, y0 + oy, pz, a, b, c, r, co, q, PLAIN, 99, 99]);
      };
    if (ty !== "shop") add(0, h - 0.95, 0, w + 0.7, 0.45, d + 0.7, col, k * 1.04);
    if (up || w < 24 || !(ty === "school" || ty === "hotel" || ty === "office2" || ty === "old")) return;
    const s = v < 0.5 ? 1 : -1;
    for (let i = 0; i < (w > 46 ? 2 : 1); i++) {
      const u = s * w * (i ? -0.4 : 0.28);
      const q = v * 8 - Math.floor(v * 8) < 0.5 ? 1 : -1; // 塔のある側
      add(u, 0, q * (d / 2 - 2.1), 4.6, h + 2.7, 6, col, k * 0.95);
      add(u, 2.4, q * (d / 2 + 0.93), 1.3, h - 2.6, 0.1, 0x6f7f8a, 0.9);
    }
    const e = -s * w * 0.1,
      f = [1, -1].find((q) => !inLake(...at(e, q * (d / 2 + 6)).map((n) => n / S)));
    if (!f) return;
    add(e, 3.5, f * (d / 2 + 1.8), 8.5, 0.4, 3.8, col, k); // 玄関
    for (const q of [-3.8, 3.8]) add(e + q, -0.5, f * (d / 2 + 3.3), 0.45, 4.1, 0.45, col, k * 0.9);
  };
  tys.forEach((ty, n) => {
    const T = TYPES[ty];
    paint(ty, false, n);
    paint(ty, true, n + PLAIN + 1);
    for (const [x, y, w, d, h, r, t, col, y0 = 0] of bl)
      if (t === ty) {
        // y0：段々の上の部分・基壇の上の塔は、下の部分の高さから
        const k = 0.92 + R() * 0.12;
        boxes.push([x * S, landY(x, y) - 0.3 + y0, y * S, w, h + (y0 ? 0 : 0.3), d, r, col, k, n, T.bay * 4, T.fl * 2]);
        trims(x * S, landY(x, y) - 0.3 + y0, y * S, w, h + (y0 ? 0 : 0.3), d, r, col, k, ty, y0 > 0);
      }
  });
  // 街の外の集落の、鉄筋の建物（21b-building-kinds.js）も、同じ箱と絵で
  for (const [x, y, z, w, h, d, r, col, k, ty] of G.rcBoxes) {
    boxes.push([x, y, z, w, h, d, r, col, k, ...(ty ? [tys.indexOf(ty), CITY_TYPES[ty].bay * 4, CITY_TYPES[ty].fl * 2] : [PLAIN, 99, 99])]);
    if (ty) trims(x, y, z, w, h, d, r, col, k, ty);
  }
  // 屋上の設備（機械室・塔屋）：高い建物の屋上に小さな箱を1〜2つ
  for (const [x, y, w, d, h0, r, ty, , y0 = 0] of bl) {
    const h = h0 + y0;
    if (ty === "prince" || ty === "mall" || ty === "school" || h < 18) continue;
    const n = 1 + (R() < 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const ox = (R() - 0.5) * w * 0.5,
        oz = (R() - 0.5) * d * 0.5,
        cr = Math.cos(r),
        sr = Math.sin(r),
        [bw, bh, bd] = [3 + R() * 4, 2 + R() * 2.5, 3 + R() * 3];
      boxes.push([x * S + ox * cr - oz * sr, landY(x, y) + h, y * S + ox * sr + oz * cr, bw, bh, bd, r, 0xa6a6a0, 1, PLAIN, 99, 99]);
    }
  }
  {
    const tx = new THREE.DataArrayTexture(sheet, PX, PX, (PLAIN + 1) * 2);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.minFilter = THREE.LinearMipmapLinearFilter;
    tx.magFilter = THREE.LinearFilter;
    tx.generateMipmaps = tx.needsUpdate = true;
    tx.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0 }),
      vary = "\nflat varying vec3 vSd_;varying vec3 vTop_,vHb_;varying vec2 vCu_;";
    // 窓の模様を、建物の大きさに合わせて繰り返す（箱の面ごとに、幅と高さを柱の間隔・階の高さで割る）。屋根は、縁の立ち上がり（パラペット）に囲まれた灰色の床
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aCity;" + vary)
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
float ft_=position.y<.5&&aCity.z<${PLAIN - 0.5}?3.:0.; // 足もとは地面の下まで延ばす（斜面や浜で、角が浮かないように）
float sx_=length(instanceMatrix[0].xyz),sy_=length(instanceMatrix[1].xyz),sz_=length(instanceMatrix[2].xyz);
transformed.y-=ft_/sy_;
vCu_=abs(normal.y)>.5?vec2(.02,.02):vec2(uv.x*(abs(normal.x)>.5?sz_:sx_),uv.y*sy_-ft_)/aCity.xy;
vSd_=vec3(floor(instanceMatrix[3].xz),aCity.z);
vTop_=vec3(position.x*sx_,position.z*sz_,step(.5,normal.y));vHb_=vec3(sx_,sz_,position.y*sy_-ft_);`,
        );
      Object.assign(sh.uniforms, { uOn: WIN_ON, uNk: CITY_NK, uSkyC: skyU.uHor, tCity: { value: tx } });
      // 灯る窓の割合（WIN_ON）：窓ひとつ（柱の間×階）ごとに、建物の位置から決まる乱数で灯すかを決める（夕方はまばら、宵に多く、夜更けに減る）
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>" + vary + "uniform float uOn;uniform sampler2DArray tCity;" + CITY_U)
        .replace("#include <map_fragment>", "vec4 sampledDiffuseColor=texture(tCity,vec3(vCu_,vSd_.z));diffuseColor*=sampledDiffuseColor;")
        .replace("#include <roughnessmap_fragment>", `bool og_=abs(vSd_.z-${tys.indexOf("office")}.)<.5;float roughnessFactor=og_?.35:roughness;`) // ガラス張りのオフィスだけ、つやがある
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=og_?.15:metalness;")
        .replace(
          "#include <color_fragment>",
          // 屋上：明るい縁と、その内側の影、雨じみのむらのある灰色の床。壁：足もとほど暗く、上ほど空の光で明るい
          `#include <color_fragment>
if(vSd_.z>${PLAIN - 0.5}){}
else if(vTop_.z>.5){vec2 e_=vHb_.xy*.5-abs(vTop_.xy);float ed_=min(e_.x,e_.y),pw_=max(fwidth(ed_),.05),n_=sin(vTop_.x*.7+vSd_.x)*sin(vTop_.y*.9+vSd_.y*1.3)*.5+.5;
vec3 fl_=mix(vec3(.3,.31,.31),vec3(.42,.42,.4),fract(sin(dot(vSd_.xy,vec2(12.9,78.2)))*437.5))*(.88+.2*n_);
diffuseColor.rgb=mix(diffuseColor.rgb*.9,fl_*mix(.62,1.,smoothstep(.6,2.6,ed_)),smoothstep(.6-pw_*.5,.6+pw_*.5,ed_));}
else if(vHb_.z<.45)diffuseColor.rgb=vec3(.2,.2,.19); // 基礎
else diffuseColor.rgb*=mix(.7,1.,smoothstep(0.,9.,vHb_.z))*(.94+.08*smoothstep(8.,60.,vHb_.z));`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `if(uNk>0.){float r_=fract(sin(dot(floor(vCu_*vec2(4.,2.))+vSd_.xy*1.37,vec2(12.9898,78.233)))*43758.5);totalEmissiveRadiance*=texture(tCity,vec3(vCu_,vSd_.z+${PLAIN + 1}.)).rgb*step(r_,uOn*mix(.22,1.,fract(sin(dot(vSd_.xy,vec2(39.3,11.1)))*2743.7)))*(.45+.55*fract(r_*7.13))*mix(vec3(1.,.9,.74),vec3(1.,.97,.92),step(.8,fract(r_*3.7)))*step(.45,vHb_.z);}
` + CITY_FILL.replace("uSkyC*(", "uSkyC*step(.45,vHb_.z)*("), // 基礎には、灯りも空の映りも無い
        );
    };
    m.customProgramCacheKey = () => "city";
    fitGround(m);
    mats.push(m);
    const I = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), m, boxes.length),
      at = new Float32Array(boxes.length * 3);
    boxes.forEach(([x, y, z, w, h, d, r, col, k, n, a, b], i) => {
      I.setMatrixAt(i, M.compose(V.set(x, y, z), Qq.setFromEuler(E.set(0, -r, 0)), Sc.set(w, h, d)));
      I.setColorAt(i, c.setHex(col).multiplyScalar(k));
      at.set([a, b, n], i * 3);
    });
    I.geometry.setAttribute("aCity", new THREE.InstancedBufferAttribute(at, 3));
    I.castShadow = I.receiveShadow = QUALITY.treeShadow;
    I.userData.farRefl = true;
    g.add(I);
  }
  // びわ湖大津プリンスホテル：細長い楕円の塔。白い壁に、階ごとの窓の帯
  {
    const p = bl.find((b) => b[6] === "prince");
    if (p) {
      const [x, y, w, d, h, r] = p,
        m = new THREE.MeshStandardMaterial({
          color: 0xeceae4,
          roughness: 0.6,
          map: cvTex(64, 128, (gg, cw, ch) => {
            // 階ごとに、白い腰壁と、庇の影の落ちる窓の帯。窓は細い柱で区切る
            gg.fillStyle = "#f4f2ed";
            gg.fillRect(0, 0, cw, ch);
            for (let yy = 0; yy < ch; yy += 16) {
              const q = gg.createLinearGradient(0, yy + 5, 0, yy + 12);
              q.addColorStop(0, "#5f6b75");
              q.addColorStop(1, "#a3afb7");
              gg.fillStyle = q;
              gg.fillRect(0, yy + 5, cw, 7);
              gg.fillStyle = "#e6e5e0";
              for (let xx = 0; xx < cw; xx += 8) gg.fillRect(xx, yy + 5, 1.5, 7);
            }
          }),
          emissiveMap: cvTex(32, 64, (gg, cw, ch) => {
            const Rr = rnd(77);
            gg.fillStyle = "#000";
            gg.fillRect(0, 0, cw, ch);
            for (let yy = 0; yy < ch; yy += 8) for (let xx = 0; xx < cw; xx += 4) if (Rr() < 0.45) (gg.fillStyle = "#ffe2b0"), gg.fillRect(xx + 0.75, yy + 2.5, 3.25, 3.5);
          }),
          emissive: 0xffffff,
          emissiveIntensity: 0,
        });
      for (const t of [m.map, m.emissiveMap]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(14, h / 3.5 / 8);
      }
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uNk = CITY_NK;
      sh.uniforms.uSkyC = skyU.uHor;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\n" + CITY_U)
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CITY_FILL);
      };
      m.customProgramCacheKey = () => "city-prince";
      mats.push(m);
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 28, 1).translate(0, 0.5, 0), m);
      tw.position.set(x * S, landY(x, y) - 0.3, y * S);
      tw.scale.set(w, h, d);
      tw.rotation.y = -r;
      g.add(tw);
      // 足もとの低い棟：1階は柱の並ぶガラスのロビー、2階は宴会場の横長の窓。上の縁に庇
      const lobby = (paint) =>
          cvTex(128, 64, (gg, cw, ch) => {
            const Rr = rnd(78),
              rect = (c, x0, y0, w0, h0) => ((gg.fillStyle = c), gg.fillRect(x0, y0, w0, h0));
            paint(rect, Rr, cw, ch, gg);
          }),
        m2 = new THREE.MeshStandardMaterial({
          color: 0xe6e2d8,
          roughness: 0.75,
          map: lobby((rect, Rr, cw, ch, gg) => {
            rect("#f1eee6", 0, 0, cw, ch);
            rect("#c9c6be", 0, 6, cw, 1.5); // 庇の影
            const q = gg.createLinearGradient(0, 16, 0, 30);
            q.addColorStop(0, "#55626c");
            q.addColorStop(1, "#93a2ac");
            rect(q, 0, 17, cw, 11);
            for (let xx = 0; xx < cw; xx += 8) rect("#dcd9d1", xx, 17, 1, 11);
            rect("#bdbab2", 0, 36, cw, 2);
            const q2 = gg.createLinearGradient(0, 38, 0, ch);
            q2.addColorStop(0, "#3f4a52");
            q2.addColorStop(1, "#8b9aa3");
            rect(q2, 0, 38, cw, ch - 40);
            for (let xx = 0; xx < cw; xx += 4) rect("rgba(225,228,226,.5)", xx, 38, 0.6, ch - 40);
            for (let xx = 2; xx < cw; xx += 32) rect("#e9e6de", xx, 36, 4, ch - 36); // 柱
            rect("#a8a59c", 0, ch - 2, cw, 2);
          }),
          emissiveMap: lobby((rect, Rr, cw, ch, gg) => {
            rect("#000", 0, 0, cw, ch);
            for (let xx = 0; xx < cw; xx += 8) if (Rr() < 0.55) rect("#ffdfae", xx + 1, 18, 7, 9);
            const q = gg.createLinearGradient(0, 39, 0, ch); // ロビー：天井の灯りが、床へ向かって淡くなる
            q.addColorStop(0, "#a37d4e");
            q.addColorStop(1, "#33261a");
            for (let xx = 6; xx < cw; xx += 32) for (let k = 0; k < 7; k++) rect(q, xx + k * 4, 40, 3.2, ch - 43);
          }),
          emissive: 0xffffff,
          emissiveIntensity: 0,
        }),
        bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        bu = bg.attributes.uv;
      for (const t of [m2.map, m2.emissiveMap]) t.wrapS = THREE.RepeatWrapping;
      for (let k = 0; k < 24; k++) {
        const side = k >> 2; // 面の順は +x -x +y -y +z -z
        if (side === 2 || side === 3) bu.setXY(k, 0.02, 0.98);
        else bu.setX(k, (bu.getX(k) * (side < 2 ? d * 1.8 : w * 1.24)) / 24);
      }
      m2.onBeforeCompile = m.onBeforeCompile;
      m2.customProgramCacheKey = m.customProgramCacheKey;
      mats.push(m2);
      const base = new THREE.Mesh(bg, m2);
      base.position.copy(tw.position);
      base.scale.set(w * 1.24, 9, d * 1.8);
      base.rotation.y = -r;
      g.add(base);
      // 西の大広間（コンベンションホール）：南北に長い白い棟に、丸い屋根が並ぶ
      const hall = new THREE.Mesh(bg, m2),
        hy = landY(x - 46 / S, y) - 0.3,
        ribs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfe1df, roughness: 0.6, side: THREE.DoubleSide }), 9);
      hall.position.set(x * S - 46, hy, y * S);
      hall.scale.set(26, 9, 88);
      g.add(hall);
      for (let k = 0; k < 9; k++) ribs.setMatrixAt(k, M.compose(V.set(x * S - 46, hy + 8.9, y * S + (k - 4) * 9.7), Qq.setFromEuler(E.set(0, 0, 0)), Sc.set(26, 5, 9.7)));
      g.add(ribs);
    }
  }
  scene.add(g);
  g.userData.bl = bl; // 確認用（はみ出しの検査）
  return {
    g,
    userData: g.userData,
    // 夜は窓が灯る（種類ごとに灯る窓の割合と色が違う）
    // 灯る割合は時刻で：日暮れはまばら（帰ってくる人の家から）、宵（19〜22時）がいちばん多く、夜更けに減り、明け方にまた少し灯る
    update(day, hr) {
      const k = Math.min(1, Math.max(0, (0.22 - day) / 0.14)),
        sm = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a))),
        h = hr < 12 ? hr + 24 : hr; // 正午から翌日の正午までを続けて数える
      WIN_ON.value = 0.3 + 0.55 * sm(16.5, 19.5, h) - 0.6 * sm(22, 26, h) + 0.2 * sm(28.5, 30, h);
      CITY_NK.value = k;
      for (const m of mats) m.emissiveIntensity = 0.85 * k; // 窓ごとに明るさを変え（上の r_）、全体は少し控えめに：白黒の市松模様に見えないよう
    },
  };
})();
onFrame(130, (f) => G.city.update(f.day, f.c.phase * 24)); // 毎フレームの更新（南湖の街の夜の窓。順番は 00-head.js の onFrame）
