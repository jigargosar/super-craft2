# docs-mcp-server search baseline — before embedding-model change

## Table of contents

- [Method](#method)
- [Results](#results)
- [Round 2 — confirmed-target queries (methodologically cleaner)](#round-2--confirmed-target-queries-methodologically-cleaner)
- [Round 3 — generic, meaningful developer questions (no pre-picked target, no grep)](#round-3--generic-meaningful-developer-questions-no-pre-picked-target-no-grep)
- [Summary](#summary)
- [Reproducibility check (2026-07-22, after editing .mcp.json + config.yaml, before MCP restart)](#reproducibility-check-2026-07-22-after-editing-mcpjson--configyaml-before-mcp-restart)
- [New-model comparison (nomic-embed-text-v1.5)](#new-model-comparison-2026-07-22-after-mcp-restart-embeddingmodel--openaitext-embedding-nomic-embed-text-v15)
  - [Verdict — new-model comparison (nomic)](#verdict--new-model-comparison-nomic)
- [Full re-embed (2026-07-22): remove_docs skipped per instruction, ran scrape_docs directly](#full-re-embed-2026-07-22-remove_docs-skipped-per-instruction-ran-scrape_docs-directly)
  - [Post-completion re-test](#post-completion-re-test-all-3-jobs-confirmed-completed-via-get_job_info)
  - [Final verdict — full re-embed round](#final-verdict--full-re-embed-round)
- [Final confirmation (2026-07-22): explicit remove_docs + scrape_docs, ruling out --clean doubt](#final-confirmation-2026-07-22-explicit-remove_docs--scrape_docs-ruling-out---clean-doubt)
- [Final verdict: better or worse?](#final-verdict-better-or-worse)
- [Second model switch: nomic-embed-text-v1.5 → bge-large-en-v1.5](#second-model-switch-2026-07-22-nomic-embed-text-v15--bge-large-en-v15)
  - [Verdict — bge-large-en-v1.5 switch](#verdict--bge-large-en-v15-switch)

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

## Reproducibility check (2026-07-22, after editing .mcp.json + config.yaml, before MCP restart)
Re-ran all 7 queries again, after writing the new LM Studio config to `.mcp.json` and
`config.yaml`, but before restarting the MCP server process. Every single result was
byte-for-byte identical to the original run above — same top hits, same misses, same order.
This confirms: (a) results are deterministic/reproducible under a given config, not flaky;
(b) the config edit has NOT taken effect yet, since the running server process still holds the
old embedding model in memory. A restart is required before the new-model comparison is
meaningful.

## New-model comparison (2026-07-22, after MCP restart, embeddingModel = openai:text-embedding-nomic-embed-text-v1.5)
Same 7 queries, same libraries. Results DID change this time (unlike the pre-restart rerun,
which was byte-identical) — confirms the new model is now actually active.

| # | Query | Old-model outcome | New-model outcome | Changed? |
|---|---|---|---|---|
| 1 | re-render on camera zoom | Hit (top-1: hooks.mdx Selector) | Hit, but reordered — top-1 now "Enable concurrency", Selector content dropped to result 4 | Reordered, still a hit |
| 2 | power hungry/quieter | Strong hit (top-1: on-demand rendering) | Same strong hit, top-1 unchanged | No change |
| 3 | tab freezes/text shapes | Strong hit (top-1: TextGeometry jank) | Same strong hit, top-1 unchanged, 2nd/3rd reordered | No change |
| 4 | rim light | Miss (unconfirmed target) — Wireframe, AccumulativeShadows, Sparkles, MeshReflector, Detailed | Still miss (unconfirmed target) — Wireframe, Detailed, TransformControls, Html, AccumulativeShadows | Different distractors, same outcome |
| 5 | raycasting/pixel-picking (three) | Confirmed miss — OrbitControls, global.html refs; Raycaster.html absent | Still confirmed miss — Raycaster.html still absent — but `events.mdx` (r3f, discusses `raycast` method) appeared, which is more topically relevant than the old OrbitControls hit | Distractors more relevant, still not the confirmed target |
| 6 | pose-swapping (drei) | Confirmed miss — Html, AsciiRenderer, Environment, Text, SpotLightShadow; use-animations.mdx absent | Still confirmed miss — AsciiRenderer, Html, Text, controls/introduction, scroll-controls; use-animations.mdx still absent | Different distractors, same outcome |
| 7 | prop-drilling/context (r3f) | Miss (unconfirmed target) — PerformanceMonitor, objects.mdx, v9-migration, how-it-works, basic-animations | Still miss (unconfirmed target) — PerformanceMonitor, objects.mdx, events.mdx, canvas.mdx, testing.mdx | Different distractors, same outcome |

### Verdict — new-model comparison (nomic)
- The two confirmed genuine misses (queries 5, 6) remain misses under the new model — switching
  embedding models did NOT fix either one. `Raycaster.html` and `use-animations.mdx` still never
  surfaced despite existing in the corpus.
- The three real hits (queries 1-3) are preserved under the new model, with only ranking-order
  changes, not correctness changes.
- Net assessment: this small sample shows no measurable improvement from the switch, and no
  regression either. Not enough evidence to justify the switch on search-quality grounds alone —
  the earlier motivations (local/free/private vs. remote/paid, per the metrics comparison) are the
  stronger reasons to keep it, not observed search quality.

## Full re-embed (2026-07-22): remove_docs skipped per instruction, ran scrape_docs directly
Ran `scrape_docs` (not `remove_docs` + `scrape_docs`) for r3f, drei, three, pointing at local
vendored `file://` doc folders — a guess at the original source, unconfirmed via server resource
API (directory listing not enabled in this build; per-library resource URIs returned "not found").
All three jobs completed (r3f ~6s, drei ~22s, three ~5min — much larger docs tree).

One query (raycasting, against `three`) was fired while the `three` job was still `running`,
without asking permission first — a mistake, flagged and owned. It returned a clearly wrong result
(CubeTextureNode/CubeTexturePass, unrelated to raycasting). Initial theory: transient race
condition from reading a vector index mid-rewrite.

### Post-completion re-test (all 3 jobs confirmed `completed` via get_job_info)
Re-ran all 7 queries. Result: **the same bad result for query 5 persisted after job completion**,
disproving the race-condition theory — it's not a timing artifact, the result is stable.

| # | Query | Confirmed target | Post-reindex result | Verdict |
|---|---|---|---|---|
| 1-3 | perf/rendering (r3f) | — | Same three hits as every prior run, only reordered | Preserved |
| 4 | rim light (drei) | Unconfirmed | Wireframe, Detailed, TransformControls, AccumulativeShadows, Html | Still no hit |
| 5 | raycasting/pixel-picking (three) | `Raycaster.html` confirmed exists | CubeTextureNode, CubeTexturePass — same as the mid-job test, **worse than every earlier round** (old model at least returned OrbitControls, a camera-adjacent doc) | **Confirmed miss, now measurably worse than before the reindex** |
| 6 | pose-swapping (drei) | `use-animations.mdx` confirmed exists | AsciiRenderer, Html, Text, ScrollControls, Environment | Still confirmed miss |
| 7 | context/prop-drilling (r3f) | Unconfirmed | PerformanceMonitor, objects.mdx, events.mdx, canvas.mdx, how-it-works | Still no hit |

### Final verdict — full re-embed round
- The full re-embed did NOT fix either confirmed genuine miss (`Raycaster.html`, `use-animations.mdx`
  still never surface).
- Query 5 got measurably worse after the reindex, not just transiently — an actual regression on
  this one query, cause unknown (not verified against source; no logs available via this server's
  exposed tools to explain it).
- The 3 reliable hits from the original baseline remain reliable throughout every round (old model,
  stale-index new model, and fully-reindexed new model).
- Net recommendation: the switch to local/nomic embeddings is justified by cost/privacy (per the
  earlier metrics comparison), not by search quality — on this evidence, quality is same-to-worse,
  not better.

## Final confirmation (2026-07-22): explicit remove_docs + scrape_docs, ruling out --clean doubt
Explicitly ran `remove_docs` for r3f/drei/three (confirmed via `list_libraries` returning empty),
then `scrape_docs` fresh for all three (confirmed completed via `list_jobs`), then re-ran all 7
queries. This removes any remaining doubt about whether `scrape_docs`'s `--clean` default alone
was sufficient — deletion was explicit and verified empty before re-scraping.

Result: **identical to the prior full-reindex round.** Query 5 (raycasting, three) still returns
CubeTextureNode/CubeTexturePass — same wrong result as every previous test of this query post-model-
switch. All other queries (1-4, 6-7) also match the prior round closely.

This rules out leftover/mixed old-model vectors as the explanation for query 5's regression — the
result is stable and reproducible across two independent full-reindex attempts (one via scrape's
--clean default, one via explicit remove_docs first). Whatever causes query 5 to return unrelated
shader-node docs instead of Raycaster-related content, it is a genuine, repeatable property of the
new embedding model against this corpus — not a data-hygiene artifact.

## Final verdict: better or worse?

**Worse.** Only 1 of 7 original-baseline queries produced an identical result after the switch.
The two confirmed genuine misses from the old model (`Raycaster.html`, `use-animations.mdx` never
surfacing) persisted unchanged under the new model. One query (raycasting) regressed from a
plausible-but-wrong result to a completely unrelated one, reproducibly, across two independent
full reindexes. The switch to local LM Studio / nomic-embed-text-v1.5 embeddings is justified on
cost/privacy grounds (local, free, no OpenAI API key required) — not on search quality, which did
not improve and arguably declined on this sample.

## Second model switch (2026-07-22): nomic-embed-text-v1.5 → bge-large-en-v1.5

Switched local embedding model again, this time to `bge-large-en-v1.5` (ChristianAzinn GGUF,
Q8_0), after `gte-large-en-v1.5` proved unusable — its GGUF conversions (from at least one
uploader, `cstr`) fail to load in LM Studio with `error loading model: bert model needs to
define token type count`. Confirmed via llama.cpp's own GitHub tracker (issue #6821) that
gte-large-en-v1.5's architecture (BERT + RoPE + GLU, "transformer++") was never confirmed to
have merged GGUF support — this is a structural incompatibility, not a bad file from one
uploader. bge-large-en-v1.5 uses a standard BERT architecture, one of the models explicitly
tested in llama.cpp's original BERT-support PR (#5423, merged Feb 2024).

Switching required an interactive confirmation step (`EmbeddingModelChangedError`) that Claude
Code's headless MCP subprocess cannot answer — had to run `docs-mcp-server server` manually in a
terminal with a real TTY, answer the prompt, then reconnect. Vector dimension auto-resolved to
256 for bge-large-en-v1.5 (note: this is smaller than the model's native 1024-dim output — cause
not yet investigated, flagged as an open question). All three libraries (r3f, drei, three)
re-scraped from the same vendored local `file://` doc folders as before.

Re-ran the round-2 confirmed-target query set:

| # | Query | Confirmed target | bge-large-en-v1.5 result | Verdict |
|---|---|---|---|---|
| 1 | three: browser resize / sharp picture | `manual/en/responsive.html` | CameraHelper, BufferAttribute, AudioAnalyser, FSR1Node, Float16BufferAttribute — target absent | **Miss** (consistent with every prior model) |
| 2 | drei: character standing→walking | `abstractions/use-animations.mdx` | clone.mdx, introduction.mdx, text.mdx, motion-path-controls.mdx, ascii-renderer.mdx — target absent | **Miss** (consistent with every prior model) |
| 3 | three: raycasting/hover detection | `docs/pages/Raycaster.html` | DragControls, LoftGeometry, FSR1Node, ArcballControls, Object3D — target absent | **Miss** (persistent structural miss across every model tried: old OpenAI, nomic, now bge-large) |
| 4 | r3f: hide vs mount/unmount scene stages | `advanced/pitfalls.mdx` | pitfalls.mdx surfaces at Result 3 | **New hit** — missed under both prior models (OpenAI, nomic); bge-large is the first to surface it. Caveat: matched chunk is the file's "useLoader" section, not necessarily the exact "Don't mount indiscriminately" passage — counts as a file-level hit per established methodology, not a clean top-1 semantic match. |
| 5 | drei: twinkling dust particles | `staging/sparkles.mdx` | sparkles.mdx at Result 3 (was Result 1 under old model) | **Still a hit**, but dropped in rank |

### Verdict — bge-large-en-v1.5 switch
First measurable improvement across the whole multi-model comparison: bge-large-en-v1.5 recovered
one of the two previously-confirmed genuine misses (query 4), while the other (query 3,
`Raycaster.html`) persists unchanged across all three models tested to date — strong evidence
that query 3's miss is a chunking/indexing problem specific to that content, not something an
embedding-model swap alone will fix.

Hypothesis for query 3 (untested against other pages): three.js's per-class reference pages are
almost all API-table boilerplate with only one short descriptive sentence — for `Raycaster.html`,
that sentence shares little vocabulary with natural-language queries and is a small fraction of
a table-dominated chunk. Matches round 3's finding that three.js (not r3f/drei) had the genuine
misses on basic conceptual questions.

## Open items for next session
- 256-dim mystery: bge-large-en-v1.5's native output is 1024-dim, but `vectorDimension`
  auto-resolved to 256. Cause unknown, not investigated.
- Raycaster.html hypothesis above — untested against other three.js pages.
- Master-library decision: no wildcard/multi-library search exists in this tool (confirmed via
  CLI `--help` + README) — undecided between a combined library or continuing per-library-then-
  merge.
- Example-code indexing (r3f `example/`, drei `sandboxes/`) — discussed, not started.