# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Minecraft-inspired browser game, built with React Three Fiber (three.js).
Long-term vision: full survival loop (mining, crafting, hunger, day/night,
enemies), single-player, infinite procedural world. Currently mid-build,
phased.

**Current state: Phase 1 complete.** Procedurally generated voxel terrain
renders with textures, lighting/shadows, trees, water, and three switchable
camera modes. No player entity, movement, or block-breaking yet — that's
Phase 2, not started.

For the full chronological history (what was built, why, and every bug hit
and fixed), see @BUILD_LOG.md — update it when picking work back up.

## Commands

- `pnpm dev` — start dev server
- `pnpm typecheck` — type-check without emitting (run after any change)
- `pnpm build` / `pnpm preview` — production build / preview it

## Architecture decisions (not obvious from reading the code alone)

- **Fixed-size chunk, not infinite.** 64×64 blocks wide, 32 tall
  (`src/terrain/types.ts`). Infinite generation was explicitly rejected for
  this phase. Terrain generation is a single biome (one set of rules
  everywhere) — no biome-switching logic exists yet.
- **Voxel meshing is handwritten**, not from a library — no
  actively-maintained voxel-chunk-meshing library exists in the current
  R3F/three.js ecosystem. `src/terrain/mesh.ts` implements greedy meshing
  (merges adjacent same-material block faces into larger quads), informed by
  the classic public-domain algorithm from the old `voxel-mesh` package
  (mikolalysenko), not copied from it.
- **Water is a flat plane, not voxel blocks.** `src/terrain/water.ts` renders
  a translucent surface at sea level over underwater columns, rather than
  meshing full water voxels — simpler, sufficient for shallow lakes.
- **Textures are procedurally generated on canvas** (`src/textures/`), not
  loaded from image assets — small speckled pixel textures with
  nearest-neighbor filtering for a blocky look.
- **Camera rigs must stay mounted; toggle `makeDefault`, don't conditionally
  render.** `src/components/Cameras.tsx` keeps both the orbit camera and the
  fly camera (first/third-person) mounted at all times and only switches
  which one is `makeDefault`. Conditionally rendering a different camera
  component per mode was tried first and is wrong — it resets camera
  position on every switch. This is also the R3F/drei-recommended pattern
  for dynamic camera switching.
- Keyboard-driven movement listeners (`src/components/FlyMovement.tsx`) must
  go in a `useEffect` with cleanup, not directly in the hook/component body —
  a prior version leaked `window` listeners on every remount.

## Repo state

Local git only, no GitHub remote set up yet.
