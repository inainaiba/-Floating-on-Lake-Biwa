// 水上建築 8〜10：光の籠・庵・ヨシ舟の家
BUILDINGS.push(
  {
    name: "光の籠",
    line: "竹ひごで編んだ、灯りを抱く籠",
    p: { draft: 0.3, wind: 0.8, align: 0.3, rock: 0.85, rudder: 0.8, mass: 0.35 },
    make(m) {
      const g = new THREE.Group(),
        bam = new THREE.MeshStandardMaterial({ color: 0xc9aa6c, roughness: 0.75 }),
        bamD = new THREE.MeshStandardMaterial({ color: 0x8a6e44, roughness: 0.8 });
      // 丸い浮き床と、縁の細い竹の輪
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.6, 0.45, 48), m.wood);
      fl.position.y = 0.42;
      g.add(fl);
      ring(g, bamD, 5.45, 0.68, 0.05, 80);
      ring(g, bamD, 5.6, 0.3, 0.06, 80);
      // 籠の形：下がふくらんだ卵形（u：0 床 〜 1 頂）。床の上に据え、頂は細くすぼめる
      const Y0 = 0.68,
        H = 6.8,
        Rm = 4.3,
        rad = (u) => Rm * Math.sqrt(Math.max(0, 1 - ((u - 0.4) / (u < 0.4 ? 0.62 : 0.6)) ** 2));
      // 斜めの竹ひご：右回り・左回りを26本ずつ。交わって六つ目のような目になる
      for (const dir of [1, -1])
        for (let k = 0; k < 26; k++) {
          const pts = [];
          for (let j = 0; j <= 30; j++) {
            const u = j / 30,
              a = (k / 26) * Math.PI * 2 + dir * u * Math.PI * 0.85,
              r = rad(u) + 0.02 * dir;
            pts.push(new THREE.Vector3(Math.cos(a) * r, Y0 + u * H, Math.sin(a) * r));
          }
          g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.028, 4), bam));
        }
      // 横の輪：目を押さえる細い輪を数段と、裾の太い輪
      for (let j = 1; j < 9; j++) {
        const u = j / 9;
        ring(g, bamD, rad(u), Y0 + u * H, 0.022, 64);
      }
      ring(g, bamD, rad(0.01), Y0 + 0.07, 0.07, 64);
      // 頂の結び目と、吊り紐
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bamD);
      knot.position.y = Y0 + H + 0.05;
      g.add(knot);
      g.add(rod([0, Y0 + H, 0], [0, 4.7, 0], 0.008, m.dark));
      // 中に浮かぶ和紙の灯り（夜は内から光り、籠の目越しにこぼれる）と、下の小さな灯り
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 16), m.glow);
      orb.position.y = 3.9;
      orb.scale.y = 1.15;
      g.add(orb);
      const low = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.06, 40), m.glow);
      low.position.y = 0.7;
      g.add(low);
      // 籠の中：丸い円座と、水盤
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.4;
        const zb = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), bamD);
        zb.position.set(Math.cos(a) * 1.9, 0.78, Math.sin(a) * 1.9);
        g.add(zb);
      }
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.25, 20), m.dark);
      bowl.position.y = 0.85;
      g.add(bowl);
      return g;
    },
    L: 11,
    noWL: true,
    lamp: [0, 3.9, 0],
  },
  {
    name: "庵",
    line: "春夏秋冬そして春",
    p: { draft: 0.4, wind: 0.8, align: 0.4, rock: 0.8, rudder: 0.7, mass: 0.4 },
    make(m) {
      const g = new THREE.Group();
      // 浮き床：細い板張り
      for (let i = -19; i <= 19; i++) g.add(box(12, 0.08, 0.19, m.wood, 0, 0.6, i * 0.2));
      g.add(box(12, 0.5, 8, m.dark, 0, 0.3));
      // 柱・貫：細い角材
      const W0 = 5.4,
        D0 = 4.4,
        cx = -1.2;
      for (const x of [cx - W0 / 2, cx - W0 / 6, cx + W0 / 6, cx + W0 / 2]) for (const z of [-D0 / 2, D0 / 2]) g.add(box(0.1, 3.3, 0.1, m.wood, x, 2.3, z));
      for (const z of [-D0 / 2, 0, D0 / 2]) for (const x of [cx - W0 / 2, cx + W0 / 2]) g.add(box(0.1, 3.3, 0.1, m.wood, x, 2.3, z));
      for (const y of [0.75, 3.92])
        for (const s of [-1, 1]) {
          g.add(box(W0 + 0.1, 0.1, 0.1, m.wood, cx, y, (s * D0) / 2));
          g.add(box(0.1, 0.1, D0 + 0.1, m.wood, cx + (s * W0) / 2, y, 0));
        }
      // 障子：内側から灯る和紙の面と、細い組子
      for (const s of [-1, 1]) {
        glowBox(g, m, W0 - 0.1, 2.9, 0.03, cx, 2.3, (s * D0) / 2);
        for (let k = 1; k < 18; k++) g.add(box(0.025, 2.9, 0.035, m.wood, cx - W0 / 2 + (k * W0) / 18, 2.3, (s * D0) / 2 + s * 0.02));
        for (let k = 1; k < 8; k++) g.add(box(W0, 0.025, 0.035, m.wood, cx, 0.85 + (k * 2.9) / 8, (s * D0) / 2 + s * 0.02));
      }
      // 縁側の側（+x）は、障子を両脇へ引いて真ん中を開ける。中の文机と一輪挿しが見える
      for (const s of [-1, 1]) {
        const x = cx + (s * W0) / 2;
        const parts = s < 0 ? [[-D0 / 2, D0 / 2]] : [[-D0 / 2, -0.75], [0.75, D0 / 2]];
        for (const [z0, z1] of parts) {
          glowBox(g, m, 0.03, 2.9, z1 - z0 - 0.05, x, 2.3, (z0 + z1) / 2);
          const n = Math.round(((z1 - z0) / D0) * 14);
          for (let k = 1; k < n; k++) g.add(box(0.035, 2.9, 0.025, m.wood, x + s * 0.02, 2.3, z0 + (k * (z1 - z0)) / n));
          for (let k = 1; k < 8; k++) g.add(box(0.035, 0.025, z1 - z0, m.wood, x + s * 0.02, 0.85 + (k * 2.9) / 8, (z0 + z1) / 2));
        }
      }
      // 中：畳と、文机・座布団・一輪挿し・小さな行灯（人の姿はなく、さっきまで誰かがいたような）
      {
        const tatami = new THREE.MeshStandardMaterial({ color: 0xc8c48e, roughness: 0.95 }),
          dk = new THREE.MeshStandardMaterial({ color: 0x5a3e2a, roughness: 0.8 });
        g.add(box(W0 - 0.2, 0.05, D0 - 0.2, tatami, cx, 0.8, 0));
        g.add(box(1.3, 0.07, 0.55, dk, cx + 1.3, 1.28, 0));
        for (const dz of [-0.22, 0.22]) g.add(box(0.06, 0.45, 0.5, dk, cx + 1.3 + (dz > 0 ? 0.55 : -0.55), 1.03, 0));
        g.add(box(0.75, 0.1, 0.75, new THREE.MeshStandardMaterial({ color: 0x6a4a5e, roughness: 0.95 }), cx + 0.3, 0.88, 0.1));
        g.add(box(0.5, 0.03, 0.35, new THREE.MeshStandardMaterial({ color: 0xefe9da }), cx + 1.2, 1.33, 0.05)); // 開いた帳面
        const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x3e4a52, roughness: 0.4 }));
        vase.position.set(cx + 1.75, 1.44, -0.12);
        g.add(vase);
        g.add(rod([cx + 1.75, 1.5, -0.12], [cx + 1.72, 1.85, -0.1], 0.006, dk));
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb8283a }));
        fl.position.set(cx + 1.72, 1.88, -0.1);
        g.add(fl);
        glowBox(g, m, 0.3, 0.45, 0.3, cx - 1.6, 1.05, 1.4);
      }
      // 縁側の下駄、軒の季節の飾り（夏は風鈴、秋は干し柿、冬は干し大根）
      {
        const gm = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.85 }),
          hana = new THREE.MeshStandardMaterial({ color: 0x8a2a2a });
        for (const dz of [-0.13, 0.13]) {
          g.add(box(0.12, 0.05, 0.3, gm, 2.45, 0.8, 0.35 + dz));
          g.add(box(0.13, 0.015, 0.02, hana, 2.45, 0.84, 0.28 + dz));
        }
        const fur = new THREE.Group();
        fur.add(rod([0, 0, 0], [0, -0.3, 0], 0.004, m.dark));
        const gl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0xcfe4ea, transparent: true, opacity: 0.65 }));
        gl.position.y = -0.32;
        fur.add(gl);
        fur.add(box(0.07, 0.3, 0.005, new THREE.MeshStandardMaterial({ color: 0x5b7fa4, side: THREE.DoubleSide }), 0, -0.6, 0));
        fur.position.set(1.8, 3.95, -3.1);
        g.add(seasonal(fur, [5, 6, 7]));
        const kaki = new THREE.Group(),
          km = new THREE.MeshStandardMaterial({ color: 0xc8682a, roughness: 0.6 });
        for (let k = 0; k < 4; k++) {
          kaki.add(rod([-2.6 + k * 0.6, 3.95, -3.1], [-2.6 + k * 0.6, 2.9, -3.1], 0.006, m.dark));
          for (let j = 0; j < 6; j++) {
            const o = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), km);
            o.position.set(-2.6 + k * 0.6, 3.8 - j * 0.16, -3.1);
            kaki.add(o);
          }
        }
        g.add(seasonal(kaki, [8, 9, 10]));
        const daikon = new THREE.Group(),
          dm = new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.8 });
        g.add(seasonal(daikon, [11, 0, 1]));
        daikon.add(rod([-3.0, 3.6, -3.1], [0.6, 3.6, -3.1], 0.015, m.wood));
        for (let k = 0; k < 9; k++) {
          const o = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 0.7, 6), dm);
          o.position.set(-2.8 + k * 0.42, 3.2, -3.1);
          o.rotation.z = (k % 2 ? 0.08 : -0.06);
          daikon.add(o);
          o.userData.keep = true;
        }
        daikon.traverse((c) => c.isMesh && (c.userData.keep = true));
      }
      // 屋根：薄い屋根面と、軒下に並ぶ細い垂木
      const r = gable(7.4, 6.6, 2.1, m.roof);
      r.position.set(cx, 4, 0);
      r.scale.set(1, 1, 1);
      g.add(r);
      for (let x = cx - 3.6; x <= cx + 3.601; x += 0.3) for (const s of [-1, 1]) g.add(rod([x, 3.98, s * 3.3], [x, 6.05, 0], 0.025, m.wood));
      // 縁側と、水に下りる細い段
      for (let i = 0; i < 12; i++) g.add(box(0.26, 0.06, 4.4, m.wood, 2.1 + i * 0.3, 0.72, 0));
      for (let k = 0; k < 3; k++) g.add(box(0.5, 0.05, 2, m.wood, 5.6 + k * 0.1, 0.5 - k * 0.18, 0));
      return g;
    },
    L: 12,
    lamp: [-1.2, 2.2, 0],
  },
  {
    name: "ヨシ舟の家",
    line: "束ねたヨシで編んだ、舟の家",
    p: { draft: 0.35, wind: 0.75, align: 0.5, rock: 0.85, rudder: 0.85, mass: 0.35 },
    make(m) {
      const g = new THREE.Group();
      // ヨシの束の肌：細い茎の筋（長さの向き）
      const tx =
        G.reedBundleTx ||
        (G.reedBundleTx = cvTex(64, 64, (c, w, h) => {
          c.fillStyle = "#b8a066";
          c.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 2) {
            c.fillStyle = `rgba(${(105 + Math.random() * 70) | 0},${(82 + Math.random() * 45) | 0},38,.6)`;
            c.fillRect(0, y, w, 1);
          }
        }));
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      const reed = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tx, roughness: 0.95 }),
        rope = new THREE.MeshStandardMaterial({ color: 0x5a4630, roughness: 0.9 });
      // 束：長さ L・太さ R。両端は細くなって反り上がる（舳と艫）
      const bundle = (L, R, lift, z, y0) => {
        const N = 56,
          M = 14,
          P = [],
          UV = [],
          I = [],
          rr = [];
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            e = Math.abs(2 * u - 1),
            x = (u - 0.5) * L,
            y = y0 + lift * e ** 3,
            r = R * Math.max(0.1, Math.sqrt(1 - e ** 2.2 * 0.93));
          rr.push([x, y, r]);
          for (let j = 0; j <= M; j++) {
            const a = (j / M) * Math.PI * 2;
            P.push(x, y + Math.sin(a) * r, z + Math.cos(a) * r);
            UV.push((u * L) / 3, (j / M) * 2);
          }
        }
        for (let i = 0; i < N; i++)
          for (let j = 0; j < M; j++) {
            const a0 = i * (M + 1) + j,
              b0 = a0 + M + 1;
            I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
          }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
        geo.setIndex(I);
        geo.computeVertexNormals();
        g.add(new THREE.Mesh(geo, reed));
        // 縛りの縄：束に沿って一定の間隔で
        for (let i = 4; i < N - 3; i += 5) {
          const [x, y, r] = rr[i],
            t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.015, 0.03, 4, 18), rope);
          t.position.set(x, y, z);
          t.rotation.y = Math.PI / 2;
          g.add(t);
        }
      };
      // 舟の胴：真ん中の太い束と、両脇の束。舳と艫は高く反る
      bundle(13, 1.0, 2.4, 0, 0.35);
      for (const z of [-1.4, 1.4]) bundle(11.6, 0.78, 1.6, z, 0.5);
      // 甲板：ヨシの敷物（細い筋）
      const mat = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.08, 3.4), reed);
      mat.position.y = 1.38;
      g.add(mat);
      // 小屋：ヨシを編んだ丸い屋根（半円の筒）と、それを支えるヨシの肋。奥は閉じ、前は開いて灯りがこぼれる
      const hut = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 4.4, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), reed); // 筒の軸を舟の長さの向きに、上半分だけ
      hut.position.set(-0.6, 1.42, 0);
      g.add(hut);
      for (let k = 0; k < 6; k++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.83, 0.05, 4, 20, Math.PI), rope);
        r.position.set(-2.7 + k * 0.84, 1.42, 0);
        r.rotation.y = Math.PI / 2;
        g.add(r);
      }
      const back = new THREE.Mesh(new THREE.CircleGeometry(1.8, 20, 0, Math.PI), reed);
      back.position.set(-2.8, 1.42, 0);
      back.rotation.y = -Math.PI / 2;
      g.add(back);
      glowBox(g, m, 3.8, 1.2, 2.6, -0.6, 2.0, 0); // 中の灯り（前の開いた口から、こぼれる）
      // 舳の灯りと、干したヨシの束、編み籠
      g.add(rod([4.6, 1.4, 0], [4.6, 2.9, 0], 0.03, rope));
      const lp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m.glow);
      lp.position.set(4.6, 3.0, 0);
      g.add(lp);
      for (const [x, z, a] of [[2.6, -1.1, 0.5], [2.9, -0.8, 0.3], [3.2, 1.0, -0.4]]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), reed);
        b.position.set(x, 1.9, z);
        b.rotation.set(0, 0, a);
        g.add(b);
      }
      const kago = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.45, 14, 1, true), rope);
      kago.position.set(1.9, 1.65, 0.9);
      g.add(kago);
      return g;
    },
    L: 13,
    noWL: true,
    lamp: [-0.6, 2.0, 0],
  },
);
