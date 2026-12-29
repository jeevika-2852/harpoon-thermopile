(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});
  const { WORLD_WIDTH, WORLD_HEIGHT } = HT.CONFIG;

  const PREVENT_SCROLL_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "F3"
  ]);

  /**
   * Centralized keyboard and mouse input handler.
   * Converts pointer coordinates cleanly into logical canvas coordinates
   * regardless of CSS scaling or letterboxing.
   */
  HT.createInputManager = function (canvas) {
    const held = new Set();
    const pressed = new Set();
    const released = new Set();

    const mouse = {
      x: WORLD_WIDTH * 0.5,
      y: WORLD_HEIGHT * 0.5,
      leftDown: false,
      rightDown: false,
      leftPressed: false,
      leftReleased: false,
      rightPressed: false,
      rightReleased: false,
      inside: false
    };

    function getCanvasLogicalPoint(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return { x: mouse.x, y: mouse.y };
      }

      // Account for CSS object-fit: contain letterboxing.
      const targetAspect = WORLD_WIDTH / WORLD_HEIGHT;
      const rectAspect = rect.width / rect.height;

      let renderW = rect.width;
      let renderH = rect.height;
      let offsetX = 0;
      let offsetY = 0;

      if (rectAspect > targetAspect) {
        renderW = rect.height * targetAspect;
        offsetX = (rect.width - renderW) * 0.5;
      } else {
        renderH = rect.width / targetAspect;
        offsetY = (rect.height - renderH) * 0.5;
      }

      const normX = (clientX - rect.left - offsetX) / renderW;
      const normY = (clientY - rect.top - offsetY) / renderH;

      return {
        x: Math.max(0, Math.min(WORLD_WIDTH, normX * WORLD_WIDTH)),
        y: Math.max(0, Math.min(WORLD_HEIGHT, normY * WORLD_HEIGHT))
      };
    }

    function onKeyDown(e) {
      if (PREVENT_SCROLL_KEYS.has(e.code)) {
        e.preventDefault();
      }
      if (!held.has(e.code)) {
        pressed.add(e.code);
      }
      held.add(e.code);
    }

    function onKeyUp(e) {
      held.delete(e.code);
      released.add(e.code);
    }

    function onMouseMove(e) {
      const pt = getCanvasLogicalPoint(e.clientX, e.clientY);
      mouse.x = pt.x;
      mouse.y = pt.y;
      mouse.inside = true;
    }

    function onMouseDown(e) {
      canvas.focus({ preventScroll: true });
      const pt = getCanvasLogicalPoint(e.clientX, e.clientY);
      mouse.x = pt.x;
      mouse.y = pt.y;
      mouse.inside = true;

      if (e.button === 0) {
        if (!mouse.leftDown) mouse.leftPressed = true;
        mouse.leftDown = true;
      } else if (e.button === 2) {
        if (!mouse.rightDown) mouse.rightPressed = true;
        mouse.rightDown = true;
      }
    }

    function onMouseUp(e) {
      const pt = getCanvasLogicalPoint(e.clientX, e.clientY);
      mouse.x = pt.x;
      mouse.y = pt.y;

      if (e.button === 0) {
        mouse.leftDown = false;
        mouse.leftReleased = true;
      } else if (e.button === 2) {
        mouse.rightDown = false;
        mouse.rightReleased = true;
      }
    }

    function onMouseLeave() {
      mouse.inside = false;
    }

    function onContextMenu(e) {
      e.preventDefault();
    }

    function onBlur() {
      held.clear();
      mouse.leftDown = false;
      mouse.rightDown = false;
    }

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("contextmenu", onContextMenu);

    return {
      mouse,

      isDown(code) {
        return held.has(code);
      },

      wasPressed(code) {
        return pressed.has(code);
      },

      wasReleased(code) {
        return released.has(code);
      },

      getMoveVector() {
        let x = 0;
        let y = 0;
        if (held.has("KeyA") || held.has("ArrowLeft")) x -= 1;
        if (held.has("KeyD") || held.has("ArrowRight")) x += 1;
        if (held.has("KeyW") || held.has("ArrowUp")) y -= 1;
        if (held.has("KeyS") || held.has("ArrowDown")) y += 1;

        const len = Math.hypot(x, y);
        if (len > 1) {
          x /= len;
          y /= len;
        }
        return { x, y };
      },

      endFrame() {
        pressed.clear();
        released.clear();
        mouse.leftPressed = false;
        mouse.leftReleased = false;
        mouse.rightPressed = false;
        mouse.rightReleased = false;
      },

      destroy() {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
        canvas.removeEventListener("mousemove", onMouseMove);
        canvas.removeEventListener("mousedown", onMouseDown);
        window.removeEventListener("mouseup", onMouseUp);
        canvas.removeEventListener("mouseleave", onMouseLeave);
        canvas.removeEventListener("contextmenu", onContextMenu);
      }
    };
  };
})(window);
