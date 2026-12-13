/* ---------- 生き物の声：季節と時刻で、岸やヨシ原から小さく届く（2026年12月） ----------
   ・ウグイス：3〜7月の昼（春がいちばん）、岸の森や竹やぶから「ホーー ホケキョ」、ときどき谷渡り
   ・ヒバリ：3〜6月の昼、岸の畑や田の上の空から、休みなく続く細かなさえずり
   ・オオヨシキリ：5〜7月の昼、ヨシ原から「ギョギョシ ギョギョシ ケケシ」。夏のヨシ原が鳥の住まいであることを、声で伝える
   ・カエル：5〜6月の夜、水を張った田から、いくつもの声が重なって湖まで届く
   ・ヒグラシ：7〜8月の夕方と夜明け、岸の森から「カナカナカナ…」と、声が声を呼ぶように
   ・秋の虫：9〜10月の夜、岸の田畑の草むらから、スズムシ・コオロギ・カネタタキ
   声の出どころは、地図記号の田・森（20-villages-layout.js の luNearest）とヨシ原（reedMask）。姿は見せない。
   沖へ離れるほど小さく、高い音から先に消える。雨・強い風・音の余白（30-audio.js）の間は控える。
   月ごとの多さは 02-season.js の SEASON.uguisu・skylark・reedWarbler・frogs・higurashi・insects、入切は LOOK.show.voices */
{
  const V = { nextChk: 0, at: {}, next: {} };
  const clamp01 = (v) => Math.max(0, Math.min(1, v)),
    rnd = (a, b) => a + Math.random() * (b - a);
  // 白い雑音（「シ」の息の音）：音の場ごとに1つ作って使い回す
  const NZ = new WeakMap();
  function noiseOf(ac) {
    let b = NZ.get(ac);
    if (!b) {
      const n = ac.sampleRate;
      b = ac.createBuffer(1, n, n);
      const d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      NZ.set(ac, b);
    }
    return b;
  }
  // 音の出口：左右の振り分けと、遠さ・霧や雨によるこもり、少しの残響
  function out(x, z, vol, lpF, rev) {
    const ac = SND.ctx,
      g = ac.createGain(),
      lp = ac.createBiquadFilter(),
      p = ac.createStereoPanner(),
      r = ac.createGain();
    g.gain.value = vol;
    lp.type = "lowpass";
    lp.frequency.value = lpF;
    lp.Q.value = 0.5;
    p.pan.value = panV(x, z) * 0.8;
    r.gain.value = rev;
    g.connect(lp).connect(p);
    p.connect(SND.master);
    p.connect(r);
    r.connect(SND.rev);
    return g;
  }
  // 1つの声の音量の形：立ち上がり a 秒で v まで、そのあと d 秒で消える
  function env(gp, t, v, a, d) {
    gp.setValueAtTime(0, t);
    gp.linearRampToValueAtTime(v, t + a);
    gp.exponentialRampToValueAtTime(v * 0.002 + 1e-6, t + a + d);
    gp.setValueAtTime(0, t + a + d + 0.001);
  }

  // ---------- オオヨシキリ：ざらついた短い声を2つ3つ並べた節を、節を変えながら続ける（1回のさえずりは4〜9秒）
  const YK = [
    ["gyo", "gyo", "shi"],
    ["gyo", "gyo", "shi"],
    ["ke", "ke", "shi"],
    ["gyo", "gyo", "gyo"],
    ["kara", "kara"],
    ["ke", "ke", "ke"],
  ];
  function warbler(ac, st, dest, vol) {
    const bp = ac.createBiquadFilter(),
      k0 = rnd(0.93, 1.08); // 鳥ごとの声の高さ
    bp.type = "bandpass";
    bp.frequency.value = 2700 * k0;
    bp.Q.value = 0.8;
    bp.connect(dest);
    const nodes = [];
    const osc = (type, f) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = f;
      nodes.push(o);
      return o;
    };
    function note(s, t) {
      const g = ac.createGain();
      g.gain.value = 0;
      if (s === "gyo") {
        // ギョ：のこぎり波を速く震わせた、濁った声（少し上がって下がる）
        const o = osc("sawtooth", 1450 * k0),
          l = osc("square", rnd(85, 105)),
          lg = ac.createGain();
        lg.gain.value = 320 * k0;
        l.connect(lg).connect(o.frequency);
        o.frequency.setValueAtTime(1350 * k0, t);
        o.frequency.linearRampToValueAtTime(1750 * k0, t + 0.025);
        o.frequency.linearRampToValueAtTime(1300 * k0, t + 0.075);
        o.connect(g).connect(bp);
        env(g.gain, t, vol, 0.008, 0.07);
        return 0.075;
      }
      if (s === "ke") {
        // ケ：高く短く、はじくような声
        const o = osc("square", 3100 * k0);
        o.frequency.setValueAtTime(3300 * k0, t);
        o.frequency.exponentialRampToValueAtTime(2300 * k0, t + 0.04);
        o.connect(g).connect(bp);
        env(g.gain, t, vol * 0.55, 0.003, 0.04);
        return 0.042;
      }
      if (s === "shi") {
        // シ：高い息の音
        const n = ac.createBufferSource(),
          f = ac.createBiquadFilter();
        n.buffer = noiseOf(ac);
        f.type = "bandpass";
        f.frequency.value = 5200 * k0;
        f.Q.value = 1.6;
        n.connect(f).connect(g).connect(dest);
        n.start(t, Math.random() * 0.8);
        n.stop(t + 0.09);
        env(g.gain, t, vol * 1.4, 0.012, 0.06);
        return 0.07;
      }
      // カラ：低く、からからと鳴る声
      const o = osc("sawtooth", 950 * k0),
        l = osc("square", rnd(50, 60)),
        lg = ac.createGain(),
        am = ac.createGain();
      am.gain.value = 0.5;
      lg.gain.value = 0.5;
      l.connect(lg).connect(am.gain);
      o.connect(am).connect(g).connect(bp);
      env(g.gain, t, vol * 1.2, 0.01, 0.11);
      return 0.12;
    }
    let t = st,
      prev = -1;
    const nP = 3 + Math.floor(Math.random() * 5);
    for (let p = 0; p < nP; p++) {
      let k = Math.floor(Math.random() * YK.length);
      if (k === prev) k = (k + 1) % YK.length;
      prev = k;
      const rep = 1 + Math.floor(Math.random() * 2.4); // 同じ節を1〜3回くり返す
      for (let r = 0; r < rep; r++) {
        for (const s of YK[k]) t += note(s, t) + rnd(0.05, 0.075);
        t += rnd(0.1, 0.2);
      }
    }
    for (const o of nodes) {
      o.start(st);
      o.stop(t + 0.1);
    }
    return t - st;
  }

  // ---------- カエル：1匹は「クワッ クワッ」と短い声を続け、田のあちこちで重なって合唱になる
  // 細かい脈（矩形波）を共鳴させた濁った声。4匹に1匹は低く長い「グルル」（トノサマガエルなど）
  function frog(ac, st, dest, vol) {
    const low = Math.random() < 0.25,
      o = ac.createOscillator(),
      bp = ac.createBiquadFilter(),
      g = ac.createGain();
    o.type = "square";
    o.frequency.value = low ? rnd(32, 45) : rnd(95, 140);
    bp.type = "bandpass";
    bp.frequency.value = low ? rnd(700, 1000) : rnd(1700, 2500);
    bp.Q.value = low ? 2.5 : 5;
    g.gain.value = 0;
    o.connect(bp).connect(g).connect(dest);
    const rate = low ? rnd(1.6, 2.4) : rnd(3.5, 6),
      n = low ? 2 + Math.floor(Math.random() * 4) : 5 + Math.floor(Math.random() * 14),
      nd = low ? rnd(0.25, 0.4) : rnd(0.06, 0.1),
      v = vol * (low ? 1.6 : 1);
    for (let i = 0; i < n; i++) {
      const t = st + i / rate;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * (0.55 + 0.45 * Math.min(1, i / 4)), t + 0.012);
      g.gain.linearRampToValueAtTime(v * 0.5, t + nd * 0.75);
      g.gain.linearRampToValueAtTime(0, t + nd);
    }
    o.start(st);
    o.stop(st + n / rate + 0.1);
    return n / rate;
  }

  // ---------- ヒグラシ：「カナ」の一節を繰り返す。はじめは速く強く、だんだん遅く弱くなって消える（4〜7秒）
  function higurashi(ac, st, dest, vol) {
    const f = rnd(4400, 5000),
      o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      g2 = ac.createGain(),
      am = ac.createOscillator(),
      amG = ac.createGain(),
      tone = ac.createGain(),
      g = ac.createGain();
    o.type = o2.type = am.type = "sine";
    am.frequency.value = rnd(220, 280); // 発音膜の細かな震え
    amG.gain.value = 0.3;
    tone.gain.value = 0.7;
    g2.gain.value = 0.12;
    am.connect(amG).connect(tone.gain);
    o.connect(tone);
    o2.connect(g2).connect(tone);
    tone.connect(g).connect(dest);
    g.gain.value = 0;
    const n = 18 + Math.floor(Math.random() * 14);
    let t = st;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        per = 0.13 + 0.13 * u * u, // 一節の間隔：だんだん遅く
        d = per * 0.82,
        a = (0.35 + 0.65 * Math.min(1, i / 3)) * (1 - 0.75 * u); // 強さ：すぐ立ち上がり、だんだん弱く
      for (const [osc, m] of [
        [o, 1],
        [o2, 2],
      ]) {
        osc.frequency.setValueAtTime(f * 1.07 * m, t); // カ（高く）→ ナ（低く）
        osc.frequency.linearRampToValueAtTime(f * 0.93 * m, t + d);
      }
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * a, t + 0.012);
      g.gain.linearRampToValueAtTime(vol * a * 0.55, t + d * 0.6);
      g.gain.linearRampToValueAtTime(0, t + d);
      t += per;
    }
    for (const x of [o, o2, am]) {
      x.start(st);
      x.stop(t + 0.1);
    }
    return t - st;
  }

  // ---------- 秋の虫：スズムシ「リーン」、エンマコオロギ「コロコロリー」、カネタタキ「チン チン チン」
  function insect(ac, st, dest, vol, kind) {
    const o = ac.createOscillator(),
      am = ac.createOscillator(),
      amG = ac.createGain(),
      tone = ac.createGain(),
      g = ac.createGain();
    o.type = am.type = "sine"; // 震えはなめらかに（角ばった震えは、ジリジリした雑音になる）
    tone.gain.value = 0.55;
    amG.gain.value = 0.45;
    am.connect(amG).connect(tone.gain);
    o.connect(tone).connect(g).connect(dest);
    g.gain.value = 0;
    let t = st;
    if (kind === 0) {
      // スズムシ：澄んだ「リーン」を2〜5回、少し間をおいて
      o.frequency.value = rnd(4000, 4400);
      am.frequency.value = rnd(36, 44);
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const d = rnd(0.3, 0.45);
        o.frequency.setValueAtTime(o.frequency.value * 0.985, t);
        o.frequency.linearRampToValueAtTime(o.frequency.value, t + 0.08);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.07);
        g.gain.setValueAtTime(vol, t + d - 0.05);
        g.gain.linearRampToValueAtTime(0, t + d);
        t += d + rnd(0.45, 0.8);
      }
    } else if (kind === 1) {
      // エンマコオロギ：短い「コロ」を3〜5つ続けて、終わりを「リー」と伸ばす。2〜3回
      o.frequency.value = rnd(4400, 4900);
      am.frequency.value = rnd(26, 32);
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        const p = 3 + Math.floor(Math.random() * 3);
        for (let j = 0; j < p; j++) {
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.006);
          g.gain.linearRampToValueAtTime(0, t + 0.03);
          t += 0.055;
        }
        const d = rnd(0.25, 0.4);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.02);
        g.gain.linearRampToValueAtTime(0, t + d);
        t += d + rnd(0.6, 1.1);
      }
    } else {
      // カネタタキ：高く小さな「チン」を、ゆっくり数回
      o.frequency.value = rnd(6200, 6800);
      am.frequency.value = 0.5;
      amG.gain.value = 0;
      const n = 4 + Math.floor(Math.random() * 6);
      for (let i = 0; i < n; i++) {
        env(g.gain, t, vol * 0.8 * (1 - 0.06 * i), 0.002, 0.03);
        t += rnd(0.3, 0.4);
      }
    }
    o.start(st);
    am.start(st);
    o.stop(t + 0.1);
    am.stop(t + 0.1);
    return t - st;
  }

  // ---------- ウグイス：長くのばす低い笛の音「ホーー」のあと、高く速い「ホケキョ」。ときどき谷渡り「ケキョ ケキョ…」
  // 澄んだ声（正弦波）。音の高さは「ホーー」が約1.3kHz、「ケキョ」が2〜4kHz
  function uguisu(ac, st, dest, vol) {
    const k0 = rnd(0.92, 1.08), // 鳥ごとの声の高さ
      o = ac.createOscillator(),
      g = ac.createGain(),
      F = o.frequency,
      A = g.gain;
    o.type = "sine";
    g.gain.value = 0;
    o.connect(g).connect(dest);
    // 1つの音：f0 から f1 へ滑らせ、a 秒で立ち上がって d 秒で消える
    const note = (t, f0, f1, d, v, a) => {
      F.setValueAtTime(f0 * k0, t);
      F.linearRampToValueAtTime(f1 * k0, t + d);
      A.setValueAtTime(0, t);
      A.linearRampToValueAtTime(v * vol, t + a);
      A.linearRampToValueAtTime(v * vol * 0.7, t + d * 0.8);
      A.linearRampToValueAtTime(0, t + d);
      return t + d;
    };
    let t = st;
    if (Math.random() < 0.18) {
      // 谷渡り：「ケキョ」を8〜14回、だんだん速く、最後は少し弱く
      const n = 8 + Math.floor(Math.random() * 7);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        t = note(t, 2500, 3800, 0.045, 0.75, 0.008) + 0.012;
        t = note(t, 3500, 2300, 0.1, 1 - 0.35 * u, 0.01) + 0.17 - 0.05 * u;
      }
    } else {
      // ホーー：少しずつ強く、少し上がる
      F.setValueAtTime(1250 * k0, t);
      F.linearRampToValueAtTime(1380 * k0, t + 1.1);
      A.setValueAtTime(0, t);
      A.linearRampToValueAtTime(vol * 0.45, t + 0.15);
      A.linearRampToValueAtTime(vol * 0.8, t + 1);
      A.linearRampToValueAtTime(0, t + 1.1);
      t += 1.1 + rnd(0.08, 0.14);
      // ホ・ケ・キョ
      t = note(t, 1700, 1900, 0.09, 0.7, 0.01) + 0.03;
      t = note(t, 2200, 3700, 0.05, 0.8, 0.008) + 0.025;
      t = note(t, 3500, 2200, 0.26, 1, 0.012);
    }
    o.start(st);
    o.stop(t + 0.1);
    return t - st;
  }

  // ---------- ヒバリ：空の高みから、細かく高い声を休みなく続ける（1回のさえずりは10〜25秒）
  // 2〜4音の短い節を2〜5回くり返しては、別の節へ。ときどき震える「ジュクジュク」を挟む
  function hibari(ac, st, dest, vol) {
    const o = ac.createOscillator(),
      tr = ac.createOscillator(),
      trG = ac.createGain(),
      g = ac.createGain(),
      F = o.frequency,
      A = g.gain;
    o.type = tr.type = "sine";
    tr.frequency.value = rnd(55, 75); // 「ジュク」の震え
    trG.gain.value = 0;
    tr.connect(trG).connect(F);
    g.gain.value = 0;
    o.connect(g).connect(dest);
    const end = st + rnd(10, 25);
    let t = st;
    while (t < end) {
      if (Math.random() < 0.15) {
        // ジュクジュク：低めの震える声を2〜4つ
        const n = 2 + Math.floor(Math.random() * 3),
          f = rnd(2300, 2900);
        for (let i = 0; i < n; i++) {
          F.setValueAtTime(f, t);
          trG.gain.setValueAtTime(f * 0.12, t);
          A.setValueAtTime(0, t);
          A.linearRampToValueAtTime(vol * 0.7, t + 0.01);
          A.linearRampToValueAtTime(0, t + 0.07);
          trG.gain.setValueAtTime(0, t + 0.07);
          t += 0.1;
        }
        t += rnd(0.03, 0.1);
        continue;
      }
      // 節：音ごとに［始めの高さ, 終わりの高さ, 長さ］
      const motif = [];
      for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) {
        const f0 = rnd(2600, 5600);
        motif.push([f0, f0 * rnd(0.7, 1.35), rnd(0.035, 0.11)]);
      }
      const rep = 2 + Math.floor(Math.random() * 4);
      for (let r = 0; r < rep && t < end; r++) {
        for (const [f0, f1, d] of motif) {
          F.setValueAtTime(f0, t);
          F.linearRampToValueAtTime(f1, t + d);
          A.setValueAtTime(0, t);
          A.linearRampToValueAtTime(vol * rnd(0.6, 1), t + 0.008);
          A.linearRampToValueAtTime(0, t + d);
          t += d + rnd(0.015, 0.035);
        }
      }
      t += rnd(0.02, 0.12);
    }
    o.start(st);
    tr.start(st);
    o.stop(t + 0.1);
    tr.stop(t + 0.1);
    return t - st;
  }

  // いちばん近いヨシ原の升（実寸。±4升＝約500mの中から、近いほど選ばれやすく）
  function nearReed(cx, cy) {
    const u = Math.floor(cx / 120),
      v = Math.floor(cy / 120);
    let best = null,
      bd = 1e9;
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        if (!reedMask.has(u + a + "," + (v + b))) continue;
        const x = (u + a + 0.5) * 120,
          y = (v + b + 0.5) * 120,
          d = Math.hypot(x - cx, y - cy);
        if (d < bd) (bd = d), (best = { x, y });
      }
    return best;
  }
  const lu = (p) => p && { x: p[1], y: p[2] };
  // 時刻の帯：a〜b で立ち上がり、c〜d で消える（夜をまたぐ帯は、0〜12時に24を足した時刻で）
  const band = (h, a, b, c, d) => clamp01((h - a) / (b - a)) * clamp01((d - h) / (d - c));
  G.voices = { warbler, frog, higurashi, insect, uguisu, hibari, V }; // ?debug で音だけを確かめる窓口

  onFrame(161, (f) => {
    if (!SND.ctx || !SND.on || isFar || !LOOK.show.voices) return;
    const c = f.c,
      m = c.month,
      h = c.phase * 24,
      hn = h < 12 ? h + 24 : h,
      ac = SND.ctx,
      now = ac.currentTime,
      cx = camera.position.x / S,
      cy = camera.position.z / S,
      wx = f.wxNow,
      rain = wx.rain || 0,
      gray = Math.max(wx.gray || 0, rain),
      calm = 1 - 0.7 * clamp01((f.W.s - 3) / 7), // 強い風の日は控えめに
      dry = rain > 0.3 ? 0 : 1;
    // その時刻・季節の多さ（0〜1）
    const dens = {
      yoshi: SEASON.reedWarbler[m] * band(h, 4.2, 5, 18.3, 19.3) * (h < 10 ? 1 : 0.65) * dry * calm,
      frog: SEASON.frogs[m] * Math.max(band(hn, 19, 19.8, 26.5, 28), gray > 0.5 && rain < 0.5 ? 0.12 : 0) * calm,
      higu: SEASON.higurashi[m] * Math.max(band(h, 17.4, 18.2, 19.1, 19.6), band(h, 4.1, 4.5, 5.1, 5.6), gray > 0.55 && h > 14 && h < 17.4 ? 0.25 : 0) * dry * calm,
      mushi: SEASON.insects[m] * band(hn, 17.8, 19, 27.8, 28.8) * dry * calm,
      ugu: SEASON.uguisu[m] * band(h, 4.7, 5.5, 17.6, 18.6) * (h < 11 ? 1 : 0.6) * dry * calm,
      hibari: SEASON.skylark[m] * band(h, 4.9, 5.6, 16.6, 17.8) * dry * calm * (1 - 0.6 * Math.min(1, gray)),
    };
    // 声の出どころ（2秒ごとに数え直す。その季節の声のぶんだけ）
    if (now > V.nextChk) {
      V.nextChk = now + 2;
      V.at.yoshi = SEASON.reedWarbler[m] > 0 ? nearReed(cx, cy) : null;
      V.at.frog = SEASON.frogs[m] > 0 ? lu(luNearest(cx, cy, 1600, [0])) : null;
      V.at.higu = SEASON.higurashi[m] > 0 ? lu(luNearest(cx, cy, 2200, [2, 3, 4])) : null;
      V.at.mushi = SEASON.insects[m] > 0 ? lu(luNearest(cx, cy, 900, [0, 1])) : null;
      V.at.ugu = SEASON.uguisu[m] > 0 ? lu(luNearest(cx, cy, 1500, [2, 3, 4])) : null;
      V.at.hibari = SEASON.skylark[m] > 0 ? lu(luNearest(cx, cy, 900, [1, 0])) : null;
    }
    const hush = (SND.quiet || 0) > 0.3;
    // 種類ごと：[近いほど大きい範囲（実寸m）, 音量, 散らばり（m）, 残響, 次までの間隔]
    for (const [key, d0, d1, vol, spread, rev, gap, play] of [
      ["yoshi", 60, 600, 0.11, 50, 0.35, () => rnd(5, 16), (g) => warbler(ac, now + 0.05, g, 1)],
      ["frog", 150, 1600, 0.09, 220, 0.5, () => rnd(0.25, 0.9), (g) => frog(ac, now + 0.05, g, 1)],
      ["higu", 250, 2200, 0.05, 250, 0.7, () => rnd(2.5, 8), (g) => higurashi(ac, now + 0.05, g, 1)],
      ["mushi", 60, 900, 0.012, 160, 0.4, () => rnd(0.4, 1.6), (g) => insect(ac, now + 0.05, g, 1, Math.random() < 0.45 ? 0 : Math.random() < 0.7 ? 1 : 2)],
      ["ugu", 100, 1500, 0.03, 150, 0.6, () => rnd(5, 14), (g) => uguisu(ac, now + 0.05, g, 1)],
      ["hibari", 80, 900, 0.03, 200, 0.3, () => rnd(4, 15), (g) => hibari(ac, now + 0.05, g, 1)],
    ]) {
      const dn = dens[key],
        at = V.at[key];
      if (dn < 0.02 || !at) {
        V.next[key] = 0;
        continue;
      }
      if (!V.next[key]) V.next[key] = now + rnd(1, 4); // 季節・時刻に入ったら、少し間をおいて鳴きはじめる
      if (now < V.next[key]) continue;
      const x = at.x + (Math.random() - 0.5) * 2 * spread,
        y = at.y + (Math.random() - 0.5) * 2 * spread,
        d = Math.hypot(x - cx, y - cy),
        near = clamp01(1 - (d - d0) / (d1 - d0));
      let len = 0;
      if (!hush && near > 0.01) {
        const lpF = (1800 + 8200 * Math.exp(-d / 700)) * (1 - 0.35 * Math.min(1, gray));
        len = play(out(x * S, y * S, vol * LOOK.voiceVol * near ** 1.5, lpF, rev)); // 声の大きさは 02-season.js の LOOK.voiceVol
      }
      V.next[key] = now + (key === "yoshi" || key === "hibari" ? len : 0) + gap() / Math.max(0.15, dn);
    }
  });
}
