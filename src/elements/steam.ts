import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { tickLifetime, tryRise } from "./gas.ts";

const CONDENSE_TEMP = 100;
const CONDENSE_CHANCE = 0.005;

export function updateSteam(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  if (tickLifetime(grid, x, y, rng, 80, 160)) return;

  // Condense back to water when cool
  const temp = grid.temperatures[grid.index(x, y)];
  if (temp < CONDENSE_TEMP && rng() < CONDENSE_CHANCE) {
    grid.setCell(x, y, ElementType.WATER, (rng() * 4) | 0);
    return;
  }

  tryRise(grid, x, y, rng);
}
