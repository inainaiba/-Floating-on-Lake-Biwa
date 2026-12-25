/* ---------- three.js：近景 ---------- */
// WebGL が使えない端末では、湖の絵の幕に説明を出して止める（src/shell.html の __fail）
{
  const tc = document.createElement("canvas");
  if (!(tc.getContext("webgl2") || tc.getContext("webgl"))) {
    window.__fail?.("この端末では湖を描けません", "WebGL is not available on this device or browser");
    throw new Error("WebGL unavailable");
  }
}
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: false }); // 景色は別の画面（G.rt。そちらで縁をなめらかにする）に描き、ここには仕上げの1枚を貼るだけなので、ここのなめらかさは要らない
// 描画が中断されたとき（メモリ不足や、ほかのアプリに GPU を取られたとき）
renderer.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  window.__ready = false;
  window.__failed = false;
  window.__fail?.("描画が中断されました", "Drawing was interrupted (the device may be low on memory)");
});
const MOBILE_ = matchMedia("(pointer:coarse)").matches;
// 画質：端末に応じた3段階（?q=high|mid|low で固定もできる）。表示中もフレームの速さで解像度を自動調整
const QQ = Q.get("q") || (CFG.q !== "auto" ? CFG.q : null); // URL の指定、なければ設定の画面で選んだ画質
const QUAL =
  QQ ||
  (navigator.deviceMemory && navigator.deviceMemory <= 2 ? "low" : null) || // メモリの少ない端末は、はじめから低い画質で
  (!MOBILE_ && (navigator.hardwareConcurrency || 4) >= 8 ? "high" : "mid"); // 指で触る端末は中、計算の芯が8つ以上のパソコンは高
const HQ = QUAL === "high";
const MOBILE = MOBILE_;
/* 画質の表：高（high）・中（mid）・低（low）で何を省くか。重いときはここを調整する
   canvas 画面（canvas）の細かさ／resStart・resMax 景色を描く細かさのはじめと上限（描く速さに合わせて変わる）／pixelMax 端末の細かさの上限
   towns 岸の帯の家を、部品まで作り込む数の上限（岸に近い順。残りは内陸の家と同じ軽い形）／inland 内陸の家を描く距離（すべて描く所, だんだん減って無くなる所）／nearPatch カメラのまわりの細かい地形の網目のマス数（0 で使わない）／reflFar 映り込みに描く景物の区画の距離（実寸m）／reedPer ヨシ1か所あたりの株の数／reedPlanes ヨシ1株の板の枚数（低は2枚の十字）／hedgeDetail 生け垣の形の細かさ（0 で荒く）／rocks 岸の石を残す割合
   ?q=high / mid / low で強制できる。中と低はスマホ（MOBILE）だと水面の網目をさらに粗くする */
const QUALITY_TABLE = {
  high: { canvas: 1, resStart: 1, resMax: 1, pixelMax: 1.75, shadowMap: 2048, shadowRange: 90, waterGrid: 420, terrain: [520, 650], towns: 20000, inland: [1500, 4200], nearPatch: 128, reflFar: 6500, reedPer: 6, reedPlanes: 3, hedgeDetail: 1, rocks: 1, reflection: 0.68, nearTrees: [500, 800], grove: { n: 5, size: 0.62, r: 5, far: 1200, keep: 0.5, grow: 0.35 }, treeShadow: true, fireworks: 9000, fireworkBurst: 1, msaa: 4, cloudSteps: 32 },
  mid: { canvas: 1, resStart: 0.85, resMax: 0.9, pixelMax: 2, shadowMap: 1024, shadowRange: 40, waterGrid: 300, terrain: [360, 450], towns: 7000, inland: [900, 3000], nearPatch: 96, reflFar: 4500, reedPer: 6, reedPlanes: 3, hedgeDetail: 1, rocks: 1, reflection: 0.64, nearTrees: [300, 480], grove: { n: 7, size: 0.64, r: 7, far: 950, keep: 0.6, grow: 0.35 }, treeShadow: false, fireworks: 6000, fireworkBurst: 1, msaa: 2, cloudSteps: 16 },
  low: { canvas: 0.9, resStart: 0.6, resMax: 0.9, pixelMax: 2, shadowMap: 512, shadowRange: 40, waterGrid: 300, terrain: [280, 350], towns: 3000, inland: [500, 1800], nearPatch: 0, reflFar: 3500, reedPer: 3, reedPlanes: 2, hedgeDetail: 0, rocks: 0.5, reflection: 0.55, nearTrees: [300, 480], grove: { n: 6, size: 0.66, r: 7, far: 800, keep: 0.6, grow: 0.4 }, treeShadow: false, fireworks: 3500, fireworkBurst: 0.55, msaa: 2, cloudSteps: 0 },
};
const QUALITY = { ...(QUALITY_TABLE[QUAL] || QUALITY_TABLE.mid) };
// 画質に合わせて数を間引く（QUALITY.rocks が 0.5 なら2つに1つ残す）。配列をその場で縮めて返す
function thinQ(a, f = QUALITY.rocks) {
  if (f >= 1) return a;
  const k = Math.max(1, Math.round(1 / f));
  let j = 0;
  for (let i = 0; i < a.length; i += k) a[j++] = a[i];
  a.length = j;
  return a;
}
if (!HQ && MOBILE) QUALITY.waterGrid = 180;
if (!HQ && MOBILE) QUALITY.cloudSteps = 0; // スマートフォンは、立体的な雲をやめて動きの滑らかさを保つ
let resScale = QUALITY.resStart;
// 景色を描く大きさ（点の数）。画面（canvas）と途中の描く先は W×H で一度だけ作り、重いときは、その左下の w×h だけに描いて、
// 仕上げで画面いっぱいに広げる（s＝w÷W）。解像度を変えても何も作り直さないので、引っかからない（33-resize.js の setRes、52a-post.js の fitRT）
const VIEW = { w: 1, h: 1, W: 1, H: 1, s: 1 };
// 距離 1 の所にある、大きさ 1 の物が、画面で何画素になるか（点の大きさを決める材質が共通に使う。49-frame-sky-light.js が毎コマ決める）
const PX_U = { value: 1 };
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = !MOBILE_;
renderer.shadowMap.type = THREE.PCFShadowMap; // radius で影の柔らかさを変える
renderer.shadowMap.autoUpdate = false; // 影は本描画の前に2フレームに1回だけ描き直す（52-frame-render.js）
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(50, 1, 0.5, 12000);
if (Q.has("debug")) tagParts = (part) => scene.traverse((o) => void (o.userData.part ||= part)); // 確認用の名札（00-head.js の seedPart）
scene.matrixWorldAutoUpdate = false; // 物の位置の計算は、1コマに1回だけ自分で行う（52-frame-render.js の upd）
scene.fog = new THREE.Fog(0x9bb7c8, 800, 5000);
