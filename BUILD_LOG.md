# Build Log

Chronological record of Phase 1 (voxel world generation): requirement, how it
was solved, and issues hit along the way.

## Phase 1 — Voxel world generation

**Requirement:** Get a Minecraft-style world visually working — procedurally
generated terrain, lighting, shadows. No player movement or block-breaking
yet (that's Phase 2). Fixed-size chunk, not infinite. Single biome (hills +
flatland), textured grass/dirt/stone blocks, trees, water, three camera modes
(orbit/top-down, first-person, third-person).

**Stack decisions:**
- Vite + React + TypeScript + Tailwind v4 + pnpm (project's preferred stack)
- React Three Fiber (`@react-three/fiber`, `@react-three/drei`) for 3D
- `simplex-noise` for terrain height noise (checked current libraries first —
  actively maintained, no reason to hand-roll)
- `@react-three/drei` for camera controls (OrbitControls, PointerLockControls)
- Voxel chunk meshing: handwritten, since no actively-maintained library
  exists for this in the current R3F/three.js ecosystem. Informed by the
  classic public-domain greedy-meshing algorithm used in the old
  `voxel-mesh` package (mikolalysenko), adapted to this project's chunk
  layout.

**How it was solved:**
- `src/terrain/generate.ts` — height map from layered simplex noise (rolling
  hills), plus a second noise layer for rare, steeper mountain zones. Trees
  placed on a coarse grid with randomized offset, skipped on steep slopes
  and underwater columns.
- `src/terrain/mesh.ts` — greedy voxel mesher: merges adjacent same-material
  block faces into larger quads instead of one quad per block face, per the
  classic sweep-and-merge algorithm.
- `src/terrain/water.ts` — water rendered as a flat translucent surface at
  sea level (2D greedy rectangle merge over underwater columns), not as full
  voxel blocks — simpler, reasonable for shallow lakes/pools.
- `src/textures/textures.ts` — procedural canvas-based pixel textures (no
  external image assets) for grass/dirt/stone/wood/leaves, nearest-neighbor
  filtered for a blocky look. Grass uses distinct top/side/bottom textures.
- `src/components/Cameras.tsx` + `FlyMovement.tsx` — three camera modes.
  Orbit/top-down uses drei's OrbitControls. First-person and third-person
  share a free-fly WASD + mouse-look controller (no player entity exists yet
  — that's Phase 2, so "third-person" is currently a placeholder variant of
  the same fly camera, not a true character-follow camera).

**Issues hit and fixed:**
1. **Canvas never sized on initial mount.** The R3F canvas's internal
   ResizeObserver-based sizing didn't apply on first paint in orbit mode
   (default mode) — canvas stayed at the browser's default 300x150, so
   nothing rendered. Switching camera mode (triggering a re-render) fixed it
   ad hoc, which pointed to a mount-timing race rather than a layout bug —
   confirmed the container/wrapper divs were already sized correctly via
   `getComputedStyle`. Fixed with a one-time `window.dispatchEvent(new
   Event('resize'))` nudge shortly after mount in `App.tsx`.
2. **Terrain looked almost entirely brown/dirt instead of green/grass.**
   Noise parameters put most terrain height at or below sea level, so nearly
   every column read as "underwater" and used the dirt texture. Fixed by
   raising the base hill height well above sea level, so most terrain is
   grass with only low points forming small lakes.
3. **Water was invisible.** The water mesh's manually-built quads had
   backward triangle winding (normal pointing down instead of up), so
   default front-face culling hid it from above. Fixed by setting the water
   material to `THREE.DoubleSide`.
4. **First/third-person camera started outside the chunk**, looking at the
   raw exposed edge wall of the fixed-size chunk from outside its bounds.
   Fixed by repositioning the default camera inside the chunk, above the
   terrain.
5. **Camera position reset on every mode switch**, and keyboard listeners
   leaked. `Cameras.tsx` conditionally rendered a different camera component
   per mode, so switching modes fully unmounted/remounted the camera —
   losing wherever you'd moved the view, every time. Checked R3F/drei docs
   and community guidance on dynamic camera switching: the recommended
   pattern is to keep all camera rigs mounted and toggle `makeDefault`
   declaratively, not conditionally mount/unmount them. Rewrote `Cameras.tsx`
   this way, which also surfaced a second bug: `FlyMovement.tsx` was adding
   `window.addEventListener('keydown'/'keyup', ...)` directly in the hook
   body (not inside a `useEffect`), with no cleanup — every remount added a
   fresh pair of listeners that were never removed, leaking on every switch
   to first/third-person. Fixed by moving the listeners into a `useEffect`
   with proper `removeEventListener` cleanup, and gating movement behind an
   `active` flag so the always-mounted fly camera only moves when it's the
   active mode.

**Known limitations / judgment calls to revisit:**
- Third-person camera is not a true character-follow camera (no player
  entity exists yet in Phase 1).
- Chunk size, mountain/river treatment, tree density, and noise tuning are
  first-pass judgment calls — expected to be adjusted after visual review.
