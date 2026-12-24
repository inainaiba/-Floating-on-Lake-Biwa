/* ---------- ヨシ原に来るフナ（2026年12月） ----------
   春から初夏（4〜7月、5月がいちばん）、ニゴロブナがヨシ原の浅い水へ卵を産みに来る。
   魚の姿は描かない。風もないのに、ひとところのヨシだけがかさかさと震え、小さな水音がして、輪がひとつ広がる。
   ・朝に多く、雨のときと雨のあとは増える。多さは 02-season.js の SEASON.reedFish、入切は LOOK.show.reedFish
   ・茎の震えは、ヨシの板（16-terrain-4-reeds-0-look.js。絵を画素ごとにずらす）と近くの細い茎（43e-reed-near.js）の両方（FISH_SHAKE）
   ・音は生き物の声と同じ道具（30c-voices.js の G.voices）で、ごく小さく */
if (LOOK.show.reedFish) {
  const ev = { at: -1, len: 0, x: 0, z: 0, n: 0, ring: 0 };
  let near = [],
    seen = null,
    next = 0;
  // 水音：低い「ぱしゃ」（帯域の低い雑音が、二、三度不揃いに）と、茎の擦れる「かさ」
  function sound(x, z, len) {
    if (!SND.ctx || !SND.on || !LOOK.show.voices || (SND.quiet || 0) > 0.3) return;
    const ac = SND.ctx,
      { out, env, noiseOf } = G.voices,
      d = Math.hypot(x - camera.position.x, z - camera.position.z),
      k = Math.max(0, 1 - d / 95) ** 1.3;
    if (k < 0.02) return;
    const g = out(x, z, 0.16 * LOOK.voiceVol * k, 3600, 0.15);
    let t = ac.currentTime + 0.03;
    const end = t + len;
    for (let i = 0; t < end && i < 9; i++) {
      const wet = i % 3 === 0,
        s = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        a = ac.createGain(),
        dur = wet ? 0.16 + Math.random() * 0.12 : 0.05 + Math.random() * 0.05;
      s.buffer = noiseOf(ac);
      f.type = "bandpass";
      f.Q.value = wet ? 1.1 : 0.7;
      f.frequency.setValueAtTime(wet ? 950 : 2900, t);
      if (wet) f.frequency.exponentialRampToValueAtTime(420, t + dur);
      env(a.gain, t, wet ? 1 : 0.3, wet ? 0.012 : 0.006, dur);
      s.connect(f).connect(a).connect(g);
      s.start(t, Math.random() * 0.7, dur + 0.05);
      t += dur * 0.6 + 0.05 + Math.random() * 0.22;
    }
  }
  function start(t, x, z) {
    ev.at = t;
    ev.len = 1.5 + Math.random() * 1.3;
    ev.x = x;
    ev.z = z;
    ev.ring = 0;
    ev.n++;
    reedU.uFish.value.set(x, z, 0);
    sound(x, z, ev.len);
  }
  G.reedFish = { ev, start, u: reedU.uFish }; // ?debug で確かめる窓口
  onFrame(137, (f) => {
    const u = f.t - ev.at,
      on = ev.at >= 0 && u >= 0 && u < ev.len + 0.6;
    // 震えの強さ：ぐっと揺れて、二、三度ゆるんではまた揺れ、おさまる
    reedU.uFish.value.z = on ? 0.32 * Math.min(1, u * 5) * Math.max(0, 1 - u / (ev.len + 0.6)) * (0.45 + 0.55 * Math.sin(u * 5.2) ** 2) : 0;
    if (on && ev.ring < 2 && u > 0.25 + ev.ring * 0.9) {
      const a = ev.n * 2.4 + ev.ring * 2.1;
      ev.ring++;
      if (G.fishRing) G.fishRing(ev.x + Math.cos(a) * 1.2, ev.z + Math.sin(a) * 1.2);
    }
    const k = SEASON.reedFish[f.c.month];
    if (!k || isFar || on) return;
    if (f.t < next) {
      if (next - f.t > 200) next = f.t; // 時計が戻ったとき（確認用の場面の切り替え）
      return;
    }
    const cx = camera.position.x,
      cz = camera.position.z,
      h = f.c.phase * 24,
      dawn = Math.max(0, 1 - Math.abs(h - 6) / 3.5),
      many = k * (0.35 + 0.65 * dawn) * (1 + 0.6 * Math.min(1, f.wxNow.rain * 2));
    next = f.t + (7 + Math.random() * 16) / many;
    // 近くのヨシ（実寸約350m以内）の、水の中に立つ株から選ぶ
    if (!seen || Math.hypot(seen[0] - cx, seen[1] - cz) > 25) {
      seen = [cx, cz];
      near = reedPts.filter(([x, y]) => Math.hypot(x * S - cx, y * S - cz) < 85 && inLake(x, y));
    }
    if (!near.length) return;
    // 三つの候補のうち、いちばん近い株（遠いと震えが見えない）
    let p = null,
      pd = 1e9;
    for (let k = 0; k < 3; k++) {
      const q = near[Math.floor(Math.random() * near.length)],
        d = Math.hypot(q[0] * S - cx, q[1] * S - cz);
      if (d < pd) (pd = d), (p = q);
    }
    start(f.t, p[0] * S, p[1] * S);
  });
}
