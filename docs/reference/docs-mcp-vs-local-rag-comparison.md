# `docs-mcp-server` vs `mcp-local-rag`

Comparing the two MCP servers configured here: `docs` (`@arabold/docs-mcp-server`, project `.mcp.json`) and `local-rag` (`mcp-local-rag`, global `~/.claude.json`). Every claim below was checked directly against the tools' own README/config docs on GitHub (fetched, not summarized secondhand). Sources linked per claim.

## What each one does

- **`docs-mcp-server`**: indexes documentation from external sources — websites, GitHub, npm, PyPI, local files/zips. In this project it indexes `r3f`, `drei`, `three`. ([README](https://github.com/arabold/docs-mcp-server))
- **`mcp-local-rag`**: indexes your own files — PDF, DOCX, TXT, Markdown, and HTML if pasted in via `ingest_data`. Nothing ingested in this environment yet. ([README](https://github.com/shinpr/mcp-local-rag))

## Search: both do hybrid (vector + keyword)

- `docs-mcp-server`: config docs describe "the hybrid search ranking system," combining vector and full-text results via RRF weighting (`vector search results` weight, `full-text search results` weight). ([configuration.md](https://github.com/arabold/docs-mcp-server/blob/main/docs/setup/configuration.md))
- `mcp-local-rag`: vector search first, then a keyword boost pass. Tunable via `RAG_HYBRID_WEIGHT` (0 = pure semantic, higher = more keyword weight). ([README](https://github.com/shinpr/mcp-local-rag))

This is a tie, not a differentiator. My earlier draft claimed `docs-mcp-server` was vector-only — that was wrong, now corrected.

One thing I could **not** confirm from the primary docs: some earlier searches (secondhand summaries, not the README) said `docs-mcp-server` specifically uses `sqlite-vec` + `FTS5`. The README and config page never name a storage engine at all. So the hybrid-search *behavior* is confirmed; the *specific database tech* is not — I'm flagging that as unconfirmed rather than asserting it.

## Where they actually differ

| | `docs-mcp-server` | `mcp-local-rag` |
|---|---|---|
| Input | Pulls from external sources (scrapes/crawls) | You feed it files you already have |
| Embedding model | Choice of providers: OpenAI, Ollama, Gemini, Azure, others. Optional — without one, falls back to non-semantic search. | One local model, `Xenova/all-MiniLM-L6-v2` by default — but swappable via `MODEL_NAME`. Changing it requires deleting the DB and re-ingesting. |
| File formats | Whatever the scraper pulls (doc-site pages) | PDF, DOCX, TXT, Markdown, HTML (via `ingest_data`). Not yet: Excel, PowerPoint, images. |
| Storage | Not named in official docs | LanceDB, default path `./lancedb/` — this is exactly why the `lancedb/` folder appeared in this project: the server's working directory was this project root when it ran, not because of its `BASE_DIR` setting (that only controls which files get scanned). |
| Result filtering | No documented filtering knobs beyond hybrid ranking weights | Documented knobs: `RAG_GROUPING` (return top relevance group only, or top 2), `RAG_MAX_DISTANCE` (cut low-relevance results), `RAG_MAX_FILES` (cap to top N files) |

Sources: [`arabold/docs-mcp-server` README](https://github.com/arabold/docs-mcp-server), [`arabold/docs-mcp-server` configuration.md](https://github.com/arabold/docs-mcp-server/blob/main/docs/setup/configuration.md), [`shinpr/mcp-local-rag` README](https://github.com/shinpr/mcp-local-rag)

## Bottom line

Different jobs, not competing tools. `docs-mcp-server` = look up library docs (already wired into this project's workflow, has real content indexed). `mcp-local-rag` = search your own local files (nothing ingested here yet, so no real-world quality read on it in this project).

## Still open

I don't know what you meant by "also one keywords" in the request that led to this rewrite — never got clarified, so nothing was done about it. Let me know if you still want that addressed.