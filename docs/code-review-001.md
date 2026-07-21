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

**Decision: pending**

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

**Decision: pending**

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

**Decision: pending**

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

**Decision: pending**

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

**Decision: pending**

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

**Decision: pending**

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

**Decision: pending**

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

**Decision: pending**

---

## Recap

All 8 items above are open — no fixes have been applied yet. Use this file as
the reference point once the websearch/research pass is done, and fill in
each "Decision: pending" line with the chosen option.
