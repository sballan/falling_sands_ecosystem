import { assertEquals, assert } from "@std/assert";
import { Grid } from "../src/grid/grid.ts";
import { ElementType } from "../src/types.ts";

Deno.test("Grid - constructor initializes with correct dimensions", () => {
  const grid = new Grid(64, 32);
  assertEquals(grid.width, 64);
  assertEquals(grid.height, 32);
  assertEquals(grid.size, 64 * 32);
});

Deno.test("Grid - all cells start as EMPTY", () => {
  const grid = new Grid(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      assertEquals(grid.getType(x, y), ElementType.EMPTY);
    }
  }
});

Deno.test("Grid - setCell and getType round-trip", () => {
  const grid = new Grid(16, 16);
  grid.setCell(5, 10, ElementType.SAND, 2);
  assertEquals(grid.getType(5, 10), ElementType.SAND);
  assertEquals(grid.variants[grid.index(5, 10)], 2);
});

Deno.test("Grid - inBounds checks edges correctly", () => {
  const grid = new Grid(16, 16);
  assert(grid.inBounds(0, 0));
  assert(grid.inBounds(15, 15));
  assert(!grid.inBounds(-1, 0));
  assert(!grid.inBounds(0, -1));
  assert(!grid.inBounds(16, 0));
  assert(!grid.inBounds(0, 16));
});

Deno.test("Grid - swap exchanges two cells completely", () => {
  const grid = new Grid(16, 16);
  grid.setCell(2, 3, ElementType.SAND, 1);
  grid.setCell(2, 4, ElementType.WATER, 2);

  grid.swap(2, 3, 2, 4);

  assertEquals(grid.getType(2, 3), ElementType.WATER);
  assertEquals(grid.getType(2, 4), ElementType.SAND);
  assertEquals(grid.variants[grid.index(2, 3)], 2);
  assertEquals(grid.variants[grid.index(2, 4)], 1);
});

Deno.test("Grid - swap marks both cells as updated", () => {
  const grid = new Grid(16, 16);
  grid.clearUpdated();
  grid.setCell(0, 0, ElementType.SAND);
  grid.setCell(0, 1, ElementType.EMPTY);

  grid.swap(0, 0, 0, 1);

  assert(grid.isUpdated(0, 0));
  assert(grid.isUpdated(0, 1));
});

Deno.test("Grid - dirty chunks track modifications", () => {
  const grid = new Grid(64, 64);
  grid.clearDirtyChunks();

  // All chunks should be clean
  assert(!grid.isChunkDirty(0, 0));

  // Setting a cell dirties its chunk
  grid.setCell(3, 3, ElementType.SAND);
  assert(grid.isChunkDirty(0, 0));

  // A cell in a different chunk
  grid.setCell(20, 20, ElementType.WATER);
  assert(grid.isChunkDirty(1, 1));

  // Clear and verify
  grid.clearDirtyChunks();
  assert(!grid.isChunkDirty(0, 0));
  assert(!grid.isChunkDirty(1, 1));
});

Deno.test("Grid - clear resets all cells", () => {
  const grid = new Grid(16, 16);
  grid.setCell(5, 5, ElementType.STONE, 3);
  grid.setCell(10, 10, ElementType.WATER, 1);

  grid.clear();

  assertEquals(grid.getType(5, 5), ElementType.EMPTY);
  assertEquals(grid.getType(10, 10), ElementType.EMPTY);
});
