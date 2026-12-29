(function (root) {
  "use strict";

  const HT = (root.HarpoonThermopile = root.HarpoonThermopile || {});

  /**
   * Reusable collision detection and resolution helpers (Phase 1 baseline).
   * Designed so harpoons, projectiles, enemies, and level geometry can share
   * identical math across later phases.
   */
  HT.Collision = {
    rectRect(a, b) {
      return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
      );
    },

    circleCircle(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const rSum = a.r + b.r;
      return dx * dx + dy * dy <= rSum * rSum;
    },

    pointInRect(px, py, rect) {
      return (
        px >= rect.x &&
        px <= rect.x + rect.w &&
        py >= rect.y &&
        py <= rect.y + rect.h
      );
    },

    pointInCircle(px, py, circle) {
      const dx = px - circle.x;
      const dy = py - circle.y;
      return dx * dx + dy * dy <= circle.r * circle.r;
    },

    /**
     * Checks circle vs axis-aligned rectangle collision.
     * Returns contact details including normalized normal and penetration depth.
     */
    circleRect(circle, rect) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));

      let dx = circle.x - closestX;
      let dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq > circle.r * circle.r) {
        return {
          hit: false,
          closestX,
          closestY,
          nx: 0,
          ny: 0,
          penetration: 0
        };
      }

      const dist = Math.sqrt(distSq);

      if (dist > 0.0001) {
        return {
          hit: true,
          closestX,
          closestY,
          nx: dx / dist,
          ny: dy / dist,
          penetration: circle.r - dist
        };
      }

      // Circle center is inside the rectangle: push along the shallowest axis.
      const leftDist = circle.x - rect.x;
      const rightDist = rect.x + rect.w - circle.x;
      const topDist = circle.y - rect.y;
      const bottomDist = rect.y + rect.h - circle.y;
      const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);

      let nx = 0;
      let ny = 0;
      if (minDist === leftDist) nx = -1;
      else if (minDist === rightDist) nx = 1;
      else if (minDist === topDist) ny = -1;
      else ny = 1;

      return {
        hit: true,
        closestX,
        closestY,
        nx,
        ny,
        penetration: circle.r + minDist
      };
    },

    /**
     * Pushes a circle entity out of an overlapping rectangle.
     * Returns the collision contact object.
     */
    resolveCircleRect(circle, rect) {
      const contact = this.circleRect(circle, rect);
      if (contact.hit) {
        circle.x += contact.nx * contact.penetration;
        circle.y += contact.ny * contact.penetration;
      }
      return contact;
    },

    /**
     * Liang-Barsky line segment vs AABB intersection test.
     * Included in Phase 1 so later harpoon tether phases can reuse it directly.
     */
    segmentRect(x1, y1, x2, y2, rect) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const p = [-dx, dx, -dy, dy];
      const q = [x1 - rect.x, rect.x + rect.w - x1, y1 - rect.y, rect.y + rect.h - y1];

      let t0 = 0;
      let t1 = 1;

      for (let i = 0; i < 4; i++) {
        if (Math.abs(p[i]) < 1e-8) {
          if (q[i] < 0) return { hit: false, t: null };
        } else {
          const r = q[i] / p[i];
          if (p[i] < 0) {
            if (r > t1) return { hit: false, t: null };
            if (r > t0) t0 = r;
          } else {
            if (r < t0) return { hit: false, t: null };
            if (r < t1) t1 = r;
          }
        }
      }

      return {
        hit: true,
        t: t0,
        x: x1 + t0 * dx,
        y: y1 + t0 * dy
      };
    },

    /**
     * Keeps a circular entity inside rectangular playfield bounds.
     * Returns true if clamped on any edge.
     */
    clampCircleToBounds(circle, bounds) {
      const minX = bounds.x + circle.r;
      const maxX = bounds.x + bounds.w - circle.r;
      const minY = bounds.y + circle.r;
      const maxY = bounds.y + bounds.h - circle.r;

      let clamped = false;
      if (circle.x < minX) {
        circle.x = minX;
        clamped = true;
      } else if (circle.x > maxX) {
        circle.x = maxX;
        clamped = true;
      }

      if (circle.y < minY) {
        circle.y = minY;
        clamped = true;
      } else if (circle.y > maxY) {
        circle.y = maxY;
        clamped = true;
      }

      return clamped;
    }
  };
})(window);
