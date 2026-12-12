/* ---------- 松風：風のある日、湖岸の松並木（44-life.js。近江八景「粟津の晴嵐」の粟津の松原ほか）と唐崎の一つ松の近くで、
   松の梢を渡る風の音（2026年12月） ----------
   松の葉は細く数が多いので、風の音は「ゴー」ではなく、遠い潮騒のような、少し高めのやわらかい息の音になる。
   風の強弱（息づくような突風）に合わせて満ち引きし、強いときは少し高くなる。近くの松（自分の建物から実寸600mまで）の方から聞こえる。
   凪の日は鳴らない。雨の日は雨の音にまかせて引く。梢の揺れは、木の板の揺れ（17-trees.js の uW）がそのまま受け持つ。
   入切は LOOK.show.matsukaze */
{
  let PS = null,
    nextScan = 0,
    nd = 1e9, // いちばん近い松までの隔たり（実寸m）
    px = 0,
    pz = 0, // その松の位置（作品内）
    ws_ = 0;
  // いちばん近い松：0.5秒おきに数え直す（松並木はおよそ2千本。唐崎の一つ松も）。聞く所は自分の建物（岸の波の音と同じ。30-audio.js）
  function scan() {
    const cx = B.x,
      cz = B.y;
    let best = 1e18,
      bx = 0,
      bz = 0;
    for (const p of G.pines || []) {
      const d = (p[0] - cx) ** 2 + (p[1] - cz) ** 2;
      if (d < best) (best = d), (bx = p[0]), (bz = p[1]);
    }
    if (G.karasaki) {
      const [kx, ky] = G.karasaki.at,
        d = (kx - cx) ** 2 + (ky - cz) ** 2;
      if (d < best) (best = d), (bx = kx), (bz = ky);
    }
    nd = Math.sqrt(best);
    px = bx * S;
    pz = bz * S;
  }
  function make(ac) {
    const w = ac.createBufferSource(),
      lo = ac.createBiquadFilter(), // 息の芯（潮騒のような）
      hi = ac.createBiquadFilter(), // 葉擦れの細い成分
      gl = ac.createGain(),
      gh = ac.createGain(),
      gn = ac.createGain(),
      pn = ac.createStereoPanner();
    w.buffer = SND.white;
    w.loop = true;
    lo.type = "bandpass";
    lo.frequency.value = 1000;
    lo.Q.value = 0.7;
    hi.type = "bandpass";
    hi.frequency.value = 3200;
    hi.Q.value = 1.1;
    gl.gain.value = 1;
    gh.gain.value = 0.35;
    gn.gain.value = 0;
    w.connect(lo).connect(gl).connect(gn);
    w.connect(hi).connect(gh).connect(gn);
    gn.connect(pn).connect(SND.master);
    if (SND.rev) pn.connect(SND.rev);
    w.start(0, Math.random() * 3);
    return { gn, pn, lo, hi };
  }
  G.matsukaze = { snd: () => PS, near: () => nd, ws: () => ws_ }; // 確認用
  onFrame(144, (f) => {
    if (!LOOK.show.matsukaze || !SND.ctx) return;
    const ac = SND.ctx,
      now = ac.currentTime;
    if (now > nextScan) (nextScan = now + 0.5), scan();
    const near = Math.max(0, 1 - nd / 600),
      ws = (ws_ = Math.min(1, Math.max(0, (f.W.s - 1.5) / 5))), // 凪（1.5m/s まで）は鳴らない。6.5m/s でいちばん
      dry = 1 - Math.min(1, (f.wxNow.rain || 0) * 2.5),
      want = SND.on && !isFar ? near ** 1.5 * ws * dry : 0; // 松は岸から少し陸に入った所にあるので、岸に寄せても実寸200mほど
    if (!PS) {
      if (want < 0.01) return;
      PS = make(ac);
    }
    // 松の梢の息づき：全体の風（30-audio.js）とは別の周期で、ゆっくり満ち引きする
    const gust = Math.max(0, 0.5 + 0.45 * Math.sin(now * 0.19) * Math.sin(now * 0.077 + 1.3) + 0.2 * Math.sin(now * 0.43 + 2.1));
    PS.gn.gain.setTargetAtTime(want * 0.035 * (0.3 + 0.7 * gust) * (1 - 0.6 * (SND.quiet || 0)), now, 1.5);
    PS.lo.frequency.setTargetAtTime(850 + 500 * ws * gust, now, 1.5);
    PS.hi.frequency.setTargetAtTime(2800 + 900 * ws * gust, now, 1.5);
    PS.pn.pan.setTargetAtTime(panV(px, pz) * 0.6, now, 0.5);
  });
}
