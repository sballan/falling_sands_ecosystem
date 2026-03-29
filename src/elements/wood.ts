import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { hasAdjacentType } from "./registry.ts";
import { tickLifetime } from "./gas.ts";

const IGNITION_CHANCE = 0.05;
const BURN_MIN = 60;
const BURN_MAX = 120;

export function updateWood(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const i = grid.index(x, y);

  // If burning (lifetime > 0), count down then become ash
  if (grid.lifetimes[i] > 0) {
    if (tickLifetime(grid, x, y, rng, BURN_MIN, BURN_MAX)) {
      grid.setCell(x, y, ElementType.ASH, (rng() * 4) | 0);
      return;
    }
    grid.temperatures[i] = 255;
    return;
  }

  // Ignite from adjacent fire
  if (hasAdjacentType(grid, x, y, ElementType.FIRE) && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  // High temperature ignition
  if (grid.temperatures[i] > 220 && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
  }
}
