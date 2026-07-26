# Scratchpad

## Walk mode: you can walk off the chunk and never walk back (2026-07-26)

Found reviewing the walking commit (`ba7dfba`) plus the working-tree changes.

**Repro**

1. Press `3` (first-person), click the scene to lock the mouse.
2. Hold `W` straight at the edge of the terrain — nothing stops you.
3. You fall and land in empty fog beside the terrain wall.
4. Hold `W` back toward the terrain — you don't move.
5. Press `Space` — the jump is far too short to reach the top.
6. Only escape: press `2` (third-person) and fly back over.

**Cause**

Every vertical decision routes through `surfaceHeight` in `src/terrain/chunk.ts`,
which is chunk-bound: inside it reads `heightMap`, outside it early-returns `0`.

`canStepTo` in `src/components/FlyMovement.tsx` is
`surfaceHeight(dest) - feet <= STEP_HEIGHT`. That only rejects *rises*. A drop
gives a negative number, so the off-map `0` reads as ordinary walkable floor
ten blocks down, and stepping out is never refused.

Coming back, the same guard sees a 10-block rise and refuses it. The jump apex
is ~1.28 blocks, nowhere near enough.

The 10-block drop is new: `Math.max(ground, SEA_LEVEL)` raised the in-chunk
minimum to `SEA_LEVEL` while the off-map branch still answers `0`. Same
function, two branches that disagree — that's what turns the boundary into a
cliff instead of a seam.

Before this commit first-person was free-fly, so walking off the edge just left
you airborne and you flew back. Walk mode removed the way back up.

**Related, already open in CLAUDE.md**

"Off-map sentinel: `surfaceHeight` returns `0`, indistinguishable from real
ground at y=0 — keep it or return `null`." This is the first thing that makes
it bite.

## Landing check never asks which way you're moving (2026-07-26)

`src/components/FlyMovement.tsx:165` — `if (camera.position.y <= targetY)`
snaps you to the ground and zeroes `velocityY` whenever you sit below the
surface, whether you are rising or falling. Two bugs fall out of that.

**Jump does nothing when walking uphill**

Repro: first-person, walk up any slope or staircase and press `Space`. You get
a small instant hop onto the step instead of a jump.

While the step-up lift is in progress you are grounded but below `targetY`. The
jump sets the upward velocity, one gravity step moves you a fraction of a
block, you are still below `targetY`, and the landing branch cancels the whole
jump on the same frame. At `MOVE_SPEED 12` you cross a column every ~83 ms and
the lift needs ~167 ms, so on rising ground that window is nearly always open.

**Two-block walls are climbable, with a teleport**

Repro: first-person, stand at a 2-block step and jump into it. You end up on
top, despite the jump only clearing ~1.28 blocks.

At apex your feet clear `STEP_HEIGHT` relative to that column, so `canStepTo`
lets you enter it. The landing check then sees a surface above you and snaps
you onto it.

A `velocityY.current <= 0` guard fixes the first but **not** the second — on
the way down you are still below `targetY` and still get pulled up.

## Minor walk-mode issues (2026-07-26)

**Downhill leaves you airborne.** `FlyMovement.tsx:150`. Any drop past
`GROUND_EPSILON` un-grounds you with zero velocity. Free fall needs ~0.48 s to
match the 12 u/s you already move horizontally, so on a steep slope you glide a
couple of blocks above the ground the whole way down and cannot jump.
Repro: run down a mountainside and try to jump.

**Stair climbing stutters.** `FlyMovement.tsx:124`. `feet` comes from the
current camera y, which lags `targetY` mid-lift, so the next 1-block step
measures as taller than `STEP_HEIGHT` and the move is refused outright.
Repro: walk up consecutive 1-block steps — you move, stall, move. Measuring
against `targetY - EYE_HEIGHT` would avoid it.

## Reviewed and clean

The water / sea-level change (`water.ts` predicate, `Terrain.tsx` dropping the
`0.4` offset, `chunk.ts` `Math.max(ground, SEA_LEVEL)`) lines up at every
column, including shore columns topping out exactly at `SEA_LEVEL`. No bug
found there.