# Floating — 琵琶湖を漂う建築

琵琶湖（1/5縮尺）に水上建築を放ち、漂わせて眺めるWeb作品。three.js 0.160、1つのHTMLファイルで動く1人用の作品で、サーバーは使わない。

- `data/lake.json` … 湖岸線・島（国土地理院のベクトルタイルの水域から `python3 tools/shore.py` で作成）と、港（OpenStreetMapと地理院の注記から作り、`python3 tools/ports.py` で湖岸線に合わせる）・橋・川（OpenStreetMapから作成）
- `data/buoys.xlsx` … ブイ一覧（集落名・集落形態・北緯・東経・YouTubeリンク）。編集後に `python3 build.py`
- `data/dem.json` … 周囲の地形（国土地理院の標高タイルから作成。作り直しは `python3 tools/dem.py`）
- `data/rail.json` … 湖西線と対岸の琵琶湖線（東海道本線・北陸本線）の道筋・トンネル・駅（国土地理院のベクトルタイルから作成。作り直しは `python3 tools/rail.py`）
- `data/isles.json` … 島の高さ（国土地理院の標高タイルから作成。作り直しは `python3 tools/isles.py`）
- `data/near.json` … 岸近くの細かい地形（標高タイルから、岸から約2kmの帯を30m間隔で。作り直しは `python3 tools/near.py`）。カメラのまわりだけ細かい網目で描く
- `data/rivers.json` … 陸の川と池（国土地理院のベクトルタイルの水域から作成。作り直しは `python3 tools/rivers.py`）
- `data/towns.json` … 湖岸の家並みと道（国土地理院のベクトルタイルの建物・道路から作成。作り直しは `python3 tools/towns.py`）
- `data/landuse.json` … 田・畑・森の地図記号（国土地理院のベクトルタイルから作成。作り直しは `python3 tools/landuse.py`）。田の区画の場所と、森の木の種類に使う
- `data/depth.json` … 湖の深さ（国土地理院のベクトルタイルの等深線から作成。作り直しは `python3 tools/depth.py`）
- `docs/index.html` … 組み立て後の公開用ファイル
- `tools/` … データ準備（prep.py・dem.py・isles.py・near.py・rivers.py・towns.py・landuse.py・shore.py・ports.py・rail.py・depth.py と、まとめて動かす data.py）と、Playwrightによる確認用の撮影スクリプト

## ファイルの構成

- `src/shell.html` … HTML・CSS・画面の部品。`__SCRIPT__` の位置に描画のコードが入る
- `src/js/NN-*.js` … 描画のコード。番号順につなげて1つのモジュールとして動く
  - `00-head.js` … 共有の箱 `G` と、シェーダーで共有する雑音の関数 `GLSL_NOISE`　／　`00a-data.js` … 組み立てで詰めたデータを読み戻す（`DATA`）
  - `02-season.js` … **季節の表** `SEASON`、**色の表** `PALETTE`、**景観の調整値** `LOOK`（雲の影の濃さ・かすみの距離・灯りの明るさ・各要素の出る月など）と、**要素の出す／出さない** `LOOK.show`（竹林・ススキ・松並木・舟・えり・沖島の集落など）。見た目の強さや要素の入切はまずここで調整する
  - `03b-meisho-sites.js` … 名所の建物の配置と、まわりの木や家をどける範囲
  - `12-renderer.js` … 描画の準備と**画質の表** `QUALITY_TABLE`（高・中・低）
  - `13-sky-dome.js` … 空（`SKY_FS_*`）　／　`14-water.js` … 水面（`W_FS_*`）。どちらもシェーダーを処理の順の部品に区切ってある
  - `16-terrain-0-ground.js` … 山並みの高さ（`data/dem.json` の標高・岸近くの細かい地形 `nearAt`）　／　`16-terrain-1-colors.js` … 山肌の色のシェーダー `TERR_FS_*`　／　`16-terrain-2-mesh.js` … 地形の材質と網目（カメラのまわりの細かい網目 `G.nearPatch`）
  - `16-terrain-3-isles.js` … 島（島の高さ `isleH`）　／　`16-terrain-4-reeds.js` … ヨシ原と内湖
  - `18-buildings-0-common.js`（材質・形の道具）・`-1-list-a.js`・`-2-list-b.js`（水上建築10種類の形）・`-3-build.js`（組み立て・色と灯り）
  - `20-villages-layout.js` … 集落の配置と**地面の高さの窓口** `groundH`（島・湖・陸を振り分ける）・`landY`（陸の地面）
  - `21b-building-kinds.js` … 集落の住宅以外の建物（実際の建物の面積と種類から：物置・工場や倉庫・鉄筋の建物・学校や病院など大きな鉄筋の建物）。住宅は古い家（瓦・板壁）と今の家（明るい外壁・スレート）
  - `21〜27` … 集落・田・湖岸の目印・鉄道と電車・港・森　／　`30-audio.js` … 音（波・風・船・汽笛と、場所ごとの音：電車の走る音、ミシガンの汽笛と外輪、港の索具、雷鳴）　／　`31-ui.js` … 画面の部品
  - `32-photo.js` … 写真の撮影
  - `35〜43` … 鳥居・花火・ブイ・季節の出来事・海津・湖岸の石・島と沖島の集落・暮らしの気配・湖の詩情
  - `37b-fountain.js` … びわこ花噴水（大津港の沖の防波堤。4〜10月の昼と夜、夜は色の光と水面の映り込み）　／　`38b-birdman.js` … 鳥人間コンテスト（7月）
  - `38c-festivals.js` … 湖の祭り（8月の船幸祭の船の列・10月の大津祭の曳山・1月の左義長の火。人は描かない）　／　`43c-showers.js` … 夏の遠くのにわか雨（雨雲と雨脚）と稲光・落雷（雷鳴は `30-audio.js` の `thunder`）
  - `38d-balloons.js` … 琵琶湖横断の熱気球：11月の夜明けすぐ、近江舞子の浜から12機が順に上がり、西風に乗って湖を渡り、昼前に能登川の西の田へ降りてしぼむ。人は描かず、気球とかご、ときどき灯るバーナーの火と、近くを通るときの低い音だけ。雨・雷・強い風の朝は飛ばない（入切と月は `02-season.js` の `LOOK.show.balloons`・`LOOK.months.balloons`）
  - `40b-meisho.js` … 名所の建築（竹生島の宝厳寺と都久夫須麻神社・多景島の見塔寺・彦根城・長浜城・長命寺・びわ湖ホール・琵琶湖博物館・菅浦の四足門、湖岸の大型商業施設のピエリ守山・イオンモール草津・Oh!Me大津テラス（地理院の建物の輪郭から。駐車場と車も）。夜の彦根城は灯りに浮かぶ）　／　`43b-birds.js` … 水鳥と空の鳥（カモ・ユリカモメ・コハクチョウ・ガン・カワウ・カイツブリ・サギ・トビ）
  - `43g-prayer.js` … 詩と祈り：日暮れに三井寺の方から鐘が一つ鳴り、余韻のあいだ風の音が引いて水面に輪が一つ広がる。ときどき訪れる静けさ（風が止み、音が引き、湖面が凪ぐ）は `09-wind.js` の `hushOf`、夜の浮御堂の灯りは `24-shore-landmarks.js`
  - `43h-reed-lanterns.js` … ヨシ灯り：冬（12〜2月）の夜、刈ったヨシで編んだ灯籠を、ヨシ原の端の浜に一列に並べる。茎のすき間から暖かい光がもれる（入切と月は `02-season.js` の `LOOK.show.reedLanterns`・`LOOK.months.reedLanterns`）
  - `43i-kihan.js` … 近江八景「矢橋の帰帆」：3〜11月の晴れた夕方、帆を張った丸子船（1〜3艘）が大津の打出の浜の沖を出て、日が沈むころ矢橋の沖に着き、帆を下ろす。夕日を背にした帆は布を透る光でほのかに明るく、暮れると艫に小さな灯り、近くでは帆柱のきしむ音。船の数と道筋は日で決まる
  - `44-life.js` … 竹林・山肌の雲・ススキ・水辺の林・松並木　／　`44b-bass.js` … 南湖のバスボート
  - `44c-halls-0-common.js` … 湖に浮かぶ建築の共通の道具 `HALL`（岸の点・着岸と漂う道・材質・灯り）　／　`44c-halls-1〜7` … 図書館・映画館・音楽堂・花屋・茶屋・郵便局・ギャラリー　／　`44c-halls-8-frame.js` … 屋根の鳥とカモ・毎フレームの更新・近くの音　／　`45-boats.js` … 田舟・航跡・遊覧船・シジミ舟　／　`46-shore-life.js` … 家々の灯り・えり
  - `47-city.js` … 南湖の街並み
  - `48〜53` … 毎フレームの更新（移動・空と光・浮かび方・カメラ・描画・本体）
- `src/DEPENDENCIES.md` … 部品どうしのつながり（どの部品が何を作り、何を使うか）。組み立て時に自動で更新。部品をまたぐ共有の値は `G`（00-head.js）に集めてある。`G.xxx` を2つの部品で書き換えるとビルドが止まる（意図した共有は `tools/deps.py` の `G_SHARED` に書く）
- `docs/index.html` … 組み立て後の公開用ファイル（GitHub Pages）

組み立て：`python3 build.py`　（`src/` と `data/` から `docs/index.html` を作る。詰めたデータは `tools/datacheck.mjs` で元に戻せるかを毎回確かめる。読み込みの時間を部品ごとに測るときは `PROFILE=1 python3 build.py` で `tools/.profile.html` を作る）

読み込む量を減らすため、組み立てでは見た目を変えずに次のことをする（公開ファイルは three.js を含めて1つ、約1.27MB。送るときの圧縮で約0.57MB）
- 大きな2進のデータ（地形・深さ・岸近くの地形・家並みと道・地図記号）は、まわりの値から見当をつけて算術符号で詰めて埋め込み、作品の中で元とまったく同じ文字列に戻す（`tools/acpack.py`、読み戻しは `src/js/00a-data.js`。元のバイト列の CRC32 で読み戻しを確かめる。詰めた結果は `tools/.ac_cache/` に取っておく）。小さなデータ（島の高さなど）は並べ方を変えてから deflate で（`build.py` の `pack`）
- 湖岸線・島・川の形も、点の差を算術符号で詰めて埋め込む（`DATA.shape`）。家は画質ごとの数の上限の段の中で地図の上の並びに並べ替えて、前の家との差で詰める。道の座標は10m単位
- 湖岸から7kmより遠い山の奥だけ、標高の格子を一つおきにして間を補間した値にする（`build.py` の `dem_far`。補間した値は予測とほぼ一致して場所を取らない）
- シェーダー（GLSL）の中の説明のコメントと、行頭の字下げは埋め込まない（`build.py` の `glsl_comments` と `bundle`）
- 描けないとき（WebGL が使えない・読み込みの途中の誤り・描画の中断）は、湖の絵の幕に説明と「もう一度読み込む」を出す（`src/shell.html` の `__fail`）。メモリの少ない端末（2GB以下）は、はじめから低い画質
- 読み込みの間の乱数は決まった種から出す（`00-head.js`。見る人みな同じ湖。始まりの場所だけ本当の乱数 `TRUE_RANDOM`）。確認用に時計を止めたとき（`?debug` の `__scene`）は、雲や波の動きの時刻も一定の歩みで進め、撮るたびの揺れをなくす
- 景物の部品の毎フレームの更新は、各部品が `onFrame(順番, 関数)` で登録する（`00-head.js`。`53-frame.js` は順番に呼ぶだけ）
- 設定の画面（`31b-settings.js`。上段の右のボタン）：画質・音量・動きを抑える・文字（日本語と英語／日本語／English）。この端末に保存（`01-settings.js` の `CFG`）
- 全体地図（`28-map.js`）：名所の菱形と名前、いま行われていること（花火・花噴水・鳥人間・祭り・にわか雨。部品が `mapMark` で登録）の波打つ輪と名前
- 画面のボタン（音・地図・写真・鑑賞・浜でひと休み・設定）は上段に一行に並べる（`src/shell.html` の `#bar`）。鑑賞はボタンや案内を消し、カメラがゆっくり回りながら湖を漂う（`51-frame-camera.js`。触れると戻る）
- 読み込み中は、湖と山影の夜明けのような画面に、進み具合の線を出す（`src/shell.html` の `__ld`。組み立てが部品の間に約8か所 `await __ld(進み具合)` を入れる）。そのため、ページの load の時点では組み立ての途中のことがあり、確認の道具は `__scene` ができるまで待つ（`tools/check.py` の `ready`）
- three.js（0.160.0・MIT。使う部分だけ）と作品のコードを1つにまとめて縮める（esbuild。`npm install --no-save esbuild@0.24.2 three@0.160.0` が要る。手元の `src/` のコードはそのまま）
- 作品で使わないデータ（OpenStreetMap の川の線・灯台）は埋め込まない

## よく出てくる名前

`c` 共有時計（月・時刻）／`W` 風（向き・強さ、`W.wx` が天気）／`wxNow` その時点の天気／`B` 建物の状態（位置・向き・軌跡）／`S` 湖の縮尺（1/5）／`G` 部品をまたぐ共有の値／`SEASON`・`PALETTE`・`LOOK`・`QUALITY` 季節・色・景観の調整値・画質の表／`groundH(x, y)` 地面の高さ（実寸の座標 → 作品内の高さ）／`rndFor("名前")` 要素ごとの乱数（要素を足し引きしても他の配置がずれない）

## 更新の流れ

GitHub に記録するたびに、GitHub の側で自動確認（`.github/workflows/check.yml`）が走る：組み立て、公開ファイルが最新かの確認、簡易確認（代表の場面・開始地点・シェーダーの誤り）、全体点検（はみ出し・置き場所）。結果は GitHub の Actions に出て、比較画像も残る。

1. `src/` や `data/` を直す（季節の値は `src/js/02-season.js`、ブイは `data/buoys.xlsx`）
2. `python3 tools/release.py "変更の説明"`
   - 組み立て（`build.py`）→ 代表4場面と全体地図の撮影・比較、開始地点の検査3回（`tools/check.py --quick`）→ GitHubへ記録
   - ページのエラーが出たら記録せずに止まる。比較画像は `check/sheet.png`
   - 数分で GitHub Pages に反映される
3. 速いテストは `python3 tools/test.py`（画面を描かずに数秒：データの詰め方ごとの読み戻しと、壊したデータを見つけられるか、多角形の判定）
4. 全体の点検は `python3 tools/audit.py`：集落・街並み・沖島の家が水にはみ出していないか、湖西線の高架の桁が地面にめり込んだり本湖の上を渡ったりしていないか、木（森・集落・岸・島・竹林）・桜・ヨシの束などが決まった側（陸・湖の上・岸の近く）にあるかを数で調べ、代表の場面ごとの処理時間の内訳と描画の回数・三角形の数を出す
5. 見た目を意図して変えたときは、`python3 tools/check.py` で全32場面を撮り、あわせて開始地点を6回試して陸や島に埋まらないかを調べる（シェーダーや WebGL の誤り、three.js のシェーダー改造で置き換えの目印が見つからない場合も、ブラウザのコンソールから拾って失敗にする）。問題なければ `python3 tools/check.py --accept` で基準を更新して記録する

準備（初回だけ）：`npm install`（確認用に three.js を手元に置く）、`pip install -r tools/requirements.txt`（確認に使う `playwright`・`Pillow`・`openpyxl` と、データを作る道具に使う `numpy`・`mapbox-vector-tile`・`shapely`・`scipy`）

確認用の視点操作は、URLに `?debug` を付けたときだけ有効。確認はページを1回だけ読み込み、月・時刻・天気・建物を切り替えながら撮る（全32場面で約10分）。風は実時間で揺らぐため、差の数値は0.05程度までは自然な揺れ。

URLの調整値：`?q=hq|mid|low`（画質）、`?scale=5`（縮尺）、`?month=0-11&phase=0-1&wx=0-6`（月・時刻・天気の固定）

## 公開（GitHub Pages）
Settings → Pages → Source を「Deploy from a branch」、Branch を `main` / `/docs` にして保存。
公開URL：https://inainaiba.github.io/-Floating-on-Lake-Biwa/
共有カードの画像は `docs/og.jpg`（`tools/og_image.js` で撮り直せる）。

## データの作り方

地理院タイルから作るデータ（地形・島の高さ・岸近くの細かい地形・陸の川・家並みと道・湖西線・湖の深さ）は `python3 tools/data.py` でまとめて作り直せる（`python3 tools/data.py depth` のように名前を並べると、そのデータだけ）。取り寄せたタイルは `tools/.dem_cache/`・`tools/.bv_cache/` に残る。作り直したら `git diff data/` で変わり方を確かめ、`python3 tools/check.py` で全場面を撮ってから記録する。

- `data/lake.json` … OpenStreetMap のデータ（2026年10月に Overpass で書き出した GeoJSON）から `tools/prep.py` で作成
  - 湖岸線と島：琵琶湖の水面（relation/63499）。40m単位で簡略化し、20,000㎡未満の島は省く
  - 港・桟橋・橋・川・灯台：同じ範囲の港（harbour）、フェリー乗り場、漁港、橋、河川、灯台のデータ
  - 座標は北緯35.25°・東経136.08°を原点とする実寸のメートル（x 東、y 南）
- `data/dem.json` … 国土地理院 地理院タイル「標高タイル」（ズーム12、約30m）から `tools/dem.py` で作成
  - 作品の座標で200m間隔に並べ直した、琵琶湖の水面（84.371m）からの高さ。湖の外形の外側26kmまで
  - 1マス1バイト（低い土地ほど細かく刻む）。水面より低い土地と海は0
  - 取り寄せたタイルは `tools/.dem_cache/` に置く（記録しない）
- `data/rail.json` … 国土地理院 地理院タイル「ベクトルタイル」（ズーム13）の鉄道から `tools/rail.py` で作成
  - 湖西線（路線コード 40201000069）の断片をつなぎ、比叡山坂本の北からマキノの北まで（25mより細かい曲がりは省く）
  - 高架は、湖岸線の簡略化で湖に出た所だけ陸の側へ寄せる。取り寄せたタイルは `tools/.bv_cache/` に置く（記録しない）
  - 作り直しには Python の `mapbox-vector-tile`・`shapely` が要る
- `data/depth.json` … 国土地理院 地理院タイル「ベクトルタイル」（ズーム14）の等深線（湖の深さの線）から `tools/depth.py` で作成
  - 湖岸線と島の輪郭を深さ0として加え、三角形でつないで補間した200m間隔の格子（最深は約98m。実際の最深部は約104m）
  - ヨシ原（4mより浅い所）・えり（5mより浅い所）・舟の通れる所・水の色（浅瀬・沖）がこの深さで決まる
  - 作り直しには Python の `mapbox-vector-tile`・`shapely`・`scipy` が要る
- `data/buoys.xlsx` … ブイ一覧（集落名・集落形態・北緯・東経・YouTubeリンク・表示）。チームで編集する

© OpenStreetMap contributors（ODbL）／国土地理院
