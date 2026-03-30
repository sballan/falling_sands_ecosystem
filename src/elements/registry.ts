import { ElementType, Category } from "../types.ts";
import type { Grid } from "../grid/grid.ts";
import { updateSand } from "./sand.ts";
import { updateWater } from "./water.ts";
import { updateFire } from "./fire.ts";
import { updateSmoke } from "./smoke.ts";
import { updateSteam } from "./steam.ts";
import { updateWood } from "./wood.ts";
import { updateOil } from "./oil.ts";
import { updateAcid } from "./acid.ts";
import { updateAsh } from "./ash.ts";
import { updateSoil } from "./soil.ts";
import { updateSalt } from "./salt.ts";
import { updateSeed } from "./seed.ts";
import { updatePlant } from "./plant.ts";
import { updateOrganicMatter } from "./organic_matter.ts";
import { updateWaste } from "./waste.ts";

export type UpdateFn = (
  grid: Grid,
  x: number,
  y: number,
  rng: () => number,
) => void;

export interface ElementDef {
  category: Category;
  density: number;
  color: [number, number, number];
  colorVariation: number;
  update: UpdateFn | null;
}

export const ELEMENT_DEFS: Record<number, ElementDef> = {
  [ElementType.EMPTY]: {
    category: Category.EMPTY,
    density: 0,
    color: [26, 26, 46],
    colorVariation: 0,
    update: null,
  },
  [ElementType.SAND]: {
    category: Category.POWDER,
    density: 3,
    color: [194, 178, 128],
    colorVariation: 15,
    update: updateSand,
  },
  [ElementType.WATER]: {
    category: Category.LIQUID,
    density: 2,
    color: [68, 136, 204],
    colorVariation: 10,
    update: updateWater,
  },
  [ElementType.STONE]: {
    category: Category.STATIC,
    density: 100,
    color: [136, 136, 136],
    colorVariation: 10,
    update: null,
  },
  [ElementType.WALL]: {
    category: Category.STATIC,
    density: 100,
    color: [68, 68, 68],
    colorVariation: 0,
    update: null,
  },
  [ElementType.FIRE]: {
    category: Category.SPECIAL,
    density: 0,
    color: [255, 69, 0],
    colorVariation: 0,
    update: updateFire,
  },
  [ElementType.SMOKE]: {
    category: Category.GAS,
    density: 0,
    color: [47, 47, 47],
    colorVariation: 5,
    update: updateSmoke,
  },
  [ElementType.STEAM]: {
    category: Category.GAS,
    density: 0,
    color: [220, 220, 220],
    colorVariation: 5,
    update: updateSteam,
  },
  [ElementType.WOOD]: {
    category: Category.STATIC,
    density: 100,
    color: [139, 90, 43],
    colorVariation: 10,
    update: updateWood,
  },
  [ElementType.OIL]: {
    category: Category.LIQUID,
    density: 1,
    color: [61, 43, 31],
    colorVariation: 5,
    update: updateOil,
  },
  [ElementType.ACID]: {
    category: Category.LIQUID,
    density: 2,
    color: [57, 255, 20],
    colorVariation: 10,
    update: updateAcid,
  },
  [ElementType.ASH]: {
    category: Category.POWDER,
    density: 1,
    color: [176, 176, 176],
    colorVariation: 10,
    update: updateAsh,
  },
  [ElementType.SOIL]: {
    category: Category.POWDER,
    density: 3,
    color: [107, 68, 35],
    colorVariation: 10,
    update: updateSoil,
  },
  [ElementType.SALT]: {
    category: Category.POWDER,
    density: 3,
    color: [240, 240, 240],
    colorVariation: 5,
    update: updateSalt,
  },
  [ElementType.SEED]: {
    category: Category.POWDER,
    density: 3,
    color: [85, 107, 47],
    colorVariation: 5,
    update: updateSeed,
  },
  [ElementType.PLANT]: {
    category: Category.STATIC,
    density: 100,
    color: [34, 139, 34],
    colorVariation: 15,
    update: updatePlant,
  },
  [ElementType.ORGANIC_MATTER]: {
    category: Category.POWDER,
    density: 2,
    color: [74, 55, 40],
    colorVariation: 10,
    update: updateOrganicMatter,
  },
  [ElementType.WASTE]: {
    category: Category.POWDER,
    density: 2,
    color: [92, 64, 51],
    colorVariation: 8,
    update: updateWaste,
  },
};

export function isEmpty(grid: Grid, x: number, y: number): boolean {
  return grid.inBounds(x, y) && grid.getType(x, y) === ElementType.EMPTY;
}

/** Check if a given element type exists within a radius. */
export function hasTypeInRadius(
  grid: Grid,
  x: number,
  y: number,
  radius: number,
  type: ElementType,
): boolean {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (dx * dx + dy * dy > radius * radius) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (grid.inBounds(nx, ny) && grid.getType(nx, ny) === type) return true;
    }
  }
  return false;
}

/** Check if any adjacent cell (8-directional) is a given type. */
export function hasAdjacentType(
  grid: Grid,
  x: number,
  y: number,
  type: ElementType,
): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (grid.inBounds(nx, ny) && grid.getType(nx, ny) === type) return true;
    }
  }
  return false;
}

export function canDisplace(
  grid: Grid,
  x: number,
  y: number,
  myDensity: number,
): boolean {
  if (!grid.inBounds(x, y)) return false;
  const targetType = grid.getType(x, y);
  if (targetType === ElementType.EMPTY) return true;
  const targetDef = ELEMENT_DEFS[targetType];
  if (!targetDef) return false;
  if (
    targetDef.category === Category.LIQUID &&
    targetDef.density < myDensity
  ) {
    return true;
  }
  return false;
}
