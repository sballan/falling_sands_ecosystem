import type { Grid } from "../grid/grid.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 1;

export function updateAsh(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  // Ash falls slower than sand - skip 30% of ticks
  if (rng() < 0.3) return;
  tryFall(grid, x, y, rng, DENSITY);
}
