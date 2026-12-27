export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export function makeCenterBox(
  cx: number,
  cz: number,
  width: number,
  depth: number,
  label?: string,
): ColliderBox {
  return {
    minX: cx - width / 2,
    maxX: cx + width / 2,
    minZ: cz - depth / 2,
    maxZ: cz + depth / 2,
    label,
  };
}

export function isInsideBox(x: number, z: number, box: ColliderBox, radius = 0): boolean {
  return (
    x > box.minX - radius &&
    x < box.maxX + radius &&
    z > box.minZ - radius &&
    z < box.maxZ + radius
  );
}

/**
 * Resolves circle-vs-AABB collisions with smooth wall sliding so neither
 * player nor vehicles can ever pass through buildings, skyscrapers, or walls.
 */
export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  boxes: ColliderBox[],
): { x: number; z: number; hit: boolean } {
  let rx = x;
  let rz = z;
  let hit = false;

  // Run 2 iterations so corner contacts resolve cleanly without jitter
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Inside box: push out along nearest edge
          const penLeft = Math.abs(rx - b.minX);
          const penRight = Math.abs(b.maxX - rx);
          const penTop = Math.abs(rz - b.minZ);
          const penBottom = Math.abs(b.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) rx = b.minX - radius;
          else if (minPen === penRight) rx = b.maxX + radius;
          else if (minPen === penTop) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }
  }

  return { x: rx, z: rz, hit };
}

export function stepWithWallSliding(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  radius: number,
  boxes: ColliderBox[],
): { x: number; z: number; hit: boolean } {
  // Resolve X then Z independently for natural wall sliding
  const resX = resolveCircleCollisions(toX, fromZ, radius, boxes);
  const resZ = resolveCircleCollisions(resX.x, toZ, radius, boxes);
  return { x: resZ.x, z: resZ.z, hit: resX.hit || resZ.hit };
}
