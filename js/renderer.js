(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});
  const { CONFIG, GAME_MODES, Collision } = HT;
  const { WORLD_WIDTH, WORLD_HEIGHT, HUD_TOP_HEIGHT, COLORS } = CONFIG;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Layered 2D Canvas renderer with DPR scaling and clean viewport mapping.
   */
  HT.createRenderer = function (canvas) {
    const ctx = canvas.getContext("2d");

    function resize() {
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      const targetW = Math.round(WORLD_WIDTH * dpr);
      const targetH = Math.round(WORLD_HEIGHT * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawBackground(state) {
      const { theme, bounds } = state.level;

      // Full-canvas deep ocean / trench gradient.
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(0.55, theme.bgMid);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Soft ambient thermal glow behind the center/right arena.
      const radial = ctx.createRadialGradient(
        WORLD_WIDTH * 0.72,
        WORLD_HEIGHT * 0.56,
        30,
        WORLD_WIDTH * 0.72,
        WORLD_HEIGHT * 0.56,
        520
      );
      radial.addColorStop(0, theme.ambientGlow);
      radial.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Subtle engineering coordinate grid inside the playfield.
      ctx.save();
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      const step = 48;
      ctx.beginPath();
      for (let x = bounds.x; x <= bounds.x + bounds.w; x += step) {
        ctx.moveTo(x, bounds.y);
        ctx.lineTo(x, bounds.y + bounds.h);
      }
      for (let y = bounds.y; y <= bounds.y + bounds.h; y += step) {
        ctx.moveTo(bounds.x, y);
        ctx.lineTo(bounds.x + bounds.w, y);
      }
      ctx.stroke();

      // Ambient drifting bubbles / embers.
      ctx.fillStyle = theme.bubbleColor;
      for (const b of state.ambientBubbles) {
        const driftX = Math.sin(state.elapsedTime * 1.1 + b.driftPhase) * b.driftAmp;
        ctx.beginPath();
        ctx.arc(b.x + driftX, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawPlayfieldBounds(state) {
      const { bounds, theme } = state.level;
      ctx.save();
      drawRoundedRect(ctx, bounds.x, bounds.y, bounds.w, bounds.h, 12);
      ctx.strokeStyle = hexToRgba(theme.obstacleEdge, 0.38);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Corner bracket ticks for submarine viewport framing.
      const len = 20;
      ctx.strokeStyle = hexToRgba(theme.obstacleEdge, 0.85);
      ctx.lineWidth = 3;
      const corners = [
        [bounds.x, bounds.y, 1, 1],
        [bounds.x + bounds.w, bounds.y, -1, 1],
        [bounds.x, bounds.y + bounds.h, 1, -1],
        [bounds.x + bounds.w, bounds.y + bounds.h, -1, -1]
      ];
      for (const [cx, cy, sx, sy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx + sx * len, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + sy * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawObstacles(state) {
      const { theme } = state.level;
      for (const obs of state.obstacles) {
        const isHovered = state.hoveredObstacleId === obs.id;
        const flash = obs.hitFlash > 0;

        ctx.save();
        // Grounded drop shadow.
        ctx.fillStyle = theme.obstacleShadow;
        drawRoundedRect(ctx, obs.x + 5, obs.y + 7, obs.w, obs.h, 10);
        ctx.fill();

        // Main rock/basalt mass.
        drawRoundedRect(ctx, obs.x, obs.y, obs.w, obs.h, 10);
        ctx.fillStyle = flash ? hexToRgba(COLORS.danger, 0.45) : theme.obstacleFill;
        ctx.fill();

        // Top bevel highlight.
        const bevelGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
        bevelGrad.addColorStop(0, "rgba(255, 255, 255, 0.14)");
        bevelGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.02)");
        bevelGrad.addColorStop(1, "rgba(0, 0, 0, 0.25)");
        ctx.fillStyle = bevelGrad;
        ctx.fill();

        // Crisp rim stroke.
        ctx.lineWidth = flash || isHovered ? 2.5 : 1.75;
        ctx.strokeStyle = flash
          ? COLORS.danger
          : isHovered
          ? COLORS.debugHover
          : hexToRgba(theme.obstacleEdge, 0.72);
        ctx.stroke();

        // Subtle label stamp for readability in Phase 1 layout view.
        if (state.flags.showDebug) {
          ctx.fillStyle = "rgba(230, 242, 248, 0.65)";
          ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(obs.kind.toUpperCase(), obs.x + obs.w * 0.5, obs.y + obs.h * 0.5);
        }
        ctx.restore();
      }
    }

    function drawThermalNodes(state) {
      const { theme } = state.level;
      for (const node of state.thermalNodes) {
        const pulse = 0.5 + 0.5 * Math.sin(state.elapsedTime * 3.1 + node.pulseOffset);
        const haloRadius = node.r + 12 + pulse * 14;
        const isHovered = state.hoveredNodeId === node.id;

        ctx.save();
        // Outer thermal halo.
        const halo = ctx.createRadialGradient(
          node.x,
          node.y,
          node.r * 0.2,
          node.x,
          node.y,
          haloRadius
        );
        halo.addColorStop(0, theme.ventHalo);
        halo.addColorStop(1, "rgba(255, 120, 40, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(node.x, node.y, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Outer metallic ring.
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fillStyle = "#162433";
        ctx.fill();
        ctx.lineWidth = isHovered ? 3.5 : 2.5;
        ctx.strokeStyle = isHovered ? COLORS.debugHover : theme.ventCore;
        ctx.stroke();

        // Inner glowing geothermal core.
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r * (0.45 + pulse * 0.12), 0, Math.PI * 2);
        ctx.fillStyle = theme.ventCore;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = "#fff3c4";
        ctx.fill();

        // Node label.
        ctx.fillStyle = "rgba(255, 243, 214, 0.88)";
        ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(node.label, node.x, node.y + node.r + 8);
        ctx.restore();
      }
    }

    function drawAimPreview(state, mouse) {
      if (state.mode !== GAME_MODES.PLAYING || !mouse.inside) return;

      const p = state.player;
      let endX = mouse.x;
      let endY = mouse.y;
      let hitObs = null;
      let bestT = 1;

      // Test line-of-sight using Collision.segmentRect (reused in future harpoon phase).
      for (const obs of state.obstacles) {
        const res = Collision.segmentRect(p.x, p.y, mouse.x, mouse.y, obs);
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          endX = res.x;
          endY = res.y;
          hitObs = obs;
        }
      }

      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hitObs
        ? hexToRgba(COLORS.accentWarm, 0.65)
        : hexToRgba(COLORS.accentCool, 0.42);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (hitObs) {
        ctx.fillStyle = COLORS.accentWarm;
        ctx.beginPath();
        ctx.arc(endX, endY, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawClickPings(state) {
      for (const ping of state.clickPings) {
        const progress = 1 - ping.life / ping.maxLife;
        const radius = 8 + progress * 36;
        const alpha = Math.max(0, 1 - progress);

        ctx.save();
        ctx.strokeStyle = hexToRgba(ping.color, alpha);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ping.x, ping.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawPlayerRig(state) {
      const p = state.player;
      const hitFlash = p.collisionTimer > 0;

      ctx.save();
      ctx.translate(p.x, p.y);

      // Soft underglow.
      ctx.fillStyle = hitFlash
        ? hexToRgba(COLORS.danger, 0.25)
        : hexToRgba(COLORS.accentCool, 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 12, 0, Math.PI * 2);
      ctx.fill();

      // Rotate rig toward mouse aim angle.
      ctx.rotate(p.aimAngle);

      // Harpoon turret barrel placeholder.
      ctx.fillStyle = "#c8dde9";
      drawRoundedRect(ctx, 6, -5, p.r + 13, 10, 4);
      ctx.fill();
      ctx.fillStyle = COLORS.accentWarm;
      ctx.beginPath();
      ctx.moveTo(p.r + 24, 0);
      ctx.lineTo(p.r + 14, -7);
      ctx.lineTo(p.r + 14, 7);
      ctx.closePath();
      ctx.fill();

      // Main chassis hull.
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fillStyle = hitFlash ? "#4f212e" : "#1c3f55";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = hitFlash ? COLORS.danger : COLORS.accentCool;
      ctx.stroke();

      // Inner thermopile core window.
      ctx.beginPath();
      ctx.arc(-2, 0, p.r * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.accentWarm;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-2, 0, p.r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#fff1c1";
      ctx.fill();

      ctx.restore();
    }

    function drawCrosshair(state, mouse) {
      if (state.mode !== GAME_MODES.PLAYING || !mouse.inside) return;

      const { x, y } = mouse;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = mouse.leftDown ? COLORS.accentWarm : COLORS.accentCool;
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.moveTo(-17, 0);
      ctx.lineTo(-6, 0);
      ctx.moveTo(6, 0);
      ctx.lineTo(17, 0);
      ctx.moveTo(0, -17);
      ctx.lineTo(0, -6);
      ctx.moveTo(0, 6);
      ctx.lineTo(0, 17);
      ctx.stroke();

      ctx.fillStyle = COLORS.accentHot;
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawHUD(state) {
      const level = state.level;

      ctx.save();
      // Top translucent HUD bar.
      ctx.fillStyle = COLORS.hudBg;
      ctx.fillRect(0, 0, WORLD_WIDTH, HUD_TOP_HEIGHT);
      ctx.strokeStyle = COLORS.hudBorder;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, HUD_TOP_HEIGHT);
      ctx.lineTo(WORLD_WIDTH, HUD_TOP_HEIGHT);
      ctx.stroke();

      // Title + active level badge.
      ctx.fillStyle = COLORS.accentWarm;
      ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(CONFIG.TITLE, 28, 24);

      ctx.fillStyle = COLORS.textMuted;
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${level.code} · ${level.name.toUpperCase()}  |  ${level.difficulty}`, 28, 46);

      // Metric pills.
      const metrics = [
        { label: "SCORE", value: String(state.score).padStart(4, "0"), color: COLORS.accentHot },
        { label: "HULL", value: `${state.health}%`, color: COLORS.success },
        { label: "HEAT", value: `${state.heat}%`, color: COLORS.accentWarm },
        { label: "MODE", value: state.mode, color: COLORS.accentCool }
      ];

      let cursorX = 520;
      for (const m of metrics) {
        drawRoundedRect(ctx, cursorX, 13, 126, 36, 8);
        ctx.fillStyle = "rgba(18, 36, 54, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(154, 179, 197, 0.2)";
        ctx.stroke();

        ctx.fillStyle = COLORS.textMuted;
        ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(m.label, cursorX + 10, 17);

        ctx.fillStyle = m.color;
        ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(m.value, cursorX + 10, 30);
        cursorX += 138;
      }

      // Quick level/controls hint on far right.
      ctx.fillStyle = COLORS.textMuted;
      ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("[1/2] Levels  [P] Pause  [H] Debug", WORLD_WIDTH - 24, 31);

      ctx.restore();
    }

    function drawDebugOverlay(state, mouse) {
      if (!state.flags.showDebug) return;

      const p = state.player;
      ctx.save();

      // Player collider ring & contact normal vector.
      ctx.strokeStyle = p.colliding ? COLORS.debugCollision : COLORS.debugHitbox;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (p.colliding) {
        ctx.strokeStyle = COLORS.debugCollision;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.collisionNormal.x * 40, p.y + p.collisionNormal.y * 40);
        ctx.stroke();
      }

      // Obstacle AABB wireframes.
      for (const obs of state.obstacles) {
        ctx.strokeStyle =
          obs.hitFlash > 0
            ? COLORS.debugCollision
            : state.hoveredObstacleId === obs.id
            ? COLORS.debugHover
            : hexToRgba(COLORS.debugHitbox, 0.5);
        ctx.lineWidth = 1.25;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      }

      // Thermal node circular hitboxes.
      for (const node of state.thermalNodes) {
        ctx.strokeStyle =
          state.hoveredNodeId === node.id
            ? COLORS.debugHover
            : hexToRgba(COLORS.accentHot, 0.45);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Compact telemetry card at bottom-left inside playfield.
      const panelX = state.level.bounds.x + 12;
      const panelY = state.level.bounds.y + state.level.bounds.h - 114;
      const panelW = 290;
      const panelH = 102;

      drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 8);
      ctx.fillStyle = "rgba(4, 10, 18, 0.82)";
      ctx.fill();
      ctx.strokeStyle = "rgba(77, 255, 181, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = COLORS.debugHitbox;
      ctx.font = '600 11px Consolas, "Courier New", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const lines = [
        `PHASE ${CONFIG.PHASE} · FPS ${Math.round(state.fps)} · FRAME ${state.frameCount}`,
        `PLAYER  (${Math.round(p.x)}, ${Math.round(p.y)})  v=(${Math.round(p.vx)}, ${Math.round(p.vy)})`,
        `MOUSE   (${Math.round(mouse.x)}, ${Math.round(mouse.y)})  L=${mouse.leftDown ? 1 : 0} R=${mouse.rightDown ? 1 : 0}`,
        `COLLIDE ${p.colliding ? p.lastContactId || "BOUNDS" : "none"}  |  HOVER ${state.hoveredObstacleId || state.hoveredNodeId || "none"}`,
        `MOVE: WASD/Arrows · CLICK: Ping · R: Reset`
      ];
      lines.forEach((line, idx) => {
        ctx.fillText(line, panelX + 10, panelY + 10 + idx * 17);
      });

      ctx.restore();
    }

    function drawButton(btn, hovered) {
      ctx.save();
      drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fillStyle = btn.active
        ? "rgba(255, 140, 66, 0.24)"
        : hovered
        ? "rgba(86, 207, 225, 0.2)"
        : "rgba(13, 28, 44, 0.9)";
      ctx.fill();

      ctx.lineWidth = btn.active || hovered ? 2.2 : 1.4;
      ctx.strokeStyle = btn.active
        ? COLORS.accentWarm
        : hovered
        ? COLORS.accentCool
        : "rgba(154, 179, 197, 0.35)";
      ctx.stroke();

      ctx.fillStyle = btn.primary ? COLORS.accentHot : COLORS.textPrimary;
      ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * (btn.sublabel ? 0.38 : 0.5));

      if (btn.sublabel) {
        ctx.fillStyle = COLORS.textMuted;
        ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(btn.sublabel, btn.x + btn.w * 0.5, btn.y + btn.h * 0.7);
      }
      ctx.restore();
    }

    function drawMenuOverlay(state) {
      state.uiButtons = [];
      ctx.save();
      ctx.fillStyle = "rgba(4, 10, 18, 0.62)";
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      const cardW = 680;
      const cardH = 408;
      const cardX = (WORLD_WIDTH - cardW) * 0.5;
      const cardY = (WORLD_HEIGHT - cardH) * 0.5;

      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
      ctx.fillStyle = "rgba(9, 22, 36, 0.94)";
      ctx.fill();
      ctx.strokeStyle = "rgba(86, 207, 225, 0.38)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Header text.
      ctx.fillStyle = COLORS.accentWarm;
      ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(CONFIG.TITLE, WORLD_WIDTH * 0.5, cardY + 38);

      ctx.fillStyle = COLORS.textMuted;
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(CONFIG.SUBTITLE, WORLD_WIDTH * 0.5, cardY + 90);

      // Two playable level selection cards.
      ctx.fillStyle = COLORS.accentCool;
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("SELECT PLAYABLE LEVEL", WORLD_WIDTH * 0.5, cardY + 132);

      const btnW = 280;
      const btnH = 74;
      const gap = 24;
      const startX = (WORLD_WIDTH - (btnW * 2 + gap)) * 0.5;
      const levelY = cardY + 158;

      for (let i = 0; i < HT.getLevelCount(); i++) {
        const lvl = HT.getLevel(i);
        const btn = {
          id: `level-${i}`,
          x: startX + i * (btnW + gap),
          y: levelY,
          w: btnW,
          h: btnH,
          label: `${lvl.code}: ${lvl.name}`,
          sublabel: lvl.subtitle,
          active: state.currentLevelIndex === i,
          primary: false
        };
        state.uiButtons.push(btn);
        drawButton(btn, state.hoveredButtonId === btn.id);
      }

      // Start button.
      const playBtn = {
        id: "start-game",
        x: (WORLD_WIDTH - 260) * 0.5,
        y: cardY + 266,
        w: 260,
        h: 56,
        label: "LAUNCH RIG  (ENTER)",
        sublabel: null,
        active: true,
        primary: true
      };
      state.uiButtons.push(playBtn);
      drawButton(playBtn, state.hoveredButtonId === playBtn.id);

      // Controls footer.
      ctx.fillStyle = COLORS.textMuted;
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        "WASD / Arrows: Move  ·  Mouse: Aim & Ping  ·  1 / 2: Switch Level  ·  H / F3: Toggle Debug",
        WORLD_WIDTH * 0.5,
        cardY + 354
      );
      ctx.restore();
    }

    function drawPauseOverlay(state) {
      state.uiButtons = [];
      ctx.save();
      ctx.fillStyle = "rgba(3, 8, 15, 0.64)";
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      const cardW = 420;
      const cardH = 310;
      const cardX = (WORLD_WIDTH - cardW) * 0.5;
      const cardY = (WORLD_HEIGHT - cardH) * 0.5;

      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
      ctx.fillStyle = "rgba(10, 23, 38, 0.95)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 140, 66, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = COLORS.accentHot;
      ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("SYSTEM PAUSED", WORLD_WIDTH * 0.5, cardY + 28);

      ctx.fillStyle = COLORS.textMuted;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `${state.level.code} · ${state.level.name}`,
        WORLD_WIDTH * 0.5,
        cardY + 66
      );

      const buttons = [
        { id: "resume", label: "RESUME  (P / ESC)", primary: true, active: true },
        { id: "restart", label: "RESTART LEVEL  (R)", primary: false, active: false },
        { id: "menu", label: "RETURN TO MENU", primary: false, active: false }
      ];

      buttons.forEach((b, idx) => {
        const btn = {
          ...b,
          x: cardX + 60,
          y: cardY + 108 + idx * 58,
          w: cardW - 120,
          h: 46
        };
        state.uiButtons.push(btn);
        drawButton(btn, state.hoveredButtonId === btn.id);
      });

      ctx.restore();
    }

    function render(state, input) {
      // Clear interactive button bounds unless an overlay populates them.
      state.uiButtons = [];

      drawBackground(state);
      drawPlayfieldBounds(state);
      drawThermalNodes(state);
      drawObstacles(state);
      drawAimPreview(state, input.mouse);
      drawClickPings(state);
      drawPlayerRig(state);
      drawHUD(state);
      drawDebugOverlay(state, input.mouse);

      if (state.mode === GAME_MODES.MENU) {
        drawMenuOverlay(state);
      } else if (state.mode === GAME_MODES.PAUSED) {
        drawPauseOverlay(state);
      }

      drawCrosshair(state, input.mouse);
    }

    resize();
    return { resize, render, ctx };
  };
})(window);
