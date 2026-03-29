import { ElementType } from "../types.ts";
import { CHUNK_SIZE, AMBIENT_TEMPERATURE } from "../constants.ts";

export class Grid {
  readonly width: number;
  readonly height: number;
  readonly size: number;

  readonly types: Uint8Array;
  readonly variants: Uint8Array;
  readonly updated: Uint8Array;
  readonly temperatures: Uint8Array;
  readonly lifetimes: Uint16Array;
  readonly creatureIds: Uint16Array;

  readonly chunksX: number;
  readonly chunksY: number;
  readonly dirtyChunks: Uint8Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.size = width * height;

    this.types = new Uint8Array(this.size);
    this.variants = new Uint8Array(this.size);
    this.updated = new Uint8Array(this.size);
    this.temperatures = new Uint8Array(this.size).fill(AMBIENT_TEMPERATURE);
    this.lifetimes = new Uint16Array(this.size);
    this.creatureIds = new Uint16Array(this.size);

    this.chunksX = Math.ceil(width / CHUNK_SIZE);
    this.chunksY = Math.ceil(height / CHUNK_SIZE);
    this.dirtyChunks = new Uint8Array(this.chunksX * this.chunksY).fill(1);
  }

  index(x: number, y: number): number {
    return y * this.width + x;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  getType(x: number, y: number): ElementType {
    return this.types[this.index(x, y)];
  }

  setCell(x: number, y: number, type: ElementType, variant?: number): void {
    const i = this.index(x, y);
    this.types[i] = type;
    if (variant !== undefined) this.variants[i] = variant;
    this.lifetimes[i] = 0;
    this.markDirty(x, y);
  }

  isUpdated(x: number, y: number): boolean {
    return this.updated[this.index(x, y)] === 1;
  }

  markUpdated(x: number, y: number): void {
    this.updated[this.index(x, y)] = 1;
  }

  clearUpdated(): void {
    this.updated.fill(0);
  }

  swap(x1: number, y1: number, x2: number, y2: number): void {
    const i1 = this.index(x1, y1);
    const i2 = this.index(x2, y2);

    let tmp: number;

    tmp = this.types[i1];
    this.types[i1] = this.types[i2];
    this.types[i2] = tmp;

    tmp = this.variants[i1];
    this.variants[i1] = this.variants[i2];
    this.variants[i2] = tmp;

    tmp = this.temperatures[i1];
    this.temperatures[i1] = this.temperatures[i2];
    this.temperatures[i2] = tmp;

    tmp = this.lifetimes[i1];
    this.lifetimes[i1] = this.lifetimes[i2];
    this.lifetimes[i2] = tmp;

    this.updated[i1] = 1;
    this.updated[i2] = 1;

    this.markDirty(x1, y1);
    this.markDirty(x2, y2);
  }

  markDirty(x: number, y: number): void {
    const cx = (x / CHUNK_SIZE) | 0;
    const cy = (y / CHUNK_SIZE) | 0;
    this.dirtyChunks[cy * this.chunksX + cx] = 1;
  }

  isChunkDirty(cx: number, cy: number): boolean {
    return this.dirtyChunks[cy * this.chunksX + cx] === 1;
  }

  clearDirtyChunks(): void {
    this.dirtyChunks.fill(0);
  }

  markAllDirty(): void {
    this.dirtyChunks.fill(1);
  }

  clear(): void {
    this.types.fill(0);
    this.variants.fill(0);
    this.updated.fill(0);
    this.temperatures.fill(AMBIENT_TEMPERATURE);
    this.lifetimes.fill(0);
    this.creatureIds.fill(0);
    this.markAllDirty();
  }
}
