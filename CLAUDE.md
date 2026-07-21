# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo layout notes

- `docs/reference/lib-src/` holds full vendored clones of drei/fiber/three/three-stdlib. Their `docs/` subfolders are fair game to read for reference (e.g., API questions). But it's not part of this app: don't edit it, don't include it in codebase-wide searches/reviews by default, and don't be surprised by its size (~950MB, three.js clone alone, with a nested `.git`). It's gitignored and excluded from Vite's dev-server watch (`vite.config.ts`).
- `docs/code-review-001.md` contains open findings with a "Decision: pending" status per item — check before assuming an issue is unaddressed or already fixed.
