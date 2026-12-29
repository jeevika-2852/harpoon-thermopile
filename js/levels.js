(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});
  const { WORLD_WIDTH, WORLD_HEIGHT, HUD_TOP_HEIGHT, PLAYFIELD_PADDING } = HT.CONFIG;

  const DEFAULT_BOUNDS = Object.freeze({
    x: PLAYFIELD_PADDING,
    y: HUD_TOP_HEIGHT + 16,
    w: WORLD_WIDTH - PLAYFIELD_PADDING * 2,
    h: WORLD_HEIGHT - HUD_TOP_HEIGHT - 16 - PLAYFIELD_PADDING
  });

  /**
   * Data-driven definitions for the two playable levels.
   * Adding enemies, hazards, thermal conduits, and victory triggers in later
   * phases only requires extending these schemas.
   */
  HT.LEVELS = [
    {
      id: 1,
      code: "LVL-01",
      name: "Thermal Shelf",
      subtitle: "Shallow Geothermal Basin · Moderate Heat",
      difficulty: "Standard",
      targetScore: 500,
      bounds: { ...DEFAULT_BOUNDS },
      spawn: { x: 148, y: 404 },
      theme: {
        bgTop: "#0e293d",
        bgMid: "#091d2d",
        bgBottom: "#06131f",
        grid: "rgba(98, 198, 224, 0.085)",
        ambientGlow: "rgba(64, 196, 214, 0.16)",
        obstacleFill: "#1a3b52",
        obstacleEdge: "#56cfe1",
        obstacleShadow: "rgba(2, 10, 18, 0.55)",
        ventCore: "#ff9f43",
        ventHalo: "rgba(255, 140, 66, 0.35)",
        bubbleColor: "rgba(128, 224, 240, 0.22)"
      },
      obstacles: [
        { id: "s1-reef-a", x: 320, y: 170, w: 110, h: 150, kind: "rock" },
        { id: "s1-reef-b", x: 320, y: 480, w: 110, h: 140, kind: "rock" },
        { id: "s1-arch-c", x: 600, y: 318, w: 130, h: 146, kind: "pillar" },
        { id: "s1-reef-d", x: 890, y: 190, w: 120, h: 118, kind: "rock" },
        { id: "s1-reef-e", x: 890, y: 488, w: 120, h: 120, kind: "rock" }
      ],
      thermalNodes: [
        { id: "s1-vent-1", x: 515, y: 185, r: 28, heatOutput: 25, label: "Vent A" },
        { id: "s1-vent-2", x: 515, y: 585, r: 28, heatOutput: 25, label: "Vent B" },
        { id: "s1-vent-3", x: 1120, y: 392, r: 34, heatOutput: 45, label: "Core I" }
      ]
    },
    {
      id: 2,
      code: "LVL-02",
      name: "Abyssal Trench",
      subtitle: "Deep Magma Fault · High Thermal Output",
      difficulty: "Intense",
      targetScore: 1000,
      bounds: { ...DEFAULT_BOUNDS },
      spawn: { x: 118, y: 394 },
      theme: {
        bgTop: "#1f1224",
        bgMid: "#130b1a",
        bgBottom: "#08060e",
        grid: "rgba(255, 118, 72, 0.085)",
        ambientGlow: "rgba(255, 92, 66, 0.2)",
        obstacleFill: "#2a1b2d",
        obstacleEdge: "#ff7847",
        obstacleShadow: "rgba(4, 2, 10, 0.7)",
        ventCore: "#ffd166",
        ventHalo: "rgba(255, 88, 61, 0.42)",
        bubbleColor: "rgba(255, 166, 112, 0.2)"
      },
      obstacles: [
        { id: "s2-wall-a", x: 240, y: 118, w: 74, h: 215, kind: "basalt" },
        { id: "s2-wall-b", x: 240, y: 456, w: 74, h: 196, kind: "basalt" },
        { id: "s2-gate-c", x: 470, y: 274, w: 150, h: 66, kind: "basalt" },
        { id: "s2-gate-d", x: 470, y: 462, w: 150, h: 66, kind: "basalt" },
        { id: "s2-spire-e", x: 760, y: 168, w: 86, h: 162, kind: "magma_wall" },
        { id: "s2-spire-f", x: 760, y: 456, w: 86, h: 162, kind: "magma_wall" },
        { id: "s2-shield-g", x: 965, y: 318, w: 58, h: 156, kind: "basalt" }
      ],
      thermalNodes: [
        { id: "s2-vent-1", x: 400, y: 204, r: 26, heatOutput: 40, label: "Fissure A" },
        { id: "s2-vent-2", x: 400, y: 580, r: 26, heatOutput: 40, label: "Fissure B" },
        { id: "s2-vent-3", x: 690, y: 392, r: 30, heatOutput: 55, label: "Vent C" },
        { id: "s2-vent-4", x: 1138, y: 204, r: 28, heatOutput: 65, label: "Node N" },
        { id: "s2-vent-5", x: 1138, y: 580, r: 28, heatOutput: 65, label: "Node S" }
      ]
    }
  ];

  HT.getLevelCount = function () {
    return HT.LEVELS.length;
  };

  HT.getLevel = function (index) {
    const safeIndex = Math.max(0, Math.min(index, HT.LEVELS.length - 1));
    return HT.LEVELS[safeIndex];
  };
})(window);
