/* ---------- 雨の音：雨の日、湖面を打つ雨粒の音（2026年12月） ----------
   それまで雨は見えるだけで、音がなかった。水に落ちた雨粒が小さな泡をつくって鳴る「ぷつ」という短い音を、
   ばらばらの間で数秒分並べた音の粒（左右で別々）をくり返し鳴らし、遠くの雨が湖面をこする細いざわめきを薄く重ねる。
   大きさは雨の強さ（小雨・雨・雷雨。08-weather.js）で変わり、波や風の音より小さく。全体の見下ろし（isFar）では鳴らさない。
   木の枝や軒から落ちる大きめのしずくの音は rainDrip で、それぞれの部品から鳴らす（唐崎の一つ松：43l-karasaki.js）。
   入切は LOOK.show.rainSound ---------- */
let RAIN_SND = null; // 初めて雨が降ったときに作る { dG, hG }
function rainBuild() {
  const ac = SND.ctx,
    sr = ac.sampleRate,
    n = Math.floor(sr * 3),
    b = ac.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const a = b.getChannelData(ch);
    for (let t = 0; t < n; ) {
      // 一粒：高さが少し上がりながら、すぐ消える。大きな粒はまれ
      const f = 1600 + Math.random() * 4400,
        len = Math.floor(sr * (0.003 + Math.random() * 0.006)),
        amp = 0.05 + 0.9 * Math.pow(Math.random(), 3),
        up = 0.2 + Math.random() * 0.5;
      let ph = 0;
      for (let i = 0; i < len && t + i < n; i++) {
        const u = i / len;
        ph += (2 * Math.PI * f * (1 + up * u)) / sr;
        a[t + i] += amp * Math.sin(ph) * Math.exp(-5 * u) * Math.min(1, i / (sr * 0.0004));
      }
      t += Math.max(1, Math.floor((sr / 260) * -Math.log(1 - Math.random() * 0.999))); // 1秒におよそ260粒
    }
  }
  const s = ac.createBufferSource(),
    hp = ac.createBiquadFilter(),
    dG = ac.createGain(),
    w = ac.createBufferSource(),
    bp = ac.createBiquadFilter(),
    hG = ac.createGain();
  s.buffer = b;
  s.loop = true;
  hp.type = "highpass";
  hp.frequency.value = 900;
  dG.gain.value = 0;
  s.connect(hp).connect(dG).connect(SND.master);
  w.buffer = SND.white;
  w.loop = true;
  bp.type = "bandpass";
  bp.frequency.value = 3800;
  bp.Q.value = 0.5;
  hG.gain.value = 0;
  w.connect(bp).connect(hG).connect(SND.master);
  if (SND.rev) hG.connect(SND.rev);
  s.start(0, Math.random() * 2);
  w.start(0, Math.random() * 3);
  RAIN_SND = { dG, hG };
}
G.rainSnd = { SND, cur: () => RAIN_SND }; // 確認用（音の大きさを、波や風の音と比べる）
// 大きめのしずくが水に落ちる音（「ぽちゃ」）：x, z は作品の座標、hi は高さの倍率
function rainDrip(x, z, vol, hi = 1) {
  if (!SND.ctx || !SND.on || vol < 0.002) return;
  const ac = SND.ctx,
    t = ac.currentTime + Math.random() * 0.05,
    f0 = (480 + Math.random() * 620) * hi,
    L = 0.05 + Math.random() * 0.05,
    o = ac.createOscillator(),
    g = ac.createGain(),
    p = ac.createStereoPanner(),
    r = ac.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f0 * (1.5 + Math.random() * 0.8), t + L); // 泡の音は上がる
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + L);
  p.pan.value = panV(x, z) * 0.7;
  r.gain.value = 0.4;
  o.connect(g).connect(p).connect(SND.master);
  if (SND.rev) p.connect(r).connect(SND.rev);
  o.start(t);
  o.stop(t + L + 0.02);
}
onFrame(162, (f) => {
  if (!SND.ctx || !LOOK.show.rainSound) return;
  const r = Math.max(f.wxNow.rain || 0, (G.shigure || 0) * 0.4), // 時雨（49-frame-sky-light.js）は細い雨
    want = SND.on && !isFar ? r : 0;
  if (!RAIN_SND) {
    if (want < 0.02) return;
    rainBuild();
  }
  const now = SND.ctx.currentTime;
  RAIN_SND.dG.gain.setTargetAtTime(want * 0.05, now, 1.5);
  RAIN_SND.hG.gain.setTargetAtTime(want * want * 0.007, now, 1.5);
});
