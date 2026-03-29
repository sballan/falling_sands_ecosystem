import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { isEmpty } from "./registry.ts";

/**
 * Initialize lifetime tracking for transient elements (fire, smoke, steam).
 * Stores random max life in variant field. Returns true if expired (caller should remove).
 */
export function tickLifetime(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
  minLife: number,
  maxLife: number,
): boolean {
  const i = grid.index(x, y);
  const life = grid.lifetimes[i];

  if (life === 0) {
    grid.lifetimes[i] = 1;
    grid.variants[i] = minLife + ((rng() * (maxLife - minLife)) | 0);
  }

  const limit = grid.variants[i] || maxLife;

  if (life > limit) {
    grid.setCell(x, y, ElementType.EMPTY);
    return true;
  }

  grid.lifetimes[i] = life + 1;
  return false;
}

/**
 * Shared rising logic for gas elements (smoke, steam).
 * Tries: rise straight up, then drift diagonally up, then drift horizontally.
 * Returns true if the cell moved.
 */
export function tryRise(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): boolean {
  // Rise straight up
  if (isEmpty(grid, x, y - 1)) {
    grid.swap(x, y, x, y - 1);
    return true;
  }

  // Drift diagonally up
  const leftFirst = rng() < 0.5;
  const dx1 = leftFirst ? -1 : 1;
  const dx2 = leftFirst ? 1 : -1;

  if (isEmpty(grid, x + dx1, y - 1)) {
    grid.swap(x, y, x + dx1, y - 1);
    return true;
  }

  if (isEmpty(grid, x + dx2, y - 1)) {
    grid.swap(x, y, x + dx2, y - 1);
    return true;
  }

  // Drift horizontally
  if (isEmpty(grid, x + dx1, y)) {
    grid.swap(x, y, x + dx1, y);
    return true;
  }

  if (isEmpty(grid, x + dx2, y)) {
    grid.swap(x, y, x + dx2, y);
    return true;
  }

  return false;
}
