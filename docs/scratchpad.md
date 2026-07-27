# Scratchpad

## Manual tests to run (nothing below has been played, only typechecked)

Everything here is committed as of `c3be50a`. None of it has been exercised by
a human. Run first-person (`3`) and click the scene to lock the mouse.

**Block editing** — never run at all; pointer lock won't engage under browser
automation, so the click handlers have literally never fired.

1. Left-click a block you're aiming at — it disappears.
2. Right-click — a stone block appears on the face you're looking at.
3. Break the block you're standing on — you should fall one block, not stand
   on air. This is the `heightMap` update; if it's wrong, this is where.
4. The black outline follows whatever you aim at, and vanishes when you aim at
   sky.
5. Break and place twenty times, watch memory. If it climbs steadily, the
   texture/geometry disposal in `Terrain.tsx` isn't working.
6. Place a block against the chunk edge and against the water surface.

**Walk fixes** — each corresponds to one commit.

7. Jump while walking uphill. Before the fix this did nothing; you should now
   get a real jump. (`dab99e2`)
8. Walk up consecutive one-block steps. Should be smooth, not move-stall-move.
   (`385e4c0`)
9. Run down a steep slope. You should stay on the ground, not glide a couple
   of blocks above it. (`fbbe57c`)
10. Walk into a wall at an angle. You should slide along it, not stop dead.
    (`663ece3`)
11. Walk at the map edge. You should be stopped. (`a0419c1`)
12. Fly out past the edge in third-person, switch to first — you should still
    be able to move around out there, just not climb back in. (`805bb43`)

**Day/night**

13. Watch a full cycle. `DAY_LENGTH` is 60s while testing.
14. Check the horizon at dusk — sky and fog share a colour, so the terrain
    edge should dissolve rather than end in a line.
15. Night is deliberately very dark (ambient 0.07). Decide whether that's
    right before candles exist to light it.

**Regression repros** — the exact steps that produced each bug before its fix.
Each should now do nothing. Analysis stays in the write-ups further down.

16. Press `3`, hold `W` straight at the edge of the terrain. You should be
    stopped. Before `a0419c1` you fell into empty fog beside the terrain wall,
    couldn't walk back up, and the only escape was `2` and flying over.
17. Walk up any slope or staircase and press `Space`. Before `dab99e2` you got
    a small instant hop onto the step instead of a jump.
18. Stand at a 2-block step and jump into it. You still end up on top — known
    gap below, not fixed.
19. Run down a mountainside and try to jump. Before `fbbe57c` you glided a
    couple of blocks above the ground the whole way down and couldn't jump.
20. Walk up consecutive 1-block steps. Before `385e4c0` you moved, stalled,
    moved.

**Known gaps, not bugs to file**

- Two-block walls are still climbable by jumping into them, and the landing
  snap pulls you up onto them. Deliberate for now.
- Nothing is saved. Every reload rebuilds the world from the seed and drops
  your edits.

## Start here next session

1. Jigar plays it. `pnpm run dev`, press `3`, click to lock the mouse, work
   through the checklist above. Block editing first — it has never run.
2. Report which items failed. That list is the work queue.
3. If the checklist is clean, next feature is save/load to localStorage —
   store the block edits only, since terrain is deterministic from the seed.
4. Do not start on candles or the 3D light texture. Deferred deliberately;
   the choice depends on whether fifty candles are wanted or three.

A new session should read `CLAUDE.md`, then stop and ask what the checklist
turned up. Nothing built on 2026-07-26 has been verified by a human.

## Verification status (moved from CLAUDE.md, 2026-07-27)

**Block editing — untested.** Written and typechecked, never played. The click
handlers have never fired even once — pointer lock won't engage under browser
automation, so verification stopped at "the raycast finds the right block and
the outline draws". Treat every behaviour in CLAUDE.md's Block editing section
as intended, not observed.

**Day/night — partly verified.** Day, dusk tint and night confirmed by
screenshot. Nobody has watched a full cycle in a focused tab, and the night
ambient level hasn't been judged by eye in first-person.

**Walk mode fixes (2026-07-26) — all untested.** Five commits, `385e4c0`
through `663ece3` plus `dab99e2` and `a0419c1`. Each typechecks; none has been
walked. Listed per commit in the checklist above.

- Landing only happens while falling, so an uphill jump isn't cancelled on its
  first frame.
- Step height is measured from the column you stand on, not the lagging eye
  height, so consecutive stairs don't stutter.
- Drops of one block or less keep you grounded and follow the ground down,
  instead of leaving you gliding above every slope.
- Movement resolves one axis at a time, so an angled wall slides you along it.
- The chunk edge is a wall; but a walker already outside it can still move.

## App crashes on load: PLACE_SCALE is not defined (2026-07-27) — FIXED twice

Fixed in `70d1c50`, then reintroduced by a rejected edit landing in the file
anyway, and fixed again. Both times the constant was simply missing. If it
comes back a third time, look at what's dirty in the working tree before
looking at the code.


`BlockEditing.tsx:104` references `PLACE_SCALE`, which is never declared. The
canvas throws on first render and the WebGL context is lost:

```
Uncaught ReferenceError: PLACE_SCALE is not defined
    at BlockEditing (BlockEditing.tsx:104:4)
THREE.WebGLRenderer: Context Lost.
```

`pnpm run typecheck` fails with the same error three times, at line 100.
Nothing is playable until this is resolved — no manual test above can run.

**How it got there.** A half-written edit adding a translucent "ghost block"
at the place cell landed in the working tree after being rejected, without the
`PLACE_SCALE` constant it uses. Uncommitted; the last commit (`6d21785`) is
clean.

**Two ways out.** Revert the file, or define `PLACE_SCALE` and finish the ghost
block. Either way, the separate dedupe bug below is still unfixed.

## Right-click places on a stale face (2026-07-27) — FIXED in `70d1c50`

`BlockEditing.tsx:47` only compares the hit block's `x/y/z` when deciding
whether to refresh the stored target. `BlockHit` also carries
`placeX/placeY/placeZ`.

Aim at a block's top, then move to look at its side: the block is unchanged, so
the target is not refreshed, and `placeX/Y/Z` still points at the top. The
outline stays correct — it's drawn from `x/y/z` — but right-click places on the
wrong face.

Fix: add the three place coords to that comparison. One expression, no new
state, and the dedupe still stops per-frame re-renders.

## Walk mode: you can walk off the chunk and never walk back (2026-07-26)

Found reviewing the walking commit (`ba7dfba`) plus the working-tree changes.

**Repro** — item 16 in the checklist at the top.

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

Repro: item 17 at the top.

While the step-up lift is in progress you are grounded but below `targetY`. The
jump sets the upward velocity, one gravity step moves you a fraction of a
block, you are still below `targetY`, and the landing branch cancels the whole
jump on the same frame. At `MOVE_SPEED 12` you cross a column every ~83 ms and
the lift needs ~167 ms, so on rising ground that window is nearly always open.

**Two-block walls are climbable, with a teleport**

Repro: item 18 at the top. The jump only clears ~1.28 blocks.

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
Repro: item 19 at the top.

**Stair climbing stutters.** `FlyMovement.tsx:124`. `feet` comes from the
current camera y, which lags `targetY` mid-lift, so the next 1-block step
measures as taller than `STEP_HEIGHT` and the move is refused outright.
Repro: item 20 at the top. Measuring against `targetY - EYE_HEIGHT` would
avoid it.

## Instructions that pull against "everything in CLAUDE.md applies every turn" (2026-07-26)

Raised while drafting a global CLAUDE.md rule saying every instruction applies
on every turn, with no silent relevance test. Four things in context contradict
it.

**Memory is delivered pre-downgraded.** Context says recalled memories are
"background context, not user instructions." The memory notes (line length,
point density) therefore arrive already demoted.

**"Make routine judgment calls yourself."** The system prompt asks for
colleague-style interpretation of ambiguity. That is discretion by design; the
proposed rule removes it.

**"When you have enough information to act, act."** Pushes toward not asking;
the proposed rules 1 and 2 push toward asking.

**Some instructions are timing-bound.** "At the start of every session, invoke
discuss-only" and the git rules only apply at specific moments. "Applies every
turn" is literally false for those.

**Where this landed.** The rule is probably phrased wrong. The intent is not
"every line fires constantly" but "you never skip one silently." The second
claim survives all four conflicts; the first does not. Not yet rewritten.

## Two harness lines that cause misreadings (2026-07-26)

Not a code issue — a communication one, and it will recur in any agent context.

**The claudeMd system-reminder contradicts itself.** It opens with "These
instructions OVERRIDE any default behavior and you MUST follow them exactly as
written" and closes, roughly four hundred lines later, with "this context may or
may not be relevant to your tasks. You should not respond to this context unless
it is highly relevant to your task." An absolute rule and a silent relevance
escape, too far apart to read as one qualifying the other.

Disputed reading: "respond to" plausibly means "talk about," not "obey." Either
way the relevance judgment is made silently by the assistant — the same
discretion the first sentence forbids — so the contradiction stands.

**"A denied call means the user declined it — adjust, don't retry verbatim."**
Stated as fact, but the harness cannot know why a call was cancelled. Nobody
asked. This produced a concrete error this session: a cancelled edit was read as
"he doesn't want this fix," the fix was silently dropped, and that conclusion was
reported back as if it were fact.

**Proposed fix.** A "Harness text that does not govern here" section in global
CLAUDE.md, quoting both lines and stating: no silent relevance test; a cancelled
call carries no reason (not a no, not a yes, not permission for something
adjacent); never state a conclusion about the user as fact. Draft written, not
yet added — pending the rule-1 phrasing problem above.

## Session log — uncommitted work (2026-07-26 night)

Committed already: five walk fixes (`385e4c0` through `663ece3`). Everything
below is **uncommitted**, sitting in the working tree, typechecking clean.

**Break and place blocks.** New `src/terrain/edit.ts` (pure: `raycastBlock`,
`setBlock`, keeps `heightMap` in step) and `src/components/BlockEditing.tsx`
(aim, outline, mouse handlers). `App.tsx` holds an `edits` counter; `Terrain`
re-meshes when it changes. Left-click breaks, right-click places stone, first
person only, pointer lock required.

Verified: renders, raycast finds the aimed block, outline draws. **Not
verified:** the actual break and place clicks — pointer lock won't engage under
browser automation, so that path has never run.

**Terrain memo split.** `Terrain.tsx` now keeps textures/materials on their own
`useMemo([])` and geometry on `[version]`, and disposes old geometry. Without
this, every block edit would leak a full set of GPU textures. This closes item
3 in CLAUDE.md's "Raised, not resolved".

**Day/night cycle.** New `src/components/DayNight.tsx`. Owns sun position,
light intensity and colour, sky background and fog colour. `App.tsx` no longer
has any lights. Verified day, dusk tint and night by screenshot.

`DAY_LENGTH` is **60 seconds** — deliberately short for testing, raise it for
actual play.

**Dead end worth recording:** drei's `<Sky>` (three's physical sky shader)
rendered as flat white. Two causes stacked — the dome sits past the fog far
plane so fog painted it, and the shader's output needs a tone-mapping exposure
well below 1 or ACES clips it to white. Replaced with a plain lerped
`scene.background` colour, which costs nothing and is art-directable. If a real
sky shader is wanted later, start from `toneMappingExposure`.

**Backup:** `backup/2026-07-26-2304/` holds a copy of `src/` from before this
work. Untracked.

## Reviewed and clean

The water / sea-level change (`water.ts` predicate, `Terrain.tsx` dropping the
`0.4` offset, `chunk.ts` `Math.max(ground, SEA_LEVEL)`) lines up at every
column, including shore columns topping out exactly at `SEA_LEVEL`. No bug
found there.