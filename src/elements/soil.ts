import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 3;
const FERTILIZE_TICKS = 30; // ticks of water contact to become fertilized
const SPREAD_CHANCE = 0.08; // chance per tick to spread fertilization to neighbor soil
export const SOIL_FERTILIZED_THRESHOLD = 1; // lifetime > 0 means fertilized

export function isFertilized(grid: Grid, x: number, y: number): boolean {
  return grid.getType(x, y) === ElementType.SOIL && grid.lifetimes[grid.index(x, y)] >= FERTILIZE_TICKS;
}

export function updateSoil(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const i = grid.index(x, y);
  const life = grid.lifetimes[i];

  if (life < FERTILIZE_TICKS) {
    // Check if adjacent to water -> accumulate toward fertilized
    let nearWater = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (!grid.inBounds(nx, ny)) continue;
        const t = grid.getType(nx, ny);
        if (t === ElementType.WATER) {
          nearWater = true;
          break;
        }
        // Spread from already-fertilized neighbor soil
        if (t === ElementType.SOIL && grid.lifetimes[grid.index(nx, ny)] >= FERTILIZE_TICKS) {
          if (rng() < SPREAD_CHANCE) {
            nearWater = true;
            break;
          }
        }
      }
      if (nearWater) break;
    }

    if (nearWater) {
      grid.lifetimes[i] = life + 1;
      if (grid.lifetimes[i] >= FERTILIZE_TICKS) {
        grid.markDirty(x, y); // trigger re-render with darker color
      }
    }
  }

  tryFall(grid, x, y, rng, DENSITY);
}
