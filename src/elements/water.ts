import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { updateLiquid } from "./falling.ts";

const DENSITY = 2;
const BOIL_TEMP = 200;

export function updateWater(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const temp = grid.temperatures[grid.index(x, y)];
  if (temp > BOIL_TEMP) {
    grid.setCell(x, y, ElementType.STEAM, (rng() * 4) | 0);
    return;
  }

  updateLiquid(grid, x, y, rng, DENSITY);
}
