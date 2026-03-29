import { Grid } from "./grid/grid.ts";
import { ElementType } from "./types.ts";
import { ELEMENT_DEFS } from "./elements/registry.ts";
import { createRNG } from "./rng.ts";
import { AMBIENT_TEMPERATURE } from "./constants.ts";

export class Simulation {
  grid: Grid;
  rng: () => number;
  tick = 0;
  paused = false;

  constructor(grid: Grid, seed = 12345) {
    this.grid = grid;
    this.rng = createRNG(seed);
  }

  step(): void {
    if (this.paused) return;

    const { grid, rng } = this;
    grid.clearUpdated();

    // Alternate horizontal scan direction each tick to prevent bias
    const leftToRight = this.tick % 2 === 0;

    // Process bottom-to-top so falling particles don't tunnel
    for (let y = grid.height - 1; y >= 0; y--) {
      const xStart = leftToRight ? 0 : grid.width - 1;
      const xEnd = leftToRight ? grid.width : -1;
      const xStep = leftToRight ? 1 : -1;

      for (let x = xStart; x !== xEnd; x += xStep) {
        const type = grid.getType(x, y);
        if (type === ElementType.EMPTY) continue;
        if (grid.isUpdated(x, y)) continue;

        // Fire always needs re-rendering (flicker animation)
        if (type === ElementType.FIRE) {
          grid.markDirty(x, y);
        }

        const def = ELEMENT_DEFS[type];
        if (def?.update) {
          def.update(grid, x, y, rng);
        }
      }
    }

    // Cool temperatures toward ambient
    for (let i = 0; i < grid.size; i++) {
      const t = grid.temperatures[i];
      if (t > AMBIENT_TEMPERATURE) {
        grid.temperatures[i] = t - 1;
      } else if (t < AMBIENT_TEMPERATURE) {
        grid.temperatures[i] = t + 1;
      }
    }

    this.tick++;
  }
}
