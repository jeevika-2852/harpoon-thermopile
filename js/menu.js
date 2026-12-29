(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});
  const { CONFIG, MENU_SCREENS } = HT;
  const { WORLD_WIDTH, WORLD_HEIGHT } = CONFIG;

  // Deterministic pseudo-random helper so sky scenery looks rich & consistent.
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function buildSceneAssets() {
    const rand = seededRandom(285201);

    // Subtle twilight stars in the upper sky dome.
    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        x: rand() * WORLD_WIDTH,
        y: rand() * WORLD_HEIGHT * 0.48,
        r: 0.7 + rand() * 1.5,
        phase: rand() * Math.PI * 2,
        speed: 0.8 + rand() * 2.2
      });
    }

    // Three parallax cloud banks: 0 = far, 1 = mid, 2 = lower foreground.
    const cloudDefs = [
      { layer: 0, count: 8, yMin: 120, yMax: 340, scaleMin: 0.75, scaleMax: 1.25, speedMin: 4, speedMax: 9 },
      { layer: 1, count: 7, yMin: 300, yMax: 520, scaleMin: 1.0, scaleMax: 1.55, speedMin: 10, speedMax: 18 },
      { layer: 2, count: 8, yMin: 560, yMax: 725, scaleMin: 1.2, scaleMax: 1.85, speedMin: 18, speedMax: 30 }
    ];
    const clouds = [];
    for (const def of cloudDefs) {
      for (let i = 0; i < def.count; i++) {
        const puffs = [];
        const puffCount = 4 + Math.floor(rand() * 3);
        for (let p = 0; p < puffCount; p++) {
          const offsetRatio = p / (puffCount - 1) - 0.5;
          puffs.push({
            ox: offsetRatio * 120 + (rand() - 0.5) * 18,
            oy: (rand() - 0.5) * 18 - Math.cos(offsetRatio * Math.PI) * 18,
            rx: 38 + rand() * 28,
            ry: 24 + rand() * 18
          });
        }
        clouds.push({
          layer: def.layer,
          x: rand() * (WORLD_WIDTH + 420) - 210,
          y: def.yMin + rand() * (def.yMax - def.yMin),
          scale: def.scaleMin + rand() * (def.scaleMax - def.scaleMin),
          speed: def.speedMin + rand() * (def.speedMax - def.speedMin),
          puffs
        });
      }
    }

    // Majestic sky-whale silhouettes gliding smoothly at different depths.
    const whales = [
      {
        x: 310,
        y: 235,
        scale: 1.15,
        speed: 17,
        dir: 1,
        bobAmp: 10,
        bobFreq: 0.42,
        phase: 0.3,
        color: "rgba(18, 36, 58, 0.72)",
        rimColor: "rgba(255, 196, 125, 0.28)",
        glowColor: "rgba(255, 180, 92, 0.58)"
      },
      {
        x: 980,
        y: 162,
        scale: 0.58,
        speed: 11,
        dir: -1,
        bobAmp: 6,
        bobFreq: 0.56,
        phase: 2.1,
        color: "rgba(24, 48, 74, 0.52)",
        rimColor: "rgba(255, 208, 146, 0.22)",
        glowColor: "rgba(255, 190, 110, 0.4)"
      },
      {
        x: 940,
        y: 385,
        scale: 0.76,
        speed: 13.5,
        dir: -1,
        bobAmp: 8,
        bobFreq: 0.38,
        phase: 4.0,
        color: "rgba(19, 32, 52, 0.58)",
        rimColor: "rgba(255, 170, 98, 0.24)",
        glowColor: "rgba(255, 152, 76, 0.5)"
      }
    ];

    // Glowing thermal embers rising from the cloud sea below.
    const embers = [];
    for (let i = 0; i < 56; i++) {
      embers.push({
        x: rand() * WORLD_WIDTH,
        y: rand() * WORLD_HEIGHT,
        r: 1.1 + rand() * 3.1,
        speedY: 22 + rand() * 52,
        driftAmp: 12 + rand() * 26,
        driftFreq: 0.7 + rand() * 1.4,
        phase: rand() * Math.PI * 2,
        hue: rand() > 0.45 ? "255, 156, 66" : "255, 214, 112"
      });
    }

    // Subtle rising steam wisps emitted near industrial winch vents.
    const steam = [];
    for (let i = 0; i < 16; i++) {
      steam.push({
        side: i % 2 === 0 ? "left" : "right",
        age: rand(),
        life: 2.2 + rand() * 1.4,
        driftX: (rand() - 0.5) * 18,
        rBase: 8 + rand() * 10
      });
    }

    return { stars, clouds, whales, embers, steam };
  }

  const assets = buildSceneAssets();

  function drawSkyBackdrop(ctx, t) {
    // Twilight-to-molten-cloud-sea vertical gradient.
    const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    sky.addColorStop(0.0, "#0b172b");
    sky.addColorStop(0.28, "#163554");
    sky.addColorStop(0.56, "#28506b");
    sky.addColorStop(0.76, "#7b4e4e");
    sky.addColorStop(0.91, "#c8713b");
    sky.addColorStop(1.0, "#ef9d4f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Distant thermal sun / amber horizon bloom.
    const sunX = WORLD_WIDTH * 0.5;
    const sunY = WORLD_HEIGHT * 0.84;
    const halo = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 540);
    halo.addColorStop(0, "rgba(255, 224, 152, 0.55)");
    halo.addColorStop(0.32, "rgba(255, 148, 72, 0.28)");
    halo.addColorStop(0.7, "rgba(200, 92, 54, 0.08)");
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Soft upward volumetric sky rays.
    ctx.save();
    for (let i = -3; i <= 3; i++) {
      const sway = Math.sin(t * 0.22 + i * 0.9) * 0.025;
      const angle = -Math.PI * 0.5 + i * 0.16 + sway;
      const spread = 0.055;
      const rayLen = 880;
      const x1 = sunX + Math.cos(angle - spread) * rayLen;
      const y1 = sunY + Math.sin(angle - spread) * rayLen;
      const x2 = sunX + Math.cos(angle + spread) * rayLen;
      const y2 = sunY + Math.sin(angle + spread) * rayLen;

      const grad = ctx.createLinearGradient(sunX, sunY, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
      grad.addColorStop(0, "rgba(255, 210, 140, 0.09)");
      grad.addColorStop(1, "rgba(255, 210, 140, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Twinkling high-altitude stars.
    ctx.save();
    for (const s of assets.stars) {
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      const heightFade = Math.max(0, 1 - s.y / (WORLD_HEIGHT * 0.5));
      ctx.fillStyle = `rgba(235, 245, 255, ${twinkle * heightFade * 0.85})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCloudLayer(ctx, layerIndex, t) {
    const styleByLayer = [
      { top: "rgba(92, 134, 166, 0.34)", bottom: "rgba(238, 174, 118, 0.24)" },
      { top: "rgba(56, 86, 118, 0.56)", bottom: "rgba(240, 152, 92, 0.38)" },
      { top: "rgba(38, 52, 74, 0.78)", bottom: "rgba(255, 160, 82, 0.52)" }
    ];
    const palette = styleByLayer[layerIndex];

    ctx.save();
    for (const cloud of assets.clouds) {
      if (cloud.layer !== layerIndex) continue;

      const wrapSpan = WORLD_WIDTH + 460;
      const cx = (((cloud.x + t * cloud.speed) % wrapSpan) + wrapSpan) % wrapSpan - 230;
      const cy = cloud.y + Math.sin(t * 0.35 + cloud.x * 0.01) * 4;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(cloud.scale, cloud.scale);

      // Warm underlit cloud glow.
      ctx.fillStyle = palette.bottom;
      for (const p of cloud.puffs) {
        ctx.beginPath();
        ctx.ellipse(p.ox, p.oy + 9, p.rx * 0.96, p.ry * 0.84, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cool slate upper cloud body.
      ctx.fillStyle = palette.top;
      for (const p of cloud.puffs) {
        ctx.beginPath();
        ctx.ellipse(p.ox, p.oy, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
    ctx.restore();
  }

  function drawSkyWhale(ctx, whale, t) {
    const wrapSpan = WORLD_WIDTH + 440;
    const rawX = whale.x + t * whale.speed * whale.dir;
    const x = (((rawX % wrapSpan) + wrapSpan) % wrapSpan) - 220;
    const y = whale.y + Math.sin(t * whale.bobFreq + whale.phase) * whale.bobAmp;
    const tailSwing = Math.sin(t * 1.45 + whale.phase) * 9;
    const finSwing = Math.sin(t * 1.1 + whale.phase + 0.8) * 4;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(whale.scale * whale.dir, whale.scale);

    // Subtle mist trail behind the whale.
    ctx.strokeStyle = "rgba(255, 224, 178, 0.14)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-98, tailSwing * 0.45);
    ctx.quadraticCurveTo(-132, tailSwing * 0.2, -162, 6);
    ctx.stroke();

    // Far pectoral fin.
    ctx.fillStyle = whale.color;
    ctx.beginPath();
    ctx.moveTo(22, 18);
    ctx.quadraticCurveTo(4, 38 + finSwing, -22, 42 + finSwing);
    ctx.quadraticCurveTo(-6, 22, 6, 12);
    ctx.closePath();
    ctx.fill();

    // Graceful main body silhouette with animated tail fluke.
    ctx.fillStyle = whale.color;
    ctx.beginPath();
    ctx.moveTo(86, -2);
    ctx.bezierCurveTo(84, -22, 50, -34, 12, -30);
    ctx.bezierCurveTo(-16, -27, -42, -16, -68, -6 + tailSwing * 0.35);
    ctx.lineTo(-96, -2 + tailSwing);
    // Upper fluke lobe.
    ctx.bezierCurveTo(-108, -14 + tailSwing, -122, -24 + tailSwing, -126, -18 + tailSwing);
    ctx.bezierCurveTo(-118, -6 + tailSwing, -110, 0 + tailSwing, -108, 2 + tailSwing);
    // Lower fluke lobe.
    ctx.bezierCurveTo(-116, 12 + tailSwing, -120, 22 + tailSwing, -112, 24 + tailSwing);
    ctx.bezierCurveTo(-102, 18 + tailSwing, -98, 10 + tailSwing, -92, 6 + tailSwing);
    ctx.lineTo(-62, 10 + tailSwing * 0.3);
    ctx.bezierCurveTo(-30, 18, 4, 24, 38, 21);
    ctx.bezierCurveTo(68, 18, 86, 10, 86, -2);
    ctx.closePath();
    ctx.fill();

    // Warm rim-light along belly.
    ctx.strokeStyle = whale.rimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(78, 8);
    ctx.bezierCurveTo(42, 23, -12, 20, -64, 9 + tailSwing * 0.3);
    ctx.stroke();

    // Subtle dorsal crest fin.
    ctx.fillStyle = whale.color;
    ctx.beginPath();
    ctx.moveTo(-2, -28);
    ctx.quadraticCurveTo(-14, -40, -24, -26);
    ctx.closePath();
    ctx.fill();

    // Near pectoral flipper.
    ctx.fillStyle = whale.color;
    ctx.beginPath();
    ctx.moveTo(30, 12);
    ctx.quadraticCurveTo(14, 44 - finSwing * 0.7, -14, 50 - finSwing * 0.7);
    ctx.quadraticCurveTo(2, 26, 12, 10);
    ctx.closePath();
    ctx.fill();

    // Glowing thermal/bioluminescent flank vents (iconic Harpoon Thermopile detail).
    const ventOffsets = [
      [48, 2, 2.6],
      [34, 6, 2.1],
      [20, 5, 1.9],
      [6, 4, 1.6],
      [-12, 2, 1.5]
    ];
    for (let i = 0; i < ventOffsets.length; i++) {
      const [vx, vy, vr] = ventOffsets[i];
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.2 + whale.phase + i * 0.9);
      ctx.fillStyle = whale.glowColor;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(vx, vy, vr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function drawGear(ctx, x, y, outerR, teeth, angle, fillColor, rimColor) {
    const innerR = outerR * 0.8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.22) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.48) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.72) / teeth) * Math.PI * 2;

      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);

      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = rimColor;
    ctx.stroke();

    // Inner hub cutout ring.
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = "#14202e";
    ctx.fill();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Spokes.
    ctx.strokeStyle = fillColor;
    ctx.lineWidth = Math.max(2, outerR * 0.12);
    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * outerR * 0.14, Math.sin(sa) * outerR * 0.14);
      ctx.lineTo(Math.cos(sa) * outerR * 0.48, Math.sin(sa) * outerR * 0.48);
      ctx.stroke();
    }

    // Center axle bolt.
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = "#e6b877";
    ctx.fill();

    ctx.restore();
  }

  function drawHangingLantern(ctx, x, y, chainLen, t, phase) {
    const sway = Math.sin(t * 1.6 + phase) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    // Iron hanging chain.
    ctx.strokeStyle = "#222b38";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, chainLen);
    ctx.stroke();

    // Warm radial lantern light.
    const flicker = 0.85 + 0.15 * Math.sin(t * 7.5 + phase * 3);
    const glow = ctx.createRadialGradient(0, chainLen + 10, 2, 0, chainLen + 10, 48 * flicker);
    glow.addColorStop(0, "rgba(255, 224, 140, 0.72)");
    glow.addColorStop(0.45, "rgba(255, 138, 54, 0.25)");
    glow.addColorStop(1, "rgba(255, 120, 40, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, chainLen + 10, 48 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Lantern cage & core.
    ctx.fillStyle = "#1c2430";
    roundedRect(ctx, -6, chainLen + 2, 12, 16, 3);
    ctx.fill();
    ctx.fillStyle = "#ffd984";
    roundedRect(ctx, -3.5, chainLen + 5, 7, 10, 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCatenaryCable(ctx, x1, y1, x2, y2, sag, width, color) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 + sag;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawSteamWisps(ctx, anchorX, anchorY, side, t) {
    ctx.save();
    for (const s of assets.steam) {
      if (s.side !== side) continue;
      const p = ((t / s.life) + s.age) % 1;
      const sx = anchorX + s.driftX * p + Math.sin(t * 1.4 + s.age * 10) * 6 * p;
      const sy = anchorY - p * 84;
      const r = s.rBase + p * 22;
      const alpha = (1 - p) * 0.16;

      ctx.fillStyle = `rgba(235, 224, 212, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWinchAssembly(ctx, x, y, facing, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    // Exhaust steam stack behind housing.
    ctx.fillStyle = "#263242";
    ctx.fillRect(-52, -108, 16, 48);
    ctx.fillStyle = "#9c6d42";
    ctx.fillRect(-56, -112, 24, 7);

    // Back interlocking brass gears (rotating opposite directions).
    drawGear(ctx, -20, -68, 34, 12, t * 0.55, "#8f6234", "#d9a662");
    drawGear(ctx, 26, -98, 22, 9, -t * 0.74, "#6f4f2d", "#c7914d");

    // Heavy cast-iron winch A-frame.
    ctx.fillStyle = "#172332";
    ctx.strokeStyle = "#41546b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    ctx.lineTo(-42, -88);
    ctx.lineTo(14, -88);
    ctx.lineTo(48, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wound steel cable drum.
    roundedRect(ctx, -18, -68, 56, 36, 6);
    ctx.fillStyle = "#2c394b";
    ctx.fill();
    ctx.strokeStyle = "#7c8ea3";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = "rgba(195, 210, 225, 0.42)";
    ctx.lineWidth = 1.4;
    for (let i = -12; i <= 32; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, -66);
      ctx.lineTo(i - 2, -34);
      ctx.stroke();
    }

    // Small foreground brass flywheel.
    drawGear(ctx, 36, -34, 17, 8, t * 1.1, "#9b6d3c", "#f0be74");

    // Riveted brass pressure gauge (thermopile nod).
    ctx.fillStyle = "#c89251";
    ctx.beginPath();
    ctx.arc(-28, -32, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#182430";
    ctx.beginPath();
    ctx.arc(-28, -32, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing needle oscillating softly.
    const needleAngle = -Math.PI * 0.72 + Math.sin(t * 2.4) * 0.35 + 0.5;
    ctx.strokeStyle = "#ff8c42";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, -32);
    ctx.lineTo(-28 + Math.cos(needleAngle) * 10, -32 + Math.sin(needleAngle) * 10);
    ctx.stroke();

    // Mounted harpoon winch arm angled into the sky.
    ctx.save();
    ctx.translate(18, -76);
    ctx.rotate(-0.46 + Math.sin(t * 0.8) * 0.025);
    ctx.fillStyle = "#2b3b4e";
    roundedRect(ctx, -6, -7, 74, 14, 4);
    ctx.fill();
    ctx.strokeStyle = "#c7914d";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Harpoon spearhead silhouette at tip.
    ctx.fillStyle = "#f2b86d";
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(62, -10);
    ctx.lineTo(66, 0);
    ctx.lineTo(62, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawSuspendedDocks(ctx, t) {
    const leftBob = Math.sin(t * 0.9) * 3.5;
    const rightBob = Math.sin(t * 0.9 + 1.8) * 3.5;

    // Suspension chains anchoring docks to upper sky structure.
    ctx.save();
    ctx.strokeStyle = "rgba(24, 34, 48, 0.82)";
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 4]);
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(74, 514 + leftBob);
    ctx.moveTo(190, 0);
    ctx.lineTo(240, 514 + leftBob);
    ctx.moveTo(WORLD_WIDTH - 42, 0);
    ctx.lineTo(WORLD_WIDTH - 74, 526 + rightBob);
    ctx.moveTo(WORLD_WIDTH - 200, 0);
    ctx.lineTo(WORLD_WIDTH - 246, 526 + rightBob);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Connecting sky-harbor mooring cables with gentle catenary sag.
    drawCatenaryCable(ctx, 270, 444 + leftBob, 510, 26 + leftBob * 0.2, 62, 2.2, "rgba(20, 30, 42, 0.55)");
    drawCatenaryCable(ctx, WORLD_WIDTH - 270, 456 + rightBob, WORLD_WIDTH - 510, 28, 70, 2.2, "rgba(20, 30, 42, 0.55)");
    drawCatenaryCable(ctx, 290, 540 + leftBob, WORLD_WIDTH - 290, 552 + rightBob, 78, 2.6, "rgba(18, 26, 38, 0.42)");

    // ---- LEFT SUSPENDED DOCK ----
    ctx.save();
    ctx.translate(0, leftBob);

    // Underside timber truss & cross braces.
    ctx.fillStyle = "#162130";
    ctx.fillRect(-10, 514, 302, 22);
    ctx.fillStyle = "#222026";
    ctx.beginPath();
    ctx.moveTo(-10, 536);
    ctx.lineTo(272, 536);
    ctx.lineTo(222, 626);
    ctx.lineTo(-10, 626);
    ctx.closePath();
    ctx.fill();

    // Cross-beam iron bracing.
    ctx.strokeStyle = "#3a4557";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10, 536);
    ctx.lineTo(118, 622);
    ctx.moveTo(118, 536);
    ctx.lineTo(10, 622);
    ctx.moveTo(128, 536);
    ctx.lineTo(222, 622);
    ctx.moveTo(222, 536);
    ctx.lineTo(128, 622);
    ctx.stroke();

    // Timber deck planks & brass edge trim.
    ctx.fillStyle = "#5b3b29";
    ctx.fillRect(-10, 502, 314, 14);
    ctx.fillStyle = "#c99352";
    ctx.fillRect(-10, 500, 314, 4);

    // Mooring bollard & side railing.
    ctx.fillStyle = "#233042";
    ctx.fillRect(262, 478, 16, 24);
    ctx.fillRect(256, 474, 28, 6);

    // Steam & winch machinery seated on left dock.
    drawSteamWisps(ctx, 114, 392, "left", t);
    drawWinchAssembly(ctx, 158, 502, 1, t);

    // Hanging lanterns underneath the dock.
    drawHangingLantern(ctx, 112, 536, 34, t, 0.2);
    drawHangingLantern(ctx, 250, 536, 46, t, 1.4);
    ctx.restore();

    // ---- RIGHT SUSPENDED DOCK ----
    ctx.save();
    ctx.translate(0, rightBob);

    ctx.fillStyle = "#162130";
    ctx.fillRect(WORLD_WIDTH - 292, 526, 304, 22);
    ctx.fillStyle = "#222026";
    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH + 10, 548);
    ctx.lineTo(WORLD_WIDTH - 272, 548);
    ctx.lineTo(WORLD_WIDTH - 222, 638);
    ctx.lineTo(WORLD_WIDTH + 10, 638);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#3a4557";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH - 10, 548);
    ctx.lineTo(WORLD_WIDTH - 118, 634);
    ctx.moveTo(WORLD_WIDTH - 118, 548);
    ctx.lineTo(WORLD_WIDTH - 10, 634);
    ctx.moveTo(WORLD_WIDTH - 128, 548);
    ctx.lineTo(WORLD_WIDTH - 222, 634);
    ctx.moveTo(WORLD_WIDTH - 222, 548);
    ctx.lineTo(WORLD_WIDTH - 128, 634);
    ctx.stroke();

    ctx.fillStyle = "#5b3b29";
    ctx.fillRect(WORLD_WIDTH - 304, 514, 314, 14);
    ctx.fillStyle = "#c99352";
    ctx.fillRect(WORLD_WIDTH - 304, 512, 314, 4);

    ctx.fillStyle = "#233042";
    ctx.fillRect(WORLD_WIDTH - 278, 490, 16, 24);
    ctx.fillRect(WORLD_WIDTH - 284, 486, 28, 6);

    drawSteamWisps(ctx, WORLD_WIDTH - 114, 404, "right", t);
    drawWinchAssembly(ctx, WORLD_WIDTH - 158, 514, -1, t * 0.92 + 1.1);

    drawHangingLantern(ctx, WORLD_WIDTH - 114, 548, 38, t, 2.2);
    drawHangingLantern(ctx, WORLD_WIDTH - 248, 548, 50, t, 3.6);
    ctx.restore();
  }

  function drawGlowingEmbers(ctx, t) {
    ctx.save();
    for (const e of assets.embers) {
      const y = (((e.y - t * e.speedY) % (WORLD_HEIGHT + 40)) + (WORLD_HEIGHT + 40)) % (WORLD_HEIGHT + 40) - 20;
      const x = e.x + Math.sin(t * e.driftFreq + e.phase) * e.driftAmp;
      const flicker = 0.55 + 0.45 * Math.sin(t * 5.2 + e.phase * 2.3);
      const heightFade = Math.min(1, Math.max(0.2, y / (WORLD_HEIGHT * 0.7)));

      // Soft outer ember glow.
      const glow = ctx.createRadialGradient(x, y, 0.5, x, y, e.r * 5.2);
      glow.addColorStop(0, `rgba(${e.hue}, ${0.75 * flicker * heightFade})`);
      glow.addColorStop(1, `rgba(${e.hue}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, e.r * 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Hot ember core.
      ctx.fillStyle = `rgba(255, 240, 195, ${0.9 * flicker})`;
      ctx.beginPath();
      ctx.arc(x, y, e.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTitleEmblem(ctx, centerX, topY, t) {
    ctx.save();

    // Small decorative winged harpoon crest above title.
    ctx.translate(centerX, topY);
    ctx.strokeStyle = "#f0be74";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-124, 0);
    ctx.lineTo(-26, 0);
    ctx.moveTo(26, 0);
    ctx.lineTo(124, 0);
    ctx.stroke();

    // Glowing thermopile diamond jewel.
    const pulse = 0.8 + 0.2 * Math.sin(t * 3.1);
    const jewelGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * pulse);
    jewelGlow.addColorStop(0, "rgba(255, 224, 130, 0.9)");
    jewelGlow.addColorStop(1, "rgba(255, 132, 48, 0)");
    ctx.fillStyle = jewelGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffae52";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff1c7";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Subtle harpoon tips flanking the diamond.
    ctx.fillStyle = "#e2c290";
    ctx.beginPath();
    ctx.moveTo(-136, 0);
    ctx.lineTo(-118, -6);
    ctx.lineTo(-122, 0);
    ctx.lineTo(-118, 6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(136, 0);
    ctx.lineTo(118, -6);
    ctx.lineTo(122, 0);
    ctx.lineTo(118, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Main title text with rich iron-shadow + warm brass gradient.
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = '800 58px "Segoe UI", system-ui, sans-serif';

    // Deep drop shadow.
    ctx.fillStyle = "rgba(8, 12, 22, 0.85)";
    ctx.fillText("HARPOON", centerX, topY + 26);
    ctx.fillText("THERMOPILE", centerX, topY + 86);

    // Warm gilded metal gradient fill.
    const titleGrad = ctx.createLinearGradient(0, topY + 24, 0, topY + 146);
    titleGrad.addColorStop(0.0, "#fff2cf");
    titleGrad.addColorStop(0.42, "#f3be72");
    titleGrad.addColorStop(0.78, "#e6853c");
    titleGrad.addColorStop(1.0, "#ffcf82");

    ctx.fillStyle = titleGrad;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(38, 20, 12, 0.85)";
    ctx.strokeText("HARPOON", centerX, topY + 22);
    ctx.fillText("HARPOON", centerX, topY + 22);
    ctx.strokeText("THERMOPILE", centerX, topY + 82);
    ctx.fillText("THERMOPILE", centerX, topY + 82);

    // Tagline pill.
    ctx.fillStyle = "rgba(235, 220, 194, 0.9)";
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("SKY-WORLD HARPOON & THERMAL EXPEDITION", centerX, topY + 150);

    ctx.restore();
  }

  function drawSkyButton(ctx, btn, isHovered, isFocused) {
    const active = isHovered || isFocused;
    ctx.save();

    // Grounded shadow.
    roundedRect(ctx, btn.x + 2, btn.y + 4, btn.w, btn.h, 10);
    ctx.fillStyle = "rgba(5, 10, 18, 0.58)";
    ctx.fill();

    // Iron plate background.
    roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    const bg = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    if (btn.primary) {
      if (active) {
        bg.addColorStop(0, "rgba(255, 166, 74, 0.96)");
        bg.addColorStop(1, "rgba(212, 96, 36, 0.96)");
      } else {
        bg.addColorStop(0, "rgba(224, 126, 48, 0.92)");
        bg.addColorStop(1, "rgba(154, 68, 28, 0.92)");
      }
    } else if (btn.danger && active) {
      bg.addColorStop(0, "rgba(176, 56, 68, 0.92)");
      bg.addColorStop(1, "rgba(116, 30, 42, 0.92)");
    } else {
      bg.addColorStop(0, active ? "rgba(38, 66, 92, 0.94)" : "rgba(16, 30, 46, 0.88)");
      bg.addColorStop(1, active ? "rgba(22, 42, 64, 0.94)" : "rgba(10, 20, 32, 0.88)");
    }
    ctx.fillStyle = bg;
    ctx.fill();

    // Brass rim highlight.
    ctx.lineWidth = active ? 2.4 : 1.5;
    ctx.strokeStyle = active
      ? "#ffe19e"
      : btn.primary
      ? "#f6bc6e"
      : "rgba(201, 152, 90, 0.58)";
    ctx.stroke();

    // Tiny corner brass rivets.
    ctx.fillStyle = active ? "#fff2c6" : "rgba(209, 162, 102, 0.65)";
    const inset = 9;
    const rivets = [
      [btn.x + inset, btn.y + inset],
      [btn.x + btn.w - inset, btn.y + inset],
      [btn.x + inset, btn.y + btn.h - inset],
      [btn.x + btn.w - inset, btn.y + btn.h - inset]
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Focus/hover diamond indicators.
    if (active) {
      ctx.fillStyle = "#ffe5a8";
      ctx.beginPath();
      ctx.moveTo(btn.x + 20, btn.y + btn.h * 0.5);
      ctx.lineTo(btn.x + 27, btn.y + btn.h * 0.5 - 5);
      ctx.lineTo(btn.x + 34, btn.y + btn.h * 0.5);
      ctx.lineTo(btn.x + 27, btn.y + btn.h * 0.5 + 5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(btn.x + btn.w - 20, btn.y + btn.h * 0.5);
      ctx.lineTo(btn.x + btn.w - 27, btn.y + btn.h * 0.5 - 5);
      ctx.lineTo(btn.x + btn.w - 34, btn.y + btn.h * 0.5);
      ctx.lineTo(btn.x + btn.w - 27, btn.y + btn.h * 0.5 + 5);
      ctx.closePath();
      ctx.fill();
    }

    // Button label.
    ctx.fillStyle = btn.primary && !active ? "#fff7e2" : "#ffffff";
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * (btn.sublabel ? 0.39 : 0.51));

    if (btn.sublabel) {
      ctx.fillStyle = active ? "#ffeec9" : "rgba(218, 228, 238, 0.78)";
      ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(btn.sublabel, btn.x + btn.w * 0.5, btn.y + btn.h * 0.72);
    }

    ctx.restore();
  }

  function drawPanelFrame(ctx, x, y, w, h, title, subtitle) {
    ctx.save();
    ctx.fillStyle = "rgba(6, 12, 22, 0.52)";
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Shadow.
    roundedRect(ctx, x + 6, y + 8, w, h, 16);
    ctx.fillStyle = "rgba(3, 6, 12, 0.65)";
    ctx.fill();

    // Panel body.
    roundedRect(ctx, x, y, w, h, 16);
    const panelGrad = ctx.createLinearGradient(x, y, x, y + h);
    panelGrad.addColorStop(0, "rgba(18, 34, 52, 0.96)");
    panelGrad.addColorStop(1, "rgba(10, 19, 32, 0.96)");
    ctx.fillStyle = panelGrad;
    ctx.fill();

    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "rgba(222, 168, 92, 0.78)";
    ctx.stroke();

    // Inner brass trim border.
    roundedRect(ctx, x + 8, y + 8, w - 16, h - 16, 12);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 222, 164, 0.24)";
    ctx.stroke();

    // Header text.
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#f7cb82";
    ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(title, x + w * 0.5, y + 26);

    if (subtitle) {
      ctx.fillStyle = "rgba(198, 214, 228, 0.85)";
      ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(subtitle, x + w * 0.5, y + 66);
    }

    ctx.restore();
  }

  function drawLevelPreviewThumb(ctx, level, x, y, w, h) {
    ctx.save();
    roundedRect(ctx, x, y, w, h, 8);
    ctx.clip();

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, level.theme.bgTop);
    grad.addColorStop(1, level.theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    const sx = w / CONFIG.WORLD_WIDTH;
    const sy = h / CONFIG.WORLD_HEIGHT;

    // Obstacles preview.
    ctx.fillStyle = level.theme.obstacleFill;
    ctx.strokeStyle = level.theme.obstacleEdge;
    ctx.lineWidth = 1;
    for (const obs of level.obstacles) {
      ctx.fillRect(x + obs.x * sx, y + obs.y * sy, obs.w * sx, obs.h * sy);
      ctx.strokeRect(x + obs.x * sx, y + obs.y * sy, obs.w * sx, obs.h * sy);
    }

    // Thermal nodes preview.
    for (const node of level.thermalNodes) {
      ctx.fillStyle = level.theme.ventCore;
      ctx.beginPath();
      ctx.arc(x + node.x * sx, y + node.y * sy, Math.max(3, node.r * sx * 1.15), 0, Math.PI * 2);
      ctx.fill();
    }

    // Player spawn marker.
    ctx.fillStyle = "#56cfe1";
    ctx.beginPath();
    ctx.arc(x + level.spawn.x * sx, y + level.spawn.y * sy, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    roundedRect(ctx, x, y, w, h, 8);
    ctx.strokeStyle = "rgba(255, 224, 168, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function renderMainScreen(ctx, state) {
    const centerX = WORLD_WIDTH * 0.5;
    drawTitleEmblem(ctx, centerX, 66, state.elapsedTime);

    const btnW = 310;
    const btnH = 58;
    const gap = 16;
    const startY = 266;
    const activeLvl = HT.getLevel(state.currentLevelIndex);

    const defs = [
      {
        id: "play-game",
        label: "PLAY GAME",
        sublabel: `Launch ${activeLvl.code} · ${activeLvl.name}`,
        primary: true
      },
      {
        id: "open-levels",
        label: "LEVEL SELECTION",
        sublabel: `${HT.getLevelCount()} Playable Sectors Available`,
        primary: false
      },
      {
        id: "open-instructions",
        label: "INSTRUCTIONS",
        sublabel: "Controls, Rig Systems & Objectives",
        primary: false
      },
      {
        id: "open-exit",
        label: "EXIT",
        sublabel: null,
        primary: false,
        danger: true
      }
    ];

    defs.forEach((def, idx) => {
      const btn = {
        ...def,
        x: centerX - btnW * 0.5,
        y: startY + idx * (btnH + gap),
        w: btnW,
        h: btnH
      };
      state.uiButtons.push(btn);
      drawSkyButton(
        ctx,
        btn,
        state.hoveredButtonId === btn.id,
        state.menu.focusedButtonId === btn.id
      );
    });

    // Bottom center status strip.
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "rgba(255, 232, 194, 0.82)";
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `PHASE ${CONFIG.PHASE} · v${CONFIG.VERSION}   |   Use ↑/↓ & Enter, or Click   |   [1/2] Quick Level Switch`,
      centerX,
      WORLD_HEIGHT - 22
    );
    ctx.restore();
  }

  function renderLevelSelectScreen(ctx, state) {
    const panelW = 790;
    const panelH = 490;
    const panelX = (WORLD_WIDTH - panelW) * 0.5;
    const panelY = (WORLD_HEIGHT - panelH) * 0.5;

    drawPanelFrame(
      ctx,
      panelX,
      panelY,
      panelW,
      panelH,
      "LEVEL SELECTION",
      "Choose your deployment sector across the thermal sky-basin"
    );

    const cardW = 340;
    const cardH = 266;
    const gap = 36;
    const cardsStartX = (WORLD_WIDTH - (cardW * 2 + gap)) * 0.5;
    const cardY = panelY + 108;

    for (let i = 0; i < HT.getLevelCount(); i++) {
      const lvl = HT.getLevel(i);
      const selected = state.currentLevelIndex === i;
      const btnId = `select-level-${i}`;
      const hovered = state.hoveredButtonId === btnId;
      const focused = state.menu.focusedButtonId === btnId;
      const x = cardsStartX + i * (cardW + gap);

      const cardBtn = { id: btnId, x, y: cardY, w: cardW, h: cardH };
      state.uiButtons.push(cardBtn);

      ctx.save();
      roundedRect(ctx, x, cardY, cardW, cardH, 12);
      ctx.fillStyle = selected
        ? "rgba(42, 64, 88, 0.96)"
        : hovered || focused
        ? "rgba(28, 48, 70, 0.92)"
        : "rgba(15, 28, 44, 0.9)";
      ctx.fill();
      ctx.lineWidth = selected ? 3 : hovered || focused ? 2.2 : 1.4;
      ctx.strokeStyle = selected
        ? "#ffb35c"
        : hovered || focused
        ? "#56cfe1"
        : "rgba(190, 165, 130, 0.35)";
      ctx.stroke();

      // Thumbnail preview.
      drawLevelPreviewThumb(ctx, lvl, x + 16, cardY + 16, cardW - 32, 132);

      // Selected tag.
      if (selected) {
        roundedRect(ctx, x + cardW - 108, cardY + 24, 84, 24, 6);
        ctx.fillStyle = "rgba(255, 148, 62, 0.94)";
        ctx.fill();
        ctx.fillStyle = "#181008";
        ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SELECTED", x + cardW - 66, cardY + 36);
      }

      // Metadata text.
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#ffd182";
      ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${lvl.code}: ${lvl.name}`, x + 18, cardY + 162);

      ctx.fillStyle = "rgba(214, 228, 240, 0.85)";
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(lvl.subtitle, x + 18, cardY + 190);

      ctx.fillStyle = "rgba(130, 214, 232, 0.9)";
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `Difficulty: ${lvl.difficulty}   ·   Obstacles: ${lvl.obstacles.length}   ·   Vents: ${lvl.thermalNodes.length}`,
        x + 18,
        cardY + 220
      );
      ctx.restore();
    }

    const backBtn = {
      id: "back-to-menu",
      x: panelX + 52,
      y: panelY + panelH - 80,
      w: 220,
      h: 52,
      label: "BACK  (ESC)",
      primary: false
    };
    const launchBtn = {
      id: "launch-selected",
      x: panelX + panelW - 292,
      y: panelY + panelH - 80,
      w: 240,
      h: 52,
      label: `LAUNCH ${HT.getLevel(state.currentLevelIndex).code}`,
      primary: true
    };
    state.uiButtons.push(backBtn, launchBtn);
    drawSkyButton(ctx, backBtn, state.hoveredButtonId === backBtn.id, state.menu.focusedButtonId === backBtn.id);
    drawSkyButton(ctx, launchBtn, state.hoveredButtonId === launchBtn.id, state.menu.focusedButtonId === launchBtn.id);
  }

  function renderInstructionsScreen(ctx, state) {
    const panelW = 760;
    const panelH = 480;
    const panelX = (WORLD_WIDTH - panelW) * 0.5;
    const panelY = (WORLD_HEIGHT - panelH) * 0.5;

    drawPanelFrame(
      ctx,
      panelX,
      panelY,
      panelW,
      panelH,
      "INSTRUCTIONS",
      "Operate the sky-harbor rig and prepare for thermal harpoon deployment"
    );

    const colLeftX = panelX + 54;
    const colRightX = panelX + panelW * 0.5 + 16;
    const topContentY = panelY + 114;

    ctx.save();
    // Column headers.
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#ffbe68";
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("RIG & NAVIGATION", colLeftX, topContentY);
    ctx.fillText("SYSTEM HOTKEYS", colRightX, topContentY);

    const leftRows = [
      ["WASD / Arrows", "Move the rig across the sector"],
      ["Mouse Move", "Aim turret & ray-cast sightline"],
      ["Left Click", "Trigger aim ping / click buttons"],
      ["Playfield Bounds", "Solid collision & push-out active"]
    ];

    const rightRows = [
      ["1 / 2", "Switch between LVL-01 and LVL-02"],
      ["P / Esc", "Pause game or close menu panels"],
      ["R", "Reset the active level layout"],
      ["H / F3 / `", "Toggle debug & collision overlay"],
      ["M", "Toggle audio mute flag"]
    ];

    function drawRows(rows, x, yStart) {
      rows.forEach(([key, desc], idx) => {
        const y = yStart + idx * 40;
        roundedRect(ctx, x, y, 118, 28, 6);
        ctx.fillStyle = "rgba(38, 60, 84, 0.85)";
        ctx.fill();
        ctx.strokeStyle = "rgba(222, 168, 92, 0.45)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#ffe5ad";
        ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(key, x + 59, y + 14);

        ctx.fillStyle = "rgba(222, 234, 244, 0.92)";
        ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "left";
        ctx.fillText(desc, x + 130, y + 14);
      });
    }

    drawRows(leftRows, colLeftX, topContentY + 34);
    drawRows(rightRows, colRightX, topContentY + 34);

    // Objective note banner.
    roundedRect(ctx, colLeftX, panelY + 332, panelW - 108, 56, 10);
    ctx.fillStyle = "rgba(255, 148, 62, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 178, 92, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#ffe1a6";
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Harpoon tethering, thermal harvesting, sky-world hazards, and scoring expand in upcoming phases.",
      panelX + panelW * 0.5,
      panelY + 360
    );
    ctx.restore();

    const backBtn = {
      id: "back-to-menu",
      x: (WORLD_WIDTH - 240) * 0.5,
      y: panelY + panelH - 76,
      w: 240,
      h: 50,
      label: "BACK TO MENU  (ESC)",
      primary: true
    };
    state.uiButtons.push(backBtn);
    drawSkyButton(ctx, backBtn, state.hoveredButtonId === backBtn.id, state.menu.focusedButtonId === backBtn.id);
  }

  function renderExitScreen(ctx, state) {
    const panelW = 520;
    const panelH = 290;
    const panelX = (WORLD_WIDTH - panelW) * 0.5;
    const panelY = (WORLD_HEIGHT - panelH) * 0.5;

    if (state.menu.exitConfirmed) {
      drawPanelFrame(
        ctx,
        panelX,
        panelY,
        panelW,
        panelH,
        "MOORING SECURED",
        "Your sky-rig has docked safely. You may close this browser tab."
      );

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255, 214, 138, 0.85)";
      ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        "(Browsers prevent scripts from closing tabs opened manually.)",
        panelX + panelW * 0.5,
        panelY + 132
      );
      ctx.restore();

      const backBtn = {
        id: "back-to-menu",
        x: (WORLD_WIDTH - 250) * 0.5,
        y: panelY + panelH - 86,
        w: 250,
        h: 52,
        label: "RETURN TO MENU",
        primary: true
      };
      state.uiButtons.push(backBtn);
      drawSkyButton(ctx, backBtn, state.hoveredButtonId === backBtn.id, state.menu.focusedButtonId === backBtn.id);
      return;
    }

    drawPanelFrame(
      ctx,
      panelX,
      panelY,
      panelW,
      panelH,
      "EXIT GAME?",
      "Secure the winch cables and leave the sky-harbor?"
    );

    const cancelBtn = {
      id: "back-to-menu",
      x: panelX + 46,
      y: panelY + panelH - 96,
      w: 204,
      h: 54,
      label: "CANCEL  (ESC)",
      primary: false
    };
    const confirmBtn = {
      id: "confirm-exit",
      x: panelX + panelW - 250,
      y: panelY + panelH - 96,
      w: 204,
      h: 54,
      label: "EXIT HARBOR",
      primary: true,
      danger: true
    };
    state.uiButtons.push(cancelBtn, confirmBtn);
    drawSkyButton(ctx, cancelBtn, state.hoveredButtonId === cancelBtn.id, state.menu.focusedButtonId === cancelBtn.id);
    drawSkyButton(ctx, confirmBtn, state.hoveredButtonId === confirmBtn.id, state.menu.focusedButtonId === confirmBtn.id);
  }

  HT.Menu = {
    getNavigableButtonIds(screen, exitConfirmed) {
      if (screen === MENU_SCREENS.LEVEL_SELECT) {
        return ["select-level-0", "select-level-1", "launch-selected", "back-to-menu"];
      }
      if (screen === MENU_SCREENS.INSTRUCTIONS) {
        return ["back-to-menu"];
      }
      if (screen === MENU_SCREENS.EXIT) {
        return exitConfirmed ? ["back-to-menu"] : ["back-to-menu", "confirm-exit"];
      }
      return ["play-game", "open-levels", "open-instructions", "open-exit"];
    },

    render(ctx, state) {
      const t = state.elapsedTime;
      state.uiButtons = [];

      // 1. Layered fantasy sky-world scene.
      drawSkyBackdrop(ctx, t);
      drawCloudLayer(ctx, 0, t);
      drawSkyWhale(ctx, assets.whales[1], t);
      drawCloudLayer(ctx, 1, t);
      drawSkyWhale(ctx, assets.whales[0], t);
      drawSkyWhale(ctx, assets.whales[2], t);
      drawSuspendedDocks(ctx, t);
      drawCloudLayer(ctx, 2, t);
      drawGlowingEmbers(ctx, t);

      // Soft edge vignette keeps the center emblem and buttons super crisp.
      const vig = ctx.createRadialGradient(
        WORLD_WIDTH * 0.5,
        WORLD_HEIGHT * 0.44,
        180,
        WORLD_WIDTH * 0.5,
        WORLD_HEIGHT * 0.5,
        WORLD_WIDTH * 0.68
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(6, 12, 22, 0.48)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // 2. Active menu screen overlay.
      const screen = state.menu.screen;
      if (screen === MENU_SCREENS.LEVEL_SELECT) {
        renderLevelSelectScreen(ctx, state);
      } else if (screen === MENU_SCREENS.INSTRUCTIONS) {
        renderInstructionsScreen(ctx, state);
      } else if (screen === MENU_SCREENS.EXIT) {
        renderExitScreen(ctx, state);
      } else {
        renderMainScreen(ctx, state);
      }
    }
  };
})(window);
