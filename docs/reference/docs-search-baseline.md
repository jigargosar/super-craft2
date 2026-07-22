# docs-mcp-server search baseline — before embedding-model change

Config at time of capture: `config.yaml` → `app.embeddingModel: text-embedding-3-small`
(No findable `OPENAI_API_KEY` anywhere — shell env, Claude settings, project `.env`. How this is
currently authenticating/embedding is unresolved.)

Date: 2026-07-22

## Method
Deliberately paraphrased queries with little/no shared vocabulary with the expected doc answer,
to test semantic (not keyword/FTS) matching. Each query used the tool's default `limit` of 5
results. Judged "hit" if the expected doc section appeared anywhere in those 5 results; "miss"
if it appeared nowhere in that set of 5 (not just absent from position 1 or 2).

## Results

| # | Library | Query | Expected target | Result | Verdict |
|---|---|---|---|---|---|
| 1 | r3f | "avoid re-rendering React components when only camera zoom or position changes every frame" | `hooks.mdx` Selector section | Hit (top-1), but shared vocab ("re-render", "camera") with answer — inconclusive | Weak hit |
| 2 | r3f | "make a 3D app less power hungry and quieter when nothing is moving on screen" | `scaling-performance.mdx` On-demand rendering | Hit (top-1), zero shared vocab — strong evidence of real semantic matching | **Strong hit** |
| 3 | r3f | "app freezes tab when constructing hundreds of text shapes simultaneously" | `scaling-performance.mdx` Enable concurrency / TextGeometry jank example | Hit (top-1) | **Strong hit** |
| 4 | drei | "glowing rim of light around edge of a 3D object silhouette" | UNCONFIRMED — grepped drei docs for "rim light"/"fresnel", only hit was a passing mention inside `mesh-refraction-material.mdx`; no dedicated rim-light component found | got Wireframe, AccumulativeShadows, Sparkles, MeshReflectorMaterial, Detailed | **Not a confirmed miss** — my assumed target may not exist |
| 5 | three | "picking which pixels belong to which object when the mouse hovers the scene" | CONFIRMED exists: `docs/pages/Raycaster.html(.md)` (grepped and found directly) | got OrbitControls docs, unrelated global.html reference entries — Raycaster.html did not appear | **Confirmed miss** |
| 6 | drei | "character model swapping between different poses stored in one file" | CONFIRMED exists: `docs/abstractions/use-animations.mdx` (grepped and found directly) | got Html, AsciiRenderer, Environment, Text, SpotLightShadow — use-animations.mdx did not appear | **Confirmed miss** |
| 7 | r3f | "passing information down to deeply nested children without prop drilling" | UNCONFIRMED — grepped r3f docs for "createContext"/"useContext"/"context provider", zero hits anywhere in the corpus | got PerformanceMonitor, objects.mdx piercing, v9-migration, how-it-works, basic-animations | **Not a confirmed miss** — my assumed target may not exist |

## Round 2 — confirmed-target queries (methodologically cleaner)
Unlike round 1, every expected target here was verified to exist in the vendored corpus via
direct grep BEFORE writing the query, so there is no ambiguity about whether a miss is real.

| # | Library | Confirmed target (verified via grep first) | Query | Result | Verdict |
|---|---|---|---|---|---|
| 1 | three | `manual/en/responsive.html` (resize via clientWidth/clientHeight technique) | "keep the picture sharp instead of blurry when the browser window size changes" | Got llms-full.txt, FSR1Node.html, CameraHelper.html.md, BufferAttribute.html, Float16BufferAttribute.html.md — target absent | **Miss** |
| 2 | drei | `abstractions/use-animations.mdx` | "make a loaded character switch from standing still to walking motion" | Got clone.mdx, introduction.mdx, motion-path-controls.mdx, text.mdx, mesh-transmission-material.mdx — target absent | **Miss** |
| 3 | three | `docs/pages/Raycaster.html` | "detect which shape the cursor is hovering over in a 3D scene" | Got DragControls.html.md, LoftGeometry.html.md, Object3D.html (x2), FSR1Node.html.md — target absent | **Miss** |
| 4 | r3f | `advanced/pitfalls.mdx` ("Don't mount indiscriminately") | "toggling scene stages by hiding them rather than adding and removing them" | Got loading-models.mdx (x2), how-it-works.mdx, scaling-performance.mdx, your-first-scene.mdx — target absent | **Miss** |
| 5 | drei | `staging/sparkles.mdx` | "twinkling dust particles floating in the air of a scene" | **sparkles.mdx — Result 1** | **Hit** |

**Round 2 result: 1 hit / 4 misses (20%)** — a meaningfully worse hit rate than round 1's informal
3/7, and none of round 2's misses have the "unconfirmed target" caveat that weakened round 1.
This is the more trustworthy dataset of the two.

## Round 3 — generic, meaningful developer questions (no pre-picked target, no grep)
Per instruction: dropped grep-first target verification, and dropped project-specific framing.
Wrote 5 plain, generic questions a developer might naturally ask about r3f/drei/three, then judged
all 5 returned results per query purely on their own relevance/merit — no assumption about which
single file "should" appear.

| # | Library | Query | Verdict | Notes |
|---|---|---|---|---|
| 1 | r3f | "How do I load and display a 3D model file in my scene?" | **Clean hit, rank 1** | `loading-models.mdx` — exact-match tutorial |
| 2 | drei | "What's the easiest way to add orbit camera controls to my scene?" | **Partial/reasonable hit** | No single dedicated OrbitControls page surfaced, but `camera-controls.mdx` + `controls/introduction.mdx` (which explicitly names OrbitControls) together answer it adequately |
| 3 | three | "How do I create a basic material with a color and texture?" | **Genuine miss** | Got LOD, TSL internals x2, MeshNormalMaterial x2 — none actually answer this basic, common question |
| 4 | drei | "How can I show a loading progress bar while my model loads?" | **Clean hit, rank 1** | `loaders/loader.mdx` — exact match (the `<Loader>` component) |
| 5 | three | "How do I add fog to make distant objects fade out?" | **Genuine miss** | Got a ForestGenerator reference (fog mentioned only in passing prose), LightShadow x2, LoftGeometry, MeshMatcapMaterial (`.fog` boolean prop only) — no result explains adding `THREE.Fog` to a scene |

**Round 3 result: 2 clean hits, 1 partial, 2 genuine misses out of 5.** Notable: both misses were on
basic/foundational, extremely common questions (basic material with texture, scene fog) — not
obscure ones — which is a more concerning signal than missing something niche.

## Summary
- 3 clean hits (queries 1–3, all performance/rendering topic).
- Of the 4 apparent misses, only 2 are **confirmed** genuine misses after grepping the actual vendored
  docs for the expected answer (query 5 → `Raycaster.html` exists but wasn't surfaced; query 6 →
  `use-animations.mdx` exists but wasn't surfaced). The other 2 (queries 4, 7) had an assumed
  target that a corpus grep did NOT confirm exists — so those can't honestly be called search
  failures; there may be nothing correct to have surfaced.
- Verdict column in rows 4–7 was originally written as flat fact ("Miss") without flagging that the
  "expected target" was my own unverified guess, not something checked against the corpus first —
  corrected here after being called out for stating speculation as fact.
- Re-run this same query set after switching to the local LM Studio / nomic-embed-text-v1.5
  config, and compare against this corrected table.
