import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { hasTypeInRadius } from "./registry.ts";
import { isFertilized } from "./soil.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 3;
const GERMINATE_MIN = 30;
const GERMINATE_MAX = 60;

export function updateSeed(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const i = grid.index(x, y);

  // Check if resting on soil with water nearby (or on fertilized soil)
  const onSoil =
    grid.inBounds(x, y + 1) && grid.getType(x, y + 1) === ElementType.SOIL;
  const canGrow = onSoil && (
    hasTypeInRadius(grid, x, y, 2, ElementType.WATER) ||
    isFertilized(grid, x, y + 1)
  );

  if (canGrow) {
    grid.lifetimes[i]++;
    const target = GERMINATE_MIN + ((grid.variants[i] & 3) / 3) * (GERMINATE_MAX - GERMINATE_MIN);
    if (grid.lifetimes[i] > target) {
      grid.setCell(x, y, ElementType.PLANT, (rng() * 4) | 0);
      return;
    }
  } else {
    grid.lifetimes[i] = 0;
  }

  tryFall(grid, x, y, rng, DENSITY);
}
