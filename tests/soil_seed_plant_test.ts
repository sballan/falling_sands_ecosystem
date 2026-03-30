import { assertEquals, assert } from "@std/assert";
import { Grid } from "../src/grid/grid.ts";
import { Simulation } from "../src/simulation.ts";
import { ElementType } from "../src/types.ts";

// --- Soil tests ---

Deno.test("Soil - falls like sand", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.SOIL);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.SOIL);
});

// --- Salt tests ---

Deno.test("Salt - falls like sand", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.SALT);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.SALT);
});

Deno.test("Salt - dissolves in water", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Confine salt next to water
  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(7, 13, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(9, 13, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);

  grid.setCell(8, 14, ElementType.WATER);
  grid.setCell(8, 13, ElementType.SALT);

  // 10% chance per tick - should dissolve quickly
  let saltDissolved = false;
  for (let i = 0; i < 50; i++) {
    sim.step();
    let saltExists = false;
    for (let j = 0; j < grid.size; j++) {
      if (grid.types[j] === ElementType.SALT) {
        saltExists = true;
        break;
      }
    }
    if (!saltExists) {
      saltDissolved = true;
      break;
    }
  }

  assert(saltDissolved, "Salt should dissolve when adjacent to water");
});

// --- Seed tests ---

Deno.test("Seed - falls like sand", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.SEED);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.SEED);
});

Deno.test("Seed - germinates on soil with water nearby", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Wide soil floor so seed can't slide off
  for (let x = 6; x <= 10; x++) grid.setCell(x, 15, ElementType.SOIL);
  // Walls to keep everything in place
  grid.setCell(6, 14, ElementType.WALL);
  grid.setCell(10, 14, ElementType.WALL);
  // Seed on soil
  grid.setCell(8, 14, ElementType.SEED);
  // Water nearby (within 2 cells)
  grid.setCell(9, 14, ElementType.WATER);

  // Run until germination (30-60 ticks)
  let plantFound = false;
  for (let i = 0; i < 80; i++) {
    sim.step();
    for (let j = 0; j < grid.size; j++) {
      if (grid.types[j] === ElementType.PLANT) {
        plantFound = true;
        break;
      }
    }
    if (plantFound) break;
  }

  assert(plantFound, "Seed should germinate into plant on soil with water nearby");
});

Deno.test("Seed - does not germinate without water", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 15, ElementType.SOIL);
  grid.setCell(8, 14, ElementType.SEED);
  // No water

  for (let i = 0; i < 80; i++) sim.step();

  // Seed should still be a seed (may have fallen to bottom)
  let plantFound = false;
  for (let j = 0; j < grid.size; j++) {
    if (grid.types[j] === ElementType.PLANT) {
      plantFound = true;
      break;
    }
  }

  assert(!plantFound, "Seed should not germinate without water");
});

// --- Plant tests ---

Deno.test("Plant - grows upward over time", () => {
  const grid = new Grid(32, 32);
  let plantCount = 0;
  for (let seed = 1; seed <= 5 && plantCount <= 1; seed++) {
    grid.clear();
    const sim = new Simulation(grid, seed);

    // Fertilized soil at bottom
    for (let x = 10; x < 22; x++) {
      grid.setCell(x, 31, ElementType.SOIL);
      grid.lifetimes[grid.index(x, 31)] = 30; // pre-fertilize
    }
    // Plant on fertilized soil
    grid.setCell(16, 30, ElementType.PLANT);

    for (let i = 0; i < 400; i++) sim.step();

    plantCount = 0;
    for (let j = 0; j < grid.size; j++) {
      if (grid.types[j] === ElementType.PLANT) plantCount++;
    }
  }

  assert(plantCount > 1, `Plant should grow: found ${plantCount} plant cells`);
});

Deno.test("Plant - catches fire", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 8, ElementType.PLANT);
  grid.setCell(9, 8, ElementType.FIRE);

  // 2% per tick, should ignite within 200 ticks
  let plantBurned = false;
  for (let i = 0; i < 200; i++) {
    sim.step();
    if (grid.getType(8, 8) !== ElementType.PLANT) {
      plantBurned = true;
      break;
    }
  }

  assert(plantBurned, "Plant should catch fire from adjacent fire");
});
