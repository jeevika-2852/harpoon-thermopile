(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});
  const { CONFIG, GAME_MODES } = HT;

  function readHighScore() {
    try {
      const raw = root.localStorage.getItem(CONFIG.STORAGE_KEY_HIGH_SCORE);
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
    } catch (_err) {
      return 0;
    }
  }

  function createAmbientBubbles(count) {
    const bubbles = [];
    for (let i = 0; i < count; i++) {
      bubbles.push({
        x: Math.random() * CONFIG.WORLD_WIDTH,
        y: Math.random() * CONFIG.WORLD_HEIGHT,
        r: 1.5 + Math.random() * 4.5,
        speed: 14 + Math.random() * 34,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 8 + Math.random() * 14
      });
    }
    return bubbles;
  }

  /**
   * Creates the centralized mutable game state object.
   * All later phases extend/read from this single source of truth.
   */
  HT.createGameState = function () {
    const state = {
      mode: GAME_MODES.MENU,
      currentLevelIndex: 0,
      level: null,

      // Progression & telemetry variables.
      score: 0,
      highScore: readHighScore(),
      lives: CONFIG.PLAYER.STARTING_LIVES,
      health: CONFIG.PLAYER.MAX_HEALTH,
      maxHealth: CONFIG.PLAYER.MAX_HEALTH,
      heat: 0,
      maxHeat: CONFIG.PLAYER.MAX_HEAT,
      voltage: 0,
      combo: 0,

      // Timing & loop diagnostics.
      elapsedTime: 0,
      levelTime: 0,
      fps: 60,
      frameCount: 0,

      // Toggleable flags.
      flags: {
        showDebug: true,
        muted: false,
        levelLoaded: false
      },

      // Main menu navigation state (Phase 2).
      menu: {
        screen: HT.MENU_SCREENS.MAIN,
        focusedButtonId: "play-game",
        exitConfirmed: false
      },

      // Active player rig (circle collider).
      player: {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: CONFIG.PLAYER.RADIUS,
        aimAngle: 0,
        colliding: false,
        collisionTimer: 0,
        collisionNormal: { x: 0, y: 0 },
        lastContactId: null
      },

      // Entity pools reserved for upcoming phases.
      obstacles: [],
      thermalNodes: [],
      harpoons: [],
      enemies: [],
      particles: [],
      clickPings: [],
      ambientBubbles: createAmbientBubbles(34),

      // Interactive UI regions populated by renderer (canvas-space rects).
      uiButtons: [],
      hoveredButtonId: null,
      hoveredObstacleId: null,
      hoveredNodeId: null
    };

    HT.loadLevelIntoState(state, 0);
    return state;
  };

  HT.loadLevelIntoState = function (state, levelIndex) {
    const clampedIndex = Math.max(0, Math.min(levelIndex, HT.getLevelCount() - 1));
    const level = HT.getLevel(clampedIndex);

    state.currentLevelIndex = clampedIndex;
    state.level = level;
    state.levelTime = 0;

    // Clone level geometry so runtime mutations never corrupt base definitions.
    state.obstacles = level.obstacles.map((obs) => ({
      ...obs,
      hitFlash: 0
    }));
    state.thermalNodes = level.thermalNodes.map((node) => ({
      ...node,
      pulseOffset: Math.random() * Math.PI * 2,
      active: true,
      hitFlash: 0
    }));

    // Reset transient entity collections.
    state.harpoons = [];
    state.enemies = [];
    state.particles = [];
    state.clickPings = [];

    // Reset player rig at spawn.
    state.player.x = level.spawn.x;
    state.player.y = level.spawn.y;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.aimAngle = 0;
    state.player.colliding = false;
    state.player.collisionTimer = 0;
    state.player.collisionNormal = { x: 0, y: 0 };
    state.player.lastContactId = null;

    // Reset per-level vitals (score stays tracked cleanly on full reset).
    state.health = state.maxHealth;
    state.heat = 0;
    state.voltage = 0;
    state.combo = 0;
    state.flags.levelLoaded = true;
  };

  HT.resetRun = function (state, levelIndex) {
    const targetLevel =
      typeof levelIndex === "number" ? levelIndex : state.currentLevelIndex;
    state.score = 0;
    state.lives = CONFIG.PLAYER.STARTING_LIVES;
    HT.loadLevelIntoState(state, targetLevel);
  };

  HT.setMode = function (state, mode) {
    state.mode = mode;
    state.hoveredButtonId = null;
  };
})(window);
