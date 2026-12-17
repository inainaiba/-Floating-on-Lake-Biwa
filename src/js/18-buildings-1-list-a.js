// 水上建築 1〜7：浮かぶ学校・漏斗の舞台・葦の屋根・白い幕の環・劇場・泡・見晴らしの浮き台
BUILDINGS.push(
  {
    name: "浮かぶ学校",
    line: "マココの浮かぶ学校",
    p: { draft: 0.5, wind: 1.1, align: 0.4, rock: 0.55, rudder: 0.6, mass: 0.7 },
    make(m) {
      const g = new THREE.Group(),
        blue = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.6 });
      // 浮き：青い樽を並べる
      for (let i = -4; i <= 4; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 9.6, 14), blue);
        c.rotation.z = Math.PI / 2;
        c.position.set(0, 0.2, i * 1.15);
        g.add(c);
      }
      // 床：細い板を並べる
      for (let i = -27; i <= 27; i++) g.add(box(10.6, 0.08, 0.17, m.wood, 0, 0.72, i * 0.2));
      // A形の骨組み：細い垂木を細かく並べる
      const H = 10.6,
        Wb = 5.2;
      for (let x = -5; x <= 5.001; x += 0.5)
        for (const s of [-1, 1]) g.add(rod([x, 0.8, s * Wb], [x, H, 0], x % 2.5 === 0 ? 0.07 : 0.035, m.wood));
      // 下階の壁：細い横板のルーバー
      for (let k = 0; k < 16; k++) {
        const y = 1 + k * 0.17,
          w = Wb * (1 - (y - 0.8) / (H - 0.8));
        for (const s of [-1, 1]) g.add(box(10.2, 0.025, 0.11, m.wood, 0, y, s * w));
      }
      // 中階の床と、上部の屋根（細い母屋の上に薄い屋根面）
      g.add(box(10.2, 0.12, 7.4, m.wood, 0, 3.6));
      g.add(box(10.2, 0.1, 3.4, m.wood, 0, 7.2));
      for (let k = 0; k < 12; k++) {
        const y = 3.8 + k * 0.5,
          w = Wb * (1 - (y - 0.8) / (H - 0.8));
        for (const s of [-1, 1]) g.add(box(10.4, 0.04, 0.05, m.wood, 0, y, s * (w + 0.05)));
      }
      for (const s of [-1, 1]) {
        const y = 7.6,
          w = Wb * (1 - (y - 0.8) / (H - 0.8));
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(10.6, Math.hypot(H - y, w) + 0.3), blue);
        pl.material.side = THREE.DoubleSide;
        pl.position.set(0, (y + H) / 2, (s * w) / 2);
        pl.rotation.set(s * -(Math.PI / 2 - Math.atan2(H - y, w)), 0, 0);
        g.add(pl);
      }
      // 妻面：細い縦格子
      for (const x of [-5.05, 5.05])
        for (let z = -4.6; z <= 4.6; z += 0.35) {
          const top = H - (Math.abs(z) / Wb) * (H - 0.8);
          if (top > 1.2) g.add(box(0.03, top - 0.9, 0.05, m.wood, x, (top + 0.9) / 2, z));
        }
      // 灯り：教室の中と、頂部の小屋裏
      glowBox(g, m, 9.4, 2.2, 6.6, 0, 2.2, 0);
      glowBox(g, m, 9.4, 1.4, 2.2, 0, 8.2, 0);
      return g;
    },
    L: 12,
    lamp: [0, 2.2, 0],
  },
  {
    name: "漏斗の舞台",
    line: "双胴の浮きに載る低い漏斗の舞台",
    p: { draft: 0.5, wind: 1.0, align: 0.3, rock: 0.45, rudder: 0.7, mass: 0.5 },
    make(m) {
      // 浮きは床より外へ張り出した2本の太い胴（双胴）と、間を渡す細い浮き。骨組みは低く、膜は軽く
      const g = new THREE.Group(),
        blue = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.6 }),
        fab = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, emissive: 0x000000, roughness: 0.85, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
      glassMats.push(fab);
      for (const s of [-1, 1]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 9.4, 18), blue);
        c.rotation.z = Math.PI / 2;
        c.position.set(0, 0.12, s * 3.75);
        g.add(c);
        for (const e of [-1, 1]) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 8), blue);
          cap.scale.set(0.7, 1, 1);
          cap.position.set(e * 4.7, 0.12, s * 3.75);
          g.add(cap);
        }
      }
      for (let i = -2; i <= 2; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 8.4, 12), blue);
        c.rotation.z = Math.PI / 2;
        c.position.set(0, 0.2, i * 1.25);
        g.add(c);
      }
      for (let i = -21; i <= 21; i++) g.add(box(8.8, 0.08, 0.18, m.wood, 0, 0.62, i * 0.2));
      // 柱：細い柱を密に。梁は二重の細材（高さは床の幅より低く）
      const H = 6.2,
        px = [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2];
      for (const x of px) for (const z of [-3.2, 3.2]) g.add(rod([x, 0.7, z], [x, H, z], x === -4.2 || x === 4.2 ? 0.07 : 0.045, m.wood));
      for (const z of [-3.2, -1.6, 0, 1.6, 3.2]) for (const x of [-4.2, 4.2]) g.add(rod([x, 0.7, z], [x, H, z], 0.045, m.wood));
      for (const y of [2.6, 2.8, H - 0.2, H])
        for (const s of [-1, 1]) {
          g.add(box(8.5, 0.05, 0.05, m.wood, 0, y, s * 3.2));
          g.add(box(0.05, 0.05, 6.5, m.wood, s * 4.2, y, 0));
        }
      // 方杖：細い斜材
      for (const x of px.slice(1, -1))
        for (const s of [-1, 1]) g.add(rod([x - 0.6, H - 0.2, s * 3.2], [x + 0.6, H - 1.1, s * 3.2], 0.025, m.wood));
      // 漏斗の膜：上から吊る。内側に灯りを入れて膜ごと光る
      const f = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.6, 1, 4, 6, true), fab);
      f.rotation.y = Math.PI / 4;
      f.scale.set(5.9, 2.3, 4.4);
      f.position.y = H - 1.35;
      g.add(f);
      // 膜を吊る細いケーブル
      for (const x of [-2.1, 0, 2.1]) for (const s of [-1, 1]) g.add(rod([x, H - 0.2, s * 3.2], [x * 0.7, H - 2.5, s * 1.5], 0.012, m.dark));
      const lid = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 6.4), fab);
      lid.rotation.x = -Math.PI / 2;
      lid.position.y = H + 0.02;
      g.add(lid);
      // 舞台の床の縁と客席の段
      for (let k = 0; k < 3; k++) g.add(box(7.6 - k * 0.6, 0.12, 0.6, m.wood, 0, 0.75 + k * 0.25, -2.6 + k * 0.6));
      return g;
    },
    L: 9,
    lamp: [0, 4.0, 0],
  },
  {
    name: "葦の屋根",
    line: "水に浮かぶ屋根だけの小屋",
    p: { draft: 0.3, wind: 1, align: 0.3, rock: 0.8, rudder: 0.9, mass: 0.3, reeds: true },
    make(m) {
      const g = new THREE.Group(),
        th = new THREE.MeshStandardMaterial({
          color: 0xd8b27a,
          roughness: 1,
          map:
            G.thTx ||
            (G.thTx = cvTex(128, 128, (c, w, h) => {
              c.fillStyle = "#b89a6a";
              c.fillRect(0, 0, w, h);
              for (let i = 0; i < 900; i++) {
                const v = 110 + Math.random() * 90;
                c.strokeStyle = `rgb(${v},${(v * 0.82) | 0},${(v * 0.55) | 0})`;
                c.lineWidth = 1;
                const x = Math.random() * w;
                c.beginPath();
                c.moveTo(x, Math.random() * h);
                c.lineTo(x + (Math.random() - 0.5) * 3, Math.random() * h);
                c.stroke();
              }
            })),
        });
      for (let i = -15; i <= 15; i++) g.add(box(14, 0.1, 0.19, m.wood, 0, 0.45, i * 0.21));
      // 細い柱を細かく並べる
      for (let x = -6; x <= 6.001; x += 1.5) for (const z of [-2.3, 2.3]) g.add(rod([x, 0.5, z], [x, 3.05, z], 0.06, m.wood));
      g.add(box(13, 0.08, 0.12, m.wood, 0, 3.05, 2.3));
      g.add(box(13, 0.08, 0.12, m.wood, 0, 3.05, -2.3));
      // 屋根：薄い茅の面と、その下に見える細い垂木
      const r = gable(14.4, 8, 3.5, th);
      r.position.y = 2.75;
      r.scale.y = 1;
      g.add(r);
      for (let x = -6.8; x <= 6.801; x += 0.4) for (const s of [-1, 1]) g.add(rod([x, 2.72, s * 3.95], [x, 6.2, 0], 0.025, m.wood));
      g.add(rod([-7.2, 6.2, 0], [7.2, 6.2, 0], 0.06, m.wood));
      // 妻の細い格子
      for (const x of [-7.15, 7.15]) for (let z = -3.4; z <= 3.4; z += 0.45) {
        const top = 2.75 + 3.45 * (1 - Math.abs(z) / 4);
        g.add(rod([x, 2.75, z], [x, top, z], 0.02, m.wood));
      }
      // 灯り：棟から細い紐で吊った行灯
      g.add(rod([0, 6.1, 0], [0, 3.6, 0], 0.01, m.dark));
      const an = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 12), m.glow);
      an.position.set(0, 3.15, 0);
      g.add(an);
      for (const x of [-3.5, 3.5]) {
        g.add(rod([x, 6.1, 0], [x, 4.1, 0], 0.01, m.dark));
        const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), m.glow);
        a2.position.set(x, 3.8, 0);
        g.add(a2);
      }
      return g;
    },
    L: 14,
    lamp: [0, 3.2, 0],
  },
  {
    name: "白い幕の環",
    line: "海に浮かぶ白いカーテンの輪",
    p: { draft: 0.35, wind: 1.3, align: 0, rock: 0.6, rudder: 0.5, mass: 0.45 },
    make(m) {
      const g = new THREE.Group(),
        wh = new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.6 });
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 0.5, 72, 1), wh);
      deck.position.y = 0.45;
      g.add(deck);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 0.52, 64), m.dark);
      pool.position.y = 0.46;
      g.add(pool);
      // 細い柱を48本、上下に細い輪
      posts(g, wh, ringPts(8.6, 48), 0.7, 4.6, 0.04);
      ring(g, wh, 8.6, 4.6, 0.045, 96);
      ring(g, wh, 8.6, 4.35, 0.025, 96);
      // カーテンレールから吊る幕：内側の灯りで幕ごとほのかに光る
      const cg = new THREE.CylinderGeometry(8.75, 8.95, 3.7, 128, 8, true),
        p = cg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          y = p.getY(i),
          a = Math.atan2(z, x),
          k = 1 + 0.016 * Math.sin(a * 96) + 0.02 * Math.sin(a * 7 + y) * (0.5 - y / 3.7);
        p.setX(i, x * k);
        p.setZ(i, z * k);
      }
      cg.computeVertexNormals();
      const cm = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.9, transparent: true, opacity: 0.62, emissive: 0x000000, side: THREE.DoubleSide, depthWrite: false });
      glassMats.push(cm);
      const cu = new THREE.Mesh(cg, cm);
      cu.position.y = 2.55;
      g.add(cu);
      // 水盤の縁の細い灯りの線
      const lr = new THREE.Mesh(new THREE.TorusGeometry(6.85, 0.05, 4, 96), m.glow);
      lr.rotation.x = Math.PI / 2;
      lr.position.y = 0.74;
      g.add(lr);
      return g;
    },
    L: 18,
    noWL: true,
    lamp: [0, 2.4, 0],
  },
  {
    name: "劇場",
    line: "世界劇場",
    p: { draft: 0.6, wind: 1.2, align: 0.2, rock: 0.6, rudder: 0.4, mass: 0.8 },
    make(m) {
      const g = new THREE.Group();
      g.add(box(22, 1.8, 22, m.dark, 0, 0.2));
      // 本体：細い縦の羽目板で覆う
      g.add(box(9.8, 12.6, 9.8, m.body, 0, 7.6));
      for (let k = -24; k <= 24; k++)
        for (const s of [-1, 1]) {
          g.add(box(0.06, 12.6, 0.06, m.wood, k * 0.2, 7.6, s * 4.93));
          g.add(box(0.06, 12.6, 0.06, m.wood, s * 4.93, 7.6, k * 0.2));
        }
      for (let i = 0; i < 4; i++) g.add(box(10.1, 0.12, 10.1, m.wood, 0, 3 + i * 3));
      // 細長い窓：内側の灯りが縦のスリットからこぼれる
      for (const y of [5.2, 8.2, 11.2])
        for (let k = -3; k <= 3; k += 2)
          for (const s of [-1, 1]) {
            glowBox(g, m, 0.35, 1.6, 0.05, k * 1.1, y, s * 4.97);
            glowBox(g, m, 0.05, 1.6, 0.35, s * 4.97, y, k * 1.1);
          }
      // 八角の頂塔：細い柱と連続窓。夜は頂部が灯籠のように灯る
      const o = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.4, 8), m.wood);
      o.position.y = 14.1;
      g.add(o);
      glowBox(g, m, 5.6, 3.2, 5.6, 0, 15.9, 0).geometry = new THREE.CylinderGeometry(3.9, 3.9, 3.2, 8);
      posts(g, m.wood, ringPts(4.1, 24, Math.PI / 8), 14.3, 17.6, 0.05);
      const o2 = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.3, 8), m.wood);
      o2.position.y = 17.7;
      g.add(o2);
      const r = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.2, 8), m.roof);
      r.position.y = 19.45;
      g.add(r);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), m.roof);
      b.position.y = 21.4;
      g.add(b);
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4), m.dark);
      pl.position.y = 22.4;
      g.add(pl);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshStandardMaterial({ color: 0xb03a2e, side: THREE.DoubleSide }));
      fl.position.set(0.72, 23.1, 0);
      g.add(fl);
      return g;
    },
    L: 22,
    lamp: [0, 15.9, 0],
  },
  {
    name: "泡",
    line: "Rotterdam Floating Pavilion",
    p: { draft: 0.5, wind: 1, align: 0, rock: 0.5, rudder: 0.5, mass: 0.7 },
    make(m) {
      const g = new THREE.Group(),
        wh = new THREE.MeshStandardMaterial({ color: 0xefeee9, roughness: 0.55 }),
        rib = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.4 });
      const dk = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 1.2, 96), wh);
      dk.position.y = 0.3;
      g.add(dk);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(15.05, 15.05, 0.5, 96, 1, true), m.dark);
      band.position.y = 0.1;
      g.add(band);
      ring(g, rib, 14.6, 2, 0.03, 128);
      ring(g, rib, 14.6, 1.5, 0.02, 128);
      posts(g, rib, ringPts(14.6, 96), 0.9, 2, 0.02);
      [
        [0, -5, 7],
        [-5, 5, 6],
        [6, 4, 5],
      ].forEach(([x, z, r]) => {
        const d = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m.glass.clone());
        d.material.transparent = true;
        d.material.opacity = 0.38;
        d.material.color.set(0xe6edef);
        d.material.depthWrite = false;
        glassMats.push(d.material);
        d.position.set(x, 0.9, z);
        g.add(d);
        // 細いリブを密に（経線24本・緯線5本）
        for (let k = 0; k < 24; k++) {
          const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 4, 40, Math.PI), rib);
          a.rotation.y = (k / 24) * Math.PI;
          a.position.set(x, 0.9, z);
          g.add(a);
        }
        for (const f of [0.2, 0.4, 0.6, 0.78, 0.92]) {
          const ri = new THREE.Mesh(new THREE.TorusGeometry(r * Math.cos(Math.asin(f)), 0.025, 4, 64), rib);
          ri.rotation.x = Math.PI / 2;
          ri.position.set(x, 0.9 + r * f, z);
          g.add(ri);
        }
        // 内部：床の上の柔らかな光の円
        const fl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.06, 40), m.glow);
        fl.position.set(x, 0.95, z);
        g.add(fl);
      });
      return g;
    },
    L: 30,
    noWL: true,
    lamp: [0, 3, 0],
  },
  {
    name: "見晴らしの浮き台",
    line: "広い浮き台に据えた低い見晴らし台",
    p: { draft: 0.7, wind: 0.9, align: 0.1, rock: 0.35, rudder: 0.6, mass: 0.8 },
    make(m) {
      // 背の高い塔は水の上では倒れやすいので、台を広く（12m角）、見晴らしは2層・高さ8m台に抑える。
      // 台の下は周りに並べた太い浮き樽と、真ん中の重い浮き箱（重心を低く）
      const g = new THREE.Group(),
        gl = new THREE.MeshStandardMaterial({ color: 0xd6e2e6, roughness: 0.15, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
        drum = new THREE.MeshStandardMaterial({ color: 0x3a4a52, roughness: 0.7 });
      for (const [x, z] of ringPts(5.3, 12, Math.PI / 12)) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 16), drum);
        d.position.set(x, 0.0, z);
        g.add(d);
      }
      g.add(box(5.2, 0.9, 5.2, drum, 0, 0.05));
      for (let i = -30; i <= 30; i++) g.add(box(12, 0.08, 0.19, m.wood, 0, 0.62, i * 0.2));
      // 4本の主柱を、細い4本組の柱にして、細い斜材で組む（裾を広げた四角錐台）
      const top = 8.6,
        b0 = 2.4,
        b1 = 1.6,
        at = (y) => b0 + ((b1 - b0) * (y - 0.7)) / (top - 0.7);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) for (const dx of [-0.08, 0.08]) for (const dz of [-0.08, 0.08]) g.add(rod([sx * b0 + dx, 0.7, sz * b0 + dz], [sx * b1 + dx, top, sz * b1 + dz], 0.035, m.wood));
      for (let y = 0.9; y < top - 0.5; y += 1.9) {
        const r0 = at(y),
          r1 = at(y + 1.9);
        for (const s of [-1, 1]) {
          g.add(rod([-r0, y, s * r0], [r1, y + 1.9, s * r1], 0.02, m.wood));
          g.add(rod([r0, y, s * r0], [-r1, y + 1.9, s * r1], 0.02, m.wood));
          g.add(rod([s * r0, y, -r0], [s * r1, y + 1.9, r1], 0.02, m.wood));
          g.add(rod([s * r0, y, r0], [s * r1, y + 1.9, -r1], 0.02, m.wood));
          g.add(box(2 * r0 + 0.1, 0.04, 0.04, m.wood, 0, y, s * r0));
          g.add(box(0.04, 0.04, 2 * r0 + 0.1, m.wood, s * r0, y, 0));
        }
      }
      // 中段の広がった床とガラスのスカート
      g.add(box(7.6, 0.12, 7.6, m.wood, 0, 3.4));
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(2.4 * 1.414, 3.8 * 1.414, 2.2, 4, 1, true), gl);
      sk.rotation.y = Math.PI / 4;
      sk.position.y = 4.6;
      g.add(sk);
      for (let k = -6; k <= 6; k++)
        for (const s of [-1, 1]) {
          const u = k / 6;
          g.add(rod([u * 3.8, 3.5, s * 3.8], [u * 2.4, 5.7, s * 2.4], 0.018, m.wood));
          g.add(rod([s * 3.8, 3.5, u * 3.8], [s * 2.4, 5.7, u * 2.4], 0.018, m.wood));
        }
      g.add(box(4.9, 0.12, 4.9, m.wood, 0, 5.7));
      // 頂部の見晴らし台：細い方立のガラス箱。夜は頂が灯る
      const cage = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 3.6), gl);
      cage.position.y = 7.15;
      g.add(cage);
      for (let k = -4; k <= 4; k++)
        for (const s of [-1, 1]) {
          g.add(box(0.03, 2.6, 0.03, m.wood, k * 0.45, 7.15, s * 1.8));
          g.add(box(0.03, 2.6, 0.03, m.wood, s * 1.8, 7.15, k * 0.45));
        }
      g.add(box(4.1, 0.1, 4.1, m.wood, 0, top + 0.05));
      glowBox(g, m, 3.0, 0.1, 3.0, 0, top - 0.15, 0);
      glowBox(g, m, 1.2, 1.2, 1.2, 0, 7.6, 0).geometry = new THREE.CylinderGeometry(0.4, 0.4, 0.9, 16);
      // 細い階段
      for (let y = 1; y < 5.7; y += 0.3) g.add(box(0.7, 0.03, 0.18, m.wood, 2.0 - (Math.floor(y / 3) % 2) * 4.0, y, -1.5 + ((y % 3) / 3) * 3));
      // 床の手すり
      for (const s of [-1, 1]) {
        g.add(box(11.6, 0.04, 0.04, m.wood, 0, 1.6, s * 5.8));
        g.add(box(0.04, 0.04, 11.6, m.wood, s * 5.8, 1.6, 0));
        for (let k = -5.8; k <= 5.801; k += 0.6) {
          g.add(box(0.03, 0.9, 0.03, m.wood, k, 1.15, s * 5.8));
          g.add(box(0.03, 0.9, 0.03, m.wood, s * 5.8, 1.15, k));
        }
      }
      return g;
    },
    L: 12,
    lamp: [0, 7.6, 0],
  },
);
