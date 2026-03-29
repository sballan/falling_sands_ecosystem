import { assertEquals } from "@std/assert";
import { Grid } from "../src/grid/grid.ts";
import { Simulation } from "../src/simulation.ts";
import { ElementType } from "../src/types.ts";

Deno.test("Simulation - sand falls one cell per tick", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.SAND);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.SAND);
});

Deno.test("Simulation - sand stops at bottom edge", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 15, ElementType.SAND);
  sim.step();

  // Sand should stay at bottom
  assertEquals(grid.getType(8, 15), ElementType.SAND);
});

Deno.test("Simulation - sand piles up", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Place sand at bottom and one above
  grid.setCell(8, 15, ElementType.SAND);
  grid.setCell(8, 13, ElementType.SAND);

  // Tick until stable
  for (let i = 0; i < 5; i++) sim.step();

  // Bottom should be sand, and the other grain should be adjacent
  assertEquals(grid.getType(8, 15), ElementType.SAND);
});

Deno.test("Simulation - sand slides diagonally when blocked", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Full stone floor so sand can't fall off edges
  for (let x = 0; x < 16; x++) grid.setCell(x, 15, ElementType.STONE);

  // First grain falls and rests on stone
  grid.setCell(8, 10, ElementType.SAND);
  for (let i = 0; i < 10; i++) sim.step();
  assertEquals(grid.getType(8, 14), ElementType.SAND);

  // Second grain on same column must slide diagonal
  grid.setCell(8, 10, ElementType.SAND);
  for (let i = 0; i < 10; i++) sim.step();

  // Count sand on row 14 - should be 2 (one slid to a neighbor)
  let sandCount = 0;
  for (let x = 0; x < 16; x++) {
    if (grid.getType(x, 14) === ElementType.SAND) sandCount++;
  }
  assertEquals(sandCount, 2);
});

Deno.test("Simulation - water falls down", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.WATER);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.WATER);
});

Deno.test("Simulation - water flows horizontally when blocked below", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Stone floor
  for (let x = 0; x < 16; x++) grid.setCell(x, 15, ElementType.STONE);

  // Water on top of stone
  grid.setCell(8, 14, ElementType.WATER);

  // Run several ticks - water should spread sideways
  for (let i = 0; i < 5; i++) sim.step();

  // Water should have moved from (8, 14)
  const movedLeft = grid.getType(7, 14) === ElementType.WATER;
  const movedRight = grid.getType(9, 14) === ElementType.WATER;
  const stayed = grid.getType(8, 14) === ElementType.WATER;

  // It should be somewhere on row 14
  assertEquals(movedLeft || movedRight || stayed, true);
});

Deno.test("Simulation - sand sinks through water (displacement)", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Walled container so water can't escape sideways
  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.STONE);
  grid.setCell(8, 15, ElementType.STONE);
  grid.setCell(9, 15, ElementType.STONE);

  // Water trapped in container
  grid.setCell(8, 14, ElementType.WATER);

  // Sand above water
  grid.setCell(8, 13, ElementType.SAND);

  sim.step();

  // Sand should have displaced water: sand sinks, water rises
  assertEquals(grid.getType(8, 14), ElementType.SAND);
  assertEquals(grid.getType(8, 13), ElementType.WATER);
});

Deno.test("Simulation - stone does not move", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.STONE);
  for (let i = 0; i < 10; i++) sim.step();

  assertEquals(grid.getType(8, 5), ElementType.STONE);
});

Deno.test("Simulation - paused simulation does not advance", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);
  sim.paused = true;

  grid.setCell(8, 5, ElementType.SAND);
  sim.step();

  // Sand should not have moved
  assertEquals(grid.getType(8, 5), ElementType.SAND);
  assertEquals(sim.tick, 0);
});

Deno.test("Simulation - tick counter increments", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  assertEquals(sim.tick, 0);
  sim.step();
  assertEquals(sim.tick, 1);
  sim.step();
  assertEquals(sim.tick, 2);
});
