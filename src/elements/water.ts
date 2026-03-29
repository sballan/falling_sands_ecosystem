import type { Grid } from "../grid/grid.ts";
import { isEmpty } from "./registry.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 2;

export function updateWater(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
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
