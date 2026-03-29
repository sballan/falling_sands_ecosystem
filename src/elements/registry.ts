import { ElementType, Category } from "../types.ts";
import type { Grid } from "../grid/grid.ts";
import { updateSand } from "./sand.ts";
import { updateWater } from "./water.ts";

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
};

export function isEmpty(grid: Grid, x: number, y: number): boolean {
  return grid.inBounds(x, y) && grid.getType(x, y) === ElementType.EMPTY;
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
