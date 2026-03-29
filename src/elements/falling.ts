import type { Grid } from "../grid/grid.ts";
import { canDisplace } from "./registry.ts";

/**
 * Shared falling logic for powders and liquids.
 * Tries: fall straight down, then slide diagonally.
 * Returns true if the cell moved.
 */
export function tryFall(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
  density: number,
): boolean {
  if (canDisplace(grid, x, y + 1, density)) {
    grid.swap(x, y, x, y + 1);
    return true;
  }

  const leftFirst = rng() < 0.5;
  const dx1 = leftFirst ? -1 : 1;
  const dx2 = leftFirst ? 1 : -1;

  if (canDisplace(grid, x + dx1, y + 1, density)) {
    grid.swap(x, y, x + dx1, y + 1);
    return true;
  }

  if (canDisplace(grid, x + dx2, y + 1, density)) {
    grid.swap(x, y, x + dx2, y + 1);
    return true;
  }

  return false;
}
