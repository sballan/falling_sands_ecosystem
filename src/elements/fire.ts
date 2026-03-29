import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { isEmpty } from "./registry.ts";
import { tickLifetime } from "./gas.ts";
import { AMBIENT_TEMPERATURE } from "../constants.ts";

const HEAT_RADIUS = 2;
const HEAT_AMOUNT = 10;

export function updateFire(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  if (tickLifetime(grid, x, y, rng, 20, 40)) return;

  // Heat surrounding cells
  for (let dy = -HEAT_RADIUS; dy <= HEAT_RADIUS; dy++) {
    for (let dx = -HEAT_RADIUS; dx <= HEAT_RADIUS; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.inBounds(nx, ny)) continue;
      const ni = grid.index(nx, ny);
      grid.temperatures[ni] = Math.min(255, grid.temperatures[ni] + HEAT_AMOUNT);
    }
  }

  // Evaporate adjacent water -> steam (and extinguish self)
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.inBounds(nx, ny)) continue;
      if (grid.getType(nx, ny) === ElementType.WATER) {
        grid.setCell(nx, ny, ElementType.STEAM, (rng() * 4) | 0);
        grid.markUpdated(nx, ny);
        grid.temperatures[grid.index(nx, ny)] = AMBIENT_TEMPERATURE;
        grid.setCell(x, y, ElementType.EMPTY);
        return;
      }
    }
  }

  // Produce smoke above
  if (isEmpty(grid, x, y - 1) && rng() < 0.3) {
    grid.setCell(x, y - 1, ElementType.SMOKE, (rng() * 4) | 0);
    grid.markUpdated(x, y - 1);
  }

  // Slight upward float (10% chance)
  if (rng() < 0.1 && isEmpty(grid, x, y - 1)) {
    grid.swap(x, y, x, y - 1);
  }
}
