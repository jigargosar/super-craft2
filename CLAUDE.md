# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Session start

- At the start of every new session in this project, invoke the discuss-only skill.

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

`src/terrain/mesh.ts` (greedy voxel mesher) and `src/terrain/water.ts` are pure data generation — no three.js import, just plain number arrays (positions/normals/uvs/indices). `src/components/Terrain.tsx` is what hand-builds raw `THREE.BufferGeometry`/`Float32BufferAttribute` from those arrays, rather than using a drei helper. This is intentional — no drei equivalent for building geometry from custom voxel-mesh output exists (confirmed via source search, see `docs/code-review-001.md` item 9) — not an area to "fix" toward more library abstraction.

## Repo layout notes

- `docs/reference/lib-src/` holds full vendored clones of drei/fiber/three/three-stdlib. Their `docs/` subfolders are fair game to read for reference (e.g., API questions). But it's not part of this app: don't edit it, don't include it in codebase-wide searches/reviews by default, and don't be surprised by its size (~950MB, three.js clone alone, with a nested `.git`). It's gitignored and excluded from Vite's dev-server watch (`vite.config.ts`).
- `docs/code-review-001.md` contains open findings with a "Decision: pending" status per item — check before assuming an issue is unaddressed or already fixed.

## Git

- This repo has no remote configured — skip `git push` (and `--follow-tags`) commands; commit-only is the norm here.
