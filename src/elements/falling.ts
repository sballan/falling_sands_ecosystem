import type { Grid } from "../grid/grid.ts";
import { canDisplace, isEmpty } from "./registry.ts";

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

/**
 * Shared liquid behavior: fall, then flow horizontally.
 * Used by water, oil, acid.
 */
export function updateLiquid(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
  density: number,
): void {
  if (tryFall(grid, x, y, rng, density)) return;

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
