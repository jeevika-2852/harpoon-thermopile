(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});

  function bootstrap() {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      throw new Error("Harpoon Thermopile: #gameCanvas element not found.");
    }

    const engine = HT.createEngine(canvas);
    HT.game = engine;
    engine.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
