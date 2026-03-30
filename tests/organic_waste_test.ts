import { assertEquals, assert } from "@std/assert";
import { Grid } from "../src/grid/grid.ts";
import { Simulation } from "../src/simulation.ts";
import { ElementType } from "../src/types.ts";

// --- Organic Matter tests ---

Deno.test("Organic Matter - falls with gravity", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.ORGANIC_MATTER);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.ORGANIC_MATTER);
});

Deno.test("Organic Matter - decays into soil over time", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Confine organic matter so it can't slide away
  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);
  grid.setCell(8, 14, ElementType.ORGANIC_MATTER);

  let decayed = false;
  for (let i = 0; i < 600; i++) {
    sim.step();
    if (grid.getType(8, 14) === ElementType.SOIL) {
      decayed = true;
      break;
    }
  }

  assert(decayed, "Organic matter should decay into soil within 600 ticks");
});

Deno.test("Organic Matter - does not decay before 200 ticks", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);
  grid.setCell(8, 14, ElementType.ORGANIC_MATTER);

  for (let i = 0; i < 190; i++) sim.step();

  assertEquals(
    grid.getType(8, 14),
    ElementType.ORGANIC_MATTER,
    "Organic matter should not decay before 200 ticks",
  );
});

Deno.test("Organic Matter - ignites from adjacent fire", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Enclose so it stays adjacent
  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);

  grid.setCell(8, 14, ElementType.ORGANIC_MATTER);
  grid.setCell(8, 13, ElementType.FIRE);

  let ignited = false;
  for (let i = 0; i < 200; i++) {
    sim.step();
    const type = grid.getType(8, 14);
    if (type === ElementType.FIRE || type === ElementType.EMPTY) {
      ignited = true;
      break;
    }
  }

  assert(ignited, "Organic matter should ignite from adjacent fire");
});

Deno.test("Organic Matter - dissolved by acid", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(7, 13, ElementType.WALL);
  grid.setCell(9, 13, ElementType.WALL);
  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);

  grid.setCell(8, 14, ElementType.ORGANIC_MATTER);
  grid.setCell(8, 13, ElementType.ACID);

  let dissolved = false;
  for (let i = 0; i < 200; i++) {
    sim.step();
    let found = false;
    for (let j = 0; j < grid.size; j++) {
      if (grid.types[j] === ElementType.ORGANIC_MATTER) {
        found = true;
        break;
      }
    }
    if (!found) {
      dissolved = true;
      break;
    }
  }

  assert(dissolved, "Acid should dissolve organic matter");
});

// --- Waste tests ---

Deno.test("Waste - falls with gravity", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.WASTE);
  sim.step();

  assertEquals(grid.getType(8, 5), ElementType.EMPTY);
  assertEquals(grid.getType(8, 6), ElementType.WASTE);
});

Deno.test("Waste - fertilizes adjacent soil", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  // Confine waste and soil side by side
  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(10, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);
  grid.setCell(10, 15, ElementType.WALL);
  grid.setCell(8, 14, ElementType.WASTE);
  grid.setCell(9, 14, ElementType.SOIL);

  sim.step();

  // Soil should be immediately fertilized (lifetime >= 30)
  const soilIdx = grid.index(9, 14);
  assert(
    grid.lifetimes[soilIdx] >= 30,
    "Waste should fertilize adjacent soil immediately",
  );
});

Deno.test("Waste - decays into soil over time", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);
  grid.setCell(8, 14, ElementType.WASTE);

  let decayed = false;
  for (let i = 0; i < 800; i++) {
    sim.step();
    if (grid.getType(8, 14) === ElementType.SOIL) {
      decayed = true;
      break;
    }
  }

  assert(decayed, "Waste should decay into soil within 800 ticks");
});

Deno.test("Waste - does not decay before 300 ticks", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(7, 14, ElementType.WALL);
  grid.setCell(9, 14, ElementType.WALL);
  grid.setCell(7, 15, ElementType.WALL);
  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(9, 15, ElementType.WALL);
  grid.setCell(8, 14, ElementType.WASTE);

  for (let i = 0; i < 290; i++) sim.step();

  assertEquals(
    grid.getType(8, 14),
    ElementType.WASTE,
    "Waste should not decay before 300 ticks",
  );
});

// --- Wall interaction tests ---

Deno.test("Wall - immune to acid", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 15, ElementType.WALL);
  grid.setCell(8, 14, ElementType.ACID);

  for (let i = 0; i < 200; i++) sim.step();

  assertEquals(grid.getType(8, 15), ElementType.WALL, "Wall should be immune to acid");
});

Deno.test("Wall - immune to fire", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 14, ElementType.WALL);
  grid.setCell(8, 13, ElementType.FIRE);

  for (let i = 0; i < 100; i++) sim.step();

  assertEquals(grid.getType(8, 14), ElementType.WALL, "Wall should be immune to fire");
});

Deno.test("Wall - does not move (static)", () => {
  const grid = new Grid(16, 16);
  const sim = new Simulation(grid, 42);

  grid.setCell(8, 5, ElementType.WALL);
  for (let i = 0; i < 10; i++) sim.step();

  assertEquals(grid.getType(8, 5), ElementType.WALL, "Wall should not move");
});
