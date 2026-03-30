import { Grid } from "../grid/grid.ts";
import { ElementType } from "../types.ts";
import { BRUSH_DENSITY } from "../constants.ts";

export class InputHandler {
  private canvas: HTMLCanvasElement;
  private grid: Grid;
  private cellSize: number;
  private rng: () => number;
  private isDrawing = false;
  private lastX = -1;
  private lastY = -1;

  selectedElement: ElementType = ElementType.SAND;
  brushSize: number;

  constructor(
    canvas: HTMLCanvasElement,
    grid: Grid,
    cellSize: number,
    rng: () => number,
    defaultBrushSize: number,
  ) {
    this.canvas = canvas;
    this.grid = grid;
    this.cellSize = cellSize;
    this.rng = rng;
    this.brushSize = defaultBrushSize;

    canvas.addEventListener("mousedown", this.onMouseDown.bind(this));
    canvas.addEventListener("mousemove", this.onMouseMove.bind(this));
    canvas.addEventListener("mouseup", this.onMouseUp.bind(this));
    canvas.addEventListener("mouseleave", this.onMouseUp.bind(this));
    canvas.addEventListener("wheel", this.onWheel.bind(this), {
      passive: false,
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // Touch support
    canvas.addEventListener("touchstart", this.onTouchStart.bind(this), {
      passive: false,
    });
    canvas.addEventListener("touchmove", this.onTouchMove.bind(this), {
      passive: false,
    });
    canvas.addEventListener("touchend", this.onMouseUp.bind(this));
  }

  private canvasToGrid(clientX: number, clientY: number): [number, number] {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = Math.floor(((clientX - rect.left) * scaleX) / this.cellSize);
    const y = Math.floor(((clientY - rect.top) * scaleY) / this.cellSize);
    return [x, y];
  }

  private paint(gx: number, gy: number): void {
    const { grid, brushSize, selectedElement, rng } = this;
    const r = brushSize;

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;

        const x = gx + dx;
        const y = gy + dy;
        if (!grid.inBounds(x, y)) continue;

        // Seeds place one at a time at the cursor center
        if (selectedElement === ElementType.SEED) {
          if (dx !== 0 || dy !== 0) continue;
        }
        // Sparse fill for natural look (except eraser and statics)
        else if (
          selectedElement !== ElementType.EMPTY &&
          selectedElement !== ElementType.STONE &&
          selectedElement !== ElementType.WALL
        ) {
          if (rng() > BRUSH_DENSITY) continue;
        }

        // Don't overwrite existing elements unless erasing
        if (
          selectedElement !== ElementType.EMPTY &&
          grid.getType(x, y) !== ElementType.EMPTY
        ) {
          continue;
        }

        grid.setCell(x, y, selectedElement, (rng() * 4) | 0);
      }
    }
  }

  private paintLine(x1: number, y1: number, x2: number, y2: number): void {
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const steps = Math.max(dx, dy);

    if (steps === 0) {
      this.paint(x1, y1);
      return;
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x1 + (x2 - x1) * t);
      const y = Math.round(y1 + (y2 - y1) * t);
      this.paint(x, y);
    }
  }

  private onMouseDown(e: MouseEvent): void {
    this.isDrawing = true;
    const [gx, gy] = this.canvasToGrid(e.clientX, e.clientY);
    this.paint(gx, gy);
    this.lastX = gx;
    this.lastY = gy;
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.isDrawing) return;
    const [gx, gy] = this.canvasToGrid(e.clientX, e.clientY);
    if (this.lastX >= 0 && this.lastY >= 0) {
      this.paintLine(this.lastX, this.lastY, gx, gy);
    } else {
      this.paint(gx, gy);
    }
    this.lastX = gx;
    this.lastY = gy;
  }

  private onMouseUp(): void {
    this.isDrawing = false;
    this.lastX = -1;
    this.lastY = -1;
  }

  private onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    const touch = e.touches[0];
    this.isDrawing = true;
    const [gx, gy] = this.canvasToGrid(touch.clientX, touch.clientY);
    this.paint(gx, gy);
    this.lastX = gx;
    this.lastY = gy;
  }

  private onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    if (!this.isDrawing) return;
    const touch = e.touches[0];
    const [gx, gy] = this.canvasToGrid(touch.clientX, touch.clientY);
    if (this.lastX >= 0 && this.lastY >= 0) {
      this.paintLine(this.lastX, this.lastY, gx, gy);
    } else {
      this.paint(gx, gy);
    }
    this.lastX = gx;
    this.lastY = gy;
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    this.brushSize = e.deltaY < 0
      ? Math.min(10, this.brushSize + 1)
      : Math.max(1, this.brushSize - 1);
  }
}
