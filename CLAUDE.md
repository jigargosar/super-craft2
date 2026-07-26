# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Session start

- At the start of every new session in this project, invoke the discuss-only skill.
- Then read **"Start here next session"** at the top of `docs/scratchpad.md`.
  It holds the current work queue and what's waiting on Jigar. As of
  2026-07-26 that is: block editing and day/night are written but untested, and
  the next step is him playing the checklist, not new code.

## Stack

React 19, TypeScript 7, Vite 8, Tailwind 4 (via `@tailwindcss/vite`), pnpm. `@react-three/fiber` 9, `@react-three/drei` 10, `three` 0.185.

## Scripts

`dev`, `build`, `preview`, `typecheck` (`tsc --noEmit`), `typecheck:watch`. No `test` or `lint` script exists — don't invent or assume one.

## Tooling gaps

- No ESLint config and no test framework are set up in this repo.
- `.prettierrc` exists (tabWidth 4, singleQuote, no semi, trailingComma all, printWidth 120) but there's no `format`/`format:check` script wiring it up — apply it manually or via editor integration.
- `tsconfig.json` enables `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch` on top of `strict` — `typecheck` failures for unused vars/params are this, not a bug.

## Project goal: prefer library utilities over raw three.js

Prefer `@react-three/fiber` / `@react-three/drei` utilities over raw `three.js` API calls, wherever a suitable library equivalent already exists — don't hand-roll something the library already provides. See exception below for the voxel mesher.

## Library docs lookup

A `docs` MCP server is configured (`.mcp.json`, `@arabold/docs-mcp-server`) for querying library documentation directly. The vendored source clones in `docs/reference/lib-src/` are also available to read. Use these to figure out the correct way to use a library in general — not only to double-check a specific claim — rather than relying on memory.

The `docs` server's embedding model is configured to a local LM Studio endpoint (`bge-large-en-v1.5`, see `.mcp.json`) — chosen for cost/privacy over OpenAI's `text-embedding-3-small`. See `docs/embedding-model-comparison.md` for the model-switch history and search-quality comparisons.

When re-indexing (`scrape_docs`) after an embedding-model change, use these library-name → source-URL mappings (vendored local docs, not remote):

- `r3f` → `file:///C:/Users/jigar/projects/super-craft2/docs/reference/lib-src/react-three-fiber-9.6.1/docs`
- `drei` → `file:///C:/Users/jigar/projects/super-craft2/docs/reference/lib-src/drei-10.7.7/docs`
- `three` → `file:///C:/Users/jigar/projects/super-craft2/docs/reference/lib-src/three.js-0.185.1/docs`

`docs/embedding-model-comparison.md` also tracks open items from the last embedding-model switch (unresolved 256-dim question, master-library-vs-per-library-search decision, example-code indexing not yet started) — check there before starting related work.

## Terrain architecture

`src/terrain/mesh.ts` (greedy voxel mesher) and `src/terrain/water.ts` are pure data generation — no three.js import, just plain number arrays (positions/normals/uvs/indices). `src/components/Terrain.tsx` is what hand-builds raw `THREE.BufferGeometry`/`Float32BufferAttribute` from those arrays, rather than using a drei helper. This is intentional — no drei equivalent for building geometry from custom voxel-mesh output exists (confirmed via source search) — not an area to "fix" toward more library abstraction.

**Pending (agreed, not built) — stale once `src/terrain/world.ts` exists:**

- **One door.** `terrain/world.ts` is the facade and the only file without a `_` prefix; internals become `_types.ts`, `_generate.ts` (absorbs `alea.ts`), `_mesh.ts` (absorbs `water.ts`). Outside code imports `./terrain/world` and nothing else. The `_` is a sign, not a lock — see Pending/ESLint.
- **The facade owns** `buildTerrain(seed) -> { chunk, meshes, waterMesh, waterSurfaceY }` — the composition `Terrain.tsx` does by hand today across three imports — plus `surfaceHeight(chunk, x, z)` and the forwarded types callers need.
- **`chunk.ts` is deleted.** `cached` and `getChunk()` go; `surfaceHeight` becomes pure and sits beside `getBlock`. React owns the result and passes it down — `Cameras` gets one pass-through prop it doesn't use itself.
- **Rejected, with triggers.** No closure / data hiding: useless in TS, and a closure is itself hidden state — revisit only if raw-array access causes a real bug more than once. No `World` type: its only job was hiding. Types stay with their producers (`MeshGroup` in `_mesh.ts`); the facade forwards them, it doesn't relocate them.
- **Also agreed:** `textures/textures.ts` merges into `Terrain.tsx`, `FlyMovement.tsx` into `Cameras.tsx` (it has no JSX and `Cameras` is its only caller). 12 files → 6.
- **Known, unfixed.** `textures.ts` hardcodes material keys (`'2:all'`) that mirror `BlockType`'s numbers, which the mesher's `materialKey` builds independently — renumber the enum and those blocks silently vanish, because `Terrain.tsx` does `if (!material) continue`. Separately, the bare `0.4` in `Terrain.tsx` silently owns the real water surface height and belongs in the water mesher.
- **Open — stale if still unanswered when the facade is written.** Off-map sentinel: `surfaceHeight` returns `0`, indistinguishable from real ground at y=0 — keep it or return `null`. Which React primitive holds the result: module const, `useState` lazy init, or `useMemo`. Whether merging `textures.ts` into `Terrain.tsx` (~200 lines) is worth it.

## Block editing

**Untested.** Written and typechecked, never played. The click handlers have
never fired even once — pointer lock won't engage under browser automation, so
verification stopped at "the raycast finds the right block and the outline
draws". Treat every behaviour described below as intended, not observed. The
checklist is at the top of `docs/scratchpad.md`.

`src/terrain/edit.ts` is pure data like the meshers — `raycastBlock` marches a
ray in small steps and returns both the solid block hit and the empty cell just
before it (the place target, expressed as a cell rather than a face normal).
`setBlock` writes the block **and** recomputes that column's `heightMap`, which
is not optional: `surfaceHeight` reads `heightMap`, so skipping it leaves you
standing on air after digging out the ground.

`src/components/BlockEditing.tsx` is the React side — per-frame raycast, the
outline box, and the mouse handlers. It only acts while the pointer is locked,
so the click that enters mouse-look doesn't also dig a hole. It knows nothing
about re-meshing: it calls `onEdit`, `App` bumps a counter, `Terrain` re-meshes.

`Terrain`'s memo is deliberately split — textures and materials on `[]`,
geometry on `[version]` — because rebuilding textures per edit leaks a set of
GPU textures every time you dig. Old geometry is disposed on replacement.

## Day/night

**Partly verified.** Day, dusk tint and night confirmed by screenshot. Nobody
has watched a full cycle in a focused tab, and the night ambient level hasn't
been judged by eye in first-person.

`src/components/DayNight.tsx` owns sun position, light intensity and colour,
sky background and fog colour. `App.tsx` has no lights of its own. `DAY_LENGTH`
is currently 60 seconds — a testing value, raise it for play.

**Don't retry drei's `<Sky>` without reading this.** It rendered flat white,
from two causes stacked: the dome sits far past the fog's far plane so fog
painted it solid, and three's physical sky shader needs `toneMappingExposure`
well below 1 or ACES clips its output to white. Replaced with a lerped
`scene.background` colour — cheaper, art-directable, and no exposure fight. If
a real sky shader is wanted later, start at the exposure.

Agreed direction for lighting, not built: Minecraft's model — a per-block light
level flood-filled on the CPU, but stored in a **3D texture** sampled in the
shader rather than baked into vertex colours. Vertex baking welds lighting to
the mesh, which would force a re-mesh per edit, fragment the greedy mesher's
merges, and make flicker impossible. Deferred deliberately: for a prototype
with small lit areas, a handful of ordinary point lights is enough, and the
texture approach is a day of work to find out whether it's needed.

## Camera architecture

`src/components/Cameras.tsx` drives 3 modes (orbit / first / third) with **2 camera objects**, both `PerspectiveCamera`:

- **Orbit camera** — `OrbitControls` (drag around a target), high/far vantage, fov 55.
- **Fly camera** — shared by **both** first- and third-person; `PointerLockControls` (mouse-look) + WASD fly (`FlyMovement`, position only — no player entity yet, Phase 2). First vs third differ **only in fov** (75 vs 65); same camera, same position/orientation.

Deliberate decisions (don't "fix" without cause):

- **Both cameras render unconditionally; only `makeDefault` toggles** with the mode. This keeps React from unmounting them, so each camera **preserves its position** across switches. Conditional mounting (`{cond && <camera/>}`) would recreate and reset the camera each switch. (`makeDefault` is just `set({ camera })` on mount + restore on cleanup — verified in drei source.)
- **First/third share one camera, so the look-angle carries across the switch.** A `useEffect` levels pitch+roll (keeps yaw+position) on *entering first-person*, so a "looking up" angle left in third-person doesn't persist (disorienting). Applied this session; verified applied same-frame as the switch (0 ms), mouse-look stays free afterward. Adjacent to code-review item #1 (pointer lock) but a separate change.
- Fresh first-person is level (identity rotation → faces −Z); the "lots of sky" look is just the camera sitting at y=25, above most terrain — not a tilt.

Pending (discussed, not done): consolidate per-mode values (position/fov/target) into one config block with inline comments; the discussed drop of orbit's `maxPolarAngle` limit. Design settled as "keep 2 cameras (orbit + shared fly)" — like real games, first/third share position, only orbit is a separate spot.

Frame timing (agreed, not built) — stale once anything besides the camera moves: clamp `delta` at the top of the one `useFrame` (`MathUtils.clamp(delta, 0, 0.1)`) — R3F passes `clock.getDelta()` straight through unclamped, so returning to a backgrounded tab teleports the camera. Use `MathUtils.damp` for the surface-follow rise (it's the dt-invariant form) but **keep `MIN_RISE`** — `damp` is asymptotic and crawls near the top, which is exactly what `MIN_RISE` exists to prevent. No fixed-timestep loop yet: the camera is the only moving thing and belongs *outside* such a loop anyway, so the loop would have an empty body. That's the reason — not a phase argument.

## Repo layout notes

- `docs/reference/lib-src/` holds full vendored clones of drei/fiber/three/three-stdlib. Their `docs/` subfolders are fair game to read for reference (e.g., API questions). But it's not part of this app: don't edit it, don't include it in codebase-wide searches/reviews by default, and don't be surprised by its size (~950MB, three.js clone alone, with a nested `.git`). It's gitignored and excluded from Vite's dev-server watch (`vite.config.ts`).
- `docs/hazardous-taboo-stay-away-code-review-001.md` — the filename is the instruction. Do not open, reorganize, or ask about it; verify against the code instead.

## Pending

Discussed and deliberately not done. Don't re-open these as if they were never considered.

- **ESLint — deferred; revisit after the next feature lands, and "maybe not" is a valid outcome.** Came up while discussing two conventions: a grep-able `// SHORTCUT(name): what / why / when it stops being okay` comment tag so deliberate compromises stay countable, and a `_`-prefixed private-module convention (`terrain/_mesh.ts`) so imports go through one facade file. Both are signs, not locks — the same class of thing, and neither is enforceable. A grep-able tag is a fine middle ground, but if enforcement is actually wanted, ESLint (`no-restricted-imports` for the underscore rule) is the honest answer rather than stacking a second unenforced convention. Do not set up ESLint before a feature lands.

## Git

- This repo has no remote configured — skip `git push` (and `--follow-tags`) commands; commit-only is the norm here.

## IMP NOTE

C:/Users/jigar/projects/cached-library-source-code now has content of lib-src

## Walk mode fixes (2026-07-26) — all untested

Five commits, `385e4c0` through `663ece3` plus `dab99e2` and `a0419c1`. Each
typechecks; none has been walked. Listed per commit in the checklist at the top
of `docs/scratchpad.md`.

- Landing only happens while falling, so an uphill jump isn't cancelled on its
  first frame.
- Step height is measured from the column you stand on, not the lagging eye
  height, so consecutive stairs don't stutter.
- Drops of one block or less keep you grounded and follow the ground down,
  instead of leaving you gliding above every slope.
- Movement resolves one axis at a time, so an angled wall slides you along it.
- The chunk edge is a wall; but a walker already outside it can still move.

Still true and deliberate: jumping into a two-block wall gets you on top of it,
and the landing snap pulls you up. Not filed as a bug.

## Raised, not resolved (2026-07-25)

Came up in discussion and was never decided. Kept rather than dropped. Not agreed, not scheduled, not ordered by priority.

1. ~~**`surfaceHeight` is blind to water.**~~ Fixed in `f0e7d96` — it now floors at `SEA_LEVEL`, and the unowned `0.4` in `Terrain.tsx` is gone; water quads sit on the top face of block `SEA_LEVEL - 1`.
2. **`surfaceHeight` is blind to trees — but that is not a heightMap bug.** `heightMap` is written before `plantTree`, so the query returns ground under a trunk. A surface-follow floor can only push you *up*; it can never stop lateral movement, so it could not keep you out of a trunk anyway, and standing on leaves would be wrong too. Needs horizontal collision, which doesn't exist yet.
3. ~~**Nothing is disposed.**~~ Fixed in `5cb04fd` — the memo is split (textures on `[]`, geometry on `[version]`) and old geometry is disposed. Block editing forced the issue: it re-meshes on every dig.
4. **The material-key leak has a proposed fix that isn't recorded above.** Build one material per key the mesher actually emitted, instead of enumerating `BlockType` in `textures.ts`. Kills the leak without adding an import, and shrinks the facade's public surface to four symbols.
5. **Decided NOT to unify `water.ts`'s and `mesh.ts`'s greedy loops** — a generic mask-merger costs more than the duplication. ("`_mesh.ts` absorbs `water.ts`" above means one file, not one algorithm.)
6. **`WaterMesh` and `MeshGroup` are the same type minus normals**, and `Terrain.tsx` builds geometry twice — a helper for blocks, hand-rolled for water. Give water normals and it's one type, one builder.
7. **`App.tsx` keeps `MODES` and `MODE_KEYS`** — two tables listing the same three modes.
8. **`textures.ts` repeats its canvas + NearestFilter + wrap + colorSpace block twice**; one `finish(canvas)` helper covers both.
9. **Textures use `Math.random`** while terrain went to the trouble of a seeded PRNG. Matters the day you want a reproducible screenshot.
10. **`types.ts` is misnamed** — it holds constants, an enum and two functions, i.e. vocabulary, not types. `_blocks.ts` would stop the name lying. (The plan above says `_types.ts`.)

Withdrawn deliberately: the per-frame `Vector3` allocation in `FlyMovement` — runtime-cost arguments aren't used in this repo.
