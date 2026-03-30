import { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { ELEMENT_DEFS } from "../elements/registry.ts";
import { CHUNK_SIZE } from "../constants.ts";

// Fire flicker palette
const FIRE_COLORS: [number, number, number][] = [
  [255, 69, 0],    // #FF4500
  [255, 140, 0],   // #FF8C00
  [255, 215, 0],   // #FFD700
];

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private grid: Grid;
  private cellSize: number;
  private imageData: ImageData;
  private frameCount = 0;
  private lastFpsTime = 0;
  fps = 0;

  constructor(ctx: CanvasRenderingContext2D, grid: Grid, cellSize: number) {
    this.ctx = ctx;
    this.grid = grid;
    this.cellSize = cellSize;

    const canvasWidth = grid.width * cellSize;
    const canvasHeight = grid.height * cellSize;
    ctx.canvas.width = canvasWidth;
    ctx.canvas.height = canvasHeight;

    this.imageData = ctx.createImageData(canvasWidth, canvasHeight);
    this.fillBackground();
  }

  private fillBackground(): void {
    const data = this.imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 26;
      data[i + 1] = 26;
      data[i + 2] = 46;
      data[i + 3] = 255;
    }
  }

  render(): void {
    const { grid, cellSize, imageData } = this;
    const data = imageData.data;
    const canvasWidth = grid.width * cellSize;

    for (let cy = 0; cy < grid.chunksY; cy++) {
      for (let cx = 0; cx < grid.chunksX; cx++) {
        if (!grid.isChunkDirty(cx, cy)) continue;

        const startX = cx * CHUNK_SIZE;
        const startY = cy * CHUNK_SIZE;
        const endX = Math.min(startX + CHUNK_SIZE, grid.width);
        const endY = Math.min(startY + CHUNK_SIZE, grid.height);

        for (let y = startY; y < endY; y++) {
          for (let x = startX; x < endX; x++) {
            const type = grid.getType(x, y);
            const def = ELEMENT_DEFS[type];
            if (!def) continue;

            let r: number, g: number, b: number;

            // Fire flickers randomly each frame
            if (type === ElementType.FIRE) {
              const fc = FIRE_COLORS[(Math.random() * 3) | 0];
              [r, g, b] = fc;
            } else {
              [r, g, b] = def.color;
              if (def.colorVariation > 0) {
                const variant = grid.variants[grid.index(x, y)];
                const offset = ((variant & 3) - 1.5) * def.colorVariation;
                r = Math.max(0, Math.min(255, (r + offset) | 0));
                g = Math.max(0, Math.min(255, (g + offset) | 0));
                b = Math.max(0, Math.min(255, (b + offset) | 0));
              }
              // Fertilized soil is darker
              if (type === ElementType.SOIL && grid.lifetimes[grid.index(x, y)] >= 30) {
                r = Math.max(0, (r * 0.6) | 0);
                g = Math.max(0, (g * 0.6) | 0);
                b = Math.max(0, (b * 0.6) | 0);
              }
            }

            const rowBase = y * cellSize;
            const colBase = x * cellSize;
            for (let dy = 0; dy < cellSize; dy++) {
              for (let dx = 0; dx < cellSize; dx++) {
                const idx =
                  ((rowBase + dy) * canvasWidth + (colBase + dx)) * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = 255;
              }
            }
          }
        }
      }
    }

    this.ctx.putImageData(imageData, 0, 0);
    grid.clearDirtyChunks();

    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsTime >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsTime = now;
    }
  }
}
