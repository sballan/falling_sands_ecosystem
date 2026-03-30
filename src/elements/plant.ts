import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { isEmpty, hasAdjacentType } from "./registry.ts";

const BASE_GROWTH_CHANCE = 0.15;
const VERTICAL_HALFLIFE = 300;
const HORIZONTAL_HALFLIFE = 80;
const SEED_PRODUCTION_CHANCE = 0.02;
const IGNITION_CHANCE = 0.02;
const MAX_PLANT_NEIGHBORS = 3; // cells with more plant neighbors than this are "interior" and stop growing

function countPlantNeighbors(grid: Grid, x: number, y: number): number {
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (grid.inBounds(x + dx, y + dy) && grid.getType(x + dx, y + dy) === ElementType.PLANT) {
        count++;
      }
    }
  }
  return count;
}

export function updatePlant(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  const i = grid.index(x, y);

  // Flammable: ignite from adjacent fire
  if (hasAdjacentType(grid, x, y, ElementType.FIRE) && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  if (grid.temperatures[i] > 220 && rng() < IGNITION_CHANCE) {
    grid.setCell(x, y, ElementType.FIRE);
    return;
  }

  // Need fertilized soil somewhere below to grow
  let hasFertilizedSoil = false;
  for (let cy = y + 1; cy < Math.min(y + 40, grid.height); cy++) {
    const t = grid.getType(x, cy);
    if (t === ElementType.SOIL) {
      if (grid.lifetimes[grid.index(x, cy)] >= 30) hasFertilizedSoil = true;
      break;
    }
    if (t !== ElementType.PLANT && t !== ElementType.EMPTY) break;
  }
  if (!hasFertilizedSoil) return;

  const age = grid.lifetimes[i];
  grid.lifetimes[i] = Math.min(age + 1, 65535);

  // Mature plants produce seeds
  if (age > 200 && rng() < SEED_PRODUCTION_CHANCE) {
    const dx = rng() < 0.5 ? -1 : 1;
    if (isEmpty(grid, x + dx, y)) {
      grid.setCell(x + dx, y, ElementType.SEED, (rng() * 4) | 0);
    }
  }

  // Interior cells (surrounded by plant) don't grow - only tips/edges grow
  if (countPlantNeighbors(grid, x, y) > MAX_PLANT_NEIGHBORS) return;

  // Growth chance decays with age but never reaches zero
  const verticalChance = BASE_GROWTH_CHANCE * Math.pow(0.5, age / VERTICAL_HALFLIFE);
  const horizontalChance = BASE_GROWTH_CHANCE * Math.pow(0.5, age / HORIZONTAL_HALFLIFE);

  // Pick growth direction
  const roll = rng();
  let gx = x;
  let gy = y;
  let chance: number;

  if (roll < 0.6) {
    // Grow up
    gy = y - 1;
    chance = verticalChance;
  } else if (roll < 0.8) {
    // Grow diagonally up
    gy = y - 1;
    gx = x + (rng() < 0.5 ? -1 : 1);
    chance = (verticalChance + horizontalChance) / 2;
  } else {
    // Grow sideways
    gx = x + (rng() < 0.5 ? -1 : 1);
    chance = horizontalChance;
  }

  if (rng() > chance) return;

  if (grid.inBounds(gx, gy)) {
    const target = grid.getType(gx, gy);
    if (target === ElementType.EMPTY || target === ElementType.SEED) {
      grid.setCell(gx, gy, ElementType.PLANT, (rng() * 4) | 0);
      grid.markUpdated(gx, gy);
    }
  }
}
