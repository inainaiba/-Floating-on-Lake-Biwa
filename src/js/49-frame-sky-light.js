/* ---------- 毎フレーム②：波・空・光・霧・季節の色・夜の灯り ---------- */
// 時間とともに持ち越す空の状態（雨上がり・時雨・稲光・流れ星・飛行機雲）を初期に戻す（確認用の場面切り替えで使う）
G.resetSky = () => {
  G.afterRain = 0;
  G.shigure = 0;
  G.lt = 0;
  skyU.uMet.value.w = 0;
  skyU.uCon.value.w = 0;
};
// 毎コマ使う色とベクトルの置き場（毎コマ新しく作って捨てると、ブラウザの片付けで画面がときどき止まる）
const KC_ = new Map(),
  KC = (hex) => KC_.get(hex) || (KC_.set(hex, new THREE.Color(hex)), KC_.get(hex)), // 決まった色（読むだけ）
  TC = Array.from({ length: 8 }, () => new THREE.Color()),
  TV = Array.from({ length: 6 }, () => new THREE.Vector3());
const MOUTHS = LAKE.mouths.filter(([x, y], i, L) => L.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) < 200) === i); // 河口（同じ所に重なる点は1つに）
const OTSU_C = ll(135.8884, 35.0062); // 大津の町の中心（街明かりで天の川が薄れる）
function updateSkyLight(dt, t, c, W) {
  // 波・空・光
  G.W = W;
  setWaves(W, B.x * S, B.y * S, dt);
  waves.forEach((v, i) => {
    waterU.uW.value[i].set(v.dx, v.dz, v.k, (v.ph - v.w * t) % (Math.PI * 2));
    waterU.uA.value[i].set(v.A, v.Qs);
  });
  waterU.uWd.value.set(Math.cos(WV.a), Math.sin(WV.a));
  waterU.uWO.value.set(WV.ox, WV.oz);
  waterU.uWs.value = Math.min(14, W.s) * (RM ? 0.6 : 1);
  waterU.uT.value = t;
  const wxNow = W.wx;
  G.wxNow = wxNow;
  // 太陽と月：天文の計算で（04-clock.js の astro）。季節で日の出の時刻・方角、南中の高さが変わる
  const AS = astro(c),
    sunAngle = AS.sunAngle,
    day = Math.max(0, Math.sin(sunAngle));
  const sunDirSky = TV[0].copy(AS.sun);
  skyU.uMoonD.value.copy(AS.moon);
  waterU.uMoonD.value.copy(AS.moon);
  { const k = Math.min(1, Math.max(0, -AS.sun.y / 0.15)); waterU.uMnt.value = k * k * (3 - 2 * k); } // 日が沈んでから、月の照り返しが現れる
  G.sunY = sunDirSky.y;
  G.morning = c.phase < 0.5;
  const sky = skyAt(AS.phaseEff); // 空の色は、実際の太陽の高さに合わせた時刻で
  // 月明かり：満ちた月が空にあるほど 1。月のない夜は暗く、青みを抜く（灯りの暖かさを引き立てる）
  G.moonLit = (1 - Math.abs(skyU.uMp.value - 0.5) * 2) * Math.min(1, Math.max(0, (AS.moon.y + 0.05) / 0.25));
  skyU.uMoonL.value = G.moonLit;
  {
    const nt0 = Math.max(0, 1 - day * 8),
      dk = nt0 * (1 - G.moonLit),
      l = sky.r * 0.3 + sky.g * 0.59 + sky.b * 0.11;
    sky.lerp(TC[0].setRGB(l, l, l * 1.08), dk * 0.6).multiplyScalar(1 - dk * 0.45);
  }
  {
    const gl_ = sky.r * 0.3 + sky.g * 0.59 + sky.b * 0.11,
      g = TC[1].setRGB(gl_, gl_, gl_);
    sky.lerp(g, wxNow.gray).multiplyScalar(1 - wxNow.dark * 0.5);
    if (wxNow.white)
      sky.lerp(TC[2].set(0xdcdfe0).multiplyScalar(0.35 + 0.65 * Math.min(1, day * 3 + 0.2)), wxNow.white);
  }
  if (wxNow.storm > 0.5 && t > nextFlash && !isFar && !RM) { // 動きを抑えるときは、空全体が光る稲光を出さない
    flash = 1;
    nextFlash = t + 6 + Math.random() * 14;
  }
  flash = Math.max(0, flash - dt * 1.2);
  const fl = Math.sin(Math.min(1, flash) * Math.PI) * 0.35;
  sky.lerp(KC(0xd8dcf0), fl);
  {
    const top = TC[3]
      .copy(sky)
      .lerp(KC(0x2f73c8), 0.6 * Math.min(1, day * 2) * (1 - wxNow.gray))
      .lerp(KC(0x7d8fc0), 0.85 * (1 - Math.min(1, day * 2.5)) * (1 - 0.8 * Math.min(1, wxNow.gray * 1.1) * Math.min(1, Math.max(0, (AS.sun.y + 0.14) / 0.1)))); // 薄明の青。雲に覆われた朝夕は灰色のまま（夜は青みを残す）
    const hor = TC[4].copy(sky).lerp(KC(0xe9eef2), 0.5 * Math.min(1, day * 2) * (1 - wxNow.gray * 0.5));
    skyU.uTop.value.copy(top);
    skyU.uHor.value.copy(hor);
    skyU.uSunD.value.copy(sunDirSky);
    skyU.uSunC2.value.copy(sun.color).multiplyScalar(day > 0 ? 1 : 0);
    skyU.uT.value = t;
    skyU.uCloud.value = 0.5 + wxNow.gray * 0.5 + SEASON.snowCloud[c.month] * 0.25;
    skyU.uSnowCap.value = SEASON.snowCloud[c.month] * (wxNow.rain > 0.3 ? 0.5 : 1);
    {
      // 飛行機雲：晴れた昼、高い空にまっすぐ伸びて、ゆっくり広がり消える
      const cn = skyU.uCon.value;
      if (cn.w > 0) {
        cn.z = Math.min(1, cn.z + dt / 70);
        if (cn.z >= 1) cn.w = Math.max(0, cn.w - dt / 40);
      } else if (day > 0.3 && wxNow.gray < 0.3 && Math.random() < dt / 120) cn.set(Math.random() * 6.28, 0.5 + Math.random() * 0.4, 0, 1);
      // 明けの明星：夜明け前の東の低い空に
      skyU.uVenus.value = c.phase < 0.5 ? Math.max(0, 1 - Math.abs(sunDirSky.y + 0.12) / 0.1) * (1 - wxNow.gray) : 0;
      // 流れ星：晴れた夜、ときどき空を走る
      const m = skyU.uMet.value;
      if (m.w > 0) {
        m.z += dt * 1.6;
        if (m.z >= 1) m.w = 0;
      } else if (day <= 0 && wxNow.gray < 0.3 && Math.random() < dt / 25) m.set(Math.random() * 6.28, 0.35 + Math.random() * 0.5, 0, 1);
    }
    skyU.uCi.value = SEASON.cirrus[c.month] * (1 - wxNow.gray * 0.6);
    skyU.uRay.value =
      wxNow.gray > 0.25 && wxNow.gray < 0.8 && wxNow.rain < 0.3
        ? Math.max(Math.max(0, 1 - Math.abs(Math.sin(sunAngle)) * 3), day > 0.3 ? 0.55 * (1 - Math.abs(wxNow.gray - 0.5) * 3) : 0) *
          (1 - wxNow.snow) *
          Math.min(1, Math.max(0, (sunDirSky.y + 0.03) / 0.08)) // 日の出の前と、日が沈んだ後は出さない
        : 0;
    {
      const dn = Math.floor(c.t / DAY),
        hr = Math.abs(Math.sin(dn * 12.9898) * 43758.5453) % 1;
      skyU.uRb.value =
        c.month >= 4 &&
        c.month <= 8 &&
        hr < 0.35 &&
        wxNow.rain < 0.2 &&
        wxNow.gray < 0.5 &&
        c.phase > 0.58 &&
        c.phase < 0.7
          ? Math.min(1, (c.phase - 0.58) / 0.02, (0.7 - c.phase) / 0.02) * 0.9
          : 0;
      const thunder = (c.month === 6 || c.month === 7) && (c.phase > 0.74 || c.phase < 0.2) && hr > 0.5;
      if (thunder && Math.random() < 0.004) {
        G.lt = 1;
        skyU.uLd.value.set(Math.cos(dn) * 1, 0.12, Math.sin(dn));
      }
      G.lt = (G.lt || 0) * 0.85;
      skyU.uLt.value = G.lt * (Math.random() < 0.7 ? 1 : 0.3);
    }
    skyU.uShaft.value = (c.month >= 5 && c.month <= 7 && c.phase > 0.55 && c.phase < 0.72 ? 1 : 0) * Math.min(1, skyU.uCu.value * 1.4) * (wxNow.rain > 0.2 ? 1.4 : 0.6);
    waterU.uGap.value = wxNow.gray > 0.45 && wxNow.rain < 0.3 ? Math.min(1, day * 3) * wxNow.gray : 0;
    skyU.uClr.value = Math.max(0, 1 - wxNow.gray * 1.6); // 曇りや雪の夜は、星も月も雲に隠れる
    skyU.uStar.value = SEASON.stars[c.month] * skyU.uClr.value;
    skyU.uHzS.value = SEASON.springHaze[c.month] * Math.max(0, 1 - Math.abs(Math.sin(sunAngle)) * 3.5);
    skyU.uOb.value = SEASON.springHaze[c.month] * (1 - wxNow.gray); // 朧月（春の霞の夜。曇れば月そのものが隠れる）
    waterU.uLowSun.value = (c.month >= 8 && c.month <= 11 ? 1 : 0.75) * Math.max(0, 1 - Math.abs(Math.sin(sunAngle)) * 3) * (day > 0 ? 1 : 0) * (1 - wxNow.gray);
    skyU.uMp.value = ((((c.t / DAY) % 29.53) + 29.53) % 29.53) / 29.53;
    // 天の川：夏の、月の細い晴れた夜ほど濃い
    skyU.uMwA.value = -(c.phase * 2 * Math.PI + (c.month * Math.PI) / 6); // 一晩で東から西へ、季節でひと回り
    skyU.uMw.value = (0.55 + 0.9 * Math.max(0, 1 - Math.abs(c.month - 7) / 2.5)) * (0.3 + 0.7 * Math.abs(skyU.uMp.value - 0.5) * 2);
    skyU.uCu.value = SEASON.cumulus[c.month] * (1 - wxNow.gray * 0.8) * (wxNow.rain > 0.3 ? 0 : 1);
    skyU.uDark.value = wxNow.dark;
    skyU.uTw.value = (1 - wxNow.dark) * (1 - 0.92 * Math.min(1, wxNow.gray * 1.1));
    // 薄雲越しのぼんやりした太陽：高曇りや巻雲の多い日
    skyU.uVeil.value = Math.min(1, Math.max(0, 1 - Math.abs(wxNow.gray - 0.45) * 3.5) + Math.max(0, skyU.uCi.value - 0.45) * 1.2) * (wxNow.rain > 0.3 ? 0 : 1);
    skyU.uWin.value = c.month === 11 || c.month <= 1 ? 1 : c.month === 10 || c.month === 2 ? 0.5 : 0;
    {
      // 雲に映る街明かりの方角：大きな町（22b-town-glow.js）を、家の数と近さで重みづけして合わせる
      const v = skyU.uCity.value.set(0, 0, 0);
      let lp = 0;
      for (const t of (G.towns ? G.towns.list : []).slice(0, 8)) {
        const dx = t.x * S - camera.position.x,
          dz = t.y * S - camera.position.z,
          d = Math.hypot(dx, dz) + 200;
        v.x += (dx / d) * (t.n / d);
        v.z += (dz / d) * (t.n / d);
        lp += t.n / d / d;
      }
      // 街明かりで天の川が薄れる：大津（京都の明かりも背に受ける）の近くでは、ほとんど見えない。町の近くでも少し薄く
      {
        const [ox, oy] = OTSU_C,
          dk = Math.hypot(ox * S - camera.position.x, oy * S - camera.position.z) / S / 9000,
          pol = Math.max(1 / (1 + dk * dk), Math.min(1, Math.max(0, (lp - 1e-4) / 1.6e-3)) * 0.6);
        skyU.uMw.value *= 1 - 0.85 * pol;
        // 薄明（日没後・日の出前）の明るい空には天の川は見えない。太陽が地平の下およそ6°〜18°（天文薄明の終わり）で現れる
        const tw = Math.min(1, Math.max(0, (-sunDirSky.y - 0.1) / 0.21));
        skyU.uMw.value *= tw * tw * (3 - 2 * tw);
      }
      if (v.lengthSq() < 1e-12) v.set(0, 0, 1);
      v.normalize();
      // 町の灯りのにじみ：日が沈むと灯る
      if (G.towns) {
        const nt = Math.min(1, Math.max(0, (0.02 - (G.sunY || 0)) / 0.12));
        // 夜更け（0時〜4時）は町の灯りも半分ほどに減り、星と水面のかすかな照り返しだけの静かな時間になる
        const hr = c.phase * 24,
          deep = hr < 12 ? Math.max(0, Math.min(1, (hr + 1) / 1.5, (5 - hr) / 1.2)) : Math.max(0, Math.min(1, (hr - 23) / 1.5));
        G.deepNight = deep;
        G.towns.mat.uniforms.uOp.value = nt * (1 - wxNow.gray * 0.35) * (1 - 0.55 * deep);
        G.towns.mat.uniforms.uScale.value = VIEW.h / 2;
        G.towns.pts.visible = nt > 0.01;
      }
    }
    waterU.uCl.value = skyU.uCloud.value * (1 - wxNow.gray * 0.5);
    // 鉛色の水：冬はいちばん深く、ほかの季節の曇りや嵐の日も空の灰色に合わせる
    waterU.uLead.value = (c.month === 11 || c.month <= 1 ? 1 : 0.8) * Math.min(1, wxNow.gray * 1.4) * Math.min(1, day * 3 + 0.25);
    skyDome.position.copy(camera.position);
  }
  renderer.toneMappingExposure = 1.04 + (1 - Math.min(1, day * 3)) * 0.25;
  renderer.setClearColor(sky);
  scene.fog.color.copy(skyU.uHor.value).lerp(KC(0x8fa6bd), 0.15);
  const mist =
    c.phase > 0.22 && c.phase < 0.33
      ? (1 - Math.abs(c.phase - 0.27) / 0.06) * SEASON.morningMist[c.month]
      : 0;
  const mornH = Math.max(0, 1 - Math.abs(c.phase - 0.34) / 0.08);
  const airQ = SEASON.airClarity[c.month];
  scene.fog.near = wxNow.fog[0] * (1 - mist * 0.5) * (1 - mornH * 0.2) * airQ;
  scene.fog.far = wxNow.fog[1] * (day < 0.05 && wxNow.fog[1] > 3000 ? 1.25 : 1) * airQ;
  scene.fog.far *= (1 - mist * 0.35) * (1 - mornH * 0.1);
  {
    // 雨上がり：雨のあと10分ほどは空気が澄んで、遠くまでくっきり見える
    if (wxNow.rain > 0.3) G.afterRain = 1;
    else G.afterRain = Math.max(0, (G.afterRain || 0) - dt / 600);
    const ar = wxNow.rain < 0.1 ? G.afterRain : 0;
    scene.fog.near *= 1 + ar * 0.8;
    scene.fog.far *= 1 + ar * 0.7;
  }
  scene.fog.near = Math.round(scene.fog.near) + 0.5 * wxNow.low; // 小数の所で、水面近くの霧の濃さを渡す（13b-lite.js）
  waterU.uFog.value.set(scene.fog.near, scene.fog.far);
  waterU.uFoam.value = Math.max(0, wxNow.wave - 1.2) * 0.9 + 0.4 * (W.hk || 0); // 比良八荒の白波（09-wind.js）
  {
    // 時雨：11〜12月の昼、晴れ間に数分だけ通り過ぎる
    const dn = Math.floor(c.t / DAY),
      lucky = Math.abs(Math.sin(dn * 7.31) * 9137.1) % 1 < 0.6;
    const pass = Math.max(0, Math.sin(c.t / 37 + dn) * 1.6 - 0.9);
    const want = c.month >= LOOK.months.shigure[0] && c.month <= LOOK.months.shigure[1] && lucky && day > 0.3 && wxNow.rain < 0.1 && wxNow.gray < 0.6 ? Math.min(1, pass * 1.5) : 0;
    G.shigure = (G.shigure || 0) + (want - (G.shigure || 0)) * Math.min(1, dt * 0.5);
  }
  waterU.uRainR.value = Math.max(wxNow.rain, G.shigure * 0.6);
  waterU.uT2.value = t;
  PRECIP.update(wxNow, W, dt, t);
  W_SENSE = wxNow.sense;
  // 河口の濁り
  // （近くに河口がないときは、水面のシェーダーも河口の計算を飛ばす：uMurk）
  {
    const turb = Math.max(wxNow.turb, SEASON.silt[c.month]), // 晴れた日も、川の水はわずかに土の色を運ぶ。代かきと田植えの春は少し濃い
      far = (3000 + turb * 4000) * S,
      V = waterU.uMouth.value;
    let n = 0;
    for (const [x, y] of MOUTHS) {
      if (n >= V.length) break;
      if (Math.hypot(x * S - camera.position.x, y * S - camera.position.z) > far + camera.position.y * 4) continue;
      const [fx_, fy_] = flow(x, y, c, W);
      V[n++].set((x + fx_ * 700) * S, (y + fy_ * 700) * S, (160 + turb * 800 + Math.max(0, turb - 0.5) * 1280) * S, turb < 0.5 ? turb * 0.9 : Math.max(0.45, turb * 0.75));
    }
    if (n < V.length) V[n].w = 0;
    waterU.uMurk.value = n ? turb : 0;
  }
  // 水位（見えやすいよう誇張）
  const lvl = LEVEL[c.month] / 100;
  water.position.y = lvl * 1.2;
  wetU.value = water.position.y;
  // ヨシの一年
  {
    const rk = REED_MONTH[c.month];
    // 1・2月は刈り取りが少しずつ進み（刈り跡は短い株）、3月はヨシ焼き（焼け跡の円は 38-seasonal-events.js が広げる）
    reedU.uCutT.value = REED_CUT[c.month];
    reedU.uBurnOn.value = rk === "burnt" ? 1 : 0;
    if (REED_CUT[c.month] > 0 || rk === "burnt") reedU.tAlt.value = REED_TEX.winter; // 刈り残し・焼け残りの立ったヨシ
    reedU.uGold.value = rk === "autumn" || rk === "winter" ? 1 : rk === "early" ? 0.6 : rk === "summer" ? 0.35 : 0;
    reedU.uBack.value = Math.max(0, 1 - wxNow.gray * 1.5);
    for (const r of [reeds, innerReeds, ...(G.reedExtra || [])]) {
      r.material.map = REED_TEX[REED_CUT[c.month] > 0 ? "cut" : rk];
      r.position.y = r === reeds ? lvl * 1.2 : 0;
    }
    reedBed.position.y = lvl * 1.2;
    reedBed.material.color.setHex(REED_BED_COL[rk]);
    reedU.uT.value = t;
    reedU.uSunD.value.copy(sunDirSky); // 木の板の明暗に使う日の向き
    reedU.uW.value.set(W.x * 0.09, W.y * 0.09);
  }
  waterU.uSky.value.copy(sky);
  waterU.uFogC.value.copy(skyU.uHor.value);
  const sd = TV[1].copy(AS.sun);
  sd.y = Math.max(0.05, sd.y);
  sd.normalize();
  waterU.uSun.value.copy(sd);
  // 影を落とす光の向き：昼は太陽。日が沈んだら月（月が低い・ない夜は真上）へ移し、高さも下げすぎない。
  //（地平すれすれの向きのままだと、夜に建物の影が湖を横切るほど長い黒い帯になるため）
  {
    const nt = Math.min(1, Math.max(0, (0.06 - AS.sun.y) / 0.12)),
      md = AS.moon.y > 0.2 ? TV[2].copy(AS.moon) : TV[2].set(0.2, 1, 0.1),
      ld = TV[3].copy(sd).lerp(md.normalize(), nt);
    ld.y = Math.max(ld.y, 0.05 + 0.5 * nt);
    ld.normalize();
    sun.position.copy(ld).multiplyScalar(100).add(house.position);
  }
  sun.target.position.copy(house.position);
  const warm = (1 - Math.min(1, day * 2.5)) * (1 - 0.85 * Math.min(1, wxNow.gray * 1.1)); // 厚い雲の朝夕は、金色の光が届かない
  sun.color.setRGB(1, 1 - 0.3 * warm - 0.04, 1 - 0.55 * warm - 0.1);
  sun.intensity = (0.3 + 1.25 * day) * (1 - wxNow.gray * 0.6) + fl * 2;
  hemi.intensity = (0.38 + LOOK.shadeDay * day) * (1 - wxNow.dark * 0.4) + fl;
  hemi.intensity *= 1 + LOOK.shadeCloud * wxNow.gray * (1 - wxNow.dark) * Math.min(1, day * 3); // 雲は日差しを散らして、空ぜんたいから陰へ回す（曇りの岸が黒くつぶれない）
  {
    // 満月の夜は青白く明るく、新月の夜は暗い
    const nt = Math.max(0, 1 - day * 8);
    hemi.intensity *= 1 + nt * (G.moonLit * 0.95 - 0.5) * (1 - wxNow.gray * 0.8);
    // 影の柔らかさ：昼はくっきり、朝夕と曇りはぼんやり
    sun.shadow.radius = 1.2 + (1 - Math.min(1, day * 1.6)) * 4 + wxNow.gray * 5;
  }
  hemi.groundColor.set(0x46523a).lerp(KC(0x7f897c), Math.min(1, day * 1.5)); // 昼は湖面と地面の照り返しが、軒下や橋の裏にも回る
  hemi.color.set(day < 0.1 ? 0x8a9ac8 : 0xb9d3f2); // 晴れた日の影は空の青を映す
  if (day < 0.1) hemi.color.lerp(KC(0x6a6e78), 1 - G.moonLit); // 月のない夜は青みのない暗さ
  if (day < 0.05) sun.color.setRGB(0.7, 0.78, 1);
  {
    // 薄明：日が沈む前後は、空の明るさが陰にも回る（山や岸が真っ黒な切り絵にならないよう）。空の色も少しうつす
    const sy = AS.sun.y,
      up = Math.min(1, Math.max(0, (sy + 0.16) / 0.13)),
      dn = Math.min(1, Math.max(0, (0.24 - sy) / 0.18)),
      tw = up * up * (3 - 2 * up) * dn * dn * (3 - 2 * dn) * (1 - wxNow.gray * 0.5);
    hemi.intensity += LOOK.shadeDusk * tw;
    hemi.color.lerp(skyU.uHor.value, 0.3 * tw);
    LITE.uLT.value = LOOK.hazeDusk * tw;
  }
  liteUp(); // 木とヨシの板にも、同じ光を（13b-lite.js）
  waterU.uSunC.value.copy(sun.color).multiplyScalar((day > 0 ? 0.9 : 0.35) * (1 - wxNow.gray) ** 2.2); // 曇るほど、照り返しは急に弱まる（晴れ1・曇り約0.13）
  if (terrMat.userData.haze)
    terrMat.userData.haze.value
      .copy(skyU.uHor.value)
      .lerp(KC(0x7f9cc8), 0.35)
      .lerp(KC(0x8d82b8), 0.3 * Math.min(1, Math.max(0, (0.3 - AS.sun.y) / 0.2)) * Math.min(1, Math.max(0, (AS.sun.y + 0.1) / 0.1))) // 朝夕の山は、茶色く濁らず、うす紫の影に
      .multiplyScalar(day < 0.15 ? 0.55 : 1);
  if (terrMat.userData.haze) airUp(skyU.uHor.value, terrMat.userData.haze.value); // 山・木・家のかすみの色（13b-lite.js）
  if (terrMat.userData.low) terrMat.userData.low.value = 1 - Math.min(1, day * 4);
  if (terrMat.userData.sh) {
    terrMat.userData.sh.uniforms.uSnow.value = SNOW[c.month];
    {
      const su = terrMat.userData.sh.uniforms;
      su.uCT.value = waterU.uT2.value;
      su.uSunT.value.copy(waterU.uSun.value);
      su.uMoonT.value.copy(AS.moon);
      su.uMoonL.value = G.moonLit;
      su.uNt.value = Math.min(1, Math.max(0, (0.02 - G.sunY) / 0.12)); // 夜の度合い（日が沈むと1）
      reedU.uNt.value = su.uNt.value;
      reedU.uHaze.value.copy(terrMat.userData.haze.value);
      su.uCSh.value = waterU.uCSh.value;
      TREE_U.uCS.value.set(su.uCT.value, su.uCSh.value * Math.min(1, Math.max(0, su.uSunT.value.y * 3)));
    }
    terrMat.userData.sh.uniforms.uSpr.value = SEASON.greenery[c.month];
    terrMat.userData.sh.uniforms.uSea.value.set(c.month === 3 ? 1 : 0, c.month === 4 ? 1 : c.month === 5 ? 0.6 : 0, c.month === 11 || c.month === 1 ? 0.7 : c.month === 0 ? 1 : 0);
    waterU.uCSh.value = Math.max(0, skyU.uCu.value * 1.2 + 0.3) * (1 - wxNow.gray * 0.7);
    waterU.uMist.value =
      Math.max(0, 1 - Math.abs(c.phase - 0.27) / 0.06) *
      (wxNow.rain > 0.3 ? 0 : 1) *
      (c.month >= 8 || c.month <= 4 ? 1 : 0.6);
    waterU.uMp2.value = skyU.uMp.value;
    waterU.uSD.value += ((wxNow.snow > 0.5 ? 1 : 0) * 0.85 - waterU.uSD.value) * (WXQ !== null ? 1 : 0.01);
    {
      const u = terrMat.userData.sh.uniforms.uSL,
        tg = (c.month >= 11 || c.month <= 1) && wxNow.snow > 0.5 ? 1 : 0;
      u.value = WXQ !== null ? tg : u.value + (tg - u.value) * 0.002;
      TREE_U.uSn.value = u.value; // 枝の上の雪（17-trees-1-cards.js）
      roofSnowU.value = Math.max(u.value * 0.92, SEASON.roofSnow[c.month]); // 屋根の雪も、山や木と同じ積もり具合で
    }
    terrMat.userData.sh.uniforms.uWin.value = SEASON.winterTint[c.month];
    terrMat.userData.sh.uniforms.uAut.value = SEASON.autumn[c.month];
  }
  const night = day < 0.05;
  // 建物の灯り：日が沈むころからゆっくり灯り、夜は提灯のように、まわりの水とヨシまで照らす
  const lit = 1 - Math.min(1, Math.max(0, (day - 0.03) / 0.15)) ** 0.7;
  // 灯りの揺らぎ：ろうそくのように、ごくわずかに
  const flick = 0.95 + LOOK.flicker[0] * Math.sin(t * 7.1) + LOOK.flicker[1] * Math.sin(t * 13.7 + Math.sin(t * 2.3));
  house.light.intensity = 20 * CUST.bright * lit * flick;
  {
    const hp = house.lamp.getWorldPosition(TV[4]),
      lc = TC[7].set(LIGHT_COLORS[CUST.light]);
    waterU.uHL.value.set(hp.x, hp.y, hp.z, CUST.bright * lit * flick * (1 - 0.5 * Math.min(1, Math.max(0, (G.sunY + 0.12) / 0.17)))); // 空がまだ明るい夕暮れは、水を染める灯りを淡く
    LITE.uLP.value.set(hp.x, hp.y, hp.z, CUST.bright * lit * flick * LOOK.lanternShore);
    LITE.uLPc.value.copy(lc);
    waterU.uHLc.value.set(lc.r, lc.g, lc.b);
  }
  house.light.color.set(LIGHT_COLORS[CUST.light]);
  if (house.halo) {
    house.halo.visible = lit > 0.01;
    house.halo.material.color.set(LIGHT_COLORS[CUST.light]);
    house.halo.material.opacity = CUST.bright * lit * LOOK.haloOpacity;
    house.halo.scale.setScalar(house.size * 1.7 * (1 + (wxNow.white || 0) * 3.5));
  }
  for (const g of glassMats) {
    g.emissive.set(LIGHT_COLORS[CUST.light]).multiplyScalar(CUST.bright * lit * flick * LOOK.lantern * g.userData.nk);
    if (g.userData.tone) g.emissive.multiply(g.userData.tone);
  }
  PX_U.value = VIEW.h / (2 * Math.tan((camera.fov * Math.PI) / 360));
  thinU.value = 0.55 / PX_U.value; // 細い部材を、約1画素より細くしない
  portLamps.visible = night || day < 0.12;
  windows.material.size = 3.4 * VIEW.s * (1 + (wxNow.white || 0) * 1.6);
  if (G.street) G.street.material.size = 2.4 * VIEW.s * (1 + (wxNow.white || 0) * 1.8);
  if (G.torii) {
    G.torii.L.intensity = day < 0.08 ? 60 : 0;
    G.torii.red.emissive.set(day < 0.08 ? 0x3a0e06 : 0);
  }
  windows.visible = day < 0.34; // 窓ごとに灯る暗さが違う（22-village-lights-roads.js の aLit）
  winU.uDay.value = day;
  winU.uHour.value = c.phase * 24;
  {
    // 夕餉の時刻：17時ごろから強まり、20時ごろに薄れる
    const h = c.phase * 24;
    winU.uSup.value = Math.max(0, Math.min(1, (h - 16.8) / 0.8, (20.2 - h) / 0.9));
  }
  if (G.street) {
    G.street.visible = night || day < 0.1;
    G.street.material.opacity = 1 - 0.5 * (G.deepNight || 0); // 夜更けは道の灯りも控えめに
    G.street.material.transparent = true;
  }
  windows.material.opacity = day < 0.05 ? 0.8 : 0.55;
  if (paddySeason._m !== c.month) {
    if (TREE_BARE[c.month]) bakeBare(); // 冬木の細かい絵
    if (G.grass)
      G.grass.material.color.set(SEASON.grass[c.month]);
    (G.forest || []).forEach((I) => {
      const kind = I.userData.kind;
      if (kind === "bamboo") I.material.color.setRGB(...SEASON.bambooTint[c.month]);
      if (kind !== "broad") return;
      const tint = I.userData.tint, // 竹生島の白く枯れた木は紅葉しない
        au = !tint && (c.month === 9 || c.month === 10),
        // 紅葉：黄土・橙・朽葉・まれに赤、まだ緑の残る木（10月は緑が多い）
        P = c.month === 9 ? [0xb39056, 0x8f8f52, 0xa89a58, 0x7f8c4e, 0xb07c4e, 0x74854e, 0x9c9452] : [0xb48a4c, 0xb0724a, 0xa68c50, 0x9c5a42, 0xb89a58, 0x8c7048, 0xac7c4c, 0x8a8a50],
        cc = new THREE.Color(),
        cg = new THREE.Color();
      I.material.userData.uAu.value = au ? 1 : 0;
      I.material.userData.row.uBr.value = tint ? 1 : I.userData.grove ? TREE_BARE[c.month] : Math.ceil(TREE_BARE[c.month]); // 冬は葉を落とした木に、常緑の木が混ざる
      I.material.userData.uEg.value.set(...(!tint && TREE_BARE[c.month] ? FOREST_TINT[c.month].map((q, k) => [0.5, 0.56, 0.72][k] / q) : [1, 1, 1])); // 春には必ず 1 へ戻す（残ると、夏まで山が濃い緑に染まる）
      if (au) I.material.color.setScalar(1);
      else I.material.color.setRGB(...FOREST_TINT[tint ? 6 : c.month]);
      for (let i = 0; i < I.count; i++) {
        const w = I.instanceMatrix.array[i * 16 + 12] + I.instanceMatrix.array[i * 16 + 14] * 3,
          h = Math.floor(Math.abs(w * 7.3)); // 木ごとに決まった番号（置き場所から）
        if (au) cc.set(P[h % P.length]).multiplyScalar(0.82 + (h % 11) * 0.04), cc.lerp(cg.setScalar(cc.r * 0.35 + cc.g * 0.55 + cc.b * 0.1), 0.2); // 少しくすませて、山肌の紅葉の色へ寄せる
        else if (!tint && c.month === 3 && h % 15 === 0) cc.setRGB(3.05, 1.42, 5); // 山桜：森のところどころに、淡い桃色の木
        else if (!tint && (c.month === 3 || c.month === 4) && h % 7 < 3) {
          // 芽吹き：木ごとに、萌黄・若草・赤みのある若葉。5月は落ち着いてくる
          treeHue(cc, i);
          const k = c.month === 3 ? 1 : 0.45,
            q = [[0.3, 0.12, 0.05], [0.16, 0.16, -0.1], [0.34, -0.04, 0.2]][h % 7];
          cc.setRGB(cc.r * (1 + q[0] * k), cc.g * (1 + q[1] * k), cc.b * (1 + q[2] * k));
        }
        else treeHue(cc, i);
        if (tint) cc.setRGB(cc.r * tint[0], cc.g * tint[1], cc.b * tint[2]);
        I.setColorAt(i, cc);
      }
      I.instanceColor.needsUpdate = true;
    });
    paddySeason(c.month);
    paddySeason._m = c.month;
  }
  return { wxNow, day, night, sunAngle };
}
