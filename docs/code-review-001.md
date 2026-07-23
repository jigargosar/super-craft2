# Code Review 001

Review of the current state of `src/` (no active diff at review time — repo was
clean, so the whole codebase was treated as the review scope). 8 finder agents
looked for correctness bugs, cleanup opportunities, and CLAUDE.md violations;
candidates were deduped and verified by reading the source directly (and, in
one case, the library code in `node_modules`).

Each item below: what the issue is, why it matters, and options — decision on
each is **pending** further research (websearch) before acting.

---

## 1. Pointer lock stuck on camera-mode switch

**File:** `src/components/Cameras.tsx:26`

Switching from first/third-person (mouse-look engaged) to Orbit mode unmounts
`PointerLockControls`, but its cleanup never releases the actual browser
pointer lock — confirmed by reading the library's `disconnect()`
implementation, which only removes event listeners, not `unlock()`. The
cursor stays invisible/captured until the user presses Escape. Same feature
area as the "camera-switching bugs" fix already in the commit log.

Options:
1. Fix now — call `document.exitPointerLock()` (or the controls' `unlock()`)
   when switching away from a flying mode.
2. Skip — leave as-is for now, note as known Phase-1 debt.
3. Investigate further — confirm this actually reproduces in a real browser
   before spending time on it.

**Decision: resolved (option 1).** Two fixes applied in `Cameras.tsx`:
1. An effect calls `document.exitPointerLock()` when `flying` becomes
   `false`, releasing an already-engaged lock on switching to Orbit mode.
2. `<PointerLockControls selector="canvas" />` — without this, the click
   listener defaulted to `document`-wide, so clicking a mode-switch button
   (outside the canvas) while flying would itself trigger a stray
   `requestPointerLock()` call, racing against the exit above. Confirmed by
   reading drei/three-stdlib source and reproducing in a live browser
   session (`SecurityError: Pointer lock cannot be acquired immediately
   after the user has exited the lock`).

Separately confirmed via MDN and live testing: the browser also enforces a
cooldown after the user presses **Escape** to release the lock — an
immediate re-lock click right after Escape can still fail with the same
`SecurityError`. This is expected browser security behavior, not a bug in
this codebase, and is not something to code around.

---

## 2. Texture stretches/rotates on some walls

**File:** `src/terrain/mesh.ts:151`

The greedy mesher maps texture U/V extents backwards for x-facing walls
(east/west) relative to z-facing walls (north/south). Grass-side walls facing
east/west will show their green "top" stripe running sideways instead of at
the top, and merged multi-block walls will show stretched/squashed tiling
compared to walls facing the other direction.

Options:
1. Fix now — swap the `uvW`/`uvH` assignment for axis 0 to match axis 2.
2. Skip — cosmetic only, revisit during a later visual-polish pass.
3. Investigate further — screenshot both wall orientations to confirm the
   visual defect before touching the mesher.

**Decision: investigate first (option 3) — not yet done.** Reading the
mesher more closely (2026-07-23): the doc's proposed "swap `uvW`/`uvH` for
axis 0" is *not* the actual fix. The `axis === 0` ternary at `mesh.ts:151`
only changes the repeat *counts*. The real defect is orientation: for
x-facing walls, `du` runs along world-y and `dv` along world-z, so the UV
v-axis (`p0→p3`) runs horizontally (z) instead of vertically (y) — rotating
the grass stripe 90°. A correct fix transposes the per-vertex UV assignment
for axis 0, and must be screenshot-verified before/after. Deferred to its own
visual-polish task, not part of the "safe batch."

---

## 3. Movement freezes when looking straight up/down

**File:** `src/components/FlyMovement.tsx:39`

In first/third-person mode, looking nearly straight up or down makes
`camera.getWorldDirection()` return a near-vertical vector; zeroing `.y`
collapses it to near-zero, and `THREE.Vector3.normalize()` leaves a
zero-length vector unchanged. WASD does nothing until the view tilts back
toward the horizon.

Options:
1. Fix now — guard the zero-length case (e.g. skip normalize, or clamp pitch
   before the check).
2. Skip — minor edge case, rarely hit during normal play.
3. Investigate further — verify how often players actually pitch that far
   before prioritizing.

**Decision: fix now (option 1) — not yet applied.** After `direction.y = 0`
in `FlyMovement.tsx`, guard the zero-length case (skip the frame or fall back
to a stored heading) so WASD keeps working when looking straight up/down.
Part of the safe batch.

---

## 4. Movement keeps drifting after alt-tab

**File:** `src/components/FlyMovement.tsx:16`

Keys are only cleared on `keyup`. If the user holds a movement key and then
alt-tabs away (or a native dialog steals focus), `keyup` never fires while
unfocused — the camera keeps moving on its own once focus returns.

Options:
1. Fix now — add a `window` `blur` listener that clears all held keys.
2. Skip — minor annoyance, self-corrects on next keypress.
3. Investigate further — none needed; mechanism is clear and cheap to fix.

**Decision: fix now (option 1) — not yet applied.** Add a `window` `blur`
listener (registered in the same `useEffect`) that clears `keys.current` so
held keys don't keep the camera drifting after alt-tab / focus loss. Part of
the safe batch.

---

## 5. Startup canvas-resize fix is a timing guess

**File:** `src/App.tsx:19`

A fixed 50ms `setTimeout` nudges a `resize` event to work around R3F's canvas
not sizing itself on first paint. `Terrain`'s `useMemo` runs chunk
generation, meshing, and 6 canvas textures synchronously on the main thread
during first render — work that could push first paint past 50ms on a slow
device, silently reintroducing the original blank-canvas bug (BUILD_LOG issue
1) with no error shown.

Options:
1. Fix now — replace the timer with a `ResizeObserver`-driven signal, or move
   terrain generation off the critical render path (e.g. `useEffect` +
   state, or a worker).
2. Skip — works today, revisit only if the blank-canvas bug resurfaces.
3. Investigate further — test on a throttled/slow device to see if it
   actually races before investing in a fix.

**Decision: skip for now (option 2).** Works today. The proper fix
(ResizeObserver-driven signal, or moving terrain generation off the critical
render path) is a real chunk of work, not a quick edit — split into its own
task rather than rushing it into the safe batch. Revisit if the blank-canvas
bug resurfaces.

---

## 6. Water/land disagree at exactly sea level

**Files:** `src/terrain/generate.ts:44`, `src/terrain/water.ts:15`

`generate.ts` uses `height > SEA_LEVEL ? Grass : Dirt` (height == SEA_LEVEL
gets Dirt), while `water.ts` uses `heightMap[i] < SEA_LEVEL` (height ==
SEA_LEVEL is NOT underwater). A column whose height lands exactly at sea
level renders as dry dirt with no water on top — a one-block inconsistency
at lake edges.

Options:
1. Fix now — align both to the same boundary convention (e.g. both use `<=`
   or both use `<`).
2. Skip — minor, rare, cosmetic-only edge case.
3. Investigate further — check how often this height value actually occurs
   given current noise parameters.

**Decision: fix now (option 1) — not yet applied.** Align `water.ts:15` to
`heightMap[i] <= SEA_LEVEL` so a column landing exactly at sea level gets
water on top of its dirt (matches the "dirt below the waterline" look and the
`> SEA_LEVEL` grass boundary in `generate.ts`). Part of the safe batch.

---

## 7. Block-texture keys are hand-wired and could silently break

**File:** `src/textures/textures.ts:90` (vs. `src/terrain/mesh.ts` `materialKey()`)

`createMaterials` hardcodes strings like `'2:all'`, `'3:all'` that must
exactly match labels generated independently by `materialKey()` in
`mesh.ts`. Nothing enforces they stay in sync. `Terrain.tsx` silently drops
any face whose key doesn't match (`if (!material) continue`) — so a future
new `BlockType` added without a matching entry here would render invisible
with no error.

Options:
1. Fix now — have `createMaterials` build its keys via `materialKey()`
   directly, importing the `BlockType` enum instead of hand-typing strings.
2. Skip — no bug today, only a latent risk for future block types.
3. Investigate further — none needed; the fix is small and removes the
   fragility outright.

**Decision: fix now (option 1) — not yet applied.** Build the material-map
keys in `createMaterials` via `materialKey(BlockType.Dirt, ...)` etc.,
importing `BlockType` and `materialKey`, instead of hand-typed `'2:all'`
strings — so a new `BlockType` can't silently render invisible. Part of the
safe batch.

---

## 8. Missing canvas context would crash texture generation

**File:** `src/textures/textures.ts:12`

`canvas.getContext('2d')!` assumes success via a non-null assertion. In a
constrained or unusual environment where this returns `null`, the next line
throws an uncaught TypeError, crashing all texture (and thus terrain)
creation with a confusing stack trace.

Options:
1. Fix now — add an explicit null check with a clear thrown error message.
2. Skip — practically unreachable in normal browser targets for this
   project.
3. Investigate further — none needed; low cost either way.

**Decision: fix now (option 1) — not yet applied.** Replace both
`getContext('2d')!` non-null assertions (`makeTexture`, `grassSideTexture`)
with an explicit null check that throws a clear error. Part of the safe
batch.

---

## 9. Unverified claim: no drei equivalent for geometry-from-arrays

**File:** `src/components/Terrain.tsx` (raw `THREE.BufferGeometry` construction from voxel-mesh arrays)

CLAUDE.md's "Terrain architecture" section asserts there's no `drei` helper for
building a `BufferGeometry` from custom voxel-mesh output. This was never
checked against the vendored `drei`/`three-stdlib` source or the `docs` MCP
server — it's an assumption carried over from an earlier research pass, not a
verified fact.

Options:
1. Fix now — search vendored `drei`/`three-stdlib` source (or query the
   `docs` MCP server) for any geometry-from-arrays helper; update CLAUDE.md
   to state the verified answer either way.
2. Skip — leave the current wording as a reasonable assumption, low risk if
   wrong.
3. Investigate further — none needed beyond option 1; it's a direct lookup.

**Decision: resolved (option 1).** Searched vendored `drei` 10.7.7 source
directly: no component/helper builds a `BufferGeometry` from custom
position/normal/uv/index arrays (`ComputedAttribute` derives attributes from
an existing geometry; `shapes.tsx` only wraps three.js's built-in primitive
geometries). Also checked drei's internal three-stdlib imports — individual
components import specific three-stdlib utilities (e.g. `Text3D.tsx` imports
`mergeVertices`), but none apply to building geometry from raw arrays either.
Original CLAUDE.md wording confirmed correct.

---

## 10. Candidate: `KeyboardControls` for `FlyMovement.tsx`

**File:** `src/components/FlyMovement.tsx:16` (raw `window.addEventListener('keydown'/'keyup')` + ref for key state)

Confirmed present in vendored `drei` 10.7.7 source
(`src/web/KeyboardControls.tsx`): a `KeyboardControls` component +
`useKeyboardControls` hook for structured keyboard input in R3F apps. Not yet
confirmed whether it actually fits this project's WASD + Space/Shift
fly-movement pattern, or whether refactoring is worth it.

Options:
1. Fix now — read the `KeyboardControls`/`useKeyboardControls` API in the
   vendored source (or via the `docs` MCP server) and refactor
   `FlyMovement.tsx` if it fits.
2. Skip — current raw listener approach works, no bug driving this.
3. Investigate further — read the API first without committing to a refactor
   decision yet.

**Decision: skip for now (option 2).** No bug drives this — the raw
listeners work. CLAUDE.md's "prefer library utilities" leans toward it, but a
listener-to-`KeyboardControls` refactor is a deliberate change worth doing on
its own, not squeezed into a bug-fix batch. Revisit intentionally.

---

## Recap

Decisions recorded 2026-07-23 (no code applied yet — decisions only):

- **Safe batch, fix now (option 1), not yet applied:** #3 (look up/down
  freeze), #4 (alt-tab drift), #6 (sea-level `<=`), #7 (materialKey keys),
  #8 (canvas null check).
- **Deferred to own tasks:** #2 (UV rotation — needs the transpose fix +
  screenshot, not the doc's original swap), #5 (resize hack — larger fix),
  #10 (`KeyboardControls` refactor — deliberate, no bug driving it).
- **Already resolved earlier:** #1 (pointer lock), #9 (drei geometry-from-
  arrays claim).

Next step when ready to code: apply the 5-item safe batch, run `typecheck`,
then flip each "not yet applied" line to applied.
