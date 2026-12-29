(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});

  HT.CONFIG = Object.freeze({
    TITLE: "HARPOON THERMOPILE",
    SUBTITLE: "Phase 2 · Sky-World Main Menu",
    PHASE: 2,
    VERSION: "0.2.0",

    // Logical canvas resolution (aspect ratio 16:9).
    // Renderer scales this cleanly to fit any viewport and devicePixelRatio.
    WORLD_WIDTH: 1280,
    WORLD_HEIGHT: 720,
    PLAYFIELD_PADDING: 32,
    HUD_TOP_HEIGHT: 62,

    // Loop timing constants.
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    FPS_SAMPLE_WINDOW: 0.4,

    // Player rig initialization defaults.
    PLAYER: Object.freeze({
      RADIUS: 22,
      MOVE_SPEED: 290,
      MAX_HEALTH: 100,
      MAX_HEAT: 100,
      STARTING_LIVES: 3,
      COLLISION_FLASH_DURATION: 0.18
    }),

    // Input pulse visual feedback duration (seconds).
    CLICK_PING_DURATION: 0.45,

    // Shared UI colors.
    COLORS: Object.freeze({
      accentWarm: "#ff8c42",
      accentHot: "#ffd166",
      accentCool: "#56cfe1",
      danger: "#ff5c6c",
      success: "#5be39d",
      textPrimary: "#eef6fa",
      textMuted: "#9ab3c5",
      hudBg: "rgba(6, 15, 26, 0.78)",
      hudBorder: "rgba(86, 207, 225, 0.28)",
      debugHitbox: "#4dffb5",
      debugCollision: "#ff5c6c",
      debugHover: "#ffd166"
    }),

    STORAGE_KEY_HIGH_SCORE: "harpoon_thermopile_high_score_v1"
  });

  HT.GAME_MODES = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER"
  });
  HT.MENU_SCREENS = Object.freeze({
    MAIN: "MAIN",
    LEVEL_SELECT: "LEVEL_SELECT",
    INSTRUCTIONS: "INSTRUCTIONS",
    EXIT: "EXIT"
  });
})(window);
