import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { tryFall } from "./falling.ts";
import { hasAdjacentType } from "./registry.ts";

const DENSITY = 2;
const DECAY_MIN = 200;
const DECAY_RANGE = 200; // decays between 200-400 ticks
const IGNITION_CHANCE = 0.05;

export function updateOrganicMatter(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const i = grid.index(x, y);
  const life = grid.lifetimes[i];
  grid.lifetimes[i] = life + 1;

  // Decay into soil after 200-400 ticks
  if (life >= DECAY_MIN && rng() < 1 / DECAY_RANGE) {
    grid.setCell(x, y, ElementType.SOIL, (rng() * 4) | 0);
    return;
  }

  // Ignite from adjacent fire
  if (hasAdjacentType(grid, x, y, ElementType.FIRE) && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  // High temperature ignition
  if (grid.temperatures[i] > 220 && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  tryFall(grid, x, y, rng, DENSITY);
}
