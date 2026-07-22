# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

React 19, TypeScript 7, Vite 8, Tailwind 4 (via `@tailwindcss/vite`), pnpm. `@react-three/fiber` 9, `@react-three/drei` 10, `three` 0.185.

## Scripts

`dev`, `build`, `preview`, `typecheck` (`tsc --noEmit`), `typecheck:watch`. No `test` or `lint` script exists — don't invent or assume one.

## Tooling gaps

- No ESLint config and no test framework are set up in this repo.
- `.prettierrc` exists (tabWidth 4, singleQuote, no semi, trailingComma all, printWidth 120) but there's no `format`/`format:check` script wiring it up — apply it manually or via editor integration.
- `tsconfig.json` enables `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch` on top of `strict` — `typecheck` failures for unused vars/params are this, not a bug.

## Terrain architecture

Custom voxel greedy-meshing (`src/terrain/mesh.ts`, `src/terrain/water.ts`) hand-builds raw `THREE.BufferGeometry`/`Float32BufferAttribute` rather than using drei helpers. This is intentional — there's no drei equivalent for custom voxel mesh generation — not an area to "fix" toward more library abstraction. R3F is still used declaratively at the JSX layer (`src/components/Terrain.tsx`) on top of the generated geometry.

## Repo layout notes

- `docs/reference/lib-src/` holds full vendored clones of drei/fiber/three/three-stdlib. Their `docs/` subfolders are fair game to read for reference (e.g., API questions). But it's not part of this app: don't edit it, don't include it in codebase-wide searches/reviews by default, and don't be surprised by its size (~950MB, three.js clone alone, with a nested `.git`). It's gitignored and excluded from Vite's dev-server watch (`vite.config.ts`).
- `docs/code-review-001.md` contains open findings with a "Decision: pending" status per item — check before assuming an issue is unaddressed or already fixed.
