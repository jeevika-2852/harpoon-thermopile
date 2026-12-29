(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});
  const { CONFIG, GAME_MODES, MENU_SCREENS, Collision } = HT;

  /**
   * Main engine orchestrating the requestAnimationFrame loop, state transitions,
   * input handling, player movement, collision checks, and rendering.
   */
  HT.createEngine = function (canvas) {
    const state = HT.createGameState();
    const input = HT.createInputManager(canvas);
    const renderer = HT.createRenderer(canvas);

    let rafId = null;
    let lastTimestamp = 0;
    let fpsAccumulator = 0;
    let fpsFrames = 0;
    let running = false;

    function handleResize() {
      renderer.resize();
    }

    function openMenuScreen(screen) {
      state.menu.screen = screen;
      state.menu.exitConfirmed = false;
      const ids = HT.Menu.getNavigableButtonIds(screen, false);
      state.menu.focusedButtonId = ids[0] || null;
      state.hoveredButtonId = null;
    }

    function handleButtonAction(buttonId) {
      if (buttonId === "play-game" || buttonId === "start-game" || buttonId === "launch-selected") {
        HT.loadLevelIntoState(state, state.currentLevelIndex);
        HT.setMode(state, GAME_MODES.PLAYING);
      } else if (buttonId === "open-levels") {
        openMenuScreen(MENU_SCREENS.LEVEL_SELECT);
      } else if (buttonId === "open-instructions") {
        openMenuScreen(MENU_SCREENS.INSTRUCTIONS);
      } else if (buttonId === "open-exit") {
        openMenuScreen(MENU_SCREENS.EXIT);
      } else if (buttonId === "confirm-exit") {
        state.menu.exitConfirmed = true;
        state.menu.focusedButtonId = "back-to-menu";
        try {
          root.close();
        } catch (_err) {
          // Manually opened browser tabs ignore window.close(); UI shows safe docking screen.
        }
      } else if (buttonId === "back-to-menu") {
        openMenuScreen(MENU_SCREENS.MAIN);
      } else if (buttonId === "select-level-0" || buttonId === "level-0") {
        HT.loadLevelIntoState(state, 0);
        state.menu.focusedButtonId = "select-level-0";
      } else if (buttonId === "select-level-1" || buttonId === "level-1") {
        HT.loadLevelIntoState(state, 1);
        state.menu.focusedButtonId = "select-level-1";
      } else if (buttonId === "resume") {
        HT.setMode(state, GAME_MODES.PLAYING);
      } else if (buttonId === "restart") {
        HT.loadLevelIntoState(state, state.currentLevelIndex);
        HT.setMode(state, GAME_MODES.PLAYING);
      } else if (buttonId === "menu") {
        openMenuScreen(MENU_SCREENS.MAIN);
        HT.setMode(state, GAME_MODES.MENU);
      }
    }

    function updateUiHoverAndClicks() {
      let foundId = null;
      for (const btn of state.uiButtons) {
        if (Collision.pointInRect(input.mouse.x, input.mouse.y, btn)) {
          foundId = btn.id;
          break;
        }
      }
      state.hoveredButtonId = foundId;

      if (state.mode === GAME_MODES.MENU && foundId) {
        state.menu.focusedButtonId = foundId;
      }

      canvas.style.cursor = foundId
        ? "pointer"
        : state.mode === GAME_MODES.PLAYING
        ? "crosshair"
        : "default";

      if (input.mouse.leftPressed && foundId) {
        handleButtonAction(foundId);
        return true;
      }
      return false;
    }

    function updateMenuKeyboard() {
      const ids = HT.Menu.getNavigableButtonIds(state.menu.screen, state.menu.exitConfirmed);
      let idx = ids.indexOf(state.menu.focusedButtonId);
      if (idx === -1) idx = 0;

      if (input.wasPressed("Escape") && state.menu.screen !== MENU_SCREENS.MAIN) {
        openMenuScreen(MENU_SCREENS.MAIN);
        return;
      }

      if (input.wasPressed("ArrowDown") || input.wasPressed("KeyS") || input.wasPressed("ArrowRight") || input.wasPressed("KeyD")) {
        idx = (idx + 1) % ids.length;
        state.menu.focusedButtonId = ids[idx];
      } else if (input.wasPressed("ArrowUp") || input.wasPressed("KeyW") || input.wasPressed("ArrowLeft") || input.wasPressed("KeyA")) {
        idx = (idx - 1 + ids.length) % ids.length;
        state.menu.focusedButtonId = ids[idx];
      } else if (input.wasPressed("Enter") || input.wasPressed("Space")) {
        const targetId = ids[idx];
        if (targetId) handleButtonAction(targetId);
      }
    }

    function updateGlobalHotkeys() {
      if (input.wasPressed("KeyH") || input.wasPressed("F3") || input.wasPressed("Backquote")) {
        state.flags.showDebug = !state.flags.showDebug;
      }

      if (input.wasPressed("KeyM")) {
        state.flags.muted = !state.flags.muted;
      }

      if (input.wasPressed("Digit1")) {
        HT.loadLevelIntoState(state, 0);
      } else if (input.wasPressed("Digit2")) {
        HT.loadLevelIntoState(state, 1);
      }

      if (state.mode === GAME_MODES.MENU) {
        updateMenuKeyboard();
      } else if (state.mode === GAME_MODES.PLAYING) {
        if (input.wasPressed("KeyP") || input.wasPressed("Escape")) {
          HT.setMode(state, GAME_MODES.PAUSED);
        } else if (input.wasPressed("KeyR")) {
          HT.loadLevelIntoState(state, state.currentLevelIndex);
        }
      } else if (state.mode === GAME_MODES.PAUSED) {
        if (input.wasPressed("KeyP") || input.wasPressed("Escape")) {
          HT.setMode(state, GAME_MODES.PLAYING);
        } else if (input.wasPressed("KeyR")) {
          HT.loadLevelIntoState(state, state.currentLevelIndex);
          HT.setMode(state, GAME_MODES.PLAYING);
        }
      }
    }

    function updateAmbientBubbles(dt) {
      for (const b of state.ambientBubbles) {
        b.y -= b.speed * dt;
        if (b.y + b.r < 0) {
          b.y = CONFIG.WORLD_HEIGHT + b.r;
          b.x = Math.random() * CONFIG.WORLD_WIDTH;
        }
      }
    }

    function updateHoverProbes() {
      state.hoveredObstacleId = null;
      state.hoveredNodeId = null;

      for (const obs of state.obstacles) {
        if (Collision.pointInRect(input.mouse.x, input.mouse.y, obs)) {
          state.hoveredObstacleId = obs.id;
          return;
        }
      }

      for (const node of state.thermalNodes) {
        if (Collision.pointInCircle(input.mouse.x, input.mouse.y, node)) {
          state.hoveredNodeId = node.id;
          return;
        }
      }
    }

    function updateClickPings(dt) {
      for (let i = state.clickPings.length - 1; i >= 0; i--) {
        state.clickPings[i].life -= dt;
        if (state.clickPings[i].life <= 0) {
          state.clickPings.splice(i, 1);
        }
      }
    }

    function updatePlaying(dt) {
      const p = state.player;
      state.levelTime += dt;

      // Movement vector from WASD / Arrow keys.
      const move = input.getMoveVector();
      p.vx = move.x * CONFIG.PLAYER.MOVE_SPEED;
      p.vy = move.y * CONFIG.PLAYER.MOVE_SPEED;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Rotate player rig toward mouse cursor.
      p.aimAngle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

      // Decay obstacle and player hit-flash timers.
      for (const obs of state.obstacles) {
        if (obs.hitFlash > 0) obs.hitFlash = Math.max(0, obs.hitFlash - dt);
      }
      if (p.collisionTimer > 0) {
        p.collisionTimer = Math.max(0, p.collisionTimer - dt);
      }

      // Basic collision detection & resolution against level obstacles and bounds.
      p.colliding = false;
      p.lastContactId = null;
      p.collisionNormal.x = 0;
      p.collisionNormal.y = 0;

      for (const obs of state.obstacles) {
        const contact = Collision.resolveCircleRect(p, obs);
        if (contact.hit) {
          p.colliding = true;
          p.lastContactId = obs.id;
          p.collisionNormal.x = contact.nx;
          p.collisionNormal.y = contact.ny;
          p.collisionTimer = CONFIG.PLAYER.COLLISION_FLASH_DURATION;
          obs.hitFlash = 0.2;
        }
      }

      // Also check player proximity overlap against thermal node placeholders.
      for (const node of state.thermalNodes) {
        if (Collision.circleCircle(p, node)) {
          p.colliding = true;
          p.lastContactId = node.id;
          const dx = p.x - node.x;
          const dy = p.y - node.y;
          const dist = Math.hypot(dx, dy) || 1;
          const overlap = p.r + node.r - dist;
          p.x += (dx / dist) * overlap;
          p.y += (dy / dist) * overlap;
          p.collisionNormal.x = dx / dist;
          p.collisionNormal.y = dy / dist;
          p.collisionTimer = CONFIG.PLAYER.COLLISION_FLASH_DURATION;
        }
      }

      const clamped = Collision.clampCircleToBounds(p, state.level.bounds);
      if (clamped && !p.colliding) {
        p.colliding = true;
        p.lastContactId = "BOUNDS";
        p.collisionTimer = 0.1;
      }

      // Left-click emits a visual aim ping to verify mouse input mapping.
      if (input.mouse.leftPressed) {
        const pingColor = state.hoveredNodeId
          ? CONFIG.COLORS.accentHot
          : state.hoveredObstacleId
          ? CONFIG.COLORS.accentWarm
          : CONFIG.COLORS.accentCool;
        state.clickPings.push({
          x: input.mouse.x,
          y: input.mouse.y,
          life: CONFIG.CLICK_PING_DURATION,
          maxLife: CONFIG.CLICK_PING_DURATION,
          color: pingColor
        });
      }
    }

    function update(dt) {
      state.elapsedTime += dt;
      state.frameCount += 1;

      updateAmbientBubbles(dt);
      updateClickPings(dt);
      updateHoverProbes();

      const clickedUi = updateUiHoverAndClicks();
      updateGlobalHotkeys();

      if (!clickedUi && state.mode === GAME_MODES.PLAYING) {
        updatePlaying(dt);
      }

      input.endFrame();
    }

    function frame(timestamp) {
      if (!running) return;

      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const rawDt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;

      // Clamp delta time to keep movement/collision stable after tab switches.
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_FRAME_DT);

      fpsAccumulator += rawDt;
      fpsFrames += 1;
      if (fpsAccumulator >= CONFIG.FPS_SAMPLE_WINDOW) {
        state.fps = fpsFrames / fpsAccumulator;
        fpsAccumulator = 0;
        fpsFrames = 0;
      }

      update(dt);
      renderer.render(state, input);

      rafId = root.requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      lastTimestamp = 0;
      root.addEventListener("resize", handleResize);
      rafId = root.requestAnimationFrame(frame);
    }

    function destroy() {
      running = false;
      if (rafId !== null) {
        root.cancelAnimationFrame(rafId);
        rafId = null;
      }
      root.removeEventListener("resize", handleResize);
      input.destroy();
    }

    return {
      state,
      input,
      renderer,
      start,
      destroy
    };
  };
})(window);
