# Falling Sands Ecosystem - Specification

## 1. Overview

A browser-based falling sands simulation built with Deno and HTML Canvas, extended with a living ecosystem of creatures that eat, breathe, produce waste, reproduce, age, and die within the particle world. The particle simulation provides the environment; the creatures provide emergent life.

The game runs entirely client-side in the browser. Deno serves the static files and handles TypeScript bundling for development.

---

## 2. Technical Architecture

### 2.1 Runtime & Tooling

- **Runtime**: Deno 2.x (development server, TypeScript bundling, testing)
- **Rendering**: HTML5 Canvas 2D (`ImageData` for pixel-level manipulation)
- **Language**: TypeScript (strict mode)
- **No external frameworks** - vanilla TypeScript, zero runtime dependencies

### 2.2 Build & Serve

- `deno task dev` - builds the TypeScript bundle, starts an HTTP server on `localhost:8000`, watches for changes and rebuilds
- `deno task build` - produces an optimized production bundle
- `deno task test` - runs all unit tests
- Deno's built-in `esbuild`-based bundler (`deno bundle` or `esbuild` via Deno) compiles all game TypeScript into a single ES module loaded by `index.html`

### 2.3 Game Loop

Two decoupled loops:

1. **Simulation loop** - fixed timestep at **60 ticks/second** (configurable). Updates all particles and creatures. Uses `setTimeout` / manual accumulator to maintain consistent tick rate independent of frame rate.
2. **Render loop** - runs via `requestAnimationFrame`. Renders current grid state to canvas. Frame rate adapts to browser/hardware capability.

The simulation loop can be paused, stepped one tick at a time, or run at variable speed (0.5x, 1x, 2x, 4x).

### 2.4 Performance Targets

- Grid size: **256x256** default (configurable up to 512x512)
- Target: 60 simulation ticks/sec at 256x256 with ~100 active creatures
- Each grid cell rendered as a **2x2 or 3x3** block of canvas pixels (configurable zoom)
- Dirty-rectangle tracking: only re-render regions that changed
- Chunked simulation: divide grid into 16x16 chunks, skip chunks with no active particles

---

## 3. Grid System

### 3.1 Cell Structure

Each cell in the grid stores:

```
Cell {
  type: ElementType      // enum: EMPTY, SAND, WATER, STONE, etc.
  variant: u8            // color/visual variation within a type (0-3)
  updated: boolean       // has this cell been updated this tick? (prevents double-processing)
  temperature: u8        // 0-255, affects state changes (freezing, boiling, combustion)
  lifetime: u16          // ticks this cell has existed (for decay, fire duration, etc.)
  creatureId: u16        // 0 = no creature; >0 = ID of creature occupying this cell
}
```

For performance, cell data is stored in parallel typed arrays (one `Uint8Array` for types, one for variants, etc.) rather than an array of objects. This enables fast iteration and efficient `ImageData` writes.

### 3.2 Coordinate System

- Origin (0, 0) is **top-left**
- X increases rightward, Y increases downward (matches canvas coordinates)
- Gravity pulls particles in the +Y direction

### 3.3 Update Order

Each tick, cells are processed **bottom-to-top, left-to-right** (with random horizontal bias flipped each tick to prevent directional drift). This ensures falling particles are processed before the cells above them, preventing tunneling.

Each tick:
1. Clear all `updated` flags
2. Process all element cells (bottom-to-top scan)
3. Process all creatures (separate creature update pass)
4. Increment tick counter

---

## 4. Elements

### 4.1 Element Categories

Elements fall into four physics categories that determine their base behavior:

| Category     | Behavior                                    | Examples                         |
|-------------|---------------------------------------------|----------------------------------|
| **Static**  | Never moves, blocks other particles         | Stone, Wood, Wall                |
| **Powder**  | Falls with gravity, piles at angle of repose | Sand, Soil, Salt, Ash, Seed     |
| **Liquid**  | Falls with gravity, flows horizontally, equalizes level | Water, Oil, Acid     |
| **Gas**     | Rises, disperses horizontally, dissipates   | Steam, Smoke                     |

**Special**: Fire and Plant have unique update rules described below.

### 4.2 Element Types

#### EMPTY (Air)
- Default state of all cells
- Transparent / background color
- Required for creature respiration

#### SAND
- **Category**: Powder
- **Color**: #C2B280 with slight random variation per cell
- **Physics**: Falls straight down. If blocked, slides diagonally down-left or down-right (random choice, biased by tick). Angle of repose ~1:1.
- **Interactions**: Sinks in water (displaces water upward). Extinguishes fire on contact. Immune to acid (slow dissolution, 1% chance per tick).
- **Density**: 3 (heavier than water, oil)

#### WATER
- **Category**: Liquid
- **Color**: #4488CC (translucent blue, slight variation)
- **Physics**: Falls straight down. If blocked below, flows horizontally (up to 4 cells per tick) seeking the lowest point. Equalizes with adjacent water to maintain level surface.
- **Interactions**: Evaporates adjacent to fire (becomes Steam). Dissolves Salt. Extinguishes fire. Dilutes Acid.
- **Density**: 2
- **Special**: Water adjacent to a Seed on Soil triggers plant growth.

#### STONE
- **Category**: Static
- **Color**: #888888 (gray, slight variation)
- **Physics**: Immovable. Cannot be destroyed by normal means.
- **Interactions**: Immune to fire. Dissolved by acid (very slowly, 0.2% per tick).

#### WOOD
- **Category**: Static
- **Color**: #8B5A2B (brown)
- **Physics**: Immovable. Placed by user.
- **Interactions**: Flammable. Adjacent fire ignites wood (5% per tick). Burning wood becomes Ash after 60-120 ticks. Immune to acid.

#### SOIL
- **Category**: Powder
- **Color**: #6B4423 (dark brown)
- **Physics**: Same as Sand.
- **Interactions**: Supports plant growth when adjacent to water and seed. Fertilized soil (contacted by creature Waste) has 3x plant growth rate. Sinks in water.
- **Density**: 3

#### SALT
- **Category**: Powder
- **Color**: #F0F0F0 (off-white)
- **Physics**: Same as Sand.
- **Interactions**: Dissolves in water (10% per tick when adjacent to water - both salt and water cell become empty, or salt is consumed). Sinks in water.
- **Density**: 3

#### OIL
- **Category**: Liquid
- **Color**: #3D2B1F (dark brown, slight sheen)
- **Physics**: Same as Water but floats on water (lower density). Flows slightly faster than water (up to 5 cells per tick).
- **Interactions**: Highly flammable (50% ignition chance per tick near fire). Burns for 30-60 ticks, produces smoke. Floats on water.
- **Density**: 1

#### ACID
- **Category**: Liquid
- **Color**: #39FF14 (neon green)
- **Physics**: Same as Water.
- **Interactions**: Dissolves most elements on contact (Sand slowly, Wood moderately, Stone very slowly, organic matter quickly). Self-depletes as it dissolves things (acid cell is consumed 50% of the time it dissolves something). Does not dissolve Wall. Kills creatures on contact.
- **Density**: 2

#### FIRE
- **Category**: Special
- **Color**: Animated gradient: #FF4500 -> #FF8C00 -> #FFD700 (flickers each tick by randomizing between these)
- **Physics**: Does not move via gravity. Exists in place for a limited duration (20-40 ticks). Rises slightly (10% chance per tick to move up 1 cell if cell above is Empty).
- **Interactions**: Ignites flammable neighbors (Wood, Oil, Plant, organic matter). Evaporates adjacent water (fire is extinguished, water becomes Steam). Produces Smoke above. Heats surrounding cells (increases temperature).
- **Spawning**: Created when flammable material is ignited. Can be placed directly by user.

#### STEAM
- **Category**: Gas
- **Color**: #DCDCDC (light gray, semi-transparent feel)
- **Physics**: Rises (moves up 1 cell per tick). Disperses horizontally (1-2 cells). Dissipates after 80-160 ticks.
- **Interactions**: Condenses back to Water when temperature is low (above a certain Y height, or after enough ticks). 0.5% chance per tick to condense.

#### SMOKE
- **Category**: Gas
- **Color**: #2F2F2F (dark gray)
- **Physics**: Rises (moves up 1 cell per tick, slight horizontal drift). Dissipates after 40-80 ticks (cell becomes Empty).
- **Interactions**: No chemical interactions. Blocks creature line-of-sight if we implement that.

#### ASH
- **Category**: Powder
- **Color**: #B0B0B0 (light gray)
- **Physics**: Same as Sand but lighter - slower fall, more spread.
- **Interactions**: Inert. Dissolves very slowly in water.
- **Density**: 1 (floats on water briefly before sinking)

#### SEED
- **Category**: Powder
- **Color**: #556B2F (olive green)
- **Physics**: Same as Sand.
- **Interactions**: When resting on Soil with Water within 2-cell radius, begins growing into a Plant. Growth takes 30-60 ticks. Consumed in the process.

#### PLANT
- **Category**: Static (once grown)
- **Color**: #228B22 (green, varies slightly per cell to create texture)
- **Physics**: Grows from seeds. Growth is cellular-automata-like: each tick, a growing plant cell has a chance to extend into adjacent empty cells (upward bias, slight horizontal spread). Mature plants stop growing.
- **Interactions**: Flammable (lower ignition chance than wood, 2% per tick near fire). Burns to Ash. Edible by herbivore creatures. Produces Seeds periodically (2% per tick for mature plant cells, seed falls from the plant).
- **Growth rules**:
  - Requires Soil below root and Water within 3-cell radius
  - Grows upward with branching (random left/right offsets)
  - Maximum height: 15-25 cells
  - Growth rate increased by Fertilized Soil (3x)
  - Each plant cell tracks its "growth energy"; when depleted, that branch stops

#### WALL
- **Category**: Static
- **Color**: #444444 (dark gray, uniform)
- **Physics**: Immovable, indestructible. Cannot be destroyed by any means.
- **Interactions**: Immune to everything. Used for building permanent structures and level boundaries.

#### ORGANIC_MATTER
- **Category**: Powder
- **Color**: #4A3728 (dark earthy brown)
- **Physics**: Same as Sand.
- **Interactions**: Decays into Soil over 200-400 ticks. Edible by detritivore creatures. Flammable. Produced when creatures die (corpse decomposition) or plants decay.
- **Density**: 2

#### WASTE
- **Category**: Powder
- **Color**: #5C4033 (brown-green tint)
- **Physics**: Same as Sand.
- **Interactions**: Fertilizes adjacent Soil cells (marks them as fertilized for 500 ticks). Decays into Soil over 300-500 ticks. Mildly toxic to creatures that walk through it (small health penalty).
- **Density**: 2

### 4.3 Density & Displacement

Each liquid/powder element has a density value. When a denser particle is above a less dense one, they swap positions (denser sinks, lighter rises). This creates natural layering:

```
Density order (heaviest first): Sand/Soil/Salt (3) > Water/Acid (2) > Oil/Ash (1) > Gas (0)
```

### 4.4 Temperature System

Each cell has a temperature value (0-255, default 128 = ambient). Temperature affects:

- **Fire proximity**: Raises temperature of nearby cells (+10 per tick within 2-cell radius)
- **Water -> Steam**: Water cells with temperature > 200 become Steam
- **Steam -> Water**: Steam cells with temperature < 100 become Water
- **Combustion**: Flammable materials with temperature > 220 have increased ignition chance
- **Cooling**: All cells trend toward ambient (128) by 1 per tick when no heat source is near

---

## 5. Creature System

### 5.1 Creature Structure

Each creature is an entity tracked separately from the grid. A creature **occupies** grid cells (its body cells have `creatureId` set), but the creature's state is stored in a creature object, not in the grid cells.

```
Creature {
  id: u16                    // unique ID
  species: SpeciesType       // determines base traits and appearance
  x: number                  // head/center position X
  y: number                  // head/center position Y
  facing: Direction          // LEFT or RIGHT

  // Vital stats (all 0-100 scale)
  health: number             // 0 = dead
  energy: number             // consumed by all activity; replenished by eating
  hunger: number             // 100 = full, decreases over time, eating restores it
  oxygen: number             // 100 = full, decreases when submerged / no air

  // Lifecycle
  age: number                // current age in ticks
  maxAge: number             // lifespan in ticks (from genetics)
  maturityAge: number        // age at which creature can reproduce
  gestationTimer: number     // ticks until offspring is produced (0 = not gestating)

  // State
  state: CreatureState       // current behavior state
  stateTimer: number         // ticks remaining in current state
  target: {x, y} | null     // current movement/action target

  // Genetics (inherited with mutation)
  genes: {
    speed: number            // movement speed (ticks between moves, lower = faster)
    size: number             // body size in cells (1-5)
    metabolism: number       // rate of hunger/energy depletion (higher = hungrier but more energetic)
    maxAge: number           // base lifespan
    senseRadius: number      // how far creature can "see" food, mates, danger
    reproductionCost: number // energy cost to reproduce
    color: {r, g, b}        // base body color (species-tinted)
  }

  // Body cells (relative offsets from head position)
  bodyPlan: Array<{dx: number, dy: number}>
}
```

### 5.2 Creature Body

Creatures occupy multiple grid cells based on their `size` gene:

- **Size 1**: 1 cell (single pixel creature - microbe)
- **Size 2**: 2 cells (head + body, vertical or horizontal)
- **Size 3**: 3 cells (head + 2 body, L-shapes possible)
- **Size 4-5**: Larger body plans

Body cells are grid cells with `creatureId` set. When a creature moves, it vacates old cells (set to EMPTY) and occupies new cells. Body cells are rendered in the creature's color with the head cell being a slightly different shade.

Creatures interact with the grid as a group of occupied cells. If ANY body cell contacts a hazard (fire, acid), the creature takes damage.

### 5.3 Species

Four base species with distinct ecological niches. Each species has default gene ranges, diet, and body plan. Genetics cause variation within a species.

#### GRAZER
- **Role**: Herbivore. Primary consumer.
- **Diet**: Plant, Seed
- **Size**: 2-3 cells
- **Color base**: Green-brown (#6B8E23)
- **Body plan**: Horizontal (walks left/right)
- **Behavior bias**: Docile, wanders toward plants. Flees from predators.
- **Waste type**: WASTE (fertilizes soil)
- **Speed**: Moderate (moves every 3-4 ticks)
- **Lifespan**: 3000-5000 ticks
- **Reproduction**: Requires energy > 70, hunger > 60. Gestation: 200 ticks. Cost: 40 energy.
- **Special**: Can eat through plant cells (removes the plant cell and gains energy)

#### PREDATOR
- **Role**: Carnivore. Hunts other creatures.
- **Diet**: Other creatures (Grazer, Burrower, Swimmer)
- **Size**: 3-4 cells
- **Color base**: Red-brown (#8B0000)
- **Body plan**: Horizontal, slightly larger
- **Behavior bias**: Hunts when hungry, rests when full. Stalks prey within sense radius.
- **Waste type**: WASTE
- **Speed**: Fast (moves every 2-3 ticks)
- **Lifespan**: 2000-3500 ticks
- **Reproduction**: Requires energy > 80, hunger > 70. Gestation: 300 ticks. Cost: 50 energy.
- **Special**: Attacks by moving into a creature's cell. Deals damage proportional to its own size. Kills smaller creatures in 1-3 hits. Consumes the corpse (Organic Matter) for energy.

#### BURROWER
- **Role**: Detritivore. Ecosystem recycler.
- **Diet**: Organic Matter, Waste, dead plant material
- **Size**: 2-3 cells
- **Color base**: Pink-gray (#BC8F8F)
- **Body plan**: Worm-like (vertical chain)
- **Behavior bias**: Tunnels through Soil and Sand. Prefers underground. Surfaces occasionally.
- **Waste type**: Enriched SOIL (directly converts eaten material to soil, no waste step)
- **Speed**: Slow above ground (every 5 ticks), moderate underground (every 3 ticks)
- **Lifespan**: 4000-6000 ticks
- **Reproduction**: Requires energy > 60, hunger > 50. Gestation: 150 ticks. Cost: 30 energy. Reproduces more frequently than others.
- **Special**: Can displace Sand and Soil cells (pushes them aside as it moves, rather than being blocked). Leaves tunnel paths.

#### SWIMMER
- **Role**: Aquatic omnivore.
- **Diet**: Seed, Organic Matter, small creatures in water
- **Size**: 2-3 cells
- **Color base**: Blue-silver (#4682B4)
- **Body plan**: Horizontal (fish-like)
- **Behavior bias**: Stays in water. Moves freely through water cells. Avoids land (takes damage on dry land over time).
- **Waste type**: WASTE (disperses in water)
- **Speed**: Fast in water (every 2 ticks), very slow on land (every 8 ticks)
- **Lifespan**: 2500-4000 ticks
- **Reproduction**: Requires energy > 65, hunger > 55. Lays eggs (Seed-like cells in water that hatch after 100 ticks). Cost: 35 energy.
- **Special**: Can breathe in water (extracts oxygen from water cells). On land, oxygen depletes as if submerged.

### 5.4 Needs System

Each need is tracked on a 0-100 scale. Needs decrease over time at a rate determined by the creature's metabolism gene.

#### Hunger
- **Depletion rate**: -1 every `(20 / metabolism)` ticks (higher metabolism = faster hunger)
- **Restoration**: Eating food restores +20-40 hunger depending on food type
- **Consequences**:
  - Hunger < 30: creature prioritizes food-seeking behavior
  - Hunger < 10: health decreases by 1 per tick (starvation)
  - Hunger = 0: health decreases by 3 per tick (rapid starvation)

#### Energy
- **Depletion rate**: -1 every `(30 / metabolism)` ticks passively. Additional -1 per movement action. -2 per special action (digging, attacking).
- **Restoration**: Eating food restores +15-30 energy. Resting (idle state) restores +1 energy every 10 ticks.
- **Consequences**:
  - Energy < 20: creature movement speed halved
  - Energy < 5: creature cannot move, enters forced rest state
  - Energy = 0: health decreases by 1 per 5 ticks

#### Oxygen
- **Depletion rate**: -1 per tick when ALL body cells are submerged in non-breathable elements (Sand, Soil, Stone, etc.). Water is breathable for Swimmers but not others.
- **Restoration**: +5 per tick when ANY body cell is adjacent to an EMPTY (air) cell. Swimmers restore +5 per tick in water.
- **Consequences**:
  - Oxygen < 20: creature panics, moves erratically seeking air
  - Oxygen = 0: health decreases by 5 per tick (suffocation is fast)

### 5.5 Behavior State Machine

Each creature has a finite state machine controlling its behavior. States and transitions:

```
          +----------+
          |   IDLE   |<---------+
          +----+-----+          |
               |                |
         (hunger < 50 OR       (full & safe)
          food nearby)          |
               |                |
          +----v-----+    +----+-----+
          | SEEKING  +--->|  EATING  |
          |  FOOD    |    +----------+
          +----+-----+
               |
         (no food found
          after timeout)
               |
          +----v-----+
          | WANDERING|<----+
          +----+-----+    |
               |           |
         (various triggers)|
               |           |
    +----------+-----------+----------+
    |          |           |          |
+---v---+ +---v---+ +----v----+ +---v----+
|FLEEING| |MATING | |SLEEPING | |BURROWING|
+-------+ +-------+ +---------+ +---------+
```

#### States

- **IDLE**: Stand still. Look around (check sense radius for stimuli). Transition after 20-60 ticks.
- **WANDERING**: Move in current facing direction. Randomly change direction. Explores the environment. Duration: 30-100 ticks.
- **SEEKING_FOOD**: Move toward nearest detected food source within sense radius. If no food found within timeout (100 ticks), switch to WANDERING.
- **EATING**: Adjacent to food source. Consume one food cell per 5 ticks. Restores hunger and energy. Duration: until full (hunger > 80) or food depleted.
- **FLEEING**: Move away from threat (fire, acid, predator) at maximum speed. Duration: until threat is outside sense radius or 60 ticks.
- **MATING**: Two same-species creatures within 2 cells, both with sufficient energy and hunger, and both mature age. They move adjacent and remain for 30 ticks. One begins gestation.
- **SLEEPING**: Idle state that restores energy faster (+2 per 10 ticks instead of +1). Entered when energy < 15 and no threats nearby. Duration: until energy > 50.
- **BURROWING** (Burrower only): Digging through soil/sand. Moves through powder elements, displacing them.

### 5.6 Movement & Physics

#### Gravity
- Creatures are subject to gravity. If the cells below all body cells are non-solid (Empty, Liquid, Gas), the creature falls 1 cell per tick.
- Creatures can stand on any solid or powder element.

#### Walking
- Creatures move horizontally by 1 cell per `speed` ticks.
- Movement checks: the destination cells for all body parts must be passable (Empty, or Liquid for swimmers, or Powder for burrowers).
- If blocked by a 1-cell-high obstacle, creature attempts to climb (move up 1, then forward 1). Cannot climb obstacles taller than 1 cell (2 for Burrowers).
- If facing a wall or edge, creature reverses direction.

#### Swimming
- In liquid cells, all creatures can "swim" (move in any cardinal direction, not just horizontal).
- Non-aquatic creatures swim at half their normal speed.
- Swimmers move at full speed in liquid.

#### Collision
- Creatures cannot overlap (no two creatures occupy the same cell).
- Predator moving into a prey creature's cell triggers an attack instead of being blocked.

### 5.7 Lifecycle

#### Birth
- Offspring appears adjacent to the gestating parent.
- Starts with: health 100, energy 50, hunger 50, oxygen 100, age 0.
- Inherits parent genes with **mutation**: each gene has a 10% chance of mutating by +/- 5-10% of its value.
- If two parents mated, genes are averaged from both parents before mutation.
- Newborns are size 1 regardless of gene. They grow to their genetic size over their first 200 ticks.

#### Growth
- From birth to maturity (maturityAge, typically 15-20% of maxAge):
  - Size increases gradually from 1 to genetic max
  - Speed improves from 50% to 100% of genetic speed
  - Cannot reproduce

#### Maturity
- Full size, full speed. Can reproduce.
- Active period: maturityAge to ~80% of maxAge.

#### Old Age
- After 80% of maxAge:
  - Speed decreases by 1% per tick (of remaining life)
  - Health regeneration stops
  - Metabolism slows (needs decrease slower, but energy and hunger restore slower too)

#### Death
Triggered by any of:
- **Health reaches 0** (from starvation, suffocation, damage, acid, fire)
- **Age reaches maxAge** (natural death)

Upon death:
1. Creature is removed from the active creature list.
2. All body cells are converted to ORGANIC_MATTER.
3. ORGANIC_MATTER decays into Soil over 200-400 ticks.
4. Nearby creatures of the same species enter a brief FLEEING state (death avoidance).

### 5.8 Reproduction Details

Requirements for mating:
1. Two creatures of the same species within 2 cells of each other
2. Both are mature (age > maturityAge) and not already gestating
3. Both have energy > reproductionCost and hunger > 50
4. Neither is in FLEEING or SLEEPING state

Process:
1. Both enter MATING state for 30 ticks
2. Energy is deducted from both parents (reproductionCost)
3. One parent (randomly chosen) begins gestation
4. After gestationTimer ticks, offspring is spawned adjacent to parent
5. Cooldown: creature cannot mate again for 200 ticks after giving birth

### 5.9 Creature-Environment Interactions

| Creature contacts... | Effect |
|---------------------|--------|
| Fire | -20 health per tick, enters FLEEING state |
| Acid | -30 health per tick, enters FLEEING state |
| Water (non-swimmer) | Oxygen depletes (-2/tick instead of -1), movement halved |
| Water (swimmer) | Normal movement, oxygen restores |
| Sand/Soil falling on creature | Creature is pushed down or takes 1 damage if trapped |
| Smoke | No damage, reduces sense radius by 50% |

---

## 6. Rendering

### 6.1 Canvas Setup

- Canvas element sized to `gridWidth * cellSize` by `gridHeight * cellSize`
- Default: 256 * 3 = 768px by 256 * 3 = 768px
- Uses `ImageData` for direct pixel manipulation (fastest approach for per-cell rendering)
- Background color: #1A1A2E (dark blue-black, giving a slight atmospheric feel)

### 6.2 Element Colors

Each element type has a base color defined in Section 4.2. Visual variety is achieved by:
- **Variant offset**: Each cell stores a variant (0-3) assigned at creation. This shifts the color by a small fixed amount per channel (+/- 5-15 RGB values). This ensures two adjacent sand cells look slightly different.
- **Fire flicker**: Fire cells randomize their color each render frame (not per tick) between the warm palette.
- **Water shimmer**: Water cells shift blue channel by +/- 5 each frame for a subtle shimmer.
- **Temperature tint**: Cells above 200 temperature get a slight red tint. Cells below 50 get a blue tint.

### 6.3 Creature Rendering

- Creature body cells are rendered in the creature's species color.
- **Head cell**: Slightly brighter than body cells (+30 to all RGB channels).
- **Damage flash**: When a creature takes damage, its cells flash white for 2 render frames.
- **Age dimming**: Old creatures (>80% maxAge) gradually dim in color.
- **Gestating indicator**: Gestating creatures pulse slightly (brightness oscillates).

### 6.4 Rendering Pipeline

Each render frame:
1. Create or reuse an `ImageData` buffer of canvas dimensions.
2. For each grid cell in dirty regions:
   a. Look up element type -> base color
   b. Apply variant offset
   c. Apply creature overlay if `creatureId > 0`
   d. Apply temperature tint
   e. Write RGBA to ImageData at `(x * cellSize, y * cellSize)` for all pixels in the cell block
3. `putImageData()` the buffer to canvas.
4. Draw UI overlay on top (see Section 7).

### 6.5 Dirty Tracking

- Grid is divided into 16x16 chunks.
- Each chunk has a `dirty` flag set when any cell in it changes.
- Only dirty chunks are re-rendered each frame.
- After rendering, all dirty flags are cleared.
- Full re-render forced on zoom/resize.

---

## 7. User Interface

### 7.1 Layout

```
+--------------------------------------------------+
|  [Toolbar]                                        |
|  [Element Palette] [Creature Palette] [Controls]  |
+--------------------------------------------------+
|                                                    |
|                                                    |
|                   Canvas                           |
|                                                    |
|                                                    |
+--------------------------------------------------+
|  [Status Bar: tick count, creature count, FPS]    |
+--------------------------------------------------+
```

### 7.2 Element Palette

A row of colored squares, one per placeable element. Clicking selects that element as the active brush. Visual indicator (border/highlight) shows which is selected.

Placeable elements: Sand, Water, Stone, Wood, Soil, Salt, Oil, Acid, Fire, Seed, Wall, Empty (eraser)

### 7.3 Creature Palette

Separate section for spawning creatures. One button per species:
- Grazer
- Predator
- Burrower
- Swimmer

Clicking a creature button and then clicking the canvas spawns one creature of that species at the clicked location (if the location is valid - on solid ground or in water for swimmers).

### 7.4 Brush

- **Size**: Adjustable from 1 to 10 cells radius. Controlled by slider or scroll wheel.
- **Shape**: Circle.
- **Continuous draw**: Holding mouse button and dragging continuously places elements along the path (interpolated to avoid gaps at high mouse speed).
- **Density**: For powders and liquids, only 60-80% of cells in the brush are filled (random) to create natural-looking placement.

### 7.5 Controls

- **Play/Pause** button (spacebar shortcut)
- **Step** button: advance exactly one tick while paused
- **Speed** selector: 0.5x, 1x, 2x, 4x
- **Clear** button: empties the entire grid (with confirmation)
- **Brush size** slider (or use scroll wheel)
- **Grid size** dropdown: 128x128, 256x256, 512x512

### 7.6 Info Panel

When hovering over the canvas:
- Show the element type at the hovered cell in the status bar.
- If hovering over a creature, show a tooltip with: species, age, health, hunger, energy, oxygen, current state.

### 7.7 Statistics Display

Small overlay or status bar showing:
- Current tick number
- Simulation speed
- Total creatures alive (by species)
- FPS (render) and TPS (ticks per second, simulation)

---

## 8. Project Structure

```
falling_sands_ecosystem/
├── deno.json                  # Deno config, tasks, import map
├── SPEC.md                    # This specification
├── server.ts                  # Deno HTTP server for development
├── static/
│   └── index.html             # HTML shell: canvas + UI skeleton
├── src/
│   ├── main.ts                # Entry point: init canvas, start loops
│   ├── constants.ts           # Grid dimensions, tick rates, tuning knobs
│   ├── types.ts               # Shared type definitions and enums
│   │
│   ├── grid/
│   │   ├── grid.ts            # Grid class: typed arrays, cell access, bounds
│   │   ├── chunk.ts           # Chunk-based dirty tracking
│   │   └── utils.ts           # Neighbor lookups, coordinate helpers
│   │
│   ├── elements/
│   │   ├── registry.ts        # Element type -> update function + color mapping
│   │   ├── powder.ts          # Shared powder physics (fall, pile, displace)
│   │   ├── liquid.ts          # Shared liquid physics (flow, equalize, displace)
│   │   ├── gas.ts             # Shared gas physics (rise, disperse, dissipate)
│   │   ├── sand.ts            # Sand-specific rules
│   │   ├── water.ts           # Water-specific rules
│   │   ├── stone.ts           # Stone (no-op update, interactions only)
│   │   ├── wood.ts            # Wood rules (ignition)
│   │   ├── soil.ts            # Soil rules (fertility tracking)
│   │   ├── fire.ts            # Fire update (spread, duration, produce smoke)
│   │   ├── plant.ts           # Plant growth automata
│   │   ├── seed.ts            # Seed germination rules
│   │   ├── oil.ts             # Oil rules
│   │   ├── acid.ts            # Acid dissolution rules
│   │   ├── steam.ts           # Steam rise + condensation
│   │   ├── smoke.ts           # Smoke rise + dissipation
│   │   ├── salt.ts            # Salt dissolution
│   │   ├── organic.ts         # Organic matter decay
│   │   └── waste.ts           # Waste fertilization + decay
│   │
│   ├── creatures/
│   │   ├── creature.ts        # Creature class / data structure
│   │   ├── manager.ts         # CreatureManager: tracks all creatures, runs updates
│   │   ├── species.ts         # Species definitions (gene defaults, body plans)
│   │   ├── behavior.ts        # State machine: transitions, state handlers
│   │   ├── needs.ts           # Hunger/energy/oxygen depletion and restoration
│   │   ├── movement.ts        # Movement, gravity, collision, pathfinding
│   │   ├── reproduction.ts    # Mating, gestation, birth, gene inheritance
│   │   └── senses.ts          # Sense radius scanning: find food, mates, threats
│   │
│   ├── simulation.ts          # Simulation loop: tick all elements, then creatures
│   │
│   ├── render/
│   │   ├── renderer.ts        # Main renderer: ImageData pipeline, dirty chunks
│   │   └── colors.ts          # Color lookup tables, variant generation
│   │
│   └── ui/
│       ├── controls.ts        # Play/pause, speed, brush size, clear
│       ├── palette.ts         # Element and creature selection
│       ├── input.ts           # Mouse/touch input handling, brush painting
│       ├── info.ts            # Hover tooltips, creature info display
│       └── stats.ts           # FPS/TPS counter, creature population display
│
└── tests/
    ├── grid_test.ts           # Grid operations, bounds checking
    ├── elements_test.ts       # Element physics (sand falls, water flows, etc.)
    ├── creature_test.ts       # Creature lifecycle, needs, behavior
    ├── simulation_test.ts     # Integration: elements + creatures together
    └── reproduction_test.ts   # Mating, genetics, mutation
```

---

## 9. Implementation Phases

### Phase 1: Core Grid & Basic Elements
- Set up Deno project, server, HTML shell, canvas
- Implement grid data structure with typed arrays
- Implement basic rendering pipeline (ImageData)
- Add Sand, Water, Stone, Empty
- Add mouse input: select element, paint onto grid
- Get basic falling/flowing physics working

### Phase 2: Full Element Set
- Add all remaining elements (Wood, Fire, Smoke, Steam, Oil, Acid, Soil, Salt, Ash, Seed, Plant, Wall)
- Implement element interactions (fire spreads, water evaporates, acid dissolves, plants grow)
- Implement temperature system
- Implement density-based displacement

### Phase 3: Creature Foundation
- Implement Creature data structure and CreatureManager
- Add creature rendering (multi-cell bodies)
- Implement gravity and basic movement for creatures
- Implement needs system (hunger, energy, oxygen depletion and death)
- Add Grazer species with basic WANDER and SEEK_FOOD states
- Creature-environment interactions (fire damage, falling, etc.)

### Phase 4: Full Creature AI
- Implement complete behavior state machine (all states)
- Add all four species with unique behaviors
- Implement senses (food detection, threat detection, mate detection)
- Implement creature-creature interactions (predator attacks, fleeing)
- Implement burrowing through soil/sand

### Phase 5: Reproduction & Genetics
- Implement mating behavior
- Implement gestation and birth
- Implement gene inheritance with mutation
- Implement growth from newborn to adult
- Implement aging and natural death
- Implement corpse -> organic matter -> soil cycle

### Phase 6: UI & Polish
- Full UI: element palette, creature palette, controls
- Brush size control, continuous drawing
- Hover info panel for creatures
- Statistics display (population, ticks, FPS)
- Speed controls, pause, step
- Performance optimization: dirty chunk rendering, skip inactive chunks
- Visual polish: color variation, fire flicker, water shimmer

---

## 10. Key Design Decisions & Constraints

1. **No WebGL** - pure Canvas 2D with ImageData for simplicity and portability. This constrains grid size but keeps the code straightforward.

2. **Typed arrays over objects** - Grid cells are stored in parallel `Uint8Array`/`Uint16Array` for cache-friendly iteration and fast rendering. No per-cell object allocation.

3. **Creatures are separate from the grid** - Creatures are objects managed in a list. They write their presence into grid cells (`creatureId`), but their logic runs in a separate pass. This avoids tangling creature AI with particle physics.

4. **Deterministic simulation** - Given the same initial state and random seed, the simulation produces identical results. A seeded PRNG is used for all random decisions (not `Math.random()`). This enables reproducible testing and potential replay.

5. **No pathfinding** - Creatures use simple heuristics (move toward target X, climb if blocked) rather than A* or similar. This keeps creature updates O(1) per creature per tick.

6. **Fixed gene pool** - Genes mutate within bounded ranges to prevent runaway evolution (e.g., speed cannot go below 1 tick or above 10 ticks). This keeps the simulation stable.

7. **Population caps** - Maximum creatures per species (default 50) and total (default 150) to prevent performance degradation. When cap is reached, reproduction is suppressed.
