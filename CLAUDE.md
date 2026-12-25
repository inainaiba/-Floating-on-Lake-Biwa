# Floating — 作業の決まり（Claude 用）

琵琶湖の三次元作品（three.js 0.160）。返答は日本語。人が読む説明は README.md、部品どうしのつながりは src/DEPENDENCIES.md（自動生成）。

## 作品の雰囲気
- 漂い・はかなさ・俳句のような静けさ。人の姿は出さず、置かれた物・灯り・音などの気配で見せる
- ヨシの価値を伝える
- 効果は「ほんの少し」の強さで（色・光・動き・音とも控えめに）

## 進め方（変更のたび）
1. 変更する（`src/`・`data/`。`docs/` の出力は手で直さない）
2. `python3 build.py`（失敗や忘れは、撮影の道具が「★注意」と知らせる → tools/stamp.py）
3. `python3 tools/test.py`
4. `python3 tools/local.py --accept`（全体の確認、約4分）。写しの上で、撮影・全体点検・ボタン・開始地点を同時に走らせる（待つ間に src/ を直してよい）。画面に出るのは「まとめ」だけで、詳しい記録は `check/now/log_….txt`
   - 通ったら `python3 tools/check.py --top`：コミット済みの基準と違いの大きい6場面だけを `check/now/top.png` に並べる（思わぬ場面に効いていないかを1枚で見る。コミットの前に）
5. 作業ブランチにコミットしてプッシュ（`git push -u origin <ブランチ>`）

初めての環境では先に `npm install --no-save esbuild@0.24.2 three@0.160.0` と `pip install playwright==1.63.0`（ブラウザは入っているものを使う。`playwright install` はしない）。

## 「反映して」と言われたら（公開）
1. main への取り込み：PR を作ってマージする
2. claude.ai の公開ページ https://claude.ai/artifact/1jku4UraQEbLNZVetyzKD9 を更新する。`docs/index.html` を本体にして、`docs/c-*.js`・`docs/d-*.json`・`docs/r-*.webp` を一緒に載せる（`.lz` は載せられない）
3. GitHub の自動確認（`.github/workflows/check.yml`）の結果を1回だけ確かめる

## 作りの決まり
- コードとデータは `docs/` に分けて出力する（`c-<hash>.js`・`d-<hash>.json`・山ひだの絵 `r-<hash>.webp`）。ページ本体 `docs/index.html` は読み込み役だけ
- 確認用の窓口は `?debug`（`G` が `window.__floating` に見える）、遅れたコマの記録は `?debug&perf`
- 部品 `src/js/NN-*.js` は名前の順につながって1つのモジュールになる。部品をまたぐ値は `G`（00-head.js）に。`G.xxx` を2つの部品で書き換えるとビルドが止まる
- 読み込みの間の乱数は決まった種から出る。種は部品ごと（build.py が部品の始まりに `seedPart(名前)` を入れる → 00-head.js）なので、1つの部品を直しても、ほかの部品の配置は変わらない。同じ部品の中であとの配置を保ちたいときだけ、新しい所を `noRnd(…)` で包む（three.js は物を作るたびに名札に乱数を使う）。部品の名前を変えると、その部品の配置が変わる
- 描く回数を増やさない：動かない部品は `mergeStatic`（00-head.js）で束ねる。`chunkify` は16個以下の区画を、となりの大きな区画に入れる。模様のない単色の `MeshLambertMaterial` は、色や自己照明（`emissive`）が違っても1つになる（色は頂点に）。同じ形・同じ材質の InstancedMesh や、色だけ違う箱の InstancedMesh は `joinInst` で1つに。絵だけ違う材質は、絵を重ねた配列テクスチャ（47-city.js の `sheet`）で1つに。どの部品が何回描いているかは、?debug の名札 `userData.part` で分かる（tools/cost.py `--parts`・look.py `who`）。後から色や光を変える材質には `userData.live = true` を付ける（付け忘れは tools/audit.py が見つける）。湖に散らばる200個より少ない物は、画面に入っているときだけ描く（50b-frame-far.js の `scatterView`）
- シェーダーで、補間された varying を `==` で比べない（画素ごとにごくわずか揺れて、砂粒のような点になる）
- 物の位置の計算は `updTree`（00-head.js）が、動いた物だけ行う。遠くて見えない物を描かない決まりは `50b-frame-far.js`
- three.js のシェーダーの部品（ShaderChunk）の書き換えは `patchChunk`（13b-lite.js）で。組み立てで空白が詰められるので、ただの `replace` は黙って効かなくなる（材質ごとの書き換えも含め、効いていないものは tools/audit.py が見つける）。点光源は、明るさ0や届かない所では計算を飛ばしてある（数を変えると描き方が作り直しになるので、数は変えない）
- 地形のシェーダーは、浜・樹冠・道と田を、要る画素だけで計算する（`if(beach>0.)` など）。模様を足すときも、効かない所では飛ばす形に
- 描く細かさは `VIEW`（12-renderer.js）。解像度は `setRes`（33-resize.js）で変え、画面を作り直さない。点の大きさなど画素で決める値には `VIEW.h`・`VIEW.s`・`PX_U`（距離1で大きさ1の物が何画素か）を使う（canvas の大きさではなく）
- 開く前に用意する描き方（シェーダー）は、最初の景色に見えている物だけ。隠れている物は開いた後に `LATE` で用意する（53-frame.js）。岸までの距離 `distShore` と最寄りの地図記号 `luNearest` は、tools/test.mjs が全部を調べた答えと比べる
- 水面は `14-water-0-waves`（うねり `setWaves`・`waveH` と、さざ波の絵 `WVF`）・`-1-look`（傾き・水の色・反射）・`-2-blend`（建物のまわり・泡・水際・映り込み・灯り・仕上げ）・`-3-mesh`（網目）・`-4-ridge`（太陽や月が山に隠れている間は、光の道を消す `sunSeen`）。さざ波の絵は本物の波の速さで進む波を毎コマ描いたもので、R・G が傾き、B・A が傾きの2乗。縮めて失われた分は粗さ `vr` になり、映り込みのぼけと光の道（`glint`）を決める。映る空の色 `skyC` は空のドームと同じ式。遠くや高い所では `fA`・`fB`・`fC` で波を薄める（くり返しが格子に見えるのを防ぐ）。波頭が長くそろうと、横から見て放射状の筋に見える：波の向きのばらけ方（`list` の s0・s1。広くして、どこから見ても視線と直角の波頭があるように）、強弱の群れ（`ga`）、視線に対して横を向いた傾きを弱める `sn_`（映り込み）・`slV`（陰影）で防ぐ。見下ろすときの陰影は、長い波を抑えて短いさざ波を立てる（`slS`）。強弱は傾き `s` の方に掛ける（粗さ `vr` が負になると黒い点が出る）
- 白波は `wcap`（14-water-1-look.js。升ごとに1つの崩れる波）。岸へ寄せる波は `swp`・`swa`（底の深さの等しい線に沿う）。河口の濁りは `MOUTHS`（49-frame-sky-light.js）と `SEASON.silt`
- 霧の日の低い霧は `fogLow`（13b-lite.js の `FOG_LOW`）：水面の近くと遠くが白く、近い山腹にはむらのある薄い霧（`LOOK.fogNear`）。強さ（`wxNow.low`）は `scene.fog.near` の小数の所に載せて、すべての材質へ渡す
- 岸の近くの水の深さは `SHORE`（16-terrain-5-shore.js。描かれている地形の網目を真上から描いた絵）。陸はマイナスの高さで入っている。`dz` が作品の単位、`dep` が m。岸の際では、水を少しずつ透かして下の浜をそのまま見せる（`wa_`。際の線はむら `wn_` で沖へ出入りさせ、網目の角ばりを隠す。水の材質は `transparent` にせず、混ぜ方 `CustomBlending` だけを指定：描く順が空より後になるため）。上から見た水の色は、ドローンの写真（足もとは 40,85,90 ほどの濃い青緑、遠くは空の色）に合わせてある
- 建物の灯りは、水にも岸にも筋や縁を作らず、なめらかに薄れる光だけにする（14-water-2-blend.js の `lg_`）。水全体の色を変える式（雪の日の青緑 `uSD` など）は、灯りより前に書く（後に掛けると、灯りが黄緑に濁る）。夜の水際は、岸の影で暗く沈めて、網目の角ばりを隠す
- 水面のきらめきは `spk`、浅瀬の光の網目は `netL`（14-water-1-look.js）。`floor` の升ごとに濃さを変えると、近くで四角く見えるので使わない（粒を丸く描くか、雑音 `nzN`・`nzF4` で）。シェーダーの中で `gl_` で始まる名前は使えない
- 見た目の調整値・要素の入切は、まず `src/js/02-season.js` の `LOOK`・`PALETTE` で
- 地形は `16-terrain-0-ground`（高さ）・`-1-colors`（山肌の色）・`-1b-relief`（山ひだと樹冠の絵）・`-2-mesh`（網目）・`-2b-fit`（地面との高さ合わせ。陸に物を置くときは `landY`（20-ground.js）の高さに置き、材質に `fitGround` を付ける。細かい地形の縁では、地面も物も同じ割合 `nearK` で粗い地形へつなぐ）・`-3-isles`（島）・`-4-reeds-0-look`（ヨシの絵と材質）・`-1-beds`（ヨシの場所と内湖）
- 森の樹冠の絵 `tCrown` は、真上からと横（東西・南北）からの3方向で貼る（`tp_`。真上からだけだと、急な斜面で縦に引き伸びて布に見える）。沖島の集落の平地は `okiFlat` で山へなだらかにつなぐ（境目で切り替えると垂直の壁が立つ）。山が湖に迫る岸の森を足すときは 26-forests.js の shore-hill-forest の一覧の終わりに（途中に入れると、あとの場所の木の並びが変わる）
- 置き場所の判定（`inLake`・`inRiver`・`distShore`・`luNearest`・`nearAt`）は、開くときに何十万回も呼ばれる。外接する四角（`polyBoxes`）で先に外し、値はひと続きの配列に並べてある
- 地形の網目は `terrPart`（16-terrain-2-mesh.js）で作る：いつも水の下に隠れる湖底の三角形（`BED_Y` より低い所）を除く。湖底も要る絵（水際の深さ `SHORE`）は `userData.bed` を使う
- 描く順（`renderOrder`）は、木や家（0）→ 地形（`TERR_ORDER` 30）→ 水（40）→ 空（50）：計算の重い物ほど後にして、手前の物に隠れる画素の計算を省く。地形や水の材質を使う物を足すときも同じ順に。ヨシや木の板は `50c-near-first.js` が、区画の中でカメラに近い順に並べ替える（1コマに1区画。置いた物の番号が変わるので、区画に分けた後の番号には頼らない）
- 道と田は `23b-land-picture.js` が真上から見た絵に描き、山肌の色と同じ所（`landPic`）で読む。立体の道や田の板は無い
- 山の上の木のない斜面（びわ湖バレイ）も同じ絵に帯で塗る（`VALLEY_PIC`。冬の雪は `SEASON.ski`）
- 鉄道は `24a-rail-line.js`（道筋・高架・トンネル・駅の `railLine`、桁・橋脚・電車の形。頂点の色の箱を集める `boxesGeo`）と `24b-trains.js`（時刻表と動き）。電車は進む向きが +x（前は白い灯り、後ろは赤い灯り）
- 陸の川と池は `23a-rivers.js`（形）を、道や田と同じ絵に描く（水の板は無い）。水の印を半分ほど（.58）混ぜた色で、地形の材質が `rv_` として、さざ波と空の映り込みを付ける。簗・橋・堰など川に立つ物の高さは `riverY`。河原の帯は水の側だけ細く（細い川で水を覆わないため）。河口は湖の中までのばして描く。道は川の側だけ細くし、川を渡る所（500m まで）には橋の帯を描く（23b-land-picture.js の `half`・`BR`）
- 田の区画は `23-paddies.js` の `FIELD`：「どこが田か」（120m の升）と「田の向き」（約1.8km ごと）だけを持ち、畦・農道・作物は絵を描くときに計算する（`fields`）。色は `SEASON.paddy`（稲）・`barley`（麦と大豆）・`bank`（畦）・`fieldLight`。水を張った田は青い印 `vec3(.1,.12,.5)` で塗り、地形の材質が `wtr_` に読み替えて空を映す（印の色を変えるときは両方）。`paddies` は、はさ掛けや鳥の置き場所に使う点（数と順番を変えない）
- かすみは `airUp`（13b-lite.js）が決める `uAirN`（近く）・`uAirF`（遠く）を、山・木・内陸の家で共通に使う。three.js の霧にも `fogAir` を足してある（晴れた昼だけ青い）。色は `LOOK.airNear`・`airFar`・`fogBlue`
- 建物ごと・窓ごとの乱数を画素の側で作るときは、建物ごとの値を `flat varying` で渡す（ふつうの `varying` は画素ごとにごくわずか揺れ、`sin(…)*43758.` で砂嵐のようにまだらになる）
- 名所の今の建物は `40a-modern.js`・`40a2-modern-more.js`・`40a3-hotels.js`（宿とボートレース場。えりを立てない水面は `NO_ERI`）。水の中に建つものは `wet: 1`（旧・琵琶湖文化館 → 40b-meisho.js の `bunkakan`）（道具は `G.modern.kit`、作り方は `G.modern.make[種類]` に足す。ヨシが前をふさぐ所は 03b-meisho-sites.js の `REED_GAPS`）（材質 `skin`：昼の絵と夜に灯る絵。形の道具 `prism`・`sheet`。輪郭 `fp` は航空写真と地理院の建物から）。実際の場所は、地理院の航空写真（xyz/seamlessphoto）で確かめる
- 大津・草津の街（とほかの岸の大きな建物）は、場所・種類・高さが `03e-city-sites.js`（`data/city.json`：地図の建物から、実物大で重ならないものを選んである。`cityClear` が家をどける。目印の建物は `CITY_MARKS`）、描くのが `47-city.js`（ほかの岸の集落の鉄筋の建物も、`G.rcBoxes`（21b-building-kinds.js）から同じ絵・同じ描画で）。間の低い家は内陸の家の升。窓の絵 `paint` は昼と夜（`LIT`）で同じ升の位置を使う。屋上の色と足もとの暗さはシェーダーで
- 葉の板（木・ヨシ・草花・松の房・ヨシ垣）の縁は `13c-soft-edge.js` の `softEdge(材質)` でなめらかにする（`onBeforeCompile` を書いた後、`fitGround`・`leafCard` の外側に付ける。`leafCard` は中で付けている）。three.js 0.160 は透けない材質の濃さを最後に 1 へ書き換えるので、`alphaToCoverage` を指定するだけでは効かない
- 木は `17-trees-0-bake`（立体の木を組み、8方向の姿絵を1枚に焼く。葉はひと続きの描画で焼く。葉の色の基準 `TREE_KIND`。種類は broad・pine・cedar・bamboo・willow・bare。bare は葉を落とした木：12〜3月の broad の一部と竹生島の枯れ木が、割合 `TREE_BARE`・`uBr` で入れ替わる。`uBr` 0 で必ず葉のある木になるよう、木ごとの番号に .001 を足して比べる。近くの冬木は、枝の濃さだけの細かい絵 `tBare`（`bakeBare`。冬はすぐ、ほかの季節は開いた後に焼く）を読む）と `-1-cards`（こちらを向く板・影・`cardForest`。近くの木は `LEAF_FRAG`：姿絵が引き伸ばされる分だけ、葉の1枚ずつの絵 `tLeaf` で縁と明暗を細かくする。板の奥行きは幹の1点にそろえる：板どうしが切り合って線が出ない。種類や距離は uniform で渡し、描き方は1つを使い回す）と `-2-tufts`（名所の松の葉の房 `tuftPad`）。桜や柳など自分で色を決める木は `ownColorTrees`。遠い山の稜線は 26b-ridge-line.js：カメラから見て輪郭になっている網目の辺を拾い、山肌と同じ材質（`terrShader`・`TERR_UNI`）で梢のでこぼこを立てる（尾根に木の板を並べると、まばらな点に見えて硬い）。遠い木立のかすみは、山肌と同じ式 `hz_`（斜面の向きの光で）。季節の色は 49-frame-sky-light.js。月が変わるときだけ書く値は、使わない月にも必ず元の値を書く（書かないと前の季節の値が残る。tools/audit.py の「季節の持ち越し」が見つける）。桜の一年は `sakuraSeason`（17-trees-1-cards.js）
- 山の森は「木立」（`cardForest` の grove。1つの置き場所に4〜7本。数・大きさ・見える距離は `QUALITY.grove`）。木の雲の影とかすみは山肌と同じ決まり（17-trees-1-cards.js）。森の裾の低い木は 26-forests.js の foot-thicket
- ヨシの色は、板の絵 `reedTex`（16-terrain-4-reeds-0-look.js）と近くの株（43e-reed-near.js）の2か所を同じ割合で変える。季節は `REED_MONTH`（9月は `early`：葉は緑、穂は紫がかった茶）。季節の絵 `REED_TEX` は使う月になってから描く。朝日・夕日が穂に透ける光 `uBack` は、曇りや雨で消える。群落の端の株は、細くするが低くしすぎない（低いと丸い茂みに見える）。春の絵は茎と葉を減らして、まばらに立たせる（`n`・`lv`。同じ理由）
- ヨシは見下ろすとき（`vTp`）穂先を寝かせ、足もとの暗がり `reedBed` で群落をつなぐ。水への映り込みから外す小さな物は、置いた大きさ（`instScale`）で決める（52-frame-render.js。区画に分けた後の空の入れ物は数えない：隠すと中身ごと水に映らない）。映り込みでは、近くの株の代わりに板のヨシを残す（`G.reedLod`）。群落の沖の縁は、岸からの幅 `lim` をゆるやかに変えて作る（点々と散らすと藁束に見える）。1・2月に刈り取った所（`uCutT`）は、株の板と足もとの暗がり `reedBed` が同じむら `REED_RN` で形をそろえる
- 自分が乗る建物は `18-buildings-0-common`（材質・形の道具）・`-1-list-a`・`-2-list-b`（10種類の形）・`-3-build`（組み立て・色と灯り）。形を変えたら `tools/float.mjs`（tools/test.py から動く）が、浮いて安定するか（喫水・傾き・風）を確かめる。灯りの強さは `LOOK.lantern*`、まわりを照らす灯りは `uLP`・`uLPc`（13b-lite.js の `lamp()`）
- 小舟の形と材質は `24c-small-boats.js` の `SMALL_BOAT`（港の小舟 `plain`・幌つき `hood`・田舟 `wood`・シジミ漁の道具 `jore`）を使い回す。木の舟は `boatFleet` で近くの分だけまとめて描く。舟にも人の形は置かない
- 灯る館の灯り（`glowMat`）は、館ごとに1つの材質へ束ねる（`userData.bake = [まとめ先, 灯った色]`。灯りぐあいは `LAMPS`）
- 大きな船は `19a-ship-kit.js` の道具（`shipAtlas` 1枚の絵・`shipKit` 板や筒や船体）で組む。長さは m、+x が舳先、y=0 が水面。1隻は1つの形・1つの材質（ミシガンの外輪としぶきだけ別）。竹生島めぐりの観光船は `19d-ship-cruise.js`（`benten` は長浜の便）。うみのこの道 `UMI_LEGS` は竹生島めぐりの船の道を使い回す（`ROUTES` に足すと、琵琶湖大橋の橋脚と花噴水の位置が変わる）
- 屋根の形の高さは `ROOF_H`・`roofSag`（20b-house-shapes.js）。棟・妻壁もこれに合わせる。草や花の十字の板には `leafCard`（26-forests.js。裏から見ても黒くならない）を、`onBeforeCompile` を書いた後に付ける（`fitGround` も同じ）
- 空は `13-sky-0-colors`（色・月・太陽）・`-1-clouds`（雲）・`-2-dome`（天気・星・組み立て）。夜の星・月・天の川は、晴れぐあい `uClr`（曇りや雪で0）で隠れる。立体の雲は大きさ `FQ`・高さ `tall`・底の色 `amb`。朝夕の色の層は `SKY_FS_TWILIGHT`（強さ `uTw` は曇りや雨で淡く。水に映る空も同じ式を使うので、使う値は水の uniform にも要る）。山にかかる雲は `44a-mountain-clouds.js`（板が山に刺さる所は、地面からの高さで薄くする）。画面全体の朝夕の色味（52a-post.js の `uWarm`）は薄く（強いと灰桃色に濁る）。曇り・霧・雨の昼の緑の鮮やかさも、仕上げの `uDull` がまとめて抑える（木・草・田ごとに足さない）
- 内陸の家は `data/inland.json`（60m の升に1ビット）と `21d-inland.js`。山腹の家は梢の形に下を抜いて、木立に半分隠す（`hill`）。窓口は `inlandAt`・`inlandX`・`inlandY`（20-villages-layout.js）。画質ごとの距離は `QUALITY.inland`
- 古い民家の形（茅葺きの大屋根 `kaya`・土蔵 `kura`）は `21b2-old-houses.js`。種類は `houses` の `kind`、遠くの簡略形の色と屋根の高さは `h.fc`。壁や瓦の模様は、面の種類 `aPt.x` ごとにシェーダーで描く
- 寺と神社は `03d-sacred-sites.js`（場所と向き。`sacredClear` が家・木をどける）と `21e-temples.js`（形）。頂点は「幅の倍・奥行きの倍・決まった長さ」の足し算で持ち、寺ごとの大きさに頂点の計算の中で伸ばす。地図の道具の共通部分は `tools/gsi.py`
- 夜の町明かり（22b-town-glow.js）のにじみと粒は、升目や「何軒に1つ」で置かない（遠くで列がそろい、等間隔の帯や格子に見える）。升ごとの一覧 `list` は、雲の明かりの方角と浜選びだけに使う。月の大きさは `LOOK.moonSize`
- 岸の種類（砂浜・礫浜・岩・草の土手）は `15b-shore-kinds.js` の `SHORE_KINDS`（実際の岸の代表の点）。山肌の材質は絵 `tKd` で、置き場所の計算は `shoreKind(x, y)` で読む。`landY` は地面より 0.6 高い（道や田が埋もれないため）ので、小さい物をじかに置くときは引く（石は `stoneY`）
- 岸の家の屋根の色は、航空写真から読んだ種類 `h.rc` を `roofReal`（20-villages-layout.js）で色に（`tools/roofs.py` が towns.json に書き足す。towns.py のあとに必ず走らせる）。家は線路をよける（`railAt`。道筋は `railPath` → 24a-rail-line.js）
- 岸の石・コンクリート・板は `23c-stone-skin.js`：`stoneGeo`・`stoneMat`（角の取れた石。水際は濡れ色）、`solidSkin`（目地・板目・濡れ色。向きを使うので `userData.keep` で束ねから外す）、`stoneWall`（城や島の社寺の石垣。面の向きに沿って石を積む）
- 仕上げ（にじみ・色の調子・粒子）は `52a-post.js`。明るい所を縦横4分の1の絵に先にまとめてから、ぼかす。1コマの重さの内訳は `python3 tools/cost.py`（`--parts` で物ごと。軽くする所を探すときは、まずこれで測る）
- 決まった42場面では見つからない崩れ（宙に浮く木・合わない色）は `python3 tools/tour.py --seed N` で探す：湖のあちこちを、季節・時刻・天気を変えて20か所撮り、`check/now/tour.png` に並べる（`--only 番号` で大きく撮り直す）。1つの場面を大きく見る・前の版と並べる・その所を描いている物を探す・式を差し替えて比べるのは `python3 tools/look.py`（使い方は中に）
- 橋は `45b-ohashi.js` の `buildBridge({ TOP, FLAT, WIDTH, NC })`：`FLAT` は頂の平らな所の始まりと終わり（全長に対する割合）。船の道の上は、うみのこの帆柱（19.3）より高く
- 水上建築は `44c-halls-0-common.js`（共通の道具 `HALL`）・`44c-halls-1〜7`（建物ごと）・`44c-halls-8-frame.js`（毎コマの更新・音）

## トークンを節約する読み方
- 大きな部品（52-frame-render.js など）は全部を読まない。まず `grep -n` で見出し（`// ----------`・`function`・`const`）を探し、要る行だけ読む
- src/DEPENDENCIES.md は、要る部品の見出しだけを検索して読む
- `docs/` の出力（c-*.js・d-*.json・index.html）、`data/*.json`、`check/base/*.png` は読まない（要るときは件数・大きさ・一部だけ）
- 1つの部品が 30KB を超えそうなら、意味のまとまりで分ける
