/* ---------- 比良八荒（3月の午後）：風の前ぶれの法螺貝（2026年12月） ----------
   比良八荒の吹き出すころ、湖西の近江舞子の浜の方から、法螺貝が3度、遠く低く聞こえる（湖の安全を祈る法要の気配。人は描かない）。
   風・白波・そのあとの凪は 09-wind.js（LOOK.hiraHakko）。確認用に G.horagai() で鳴らせる */
{
  const OMI = ll(135.965, 35.243); // 近江舞子（雄松崎）のあたり
  function horagai() {
    if (!SND.ctx || !SND.on) return;
    const ac = SND.ctx,
      t0 = ac.currentTime + 0.05,
      dist = Math.hypot(B.x - OMI[0], B.y - OMI[1]),
      vol = 0.03 * LOOK.voiceVol * (0.35 + 0.65 * Math.exp(-dist / 9000)),
      lp = ac.createBiquadFilter(),
      out = ac.createGain(),
      pn = ac.createStereoPanner();
    lp.type = "lowpass";
    lp.frequency.value = 500 + 1300 * Math.exp(-dist / 10000); // 遠いほどこもる
    lp.Q.value = 2.2; // 貝の胴の響き
    out.gain.value = vol;
    pn.pan.value = panV(OMI[0] * S, OMI[1] * S) * 0.6;
    lp.connect(out).connect(pn).connect(SND.master);
    pn.connect(SND.rev);
    // 3度：［始まり秒、長さ秒］。吹き始めは音が下から持ち上がり、終わりに少し下がる
    for (const [st, len] of [
      [0, 2.6],
      [3.6, 2.2],
      [6.6, 3.6],
    ]) {
      const t = t0 + st,
        f0 = 172;
      for (const [type, r, a] of [
        ["sawtooth", 1, 0.5],
        ["triangle", 2, 0.25],
        ["sine", 0.5, 0.3],
      ]) {
        const o = ac.createOscillator(),
          g = ac.createGain(),
          vib = ac.createOscillator(),
          vg = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0 * r * 0.86, t);
        o.frequency.exponentialRampToValueAtTime(f0 * r, t + 0.35);
        o.frequency.setValueAtTime(f0 * r, t + len - 0.4);
        o.frequency.exponentialRampToValueAtTime(f0 * r * 0.94, t + len);
        vib.frequency.value = 4.6;
        vg.gain.value = f0 * r * 0.006; // 息の揺れ
        vib.connect(vg).connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(a, t + 0.3);
        g.gain.setValueAtTime(a * 0.9, t + len - 0.35);
        g.gain.linearRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(lp);
        o.start(t);
        vib.start(t);
        o.stop(t + len + 0.05);
        vib.stop(t + len + 0.05);
      }
    }
  }
  G.horagai = horagai;
  let prev = null;
  onFrame(144, (f) => {
    const ph = f.c.phase,
      go = f.c.month === 2 && LOOK.hiraHakko > 0 && prev !== null && prev < 0.52 && ph >= 0.52 && !isFar;
    prev = ph;
    if (go) horagai();
  });
}
