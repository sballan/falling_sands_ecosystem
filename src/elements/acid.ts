import type { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { updateLiquid } from "./falling.ts";

const DENSITY = 2;
const SELF_DEPLETE_CHANCE = 0.5;

const DISSOLVE_CHANCE: Partial<Record<ElementType, number>> = {
  [ElementType.SAND]: 0.01,
  [ElementType.STONE]: 0.002,
  [ElementType.WOOD]: 0.05,
  [ElementType.ORGANIC_MATTER]: 0.1,
  [ElementType.WASTE]: 0.08,
  [ElementType.PLANT]: 0.05,
  [ElementType.SOIL]: 0.01,
  [ElementType.SALT]: 0.05,
  [ElementType.ASH]: 0.05,
};

export function updateAcid(
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
): void {
  // Try to dissolve an adjacent cell
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.inBounds(nx, ny)) continue;
      const chance = DISSOLVE_CHANCE[grid.getType(nx, ny) as ElementType];
      if (chance !== undefined && rng() < chance) {
        grid.setCell(nx, ny, ElementType.EMPTY);
        if (rng() < SELF_DEPLETE_CHANCE) {
          grid.setCell(x, y, ElementType.EMPTY);
          return;
        }
      }
    }
  }

  updateLiquid(grid, x, y, rng, DENSITY);
}
