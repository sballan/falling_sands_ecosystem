import { Grid } from "./grid/grid.ts";
import { Simulation } from "./simulation.ts";
import { Renderer } from "./render/renderer.ts";
import { InputHandler } from "./ui/input.ts";
import { ElementType } from "./types.ts";
import { createRNG } from "./rng.ts";
import {
  DEFAULT_GRID_WIDTH,
  DEFAULT_GRID_HEIGHT,
  DEFAULT_CELL_SIZE,
  DEFAULT_BRUSH_SIZE,
  TICK_MS,
} from "./constants.ts";

const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;

const grid = new Grid(DEFAULT_GRID_WIDTH, DEFAULT_GRID_HEIGHT);
const simulation = new Simulation(grid);
const renderer = new Renderer(ctx, grid, DEFAULT_CELL_SIZE);
const input = new InputHandler(
  canvas,
  grid,
  DEFAULT_CELL_SIZE,
  createRNG(42),
  DEFAULT_BRUSH_SIZE,
);

setupUI();

// --- Game loop ---
let lastTime = 0;
let accumulator = 0;
let tps = 0;
let ticksThisSecond = 0;
let lastTpsTime = 0;

function gameLoop(time: number): void {
  const dt = time - lastTime;
  lastTime = time;
  accumulator += Math.min(dt, 100); // cap to prevent spiral of death

  while (accumulator >= TICK_MS) {
    simulation.step();
    accumulator -= TICK_MS;
    ticksThisSecond++;
  }

  renderer.render();

  // TPS tracking
  if (time - lastTpsTime >= 1000) {
    tps = ticksThisSecond;
    ticksThisSecond = 0;
    lastTpsTime = time;
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((time) => {
  lastTime = time;
  lastTpsTime = time;
  gameLoop(time);
});

// --- UI wiring ---

function setupUI(): void {
  const palette = document.getElementById("palette")!;
  const elements: [string, ElementType, string][] = [
    ["Sand", ElementType.SAND, "#c2b280"],
    ["Water", ElementType.WATER, "#4488cc"],
    ["Soil", ElementType.SOIL, "#6b4423"],
    ["Stone", ElementType.STONE, "#888888"],
    ["Wood", ElementType.WOOD, "#8b5a2b"],
    ["Oil", ElementType.OIL, "#3d2b1f"],
    ["Salt", ElementType.SALT, "#f0f0f0"],
    ["Seed", ElementType.SEED, "#556b2f"],
    ["Wall", ElementType.WALL, "#444444"],
    ["Organic", ElementType.ORGANIC_MATTER, "#4a3728"],
    ["Waste", ElementType.WASTE, "#5c4033"],
    ["Fire", ElementType.FIRE, "#ff4500"],
    ["Acid", ElementType.ACID, "#39ff14"],
    ["Eraser", ElementType.EMPTY, "#1a1a2e"],
  ];

  for (const [name, type, color] of elements) {
    const btn = document.createElement("button");
    btn.textContent = name;
    btn.className = "element-btn";
    btn.style.borderBottomColor = color;
    btn.style.borderBottomWidth = "3px";
    if (type === input.selectedElement) btn.classList.add("selected");
    btn.addEventListener("click", () => {
      input.selectedElement = type;
      palette
        .querySelectorAll(".element-btn")
        .forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
    palette.appendChild(btn);
  }

  const playPauseBtn = document.getElementById("play-pause")!;
  playPauseBtn.addEventListener("click", () => {
    simulation.paused = !simulation.paused;
    playPauseBtn.textContent = simulation.paused ? "Play" : "Pause";
  });

  document.getElementById("clear")!.addEventListener("click", () => {
    grid.clear();
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && e.target === document.body) {
      e.preventDefault();
      simulation.paused = !simulation.paused;
      playPauseBtn.textContent = simulation.paused ? "Play" : "Pause";
    }
  });

  const brushDisplay = document.getElementById("brush-size")!;
  const statsDisplay = document.getElementById("stats")!;

  setInterval(() => {
    brushDisplay.textContent = `Brush: ${input.brushSize}`;
    statsDisplay.textContent =
      `Tick: ${simulation.tick} | TPS: ${tps} | FPS: ${renderer.fps}`;
  }, 200);
}
