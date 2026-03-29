import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { hasAdjacentType } from "./registry.ts";
import { updateLiquid } from "./falling.ts";

const DENSITY = 1;
const IGNITION_CHANCE = 0.5;

export function updateOil(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  // Highly flammable near fire
  if (hasAdjacentType(grid, x, y, ElementType.FIRE) && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  // High temperature ignition
  if (grid.temperatures[grid.index(x, y)] > 220 && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  updateLiquid(grid, x, y, rng, DENSITY);
}
