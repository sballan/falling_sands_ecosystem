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

_(empty - nothing started yet)_

---

## Backlog

### Phase 1: Project Setup & Dev Server
- Set up Deno HTTP server to serve static files
- Create `static/index.html` with canvas element and basic page shell
- Configure `deno.json` tasks: `dev` (serve + watch), `build`, `test`
- Wire up TypeScript bundling for browser consumption
- Verify hot-reload workflow works end to end

### Phase 1: Grid Data Structure
- Implement grid with parallel typed arrays (type, variant, updated, temperature, lifetime, creatureId)
- Cell access helpers: `getCell()`, `setCell()`, `inBounds()`, `swap()`
- Neighbor lookup utilities (4-directional, 8-directional)
- Chunk-based dirty tracking (16x16 chunks)
- Seeded PRNG for deterministic simulation

### Phase 1: Basic Rendering Pipeline
- ImageData-based renderer writing cell colors to pixel buffer
- Cell size scaling (each grid cell = NxN canvas pixels)
- Dirty chunk rendering (only re-render changed chunks)
- Background color fill for EMPTY cells
- FPS counter

### Phase 1: Mouse Input & Brush
- Mouse position -> grid coordinate mapping
- Click and drag to paint elements
- Brush size (radius 1-10)
- Continuous stroke interpolation (no gaps when dragging fast)
- Element selection (hardcoded to Sand initially)

### Phase 1: Sand & Water Physics
- Sand: fall, diagonal slide, pile at angle of repose
- Water: fall, horizontal flow (up to 4 cells), level equalization
- Stone: static, blocks everything
- Empty: default cell state
- Density-based displacement (sand sinks through water)
- Bottom-to-top update order with alternating horizontal bias

### Phase 2: Fire, Smoke & Steam
- Fire: duration, spread to flammable neighbors, produce smoke, rise
- Smoke: rise, horizontal drift, dissipate after lifetime
- Steam: rise, disperse, condense back to water
- Temperature system: heat propagation, cooling toward ambient

### Phase 2: Wood, Oil & Acid
- Wood: static, flammable, burns to ash
- Oil: liquid, floats on water, highly flammable
- Acid: liquid, dissolves materials, self-depletes
- Ash: light powder, result of combustion

### Phase 2: Soil, Seeds & Plant Growth
- Soil: powder, supports plant growth, can be fertilized
- Seed: powder, germinates on watered soil
- Plant: cellular automata growth (upward with branching)
- Plant produces seeds periodically
- Salt: powder, dissolves in water

### Phase 2: Wall, Organic Matter & Waste
- Wall: indestructible static element
- Organic matter: powder, decays to soil over time
- Waste: powder, fertilizes soil, decays to soil
- Complete all element interaction matrix

### Phase 2: Element Palette UI
- Row of colored squares for each placeable element
- Click to select active brush element
- Visual highlight on selected element
- Eraser tool (paints EMPTY)

### Phase 3: Creature Data Structure & Manager
- Creature class with all properties (id, species, position, vitals, genes, body plan)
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

_(nothing completed yet)_

---

## Notes

_Cross-cutting decisions, discoveries, and observations go here. Prefix each with a date._

<!-- Example:
- **2026-03-28**: Decided to use parallel typed arrays instead of array-of-objects for grid cells. Rationale: cache-friendly iteration, fast ImageData writes.
-->
