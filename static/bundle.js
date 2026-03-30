// src/constants.ts
var DEFAULT_GRID_WIDTH = 256;
var DEFAULT_GRID_HEIGHT = 256;
var DEFAULT_CELL_SIZE = 3;
var TARGET_TPS = 60;
var TICK_MS = 1e3 / TARGET_TPS;
var CHUNK_SIZE = 16;
var AMBIENT_TEMPERATURE = 128;
var DEFAULT_BRUSH_SIZE = 3;
var BRUSH_DENSITY = 0.7;

// src/grid/grid.ts
var Grid = class {
  width;
  height;
  size;
  types;
  variants;
  updated;
  temperatures;
  lifetimes;
  creatureIds;
  chunksX;
  chunksY;
  dirtyChunks;
  constructor(width, height) {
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
  index(x, y) {
    return y * this.width + x;
  }
  inBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }
  getType(x, y) {
    return this.types[this.index(x, y)];
  }
  setCell(x, y, type, variant) {
    const i = this.index(x, y);
    this.types[i] = type;
    if (variant !== void 0) this.variants[i] = variant;
    this.lifetimes[i] = 0;
    this.markDirty(x, y);
  }
  isUpdated(x, y) {
    return this.updated[this.index(x, y)] === 1;
  }
  markUpdated(x, y) {
    this.updated[this.index(x, y)] = 1;
  }
  clearUpdated() {
    this.updated.fill(0);
  }
  swap(x1, y1, x2, y2) {
    const i1 = this.index(x1, y1);
    const i2 = this.index(x2, y2);
    let tmp;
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
  markDirty(x, y) {
    const cx = x / CHUNK_SIZE | 0;
    const cy = y / CHUNK_SIZE | 0;
    this.dirtyChunks[cy * this.chunksX + cx] = 1;
  }
  isChunkDirty(cx, cy) {
    return this.dirtyChunks[cy * this.chunksX + cx] === 1;
  }
  clearDirtyChunks() {
    this.dirtyChunks.fill(0);
  }
  markAllDirty() {
    this.dirtyChunks.fill(1);
  }
  clear() {
    this.types.fill(0);
    this.variants.fill(0);
    this.updated.fill(0);
    this.temperatures.fill(AMBIENT_TEMPERATURE);
    this.lifetimes.fill(0);
    this.creatureIds.fill(0);
    this.markAllDirty();
  }
};

// src/elements/falling.ts
function tryFall(grid2, x, y, rng, density) {
  if (canDisplace(grid2, x, y + 1, density)) {
    grid2.swap(x, y, x, y + 1);
    return true;
  }
  const leftFirst = rng() < 0.5;
  const dx1 = leftFirst ? -1 : 1;
  const dx2 = leftFirst ? 1 : -1;
  if (canDisplace(grid2, x + dx1, y + 1, density)) {
    grid2.swap(x, y, x + dx1, y + 1);
    return true;
  }
  if (canDisplace(grid2, x + dx2, y + 1, density)) {
    grid2.swap(x, y, x + dx2, y + 1);
    return true;
  }
  return false;
}
function updateLiquid(grid2, x, y, rng, density) {
  if (tryFall(grid2, x, y, rng, density)) return;
  const leftFirst = rng() < 0.5;
  const dx1 = leftFirst ? -1 : 1;
  const dx2 = leftFirst ? 1 : -1;
  if (isEmpty(grid2, x + dx1, y)) {
    grid2.swap(x, y, x + dx1, y);
    return;
  }
  if (isEmpty(grid2, x + dx2, y)) {
    grid2.swap(x, y, x + dx2, y);
  }
}

// src/elements/sand.ts
var DENSITY = 3;
function updateSand(grid2, x, y, rng) {
  tryFall(grid2, x, y, rng, DENSITY);
}

// src/elements/water.ts
var DENSITY2 = 2;
var BOIL_TEMP = 200;
function updateWater(grid2, x, y, rng) {
  const temp = grid2.temperatures[grid2.index(x, y)];
  if (temp > BOIL_TEMP) {
    grid2.setCell(x, y, 10 /* STEAM */, rng() * 4 | 0);
    return;
  }
  updateLiquid(grid2, x, y, rng, DENSITY2);
}

// src/elements/gas.ts
function tickLifetime(grid2, x, y, rng, minLife, maxLife) {
  const i = grid2.index(x, y);
  const life = grid2.lifetimes[i];
  if (life === 0) {
    grid2.lifetimes[i] = 1;
    grid2.variants[i] = minLife + (rng() * (maxLife - minLife) | 0);
  }
  const limit = grid2.variants[i] || maxLife;
  if (life > limit) {
    grid2.setCell(x, y, 0 /* EMPTY */);
    return true;
  }
  grid2.lifetimes[i] = life + 1;
  return false;
}
function tryRise(grid2, x, y, rng) {
  if (isEmpty(grid2, x, y - 1)) {
    grid2.swap(x, y, x, y - 1);
    return true;
  }
  const leftFirst = rng() < 0.5;
  const dx1 = leftFirst ? -1 : 1;
  const dx2 = leftFirst ? 1 : -1;
  if (isEmpty(grid2, x + dx1, y - 1)) {
    grid2.swap(x, y, x + dx1, y - 1);
    return true;
  }
  if (isEmpty(grid2, x + dx2, y - 1)) {
    grid2.swap(x, y, x + dx2, y - 1);
    return true;
  }
  if (isEmpty(grid2, x + dx1, y)) {
    grid2.swap(x, y, x + dx1, y);
    return true;
  }
  if (isEmpty(grid2, x + dx2, y)) {
    grid2.swap(x, y, x + dx2, y);
    return true;
  }
  return false;
}

// src/elements/fire.ts
var HEAT_RADIUS = 2;
var HEAT_AMOUNT = 10;
function updateFire(grid2, x, y, rng) {
  if (tickLifetime(grid2, x, y, rng, 20, 40)) return;
  for (let dy = -HEAT_RADIUS; dy <= HEAT_RADIUS; dy++) {
    for (let dx = -HEAT_RADIUS; dx <= HEAT_RADIUS; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid2.inBounds(nx, ny)) continue;
      const ni = grid2.index(nx, ny);
      grid2.temperatures[ni] = Math.min(255, grid2.temperatures[ni] + HEAT_AMOUNT);
    }
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid2.inBounds(nx, ny)) continue;
      if (grid2.getType(nx, ny) === 2 /* WATER */) {
        grid2.setCell(nx, ny, 10 /* STEAM */, rng() * 4 | 0);
        grid2.markUpdated(nx, ny);
        grid2.temperatures[grid2.index(nx, ny)] = AMBIENT_TEMPERATURE;
        grid2.setCell(x, y, 0 /* EMPTY */);
        return;
      }
    }
  }
  if (isEmpty(grid2, x, y - 1) && rng() < 0.3) {
    grid2.setCell(x, y - 1, 11 /* SMOKE */, rng() * 4 | 0);
    grid2.markUpdated(x, y - 1);
  }
  if (rng() < 0.1 && isEmpty(grid2, x, y - 1)) {
    grid2.swap(x, y, x, y - 1);
  }
}

// src/elements/smoke.ts
function updateSmoke(grid2, x, y, rng) {
  if (tickLifetime(grid2, x, y, rng, 40, 80)) return;
  tryRise(grid2, x, y, rng);
}

// src/elements/steam.ts
var CONDENSE_TEMP = 100;
var CONDENSE_CHANCE = 5e-3;
function updateSteam(grid2, x, y, rng) {
  if (tickLifetime(grid2, x, y, rng, 80, 160)) return;
  const temp = grid2.temperatures[grid2.index(x, y)];
  if (temp < CONDENSE_TEMP && rng() < CONDENSE_CHANCE) {
    grid2.setCell(x, y, 2 /* WATER */, rng() * 4 | 0);
    return;
  }
  tryRise(grid2, x, y, rng);
}

// src/elements/wood.ts
var IGNITION_CHANCE = 0.05;
var BURN_MIN = 60;
var BURN_MAX = 120;
function updateWood(grid2, x, y, rng) {
  const i = grid2.index(x, y);
  if (grid2.lifetimes[i] > 0) {
    if (tickLifetime(grid2, x, y, rng, BURN_MIN, BURN_MAX)) {
      grid2.setCell(x, y, 12 /* ASH */, rng() * 4 | 0);
      return;
    }
    grid2.temperatures[i] = 255;
    return;
  }
  if (hasAdjacentType(grid2, x, y, 9 /* FIRE */) && rng() < IGNITION_CHANCE) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  if (grid2.temperatures[i] > 220 && rng() < IGNITION_CHANCE) {
    grid2.setCell(x, y, 9 /* FIRE */);
  }
}

// src/elements/oil.ts
var DENSITY3 = 1;
var IGNITION_CHANCE2 = 0.5;
function updateOil(grid2, x, y, rng) {
  if (hasAdjacentType(grid2, x, y, 9 /* FIRE */) && rng() < IGNITION_CHANCE2) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  if (grid2.temperatures[grid2.index(x, y)] > 220 && rng() < IGNITION_CHANCE2) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  updateLiquid(grid2, x, y, rng, DENSITY3);
}

// src/elements/acid.ts
var DENSITY4 = 2;
var SELF_DEPLETE_CHANCE = 0.5;
var DISSOLVE_CHANCE = {
  [1 /* SAND */]: 0.01,
  [3 /* STONE */]: 2e-3,
  [4 /* WOOD */]: 0.05,
  [16 /* ORGANIC_MATTER */]: 0.1,
  [17 /* WASTE */]: 0.08,
  [14 /* PLANT */]: 0.05,
  [5 /* SOIL */]: 0.01,
  [6 /* SALT */]: 0.05,
  [12 /* ASH */]: 0.05
};
function updateAcid(grid2, x, y, rng) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid2.inBounds(nx, ny)) continue;
      const chance = DISSOLVE_CHANCE[grid2.getType(nx, ny)];
      if (chance !== void 0 && rng() < chance) {
        grid2.setCell(nx, ny, 0 /* EMPTY */);
        if (rng() < SELF_DEPLETE_CHANCE) {
          grid2.setCell(x, y, 0 /* EMPTY */);
          return;
        }
      }
    }
  }
  updateLiquid(grid2, x, y, rng, DENSITY4);
}

// src/elements/ash.ts
var DENSITY5 = 1;
function updateAsh(grid2, x, y, rng) {
  if (rng() < 0.3) return;
  tryFall(grid2, x, y, rng, DENSITY5);
}

// src/elements/soil.ts
var DENSITY6 = 3;
var FERTILIZE_TICKS = 30;
var SPREAD_CHANCE = 0.08;
function isFertilized(grid2, x, y) {
  return grid2.getType(x, y) === 5 /* SOIL */ && grid2.lifetimes[grid2.index(x, y)] >= FERTILIZE_TICKS;
}
function updateSoil(grid2, x, y, rng) {
  const i = grid2.index(x, y);
  const life = grid2.lifetimes[i];
  if (life < FERTILIZE_TICKS) {
    let nearWater = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (!grid2.inBounds(nx, ny)) continue;
        const t = grid2.getType(nx, ny);
        if (t === 2 /* WATER */) {
          nearWater = true;
          break;
        }
        if (t === 5 /* SOIL */ && grid2.lifetimes[grid2.index(nx, ny)] >= FERTILIZE_TICKS) {
          if (rng() < SPREAD_CHANCE) {
            nearWater = true;
            break;
          }
        }
      }
      if (nearWater) break;
    }
    if (nearWater) {
      grid2.lifetimes[i] = life + 1;
      if (grid2.lifetimes[i] >= FERTILIZE_TICKS) {
        grid2.markDirty(x, y);
      }
    }
  }
  tryFall(grid2, x, y, rng, DENSITY6);
}

// src/elements/salt.ts
var DENSITY7 = 3;
var DISSOLVE_CHANCE2 = 0.1;
function updateSalt(grid2, x, y, rng) {
  if (hasAdjacentType(grid2, x, y, 2 /* WATER */) && rng() < DISSOLVE_CHANCE2) {
    grid2.setCell(x, y, 0 /* EMPTY */);
    return;
  }
  tryFall(grid2, x, y, rng, DENSITY7);
}

// src/elements/seed.ts
var DENSITY8 = 3;
var GERMINATE_MIN = 30;
var GERMINATE_MAX = 60;
function updateSeed(grid2, x, y, rng) {
  const i = grid2.index(x, y);
  const onSoil = grid2.inBounds(x, y + 1) && grid2.getType(x, y + 1) === 5 /* SOIL */;
  const canGrow = onSoil && (hasTypeInRadius(grid2, x, y, 2, 2 /* WATER */) || isFertilized(grid2, x, y + 1));
  if (canGrow) {
    grid2.lifetimes[i]++;
    const target = GERMINATE_MIN + (grid2.variants[i] & 3) / 3 * (GERMINATE_MAX - GERMINATE_MIN);
    if (grid2.lifetimes[i] > target) {
      grid2.setCell(x, y, 14 /* PLANT */, rng() * 4 | 0);
      return;
    }
  } else {
    grid2.lifetimes[i] = 0;
  }
  tryFall(grid2, x, y, rng, DENSITY8);
}

// src/elements/plant.ts
var BASE_GROWTH_CHANCE = 0.15;
var VERTICAL_HALFLIFE = 300;
var HORIZONTAL_HALFLIFE = 80;
var SEED_PRODUCTION_CHANCE = 0.02;
var IGNITION_CHANCE3 = 0.02;
var MAX_PLANT_NEIGHBORS = 3;
function countPlantNeighbors(grid2, x, y) {
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (grid2.inBounds(x + dx, y + dy) && grid2.getType(x + dx, y + dy) === 14 /* PLANT */) {
        count++;
      }
    }
  }
  return count;
}
function updatePlant(grid2, x, y, rng) {
  const i = grid2.index(x, y);
  if (hasAdjacentType(grid2, x, y, 9 /* FIRE */) && rng() < IGNITION_CHANCE3) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  if (grid2.temperatures[i] > 220 && rng() < IGNITION_CHANCE3) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  let hasFertilizedSoil = false;
  for (let cy = y + 1; cy < Math.min(y + 40, grid2.height); cy++) {
    const t = grid2.getType(x, cy);
    if (t === 5 /* SOIL */) {
      if (grid2.lifetimes[grid2.index(x, cy)] >= 30) hasFertilizedSoil = true;
      break;
    }
    if (t !== 14 /* PLANT */ && t !== 0 /* EMPTY */) break;
  }
  if (!hasFertilizedSoil) return;
  const age = grid2.lifetimes[i];
  grid2.lifetimes[i] = Math.min(age + 1, 65535);
  if (age > 200 && rng() < SEED_PRODUCTION_CHANCE) {
    const dx = rng() < 0.5 ? -1 : 1;
    if (isEmpty(grid2, x + dx, y)) {
      grid2.setCell(x + dx, y, 13 /* SEED */, rng() * 4 | 0);
    }
  }
  if (countPlantNeighbors(grid2, x, y) > MAX_PLANT_NEIGHBORS) return;
  const verticalChance = BASE_GROWTH_CHANCE * Math.pow(0.5, age / VERTICAL_HALFLIFE);
  const horizontalChance = BASE_GROWTH_CHANCE * Math.pow(0.5, age / HORIZONTAL_HALFLIFE);
  const roll = rng();
  let gx = x;
  let gy = y;
  let chance;
  if (roll < 0.6) {
    gy = y - 1;
    chance = verticalChance;
  } else if (roll < 0.8) {
    gy = y - 1;
    gx = x + (rng() < 0.5 ? -1 : 1);
    chance = (verticalChance + horizontalChance) / 2;
  } else {
    gx = x + (rng() < 0.5 ? -1 : 1);
    chance = horizontalChance;
  }
  if (rng() > chance) return;
  if (grid2.inBounds(gx, gy)) {
    const target = grid2.getType(gx, gy);
    if (target === 0 /* EMPTY */ || target === 13 /* SEED */) {
      grid2.setCell(gx, gy, 14 /* PLANT */, rng() * 4 | 0);
      grid2.markUpdated(gx, gy);
    }
  }
}

// src/elements/organic_matter.ts
var DENSITY9 = 2;
var DECAY_MIN = 200;
var DECAY_RANGE = 200;
var IGNITION_CHANCE4 = 0.05;
function updateOrganicMatter(grid2, x, y, rng) {
  const i = grid2.index(x, y);
  const life = grid2.lifetimes[i];
  grid2.lifetimes[i] = life + 1;
  if (life >= DECAY_MIN && rng() < 1 / DECAY_RANGE) {
    grid2.setCell(x, y, 5 /* SOIL */, rng() * 4 | 0);
    return;
  }
  if (hasAdjacentType(grid2, x, y, 9 /* FIRE */) && rng() < IGNITION_CHANCE4) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  if (grid2.temperatures[i] > 220 && rng() < IGNITION_CHANCE4) {
    grid2.setCell(x, y, 9 /* FIRE */);
    return;
  }
  tryFall(grid2, x, y, rng, DENSITY9);
}

// src/elements/waste.ts
var DENSITY10 = 2;
var DECAY_MIN2 = 300;
var DECAY_RANGE2 = 200;
var FERTILIZE_THRESHOLD = 30;
function updateWaste(grid2, x, y, rng) {
  const i = grid2.index(x, y);
  const life = grid2.lifetimes[i];
  grid2.lifetimes[i] = life + 1;
  if (life >= DECAY_MIN2 && rng() < 1 / DECAY_RANGE2) {
    grid2.setCell(x, y, 5 /* SOIL */, rng() * 4 | 0);
    return;
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (!grid2.inBounds(nx, ny)) continue;
      if (grid2.getType(nx, ny) === 5 /* SOIL */) {
        const si = grid2.index(nx, ny);
        if (grid2.lifetimes[si] < FERTILIZE_THRESHOLD) {
          grid2.lifetimes[si] = FERTILIZE_THRESHOLD;
          grid2.markDirty(nx, ny);
        }
      }
    }
  }
  tryFall(grid2, x, y, rng, DENSITY10);
}

// src/elements/registry.ts
var ELEMENT_DEFS = {
  [0 /* EMPTY */]: {
    category: 0 /* EMPTY */,
    density: 0,
    color: [26, 26, 46],
    colorVariation: 0,
    update: null
  },
  [1 /* SAND */]: {
    category: 2 /* POWDER */,
    density: 3,
    color: [194, 178, 128],
    colorVariation: 15,
    update: updateSand
  },
  [2 /* WATER */]: {
    category: 3 /* LIQUID */,
    density: 2,
    color: [68, 136, 204],
    colorVariation: 10,
    update: updateWater
  },
  [3 /* STONE */]: {
    category: 1 /* STATIC */,
    density: 100,
    color: [136, 136, 136],
    colorVariation: 10,
    update: null
  },
  [15 /* WALL */]: {
    category: 1 /* STATIC */,
    density: 100,
    color: [68, 68, 68],
    colorVariation: 0,
    update: null
  },
  [9 /* FIRE */]: {
    category: 5 /* SPECIAL */,
    density: 0,
    color: [255, 69, 0],
    colorVariation: 0,
    update: updateFire
  },
  [11 /* SMOKE */]: {
    category: 4 /* GAS */,
    density: 0,
    color: [47, 47, 47],
    colorVariation: 5,
    update: updateSmoke
  },
  [10 /* STEAM */]: {
    category: 4 /* GAS */,
    density: 0,
    color: [220, 220, 220],
    colorVariation: 5,
    update: updateSteam
  },
  [4 /* WOOD */]: {
    category: 1 /* STATIC */,
    density: 100,
    color: [139, 90, 43],
    colorVariation: 10,
    update: updateWood
  },
  [7 /* OIL */]: {
    category: 3 /* LIQUID */,
    density: 1,
    color: [61, 43, 31],
    colorVariation: 5,
    update: updateOil
  },
  [8 /* ACID */]: {
    category: 3 /* LIQUID */,
    density: 2,
    color: [57, 255, 20],
    colorVariation: 10,
    update: updateAcid
  },
  [12 /* ASH */]: {
    category: 2 /* POWDER */,
    density: 1,
    color: [176, 176, 176],
    colorVariation: 10,
    update: updateAsh
  },
  [5 /* SOIL */]: {
    category: 2 /* POWDER */,
    density: 3,
    color: [107, 68, 35],
    colorVariation: 10,
    update: updateSoil
  },
  [6 /* SALT */]: {
    category: 2 /* POWDER */,
    density: 3,
    color: [240, 240, 240],
    colorVariation: 5,
    update: updateSalt
  },
  [13 /* SEED */]: {
    category: 2 /* POWDER */,
    density: 3,
    color: [85, 107, 47],
    colorVariation: 5,
    update: updateSeed
  },
  [14 /* PLANT */]: {
    category: 1 /* STATIC */,
    density: 100,
    color: [34, 139, 34],
    colorVariation: 15,
    update: updatePlant
  },
  [16 /* ORGANIC_MATTER */]: {
    category: 2 /* POWDER */,
    density: 2,
    color: [74, 55, 40],
    colorVariation: 10,
    update: updateOrganicMatter
  },
  [17 /* WASTE */]: {
    category: 2 /* POWDER */,
    density: 2,
    color: [92, 64, 51],
    colorVariation: 8,
    update: updateWaste
  }
};
function isEmpty(grid2, x, y) {
  return grid2.inBounds(x, y) && grid2.getType(x, y) === 0 /* EMPTY */;
}
function hasTypeInRadius(grid2, x, y, radius, type) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (dx * dx + dy * dy > radius * radius) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (grid2.inBounds(nx, ny) && grid2.getType(nx, ny) === type) return true;
    }
  }
  return false;
}
function hasAdjacentType(grid2, x, y, type) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (grid2.inBounds(nx, ny) && grid2.getType(nx, ny) === type) return true;
    }
  }
  return false;
}
function canDisplace(grid2, x, y, myDensity) {
  if (!grid2.inBounds(x, y)) return false;
  const targetType = grid2.getType(x, y);
  if (targetType === 0 /* EMPTY */) return true;
  const targetDef = ELEMENT_DEFS[targetType];
  if (!targetDef) return false;
  if (targetDef.category === 3 /* LIQUID */ && targetDef.density < myDensity) {
    return true;
  }
  return false;
}

// src/rng.ts
function createRNG(seed) {
  return () => {
    seed |= 0;
    seed = seed + 1831565813 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// src/simulation.ts
var Simulation = class {
  grid;
  rng;
  tick = 0;
  paused = false;
  constructor(grid2, seed = 12345) {
    this.grid = grid2;
    this.rng = createRNG(seed);
  }
  step() {
    if (this.paused) return;
    const { grid: grid2, rng } = this;
    grid2.clearUpdated();
    const leftToRight = this.tick % 2 === 0;
    for (let y = grid2.height - 1; y >= 0; y--) {
      const xStart = leftToRight ? 0 : grid2.width - 1;
      const xEnd = leftToRight ? grid2.width : -1;
      const xStep = leftToRight ? 1 : -1;
      for (let x = xStart; x !== xEnd; x += xStep) {
        const type = grid2.getType(x, y);
        if (type === 0 /* EMPTY */) continue;
        if (grid2.isUpdated(x, y)) continue;
        if (type === 9 /* FIRE */) {
          grid2.markDirty(x, y);
        }
        const def = ELEMENT_DEFS[type];
        if (def?.update) {
          def.update(grid2, x, y, rng);
        }
      }
    }
    for (let i = 0; i < grid2.size; i++) {
      const t = grid2.temperatures[i];
      if (t > AMBIENT_TEMPERATURE) {
        grid2.temperatures[i] = t - 1;
      } else if (t < AMBIENT_TEMPERATURE) {
        grid2.temperatures[i] = t + 1;
      }
    }
    this.tick++;
  }
};

// src/render/renderer.ts
var FIRE_COLORS = [
  [255, 69, 0],
  // #FF4500
  [255, 140, 0],
  // #FF8C00
  [255, 215, 0]
  // #FFD700
];
var Renderer = class {
  ctx;
  grid;
  cellSize;
  imageData;
  frameCount = 0;
  lastFpsTime = 0;
  fps = 0;
  constructor(ctx2, grid2, cellSize) {
    this.ctx = ctx2;
    this.grid = grid2;
    this.cellSize = cellSize;
    const canvasWidth = grid2.width * cellSize;
    const canvasHeight = grid2.height * cellSize;
    ctx2.canvas.width = canvasWidth;
    ctx2.canvas.height = canvasHeight;
    this.imageData = ctx2.createImageData(canvasWidth, canvasHeight);
    this.fillBackground();
  }
  fillBackground() {
    const data = this.imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 26;
      data[i + 1] = 26;
      data[i + 2] = 46;
      data[i + 3] = 255;
    }
  }
  render() {
    const { grid: grid2, cellSize, imageData } = this;
    const data = imageData.data;
    const canvasWidth = grid2.width * cellSize;
    for (let cy = 0; cy < grid2.chunksY; cy++) {
      for (let cx = 0; cx < grid2.chunksX; cx++) {
        if (!grid2.isChunkDirty(cx, cy)) continue;
        const startX = cx * CHUNK_SIZE;
        const startY = cy * CHUNK_SIZE;
        const endX = Math.min(startX + CHUNK_SIZE, grid2.width);
        const endY = Math.min(startY + CHUNK_SIZE, grid2.height);
        for (let y = startY; y < endY; y++) {
          for (let x = startX; x < endX; x++) {
            const type = grid2.getType(x, y);
            const def = ELEMENT_DEFS[type];
            if (!def) continue;
            let r, g, b;
            if (type === 9 /* FIRE */) {
              const fc = FIRE_COLORS[Math.random() * 3 | 0];
              [r, g, b] = fc;
            } else {
              [r, g, b] = def.color;
              if (def.colorVariation > 0) {
                const variant = grid2.variants[grid2.index(x, y)];
                const offset = ((variant & 3) - 1.5) * def.colorVariation;
                r = Math.max(0, Math.min(255, r + offset | 0));
                g = Math.max(0, Math.min(255, g + offset | 0));
                b = Math.max(0, Math.min(255, b + offset | 0));
              }
              if (type === 5 /* SOIL */ && grid2.lifetimes[grid2.index(x, y)] >= 30) {
                r = Math.max(0, r * 0.6 | 0);
                g = Math.max(0, g * 0.6 | 0);
                b = Math.max(0, b * 0.6 | 0);
              }
            }
            const rowBase = y * cellSize;
            const colBase = x * cellSize;
            for (let dy = 0; dy < cellSize; dy++) {
              for (let dx = 0; dx < cellSize; dx++) {
                const idx = ((rowBase + dy) * canvasWidth + (colBase + dx)) * 4;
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
    grid2.clearDirtyChunks();
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsTime >= 1e3) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsTime = now;
    }
  }
};

// src/ui/input.ts
var InputHandler = class {
  canvas;
  grid;
  cellSize;
  rng;
  isDrawing = false;
  lastX = -1;
  lastY = -1;
  selectedElement = 1 /* SAND */;
  brushSize;
  constructor(canvas2, grid2, cellSize, rng, defaultBrushSize) {
    this.canvas = canvas2;
    this.grid = grid2;
    this.cellSize = cellSize;
    this.rng = rng;
    this.brushSize = defaultBrushSize;
    canvas2.addEventListener("mousedown", this.onMouseDown.bind(this));
    canvas2.addEventListener("mousemove", this.onMouseMove.bind(this));
    canvas2.addEventListener("mouseup", this.onMouseUp.bind(this));
    canvas2.addEventListener("mouseleave", this.onMouseUp.bind(this));
    canvas2.addEventListener("wheel", this.onWheel.bind(this), {
      passive: false
    });
    canvas2.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas2.addEventListener("touchstart", this.onTouchStart.bind(this), {
      passive: false
    });
    canvas2.addEventListener("touchmove", this.onTouchMove.bind(this), {
      passive: false
    });
    canvas2.addEventListener("touchend", this.onMouseUp.bind(this));
  }
  canvasToGrid(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = Math.floor((clientX - rect.left) * scaleX / this.cellSize);
    const y = Math.floor((clientY - rect.top) * scaleY / this.cellSize);
    return [x, y];
  }
  paint(gx, gy) {
    const { grid: grid2, brushSize, selectedElement, rng } = this;
    const r = brushSize;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = gx + dx;
        const y = gy + dy;
        if (!grid2.inBounds(x, y)) continue;
        if (selectedElement === 13 /* SEED */) {
          if (dx !== 0 || dy !== 0) continue;
        } else if (selectedElement !== 0 /* EMPTY */ && selectedElement !== 3 /* STONE */ && selectedElement !== 15 /* WALL */) {
          if (rng() > BRUSH_DENSITY) continue;
        }
        if (selectedElement !== 0 /* EMPTY */ && grid2.getType(x, y) !== 0 /* EMPTY */) {
          continue;
        }
        grid2.setCell(x, y, selectedElement, rng() * 4 | 0);
      }
    }
  }
  paintLine(x1, y1, x2, y2) {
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
  onMouseDown(e) {
    this.isDrawing = true;
    const [gx, gy] = this.canvasToGrid(e.clientX, e.clientY);
    this.paint(gx, gy);
    this.lastX = gx;
    this.lastY = gy;
  }
  onMouseMove(e) {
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
  onMouseUp() {
    this.isDrawing = false;
    this.lastX = -1;
    this.lastY = -1;
  }
  onTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    this.isDrawing = true;
    const [gx, gy] = this.canvasToGrid(touch.clientX, touch.clientY);
    this.paint(gx, gy);
    this.lastX = gx;
    this.lastY = gy;
  }
  onTouchMove(e) {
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
  onWheel(e) {
    e.preventDefault();
    this.brushSize = e.deltaY < 0 ? Math.min(10, this.brushSize + 1) : Math.max(1, this.brushSize - 1);
  }
};

// src/main.ts
var canvas = document.getElementById("canvas");
var ctx = canvas.getContext("2d");
var grid = new Grid(DEFAULT_GRID_WIDTH, DEFAULT_GRID_HEIGHT);
var simulation = new Simulation(grid);
var renderer = new Renderer(ctx, grid, DEFAULT_CELL_SIZE);
var input = new InputHandler(
  canvas,
  grid,
  DEFAULT_CELL_SIZE,
  createRNG(42),
  DEFAULT_BRUSH_SIZE
);
setupUI();
var lastTime = 0;
var accumulator = 0;
var tps = 0;
var ticksThisSecond = 0;
var lastTpsTime = 0;
function gameLoop(time) {
  const dt = time - lastTime;
  lastTime = time;
  accumulator += Math.min(dt, 100);
  while (accumulator >= TICK_MS) {
    simulation.step();
    accumulator -= TICK_MS;
    ticksThisSecond++;
  }
  renderer.render();
  if (time - lastTpsTime >= 1e3) {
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
function setupUI() {
  const palette = document.getElementById("palette");
  const elements = [
    ["Sand", 1 /* SAND */, "#c2b280"],
    ["Water", 2 /* WATER */, "#4488cc"],
    ["Soil", 5 /* SOIL */, "#6b4423"],
    ["Stone", 3 /* STONE */, "#888888"],
    ["Wood", 4 /* WOOD */, "#8b5a2b"],
    ["Oil", 7 /* OIL */, "#3d2b1f"],
    ["Salt", 6 /* SALT */, "#f0f0f0"],
    ["Seed", 13 /* SEED */, "#556b2f"],
    ["Wall", 15 /* WALL */, "#444444"],
    ["Organic", 16 /* ORGANIC_MATTER */, "#4a3728"],
    ["Waste", 17 /* WASTE */, "#5c4033"],
    ["Fire", 9 /* FIRE */, "#ff4500"],
    ["Acid", 8 /* ACID */, "#39ff14"],
    ["Eraser", 0 /* EMPTY */, "#1a1a2e"]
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
      palette.querySelectorAll(".element-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
    palette.appendChild(btn);
  }
  const playPauseBtn = document.getElementById("play-pause");
  playPauseBtn.addEventListener("click", () => {
    simulation.paused = !simulation.paused;
    playPauseBtn.textContent = simulation.paused ? "Play" : "Pause";
  });
  document.getElementById("clear").addEventListener("click", () => {
    grid.clear();
  });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && e.target === document.body) {
      e.preventDefault();
      simulation.paused = !simulation.paused;
      playPauseBtn.textContent = simulation.paused ? "Play" : "Pause";
    }
  });
  const brushDisplay = document.getElementById("brush-size");
  const statsDisplay = document.getElementById("stats");
  setInterval(() => {
    brushDisplay.textContent = `Brush: ${input.brushSize}`;
    statsDisplay.textContent = `Tick: ${simulation.tick} | TPS: ${tps} | FPS: ${renderer.fps}`;
  }, 200);
}
//# sourceMappingURL=bundle.js.map
