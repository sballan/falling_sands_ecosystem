import { assertEquals, assert } from "@std/assert";
import { Grid } from "../src/grid/grid.ts";
import { Simulation } from "../src/simulation.ts";
import { ElementType } from "../src/types.ts";

// --- Fire tests ---

Deno.test("Fire - expires after its lifetime", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 8, ElementType.FIRE);

  // Run enough ticks for fire to expire (max 40 ticks)
  for (let i = 0; i < 50; i++) sim.step();

  assertEquals(grid.getType(8, 8), ElementType.EMPTY);
});

Deno.test("Fire - heats surrounding cells", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  const ambientTemp = grid.temperatures[grid.index(8, 9)];
  grid.setCell(8, 8, ElementType.FIRE);

  sim.step();

  // Adjacent cell should be hotter than ambient
  assert(grid.temperatures[grid.index(8, 9)] > ambientTemp);
});

Deno.test("Fire - evaporates adjacent water into steam", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 8, ElementType.FIRE);
  grid.setCell(9, 8, ElementType.WATER);

  sim.step();

  // Either fire was extinguished or water became steam
  const fireGone = grid.getType(8, 8) === ElementType.EMPTY;
  const steamCreated = grid.getType(9, 8) === ElementType.STEAM;

  assert(fireGone, "Fire should be extinguished by water");
  assert(steamCreated, "Water should become steam");
});

Deno.test("Fire - produces smoke above", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 8, ElementType.FIRE);

  // Run several ticks - smoke should appear above at some point
  let smokeFound = false;
  for (let i = 0; i < 20; i++) {
    sim.step();
    // Check a column above fire for smoke
    for (let y = 0; y < 8; y++) {
      if (grid.getType(8, y) === ElementType.SMOKE) {
        smokeFound = true;
        break;
      }
    }
    if (smokeFound) break;
  }

  assert(smokeFound, "Fire should produce smoke above it");
});

// --- Smoke tests ---

Deno.test("Smoke - rises upward", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 10, ElementType.SMOKE);

  sim.step();

  // Smoke should have moved up
  const movedUp = grid.getType(8, 9) === ElementType.SMOKE;
  const driftedLeft = grid.getType(7, 9) === ElementType.SMOKE;
  const driftedRight = grid.getType(9, 9) === ElementType.SMOKE;

  assert(
    movedUp || driftedLeft || driftedRight,
    "Smoke should rise or drift upward",
  );
});

Deno.test("Smoke - dissipates after lifetime", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Place smoke at top so it can't rise off the grid
  grid.setCell(8, 0, ElementType.SMOKE);

  // Run enough ticks for smoke to dissipate (max 80 ticks)
  for (let i = 0; i < 90; i++) sim.step();

  // Smoke should be gone from entire grid
  let smokeCount = 0;
  for (let i = 0; i < grid.size; i++) {
    if (grid.types[i] === ElementType.SMOKE) smokeCount++;
  }

  assertEquals(smokeCount, 0, "Smoke should dissipate after its lifetime");
});

// --- Steam tests ---

Deno.test("Steam - rises upward", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 10, ElementType.STEAM);

  sim.step();

  const movedUp = grid.getType(8, 9) === ElementType.STEAM;
  const driftedLeft = grid.getType(7, 9) === ElementType.STEAM;
  const driftedRight = grid.getType(9, 9) === ElementType.STEAM;

  assert(
    movedUp || driftedLeft || driftedRight,
    "Steam should rise or drift upward",
  );
});

Deno.test("Steam - condenses to water when cool", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Confine steam so it can't move and lose its temperature
  grid.setCell(7, 0, ElementType.WALL);
  grid.setCell(9, 0, ElementType.WALL);
  grid.setCell(7, 1, ElementType.WALL);
  grid.setCell(8, 1, ElementType.WALL);
  grid.setCell(9, 1, ElementType.WALL);

  grid.setCell(8, 0, ElementType.STEAM);

  // Run many ticks - keep forcing low temperature each tick
  let waterFound = false;
  for (let i = 0; i < 1000; i++) {
    // Force low temp so cooling toward ambient doesn't defeat us
    const steamIdx = grid.index(8, 0);
    if (grid.types[steamIdx] === ElementType.STEAM) {
      grid.temperatures[steamIdx] = 50;
    }
    sim.step();
    // Check if steam condensed
    for (let j = 0; j < grid.size; j++) {
      if (grid.types[j] === ElementType.WATER) {
        waterFound = true;
        break;
      }
    }
    if (waterFound) break;
  }

  assert(waterFound, "Steam should eventually condense to water when cool");
});

// --- Temperature tests ---

Deno.test("Temperature - cools toward ambient over time", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Set a cell to high temperature
  grid.setCell(8, 8, ElementType.STONE);
  grid.temperatures[grid.index(8, 8)] = 200;

  // Run several ticks
  for (let i = 0; i < 10; i++) sim.step();

  // Temperature should have decreased toward ambient (128)
  const temp = grid.temperatures[grid.index(8, 8)];
  assert(temp < 200, "Temperature should cool toward ambient");
  assert(temp > 128, "Temperature should not drop below ambient after 10 ticks");
});

Deno.test("Temperature - water boils to steam at high temp", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 8, ElementType.WATER);
  grid.temperatures[grid.index(8, 8)] = 220; // above boil threshold

  sim.step();

  // Water should have become steam (and then possibly moved)
  // Check for steam anywhere since it rises
  let steamFound = false;
  for (let i = 0; i < grid.size; i++) {
    if (grid.types[i] === ElementType.STEAM) {
      steamFound = true;
      break;
    }
  }

  assert(steamFound, "Water should boil into steam at high temperature");
});
