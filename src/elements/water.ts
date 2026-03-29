import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { isEmpty } from "./registry.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 2;
const BOIL_TEMP = 200;

export function updateWater(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  // Phase change: boil to steam at high temperature
  const temp = grid.temperatures[grid.index(x, y)];
  if (temp > BOIL_TEMP) {
    grid.setCell(x, y, ElementType.STEAM, (rng() * 4) | 0);
    return;
  }

  if (tryFall(grid, x, y, rng, DENSITY)) return;

  // Flow horizontally
  const leftFirst = rng() < 0.5;
  const dx1 = leftFirst ? -1 : 1;
  const dx2 = leftFirst ? 1 : -1;

  if (isEmpty(grid, x + dx1, y)) {
    grid.swap(x, y, x + dx1, y);
    return;
  }

  if (isEmpty(grid, x + dx2, y)) {
    grid.swap(x, y, x + dx2, y);
  }
}
