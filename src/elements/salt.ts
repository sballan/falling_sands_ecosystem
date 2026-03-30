import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { hasAdjacentType } from "./registry.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 3;
const DISSOLVE_CHANCE = 0.1;

export function updateSalt(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  // Dissolve when adjacent to water
  if (hasAdjacentType(grid, x, y, ElementType.WATER) && rng() < DISSOLVE_CHANCE) {
    grid.setCell(x, y, ElementType.EMPTY);
    return;
  }

  tryFall(grid, x, y, rng, DENSITY);
}
