# Falling Sands Ecosystem - Progress Tracker

<!--
HOW TO USE THIS FILE
====================
- Tasks live under one of three sections: In Progress, Backlog, Done
- Each task is an H3 (###) under its section
- When work starts on a task, move it from Backlog to In Progress
- When work is finished, move it from In Progress to Done with a completion date
- Only 1-2 tasks should be In Progress at a time
- Tasks in Backlog are ordered by priority (highest first)
- Each task can have bullet notes, blockers, or decisions captured beneath it
- The Notes section at the bottom captures cross-cutting decisions and observations
-->

---

## In Progress

_(empty)_

---

## Backlog

### Phase 3: Creature Data Structure & Manager

- Creature class with all properties (id, species, position, vitals, genes, body
  plan)
- CreatureManager: create, destroy, iterate, lookup by ID
- Creature body occupies grid cells (creatureId field)
- Population cap enforcement

### Phase 3: Creature Rendering

- Render creature body cells in species color
- Head cell brighter than body
- Damage flash (white for 2 frames)
- Age dimming for old creatures

### Phase 3: Creature Movement & Gravity

- Creatures fall when unsupported
- Horizontal walking on solid surfaces
- 1-cell obstacle climbing
- Direction reversal at walls/edges
- Collision with other creatures (blocking)

### Phase 3: Needs System

- Hunger depletion over time, restoration by eating
- Energy depletion (passive + action cost), restoration by eating/resting
- Oxygen depletion when submerged, restoration near air
- Health consequences when needs hit critical levels
- Death when health reaches 0

### Phase 3: Grazer Species - Basic AI

- Implement IDLE, WANDER, SEEK_FOOD, EATING states
- Grazer eats Plant and Seed cells
- Food detection within sense radius
- Produces Waste after eating
- Death -> body becomes Organic Matter

### Phase 4: Full Behavior State Machine

- Add FLEEING, MATING, SLEEPING states
- State transition logic for all triggers
- Threat detection (fire, acid, predators)
- Mate detection (same species, both eligible)

### Phase 4: Predator Species

- Hunts other creatures
- Attack by moving into prey cell
- Damage proportional to size
- Consumes corpse (Organic Matter) for energy
- Faster movement than prey

### Phase 4: Burrower Species

- Tunnels through Sand and Soil (displaces powder cells)
- Eats Organic Matter and Waste
- Converts eaten material directly to Soil
- Slower above ground, faster underground
- Higher reproduction rate

### Phase 4: Swimmer Species

- Moves freely through Water cells
- Breathes in water (oxygen restores)
- Takes damage on dry land over time
- Lays eggs in water (hatch after delay)
- Eats Seeds and Organic Matter in water

### Phase 5: Mating & Reproduction

- Mating behavior: two eligible creatures meet
- Gestation timer and birth
- Offspring spawns adjacent to parent
- Energy cost for both parents
- Cooldown period after birth

### Phase 5: Genetics & Mutation

- Gene inheritance (average of two parents)
- 10% mutation chance per gene, +/- 5-10%
- Bounded gene ranges to prevent runaway values
- Observable trait variation within species

### Phase 5: Growth & Aging

- Newborns start at size 1, grow to genetic max
- Speed improves during growth period
- Old age: speed decrease, no health regen
- Natural death at maxAge
- Corpse decomposition cycle (organic matter -> soil)

### Phase 6: Full UI Controls

- Play/Pause button (spacebar shortcut)
- Step button (advance 1 tick while paused)
- Speed selector (0.5x, 1x, 2x, 4x)
- Clear button with confirmation
- Brush size slider + scroll wheel control
- Grid size selector

### Phase 6: Creature Palette & Spawning

- Creature spawn buttons (one per species)
- Click canvas to spawn at valid location
- Validation: solid ground (or water for swimmers)

### Phase 6: Info Panel & Statistics

- Hover tooltip showing element type
- Creature hover: species, age, health, hunger, energy, oxygen, state
- Status bar: tick count, creature count by species, FPS, TPS
- Population graph over time (stretch goal)

### Phase 6: Performance Optimization

- Profile and optimize hot paths
- Skip inactive chunks in simulation
- Batch creature updates
- Verify 60 TPS at 256x256 with 100+ creatures

### Phase 6: Visual Polish

- Color variant system (per-cell variation)
- Fire flicker animation
- Water shimmer effect
- Temperature tint overlay
- Gestating creature pulse

---

## Done

### Phase 2: Wall, Organic Matter & Waste (2026-03-29)
- `organic_matter.ts`: powder density 2, decays to soil after 200-400 ticks, flammable (5%/tick from fire or high temp), dissolved by acid (10%)
- `waste.ts`: powder density 2, immediately fertilizes adjacent soil, decays to soil after 300-500 ticks
- Wall already implemented (static, indestructible) — confirmed immune to acid and fire via tests
- Added waste (8%) and plant (5%) to acid dissolve table
- Organic Matter and Waste added to UI palette
- 12 new tests (58 total)

### Phase 2: Element Palette UI (2026-03-29)
- Already implemented in Phase 1: colored buttons for all elements, click-to-select with highlight, eraser tool
- No additional work needed — marked as complete

### Phase 2: Soil, Seeds & Plant Growth (2026-03-29)
- `soil.ts`: powder density 3, fertilizes when adjacent to water (30 ticks), spreads to neighbor soil (8%/tick), darker render when fertilized
- `seed.ts`: powder density 3, germinates on soil with water nearby or on fertilized soil (30-60 ticks), single-placement brush
- `plant.ts`: grows from fertilized soil, tip-only growth (interior cells with 3+ plant neighbors stop), vertical growth decays slowly (halflife 300 ticks), horizontal decays fast (halflife 80 ticks), grows through seeds, flammable (2%/tick), mature plants produce seeds
- `salt.ts`: powder density 3, dissolves adjacent to water (10%/tick)
- `hasTypeInRadius()` helper in registry
- Soil, Salt, Seed added to UI palette
- 8 new tests (46 total)

### Phase 2: Wood, Oil & Acid (2026-03-29)
- `wood.ts`: static, ignites from adjacent fire (5%/tick) or high temp, burns 60-120 ticks then becomes ash
- `oil.ts`: liquid density 1 (floats on water), ignites from fire (50%/tick) or high temp
- `acid.ts`: liquid density 2, dissolves sand/stone/wood/organic/soil/salt/ash at varying rates, 50% self-depletion
- `ash.ts`: powder density 1, falls slower than sand (30% skip rate)
- Shared `updateLiquid()` extracted to `falling.ts` (used by water, oil, acid)
- Shared `hasAdjacentType()` helper in registry
- Wood, Oil, Acid added to UI palette
- 10 new tests (38 total)

### Phase 2: Fire, Smoke & Steam (2026-03-28)
- `fire.ts`: 20-40 tick lifetime, heats radius-2 cells, evaporates adjacent water to steam, produces smoke, slight upward float
- `smoke.ts`: rises + drifts, dissipates after 40-80 ticks
- `steam.ts`: rises + disperses, condenses to water when temp < 100 (0.5%/tick), dissipates after 80-160 ticks
- `gas.ts`: shared `tryRise()` and `tickLifetime()` helpers
- Temperature system: fire heats nearby cells +10/tick, all cells cool toward ambient by 1/tick
- Water boils to steam at temp > 200
- Fire flicker rendering (random color each frame from 3-color palette)
- Fire added to UI palette
- 10 new tests (28 total)

### Phase 1: Core Grid, Rendering, Input & Basic Elements (2026-03-28)
- `server.ts`: esbuild bundling + watch + HTTP serving on port 8000
- `static/index.html`: canvas, toolbar, status bar
- `deno.json` tasks: `dev`, `build`, `test`
- Grid with parallel typed arrays, 16x16 chunk dirty tracking
- Seeded PRNG (mulberry32)
- ImageData renderer with dirty-chunk optimization, color variation
- Mouse + touch input, circular brush, line interpolation, scroll-to-resize
- Sand, Water, Stone, Wall elements with density displacement
- Shared `falling.ts` for powder/liquid fall logic
- Bottom-to-top simulation with alternating horizontal scan
- 18 unit tests passing
- Verified in browser via Puppeteer MCP

---

## Notes

_Cross-cutting decisions, discoveries, and observations go here. Prefix each
with a date._

- **2026-03-28**: Displacement only works when the lighter liquid has nowhere
  else to go (due to bottom-to-top processing order, liquid moves sideways
  before heavier particles above get processed). This is acceptable behavior -
  sand sinks in contained pools naturally.
- **2026-03-28**: Transient elements (fire, smoke, steam) reuse the `variants` field to store their random max lifetime. This means color variation is not available for these elements, which is fine since fire uses animated flicker and smoke/steam have minimal variation.
- **2026-03-29**: Plant growth uses tip-only growth (cells with 3+ plant neighbors are interior and stop growing) to create tree-like shapes instead of blobs. Growth requires fertilized soil below, not direct water proximity. Soil fertilization uses the `lifetimes` field (>=30 = fertilized), rendered 40% darker. Fertilized soil is the key resource for plant growth — water's role is to fertilize soil, not directly feed plants.
