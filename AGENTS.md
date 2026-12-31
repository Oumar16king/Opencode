# Vantix Code (Termux) — Project Guide

Vantix Code is a Termux (Android) port of OpenCode v2.7.0, by VANTIX.
The monorepo structure and internal package names (`@opencode/*`) are kept
close to upstream on purpose; the display name is Vantix Code, the primary
CLI command is `vantix-code` (the `opencode` bin alias is kept).

## Kept packages

- `packages/schema`: shared wire and storage contracts (dependency root)
- `packages/core`: domain behavior, tools, sessions, persistence, MCP runtime
- `packages/protocol`: public API definitions (`/api/...`)
- `packages/server`: HTTP server and runtime composition
- `packages/client`: generated Promise/Effect/Solid clients (+ `./mcp` client-MCP)
- `packages/cli`: CLI entrypoint, service lifecycle, TUI host, build scripts
- `packages/tui`: terminal interface (OpenTUI/Solid) — also runs in a browser via the Vite host
- `packages/ui`: Solid component library (used by the upcoming mobile web mini-app)
- `packages/ai`: multi-provider AI SDK (TS)
- `packages/plugin`: plugin API (Promise + Effect + TUI)
- `packages/sdk`: composed SDK (client + core + server)
- `packages/util`, `packages/theme`, `packages/locale`, `packages/script`,
  `packages/codemode`, `packages/httpapi-codegen`, `packages/http-recorder`:
  internal support packages, kept as upstream.

## Dropped from upstream (do not re-add without discussion)

- `packages/desktop` (Rust/Rune desktop + web bundle) — Termux target instead.
  Consequence: CLI builds are headless by default (`script/app-assets.ts`
  returns an empty archive when no `OPENCODE_WEB_DIR` bundle is configured).
- `packages/ai-rs`, `packages/cli-rs`, `packages/process-daemon` (Rust twins/daemon)
- `packages/simulation` (model-based test frontend/backend) — all wiring removed
  (server option, CLI `OPENCODE_SIMULATE`, TUI Drive mode, protocol export).
- `packages/latex`, `packages/merman` (TUI rendering plugins)
- `packages/plugins/*` (external plugins: figma, cloudflare/s3/vercel artifacts)
- `packages/data/*`, `packages/nav-menus`, `services/*` (web site/services)
- `packages/effect-drizzle-sqlite`, `packages/identity` (examples/assets only upstream)

## MCP

MCP support is kept **exactly as upstream** (core `src/mcp/`, `tool/mcp.ts`,
client `./mcp`, TUI dialogs/sidebar, protocol `server.mcp` group, server
handlers). Do not remove it without an explicit decision.

## Web UI plan

The dedicated mobile web mini-app lives in `web/` (zero-build static app,
vanilla JS against the server API: sessions, messages, prompt/wait; settings
for server URL, project directory and password persisted in localStorage).
Serve it with any static server next to `vantix-code serve --port 4096`.
`packages/ui` remains available for a future richer Solid-based web app.
Browser access to the TUI itself is also possible via the Vite host
(`bun run dev:vite`).

## GitHub

Goal: modify the user's GitHub account (commit, push, PRs).
Primary path is `git` + `gh` CLI inside Termux; native GitHub actions in the
web mini-app come later.

## Rules inherited from upstream

- Dependency direction: Schema <- Protocol <- Server; Client may depend on
  Schema/Protocol only; SDK composes Client+Core+Server.
- After changing Protocol/Server HttpApi, regenerate the client:
  `bun run generate` in `packages/client`.
- Tests never run from the repo root; run them from the package directory.
- SQLite migrations are additive-only (see `packages/core/AGENTS.md`).
- Branch names: short, hyphenated, max three words, no type prefixes.
- Commits: conventional `type(scope): summary`.
