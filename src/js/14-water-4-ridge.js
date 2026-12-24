/* ---------- 山の陰の水面：太陽や月が山に隠れている間は、光の道を消す ----------
   水面の光の道（14-water-1-look.js の glint）は、太陽の向きと波の傾きだけで決まるので、そのままだと、太陽が山の向こうに沈んだ後も、
   山の手前の水に光の道が残る。光の道は、カメラから太陽へ向かう細い帯にしか出ないので、その方角の地面の高さだけを何点か測り、
   帯の上の4か所（SV_AT）から太陽が見えるかを求めて、水面へ渡す（あいだはなめらかにつなぐ） */
{
  const SV_AT = [0, 90, 240, 560], // カメラからの距離（作品の単位。14-water-1-look.js の sunSeen と同じ）
    D = Array.from({ length: 42 }, (_, i) => 12 * 1.16 ** i), // 高さを測る距離（遠いほど粗く）
    H = new Float32Array(D.length),
    at = [0, 0, 0],
    want = [1, 1, 1, 1],
    ss = (a, b, v) => ((v = Math.min(1, Math.max(0, (v - a) / (b - a)))), v * v * (3 - 2 * v));
  let wait = 0;
  onFrame(5, (f) => {
    const L = waterU.uMnt.value < 0.5 ? skyU.uSunD.value : waterU.uMoonD.value,
      l = Math.max(1e-3, Math.hypot(L.x, L.z)),
      dx = L.x / l,
      dz = L.z / l,
      d = waterU.uSVd.value,
      v = waterU.uSV.value,
      cx = camera.position.x,
      cz = camera.position.z,
      jump = Math.hypot(cx - at[0], cz - at[1]) > 40 || Math.abs(L.y - at[2]) > 0.05 || d.x * dx + d.y * dz < 0.99;
    if (jump || --wait < 0) {
      wait = 15;
      at.splice(0, 3, cx, cz, L.y);
      d.set(dx, dz);
      if (L.y / l > 1.2 || L.y < -0.1) want.fill(1); // 高い太陽は隠れない。沈んだ後は、光の道そのものが無い
      else {
        D.forEach((r, i) => {
          const h = groundH((cx + dx * r) / S, (cz + dz * r) / S);
          H[i] = h > 5 ? h + 7 : h; // 山には木の高さを足す
        });
        SV_AT.forEach((s, k) => {
          let m = 0;
          D.forEach((r, i) => r > s + 8 && (m = Math.max(m, H[i] / (r - s))));
          want[k] = ss(-0.015, 0.02, L.y / l - m);
        });
      }
    }
    const e = jump ? 1 : Math.min(1, f.dt * 1.5);
    v.set(...["x", "y", "z", "w"].map((q, k) => v[q] + (want[k] - v[q]) * e));
  });
}
