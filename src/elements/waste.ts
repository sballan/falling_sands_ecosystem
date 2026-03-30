import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 2;
const DECAY_MIN = 300;
const DECAY_RANGE = 200; // decays between 300-500 ticks
const FERTILIZE_THRESHOLD = 30; // matches soil.ts FERTILIZE_TICKS

export function updateWaste(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const i = grid.index(x, y);
  const life = grid.lifetimes[i];
  grid.lifetimes[i] = life + 1;

  // Decay into soil after 300-500 ticks
  if (life >= DECAY_MIN && rng() < 1 / DECAY_RANGE) {
    grid.setCell(x, y, ElementType.SOIL, (rng() * 4) | 0);
    return;
  }

  // Fertilize adjacent soil
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.inBounds(nx, ny)) continue;
      if (grid.getType(nx, ny) === ElementType.SOIL) {
        const si = grid.index(nx, ny);
        if (grid.lifetimes[si] < FERTILIZE_THRESHOLD) {
          grid.lifetimes[si] = FERTILIZE_THRESHOLD;
          grid.markDirty(nx, ny);
        }
      }
    }
  }

  tryFall(grid, x, y, rng, DENSITY);
}
