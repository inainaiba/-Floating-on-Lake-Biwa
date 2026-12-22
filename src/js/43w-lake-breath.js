/* ---------- びわ湖の深呼吸（2026年12月） ----------
   冬、冷えて重くなった水が湖の底まで沈み、酸素を届ける（全層循環）。これを「びわ湖の深呼吸」と呼ぶ。
   冬ごとに一度だけ、1月か2月の夜明け前に、湖がゆっくり息をするように、水の奥の淡い光が満ちて引く。
   光は、いちばん深い今津の沖（水深約90m）から広がって、湖のどこにいても、少し遅れて通り過ぎる（14-water-*.js の uBr）。
   音は、低い息のような響きが、光と一緒に満ちて引く。言葉では説明しない。
   ・時は時計から決まるので、同じ時に見ている人は、みな同じ息に出会う
   ・強さは 02-season.js の LOOK.lakeBreath（0 で無し） */
if (LOOK.lakeBreath > 0) {
  const B = ll(136.13, 35.38).map((v) => v * S), // 今津の沖のいちばん深い所
    P0 = 0.243, // 夜明け前（6時少し前）
    LEN = 62;
  // 時計は朝夕ゆっくり進むので、その時刻になる「一日の始まりからの秒」を求めておく（04-clock.js の式の逆）
  let r0 = P0;
  for (let i = 0; i < 40; i++) r0 -= (r0 + (0.35 * Math.sin(4 * Math.PI * r0)) / (4 * Math.PI) - P0) * 0.6;
  let sounded = -1,
    test = null; // 確認用：始まってからの秒
  // 息の音：低い所からひらいていく雑音と、かすかな低い響き。吸って、止めて、長く吐く
  function sound(delay) {
    if (!SND.ctx || !SND.on) return;
    const ac = SND.ctx,
      t = ac.currentTime + 0.1 + delay,
      g = ac.createGain(),
      f = ac.createBiquadFilter(),
      s = ac.createBufferSource(),
      v = 0.075 * LOOK.lakeBreath;
    s.buffer = G.voices.noiseOf(ac);
    s.loop = true;
    s.playbackRate.value = 0.6;
    f.type = "lowpass";
    f.Q.value = 0.4;
    f.frequency.setValueAtTime(110, t);
    f.frequency.linearRampToValueAtTime(420, t + 14);
    f.frequency.linearRampToValueAtTime(300, t + 19);
    f.frequency.linearRampToValueAtTime(90, t + 42);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 13);
    g.gain.linearRampToValueAtTime(v * 0.35, t + 18);
    g.gain.linearRampToValueAtTime(v * 0.8, t + 23);
    g.gain.linearRampToValueAtTime(0, t + 44);
    s.connect(f).connect(g).connect(SND.master);
    g.connect(SND.rev);
    s.start(t);
    s.stop(t + 45);
    for (const [hz, k] of [
      [98, 0.3],
      [147, 0.16],
      [220, 0.05],
    ]) {
      const o = ac.createOscillator(),
        a = ac.createGain();
      o.frequency.value = hz;
      o.detune.setValueAtTime(-8, t);
      o.detune.linearRampToValueAtTime(6, t + 18);
      o.detune.linearRampToValueAtTime(-10, t + 44);
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(v * k, t + 16);
      a.gain.linearRampToValueAtTime(0, t + 43);
      o.connect(a).connect(SND.rev);
      a.connect(SND.master);
      o.start(t);
      o.stop(t + 45);
    }
  }
  G.lakeBreath = { set: (u) => (test = u), sound, r0, at: (y) => [Math.floor(Math.abs(Math.sin(y * 12.9898) * 43758.5453) % 2), r0 * DAY] }; // ?debug で確かめる窓口
  onFrame(138, (f) => {
    const T = f.c.t, // みなで同じ時計（04-clock.js）
      d = Math.floor(T / DAY),
      yr = Math.floor(d / 12),
      mo = G.lakeBreath.at(yr)[0], // その冬は1月か2月か
      u = test != null ? test : f.c.month === mo ? T - (d + r0) * DAY : -1,
      on = u >= 0 && u < LEN;
    waterU.uBr.value.set(B[0], B[1], on ? u : 0, on ? LOOK.lakeBreath : 0);
    if (on && test == null && sounded !== d && u < 6 && !isFar) {
      sounded = d;
      sound(Math.hypot(camera.position.x - B[0], camera.position.z - B[1]) / BREATH_SPEED);
    }
  });
}
