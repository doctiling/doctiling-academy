# The agent harness of doctiling-academy

This repo carries [raalzate/agent-harness](https://github.com/raalzate/agent-harness)
(<https://raalzate.github.io/agent-harness/>): generic hooks and scripts, byte-identical with upstream
and with every doctiling repo (`doctiling-workspace/scripts/harness-files.txt`, checked by its
`node doctiling-workspace/scripts/harness-drift.mjs`), and one repo-specific file, `.claude/harness.config.json`.
Every row names the command that fails. If this page says something no command enforces, that is the bug.

## The gate

`npm run gate` (`node scripts/gate.mjs`) — the human, the agent (`Stop` hook, `gate-runner`, `/gate`) and
CI (`.github/workflows/ci.yml`, on every push and PR) run the same line. Signals are declared in `gate.signals`,
each with its `why`.

| Signal | Command | What it catches that no other signal sees |
|---|---|---|
| harness self-test | `node scripts/harness-selftest.mjs` | a hook that no longer bites, a guard that bites innocent work, a config key pointing at nothing |
| docs link-check | `node scripts/docs-linkcheck.mjs` | a doc pointer to a file that does not exist |
| convention lint | `node scripts/repo-lint.mjs` | the rules no compiler sees (`--rules` lists them): `NO-HEX`, `WRONG-DOMAIN` |
| artifacts in place | `node scripts/artifacts-check.mjs` | a spec or plan loose here (specs live in doctiling-workspace `specs/academy/`) |
| content | `node scripts/validate-content.mjs` | a broken id, an orphan lesson, a bad video id or quiz answer in `content/academy.json` |
| typecheck | `npm run typecheck` | an invalid import or type the tests transpile past |
| build + prerender | `npm run build` | a route that fails to render on the server or to get its HTML, sitemap and metadata |
| tests | `npm test` | behaviour of pages, map, progress, content rules, brand sync and the pre-rendered HTML |
| code index (codegraph) | `codegraph status` | a stale index; **omitted** until `codegraph init` |
| harness cost (hook latency) | `node scripts/hooks-timing.mjs` | a hook that got slow enough to be disabled |

An **omitted** signal is not green, and `npm run gate:fast` (skips the build) is not a deliverable.

## The hooks

| Event | Hook | What it does |
|---|---|---|
| SessionStart | `session-start.mjs` | prints branch, HEAD, uncommitted changes and `STATUS.md` |
| UserPromptSubmit | `ask-first.mjs` | a question is answered, not acted on |
| UserPromptSubmit | `sdd-router.mjs` | puts the right criteria in front of the agent by request size (`sdd.routes`, incl. content changes) |
| UserPromptSubmit | `graph-first.mjs` | index first, files after (`graph`) |
| PreToolUse | `action-guard.mjs` | no repo edits while the turn is a question |
| PreToolUse | `protected-paths.mjs` | `.env*`, `package-lock.json`, `.git/`, `node_modules/`, `dist/` |
| PreToolUse | `reuse-guard.mjs` | a test mounting `MemoryRouter` by hand instead of `renderAt` (`tests/render.tsx`) |
| PreToolUse | `bash-guard.mjs` | skipping verification hooks, force push, hard resets, forced cleans, staging everything, deleting finds, piping curl to a shell |
| PostToolUse | `post-edit-check.mjs` | lints the edited file and arms the Stop marker |
| Stop | `gate-stop.mjs` | refuses to finish with code edited and no green gate since |
| SubagentStop | `subagent-contract.mjs` | `reviewer` and `gate-runner` close with their `VEREDICTO:` line |

Contract: exit 0 = continue, exit 2 = block. A missing or invalid config **lets through**.

Git hooks (`npm run hooks:install` once per clone): `pre-commit`, `commit-msg` (code commits reference `#N` or
declare `no-issue: <why>`), `pre-push` (`main` only by PR; branch names via `scripts/cycle-check.mjs`), `post-commit`.

Subagents: `explorer`, `reviewer`, `gate-runner`. Commands: `/gate`, `/lesson`, `/harness-audit`,
`/architecture`, `/code-index`. Map: `node scripts/harness-map.mjs`.
Scheduled sweep (`.github/workflows/drift.yml`): `node scripts/drift-check.mjs`.

## The back office (skills)

`nueva-leccion`, `pathway`, `enlazar-video`, `desplegar` in `.claude/skills/`. They edit `content/academy.json` or
deploy; the gate is what proves the result.

## Known debt

- GitHub Actions of the organization has been billing-blocked before: if it is, the local gate is the evidence.
- Generic-file drift against the other doctiling repos and upstream is checked only from doctiling-workspace.
