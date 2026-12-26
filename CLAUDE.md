# NotePulse

Note-taking app: private notes, public posts, and an admin area. Two separate npm projects in one repository.

- `Backend/`: Express + TypeScript + MongoDB API on :5000. Rules in [Backend/CLAUDE.md](Backend/CLAUDE.md).
- `Frontend/`: Next.js + Mantine web app on :3000. Rules in [Frontend/CLAUDE.md](Frontend/CLAUDE.md).

Read the CLAUDE.md of the side you are changing. For a change that touches both, do the backend first, then `Frontend/lib/types.ts`, then the screen.

## Run

`bash dev.sh` starts both with Node 22. The system Node is 18, which is too old for either app, so run `nvm use 22` before calling npm directly.

## How the two sides link

The browser calls `/api/v1/*` on :3000. `Frontend/next.config.ts` forwards it to `BACKEND_URL`. Every response is `{ success, message, meta, result }`.

## Before finishing

Run `npm run typecheck` in each app you changed.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
