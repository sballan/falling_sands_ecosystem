import type { Grid } from "../grid/grid.ts";
import { tryFall } from "./falling.ts";

const DENSITY = 3;

export function updateSand(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  tryFall(grid, x, y, rng, DENSITY);
}
