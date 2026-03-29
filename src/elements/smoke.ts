import type { Grid } from "../grid/grid.ts";
import { tickLifetime, tryRise } from "./gas.ts";

export function updateSmoke(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  if (tickLifetime(grid, x, y, rng, 40, 80)) return;
  tryRise(grid, x, y, rng);
}
